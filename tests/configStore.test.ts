import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { DEFAULT_CONFIGURATION } from '../src/config/schema';
import { ConfigStore } from '../src/config/store';

const canonical = () => JSON.parse(JSON.stringify(DEFAULT_CONFIGURATION));

describe('ConfigStore', () => {
  it('creates default configuration when file is missing', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'config-store-'));
    const configPath = path.join(dir, 'config.json');
    const store = new ConfigStore(configPath);

    await store.initialize();

    expect(store.getConfig()).toEqual(DEFAULT_CONFIGURATION);
    const file = await readFile(configPath, 'utf-8');
    expect(JSON.parse(file)).toEqual(canonical());
  });

  it('merges configuration updates', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'config-store-'));
    const configPath = path.join(dir, 'config.json');
    const store = new ConfigStore(configPath);

    await store.initialize();

    const updated = await store.updateConfig({
      llm: {
        model: 'gpt-custom',
        temperature: 0.7,
      },
      review: {
        maxComments: 5,
      },
    });

    expect(updated.llm.model).toBe('gpt-custom');
    expect(updated.llm.temperature).toBe(0.7);
    expect(updated.review.maxComments).toBe(5);
    expect(updated.llm.provider).toBe(DEFAULT_CONFIGURATION.llm.provider);
  });
});
