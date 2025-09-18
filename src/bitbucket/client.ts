import axios, { type AxiosInstance } from 'axios';

import type { BitbucketConfig } from '../config/schema';
import { logger } from '../utils/logger';

import type {
  PullRequest,
  PullRequestDiff,
  ReviewCommentDraft,
  ReviewSummaryDraft,
} from './types';

export class BitbucketClient {
  private http: AxiosInstance;

  public constructor(private config: BitbucketConfig) {
    this.http = this.createHttpClient(config);
  }

  public applyConfig(config: BitbucketConfig): void {
    this.config = config;
    this.http = this.createHttpClient(config);
  }

  public async fetchDiff(pullRequest: PullRequest): Promise<PullRequestDiff> {
    const url = `${this.pullRequestPath(pullRequest)}/diff`;
    const { data } = await this.http.get<PullRequestDiff>(url, {
      params: {
        withComments: false,
        whitespace: 'ignore-all',
      },
    });
    return data;
  }

  public async postSummaryComment(pullRequest: PullRequest, draft: ReviewSummaryDraft): Promise<void> {
    const url = `${this.pullRequestPath(pullRequest)}/comments`;
    await this.http.post(url, {
      text: draft.text,
    });
    logger.info('Posted summary comment on PR %s', pullRequest.id);
  }

  public async postInlineComment(
    pullRequest: PullRequest,
    draft: ReviewCommentDraft,
  ): Promise<void> {
    const url = `${this.pullRequestPath(pullRequest)}/comments`;
    await this.http.post(url, {
      text: draft.text,
      anchor: {
        line: draft.location.line,
        lineType: draft.location.lineType,
        fileType: draft.location.lineType === 'REMOVED' ? 'FROM' : 'TO',
        path: draft.location.filePath,
      },
    });
    logger.debug('Posted inline comment on %s:%s', draft.location.filePath, draft.location.line);
  }

  private createHttpClient(config: BitbucketConfig): AxiosInstance {
    return axios.create({
      baseURL: config.baseUrl.replace(/\/$/, ''),
      timeout: 60_000,
      auth: {
        username: config.username,
        password: config.appPassword,
      },
    });
  }

  private pullRequestPath(pullRequest: PullRequest): string {
    const repoPath = this.repositoryPath(pullRequest);
    return `${repoPath}/pull-requests/${pullRequest.id}`;
  }

  private repositoryPath(pullRequest: PullRequest): string {
    const repository = pullRequest.toRef.repository ?? pullRequest.fromRef.repository;
    const projectKey = repository.project.key ?? this.config.projectKey;
    if (!projectKey) {
      throw new Error('Bitbucket project key is missing');
    }
    return `/rest/api/1.0/projects/${projectKey}/repos/${repository.slug}`;
  }
}
