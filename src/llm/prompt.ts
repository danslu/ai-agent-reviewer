import type { ReviewContext } from './types';

const sanitize = (input: string | undefined): string => input?.trim() ?? '';

export const buildReviewPrompt = (
  context: ReviewContext,
): { system: string; user: string } => {
  const { pullRequest, files, config } = context;
  const system = sanitize(config.systemPrompt);
  const fileSummaries = files
    .map((file) => {
      const truncatedDiff = file.diff.length > 6_000 ? `${file.diff.slice(0, 6_000)}\n...` : file.diff;
      return [
        `File: ${file.path}`,
        `Added lines: ${file.addedLines}, Removed lines: ${file.removedLines}`,
        'Diff:',
        '```diff',
        truncatedDiff,
        '```',
      ].join('\n');
    })
    .join('\n\n');

  const user = [
    `Pull Request Title: ${pullRequest.title}`,
    `Description: ${sanitize(pullRequest.description) || 'No description provided.'}`,
    'Instructions:',
    '- Identify potential bugs, edge cases, and design issues.',
    '- Highlight violations of project conventions.',
    '- Focus on files with allowed extensions only.',
    '- Prefer concise actionable comments tied to diff lines.',
    config.includeSuggestions
      ? '- When possible, include code suggestions fenced in triple backticks.'
      : '- Do not include code suggestions in your response.',
    '',
    'Generate a JSON object with the following shape:',
    '{',
    '  "summary": string (optional),',
    '  "comments": [',
    '    { "path": string, "line": number, "lineType": "ADDED" | "REMOVED", "body": string }',
    '  ]',
    '}',
    '',
    'Diffs to review:',
    fileSummaries || 'No diff available.',
  ].join('\n');

  return { system, user };
};
