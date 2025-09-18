import { describe, expect, it } from 'vitest';

import { DEFAULT_CONFIGURATION } from '../src/config/schema';
import { ProviderRegistry } from '../src/llm/providerRegistry';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

describe('ProviderRegistry', () => {
  it('returns the same provider for identical configuration', () => {
    const registry = new ProviderRegistry();
    const config = clone(DEFAULT_CONFIGURATION.llm);
    const first = registry.getProvider(config);
    const second = registry.getProvider(clone(config));
    expect(first).toBe(second);
  });

  it('creates a new provider when the type changes', () => {
    const registry = new ProviderRegistry();
    const config = clone(DEFAULT_CONFIGURATION.llm);
    const first = registry.getProvider(config);
    const second = registry.getProvider({ ...config, provider: 'ollama', endpoint: 'http://localhost:11434' });
    expect(first).not.toBe(second);
  });
});
