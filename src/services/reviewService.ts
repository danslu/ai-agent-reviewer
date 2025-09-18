import path from 'node:path';

import type { BitbucketClient } from '../bitbucket/client';
import type { PullRequest, PullRequestDiff, PullRequestEvent } from '../bitbucket/types';
import type { Configuration } from '../config/schema';
import type { ConfigStore } from '../config/store';
import type { ProviderRegistry } from '../llm/providerRegistry';
import type { FileDiff, GeneratedReview, ReviewContext } from '../llm/types';
import { logger } from '../utils/logger';
import { TaskQueue } from '../workers/taskQueue';

const REVIEWABLE_EVENTS = new Set([
  'pr:opened',
  'pr:modified',
  'pr:reopened',
  'pr:from_ref_updated',
]);

export class ReviewService {
  private readonly queue = new TaskQueue();

  public constructor(
    private readonly configStore: ConfigStore,
    private readonly bitbucketClient: BitbucketClient,
    private readonly providerRegistry: ProviderRegistry,
  ) {
    this.configStore.on('update', ({ next }) => this.onConfigUpdate(next));
  }

  public async handleEvent(event: PullRequestEvent): Promise<void> {
    if (!REVIEWABLE_EVENTS.has(event.eventKey)) {
      logger.debug('Skipping event %s', event.eventKey);
      return;
    }

    const pullRequest = event.pullRequest;
    this.queue.enqueue(async () => {
      try {
        await this.performReview(pullRequest);
      } catch (error) {
        logger.error('Failed to perform review', error);
      }
    });
  }

  private async performReview(pullRequest: PullRequest): Promise<void> {
    const configuration = this.configStore.getConfig();
    this.bitbucketClient.applyConfig(configuration.bitbucket);

    logger.info('Starting review for PR %s', pullRequest.id);
    const diff = await this.bitbucketClient.fetchDiff(pullRequest);
    const files = this.toFileDiffs(diff, configuration);

    if (files.length === 0) {
      logger.warn('No files to review for PR %s after filtering extensions', pullRequest.id);
      return;
    }

    const context: ReviewContext = {
      pullRequest,
      files,
      config: configuration.review,
    };

    const provider = this.providerRegistry.getProvider(configuration.llm);
    const result = await provider.generateReview(context);

    await this.publishResults(pullRequest, result, configuration);
  }

  private toFileDiffs(diff: PullRequestDiff, configuration: Configuration): FileDiff[] {
    const allowedExtensions = new Set(configuration.review.allowedFileExtensions);

    return (diff.values ?? [])
      .map((file) => {
        const filePath = file.to ?? file.from ?? '';
        if (!filePath) {
          return undefined;
        }
        if (allowedExtensions.size > 0) {
          const ext = path.extname(filePath);
          if (ext && !allowedExtensions.has(ext)) {
            return undefined;
          }
        }

        let addedLines = 0;
        let removedLines = 0;
        const chunks: string[] = [];

        for (const segment of file.content ?? []) {
          for (const line of segment.lines) {
            const prefix = line.lineType === 'ADDED' ? '+' : line.lineType === 'REMOVED' ? '-' : ' ';
            if (line.lineType === 'ADDED') {
              addedLines += 1;
            }
            if (line.lineType === 'REMOVED') {
              removedLines += 1;
            }
            chunks.push(`${prefix}${line.text}`);
          }
        }

        return {
          path: filePath,
          addedLines,
          removedLines,
          diff: chunks.join('\n'),
        } satisfies FileDiff;
      })
      .filter((file): file is FileDiff => Boolean(file));
  }

  private async publishResults(
    pullRequest: PullRequest,
    result: GeneratedReview,
    configuration: Configuration,
  ): Promise<void> {
    const { review } = configuration;

    if (review.summaryComment && result.summary) {
      await this.bitbucketClient.postSummaryComment(pullRequest, { text: result.summary });
    }

    const limitedComments = result.comments.slice(0, review.maxComments);
    for (const comment of limitedComments) {
      await this.bitbucketClient.postInlineComment(pullRequest, {
        text: comment.body,
        location: {
          filePath: comment.path,
          line: comment.line,
          lineType: comment.lineType,
        },
      });
    }
  }

  private onConfigUpdate(configuration: Configuration): void {
    this.bitbucketClient.applyConfig(configuration.bitbucket);
  }
}
