import { describe, expect, it } from 'vitest';

import { DEFAULT_CONFIGURATION } from '../src/config/schema';
import { buildReviewPrompt } from '../src/llm/prompt';
import type { ReviewContext } from '../src/llm/types';

describe('buildReviewPrompt', () => {
  it('includes pull request metadata and diff summaries', () => {
    const context: ReviewContext = {
      pullRequest: {
        id: 1,
        title: 'Add feature',
        description: 'Implements the new feature.',
        state: 'OPEN',
        open: true,
        fromRef: {
          id: 'refs/heads/feature',
          displayId: 'feature',
          latestCommit: 'abc',
          repository: {
            slug: 'repo',
            name: 'Repo',
            project: { key: 'PROJ' },
          },
        },
        toRef: {
          id: 'refs/heads/main',
          displayId: 'main',
          latestCommit: 'def',
          repository: {
            slug: 'repo',
            name: 'Repo',
            project: { key: 'PROJ' },
          },
        },
      },
      files: [
        {
          path: 'src/index.ts',
          addedLines: 10,
          removedLines: 2,
          diff: '+const x = 1;',
        },
      ],
      config: DEFAULT_CONFIGURATION.review,
    };

    const prompt = buildReviewPrompt(context);
    expect(prompt.system).toContain('experienced software engineer');
    expect(prompt.user).toContain('Add feature');
    expect(prompt.user).toContain('src/index.ts');
    expect(prompt.user).toContain('```diff');
  });
});
