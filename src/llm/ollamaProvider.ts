import axios from 'axios';

import type { LlmConfig } from '../config/schema';

import { parseGeneratedReview } from './parser';
import { buildReviewPrompt } from './prompt';
import type { GeneratedReview, LlmProvider, ReviewContext } from './types';

const joinUrl = (base: string, path: string): string => {
  const sanitized = base.replace(/\/$/, '');
  return `${sanitized}/${path.replace(/^\//, '')}`;
};

export class OllamaProvider implements LlmProvider {
  public readonly name = 'Ollama Local Model';

  public constructor(private config: LlmConfig) {}

  public updateConfig(config: LlmConfig): void {
    this.config = config;
  }

  public async generateReview(context: ReviewContext): Promise<GeneratedReview> {
    const { system, user } = buildReviewPrompt(context);
    const prompt = `${system}\n\n${user}`.trim();
    const url = joinUrl(this.config.endpoint, '/api/generate');
    const payload: Record<string, unknown> = {
      model: this.config.model,
      prompt,
      stream: false,
      options: {
        temperature: this.config.temperature,
        num_predict: this.config.maxOutputTokens,
      },
    };

    const response = await axios.post(url, payload, {
      timeout: this.config.requestTimeoutMs,
    });

    const content = response.data?.response ?? response.data;
    if (typeof content !== 'string') {
      throw new Error('Ollama response missing textual content');
    }

    return parseGeneratedReview(content);
  }
}
