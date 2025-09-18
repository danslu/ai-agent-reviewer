export interface PullRequestRef {
  id: string;
  displayId: string;
  latestCommit: string;
  repository: {
    slug: string;
    name: string;
    project: {
      key: string;
    };
  };
}

export interface PullRequest {
  id: number;
  title: string;
  description: string;
  state: string;
  open: boolean;
  fromRef: PullRequestRef;
  toRef: PullRequestRef;
  links?: {
    self?: Array<{ href: string }>;
  };
}

export interface PullRequestEvent {
  eventKey: string;
  date: string;
  actor: {
    name: string;
    emailAddress?: string;
    displayName?: string;
  };
  pullRequest: PullRequest;
}

export interface PullRequestDiffSegment {
  type: 'CONTEXT' | 'ADDED' | 'REMOVED';
  lines: Array<{ line: number; lineType: 'ADDED' | 'REMOVED' | 'CONTEXT'; text: string }>;
}

export interface PullRequestDiff {
  truncated: boolean;
  values: Array<{
    from?: string;
    to?: string;
    content: PullRequestDiffSegment[];
  }>;
}

export interface CommentLocation {
  filePath: string;
  line: number;
  lineType: 'ADDED' | 'REMOVED';
}

export interface ReviewCommentDraft {
  text: string;
  location: CommentLocation;
}

export interface ReviewSummaryDraft {
  text: string;
}
