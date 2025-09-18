import type { GeneratedReview } from './types';

export const parseGeneratedReview = (raw: string): GeneratedReview => {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Response is not an object');
    }

    const rawComments = Array.isArray((parsed as { comments?: unknown }).comments)
      ? (parsed as { comments: unknown[] }).comments
      : [];

    const structuredComments = rawComments
      .filter((comment): comment is Record<string, unknown> => typeof comment === 'object' && comment !== null)
      .map((comment) => {
        const lineType: 'ADDED' | 'REMOVED' = comment.lineType === 'REMOVED' ? 'REMOVED' : 'ADDED';

        return {
          path: String(comment.path ?? ''),
          line: Number(comment.line ?? 0),
          lineType,
          body: String(comment.body ?? ''),
        };
      })
      .filter((comment) => comment.path.length > 0 && comment.line > 0 && comment.body.trim().length > 0);

    const summaryCandidate =
      typeof (parsed as { summary?: unknown }).summary === 'string'
        ? (parsed as { summary: string }).summary
        : undefined;

    const review: GeneratedReview = {
      comments: structuredComments,
    };

    if (typeof summaryCandidate === 'string' && summaryCandidate.length > 0) {
      review.summary = summaryCandidate;
    }

    return review;
  } catch (error) {
    throw new Error(`Unable to parse review response: ${(error as Error).message}\nRaw: ${raw}`);
  }
};
