import axios from 'axios';

import type { LlmConfig } from '../config/schema';
import { logger } from '../utils/logger';

import { parseGeneratedReview } from './parser';
import { buildReviewPrompt } from './prompt';
import type { GeneratedReview, LlmProvider, ReviewContext } from './types';

const joinUrl = (base: string, path: string): string => {
  const sanitized = base.replace(/\/$/, '');
  return `${sanitized}/${path.replace(/^\//, '')}`;
};

export class OpenAiProvider implements LlmProvider {
  public readonly name = 'OpenAI Chat Completions';

  public constructor(private config: LlmConfig) {}

  public updateConfig(config: LlmConfig): void {
    this.config = config;
  }

  public async generateReview(context: ReviewContext): Promise<GeneratedReview> {
    const { system, user } = buildReviewPrompt(context);
    const url = joinUrl(this.config.endpoint, '/chat/completions');

    if (!this.config.apiKey) {
      throw new Error('OpenAI API key is not configured');
    }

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
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: this.config.requestTimeoutMs,
    });

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) {
      logger.error('Unexpected response from OpenAI', response.data);
      throw new Error('OpenAI response is missing content');
    }

    return parseGeneratedReview(content);
  }
}
