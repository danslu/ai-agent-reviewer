import type { PullRequest } from '../bitbucket/types';
import type { LlmConfig, ReviewConfig } from '../config/schema';

export interface FileDiff {
  path: string;
  addedLines: number;
  removedLines: number;
  diff: string;
}

export interface ReviewContext {
  pullRequest: PullRequest;
  files: FileDiff[];
  config: ReviewConfig;
}

export interface GeneratedComment {
  path: string;
  line: number;
  lineType: 'ADDED' | 'REMOVED';
  body: string;
}

export interface GeneratedReview {
  summary?: string;
  comments: GeneratedComment[];
}

export interface LlmProvider {
  readonly name: string;
  updateConfig(config: LlmConfig): void;
  generateReview(context: ReviewContext): Promise<GeneratedReview>;
}
