import type { LlmConfig } from '../config/schema';

import { LmStudioProvider } from './lmStudioProvider';
import { OllamaProvider } from './ollamaProvider';
import { OpenAiProvider } from './openaiProvider';
import type { LlmProvider } from './types';

const serializeConfig = (config: LlmConfig): string => JSON.stringify(config);

export class ProviderRegistry {
  private cache?: {
    key: string;
    provider: LlmProvider;
  };

  public getProvider(config: LlmConfig): LlmProvider {
    const key = serializeConfig(config);
    if (!this.cache || this.cache.key !== key) {
      const provider = this.buildProvider(config);
      this.cache = { key, provider };
      return provider;
    }

    this.cache.provider.updateConfig(config);
    return this.cache.provider;
  }

  private buildProvider(config: LlmConfig): LlmProvider {
    switch (config.provider) {
      case 'openai':
        return new OpenAiProvider(config);
      case 'ollama':
        return new OllamaProvider(config);
      case 'lmstudio':
        return new LmStudioProvider(config);
      default: {
        const never: never = config.provider;
        throw new Error(`Unsupported provider: ${never}`);
      }
    }
  }
}
