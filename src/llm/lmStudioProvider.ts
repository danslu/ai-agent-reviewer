import axios from 'axios';

import type { LlmConfig } from '../config/schema';

import { parseGeneratedReview } from './parser';
import { buildReviewPrompt } from './prompt';
import type { GeneratedReview, LlmProvider, ReviewContext } from './types';

const joinUrl = (base: string, path: string): string => {
  const sanitized = base.replace(/\/$/, '');
  return `${sanitized}/${path.replace(/^\//, '')}`;
};

export class LmStudioProvider implements LlmProvider {
  public readonly name = 'LM Studio Server';

  public constructor(private config: LlmConfig) {}

  public updateConfig(config: LlmConfig): void {
    this.config = config;
  }

  public async generateReview(context: ReviewContext): Promise<GeneratedReview> {
    const { system, user } = buildReviewPrompt(context);
    const url = joinUrl(this.config.endpoint, '/v1/chat/completions');

    const payload: Record<string, unknown> = {
      model: this.config.model,
      temperature: this.config.temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    };

    if (this.config.maxOutputTokens) {
      payload.max_tokens = this.config.maxOutputTokens;
    }

    const response = await axios.post(url, payload, {
      timeout: this.config.requestTimeoutMs,
    });

    const content = response.data?.choices?.[0]?.message?.content ?? response.data?.message;
    if (typeof content !== 'string') {
      throw new Error('LM Studio response is missing textual content');
    }

    return parseGeneratedReview(content);
  }
}
