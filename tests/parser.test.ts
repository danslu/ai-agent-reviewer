import { describe, expect, it } from 'vitest';

import { parseGeneratedReview } from '../src/llm/parser';

describe('parseGeneratedReview', () => {
  it('parses summary and comments', () => {
    const raw = JSON.stringify({
      summary: 'Looks good.',
      comments: [
        {
          path: 'src/index.ts',
          line: 42,
          lineType: 'ADDED',
          body: 'Consider extracting to a helper.',
        },
      ],
    });

    const result = parseGeneratedReview(raw);
    expect(result.summary).toBe('Looks good.');
    expect(result.comments).toHaveLength(1);
    expect(result.comments[0]).toMatchObject({
      path: 'src/index.ts',
      line: 42,
      lineType: 'ADDED',
    });
  });

  it('throws on invalid JSON', () => {
    expect(() => parseGeneratedReview('not-json')).toThrow('Unable to parse review response');
  });
});
