import { EventEmitter } from 'node:events';
import { promises as fs } from 'node:fs';
import path from 'node:path';

import { logger } from '../utils/logger';
import type { DeepPartial } from '../utils/types';

import {
  DEFAULT_CONFIGURATION,
  configurationSchema,
  type Configuration,
} from './schema';

export type ConfigUpdateEvent = {
  previous: Configuration;
  next: Configuration;
};

const clone = <T>(value: T): T => {
  if (typeof (globalThis as unknown as { structuredClone?: <U>(value: U) => U }).structuredClone === 'function') {
    return (globalThis as unknown as { structuredClone: <U>(value: U) => U }).structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
};

export class ConfigStore extends EventEmitter {
  private current: Configuration = DEFAULT_CONFIGURATION;

  public constructor(private readonly configPath: string) {
    super();
  }

  public override on(event: 'update', listener: (event: ConfigUpdateEvent) => void): this {
    return super.on(event, listener);
  }

  public override emit(event: 'update', payload: ConfigUpdateEvent): boolean {
    return super.emit(event, payload);
  }

  public async initialize(): Promise<void> {
    try {
      const file = await fs.readFile(this.configPath, 'utf-8');
      const data = JSON.parse(file);
      this.current = configurationSchema.parse(data);
      logger.info('Configuration loaded from %s', this.configPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        logger.warn('Configuration file missing, writing defaults to %s', this.configPath);
        await this.persist(DEFAULT_CONFIGURATION);
        this.current = DEFAULT_CONFIGURATION;
      } else {
        logger.error('Failed to load configuration, using defaults', error);
        this.current = DEFAULT_CONFIGURATION;
      }
    }
  }

  public getConfig(): Configuration {
    return this.current;
  }

  public async updateConfig(update: DeepPartial<Configuration>): Promise<Configuration> {
    const merged = mergeDeep(clone(this.current), update);
    const parsed = configurationSchema.parse(merged);
    const previous = this.current;
    this.current = parsed;
    await this.persist(parsed);
    this.emit('update', { previous, next: parsed });
    return parsed;
  }

  private async persist(configuration: Configuration): Promise<void> {
    const dir = path.dirname(this.configPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(this.configPath, JSON.stringify(configuration, null, 2), 'utf-8');
  }
}

const mergeDeep = <T>(target: T, source: DeepPartial<T>): T => {
  if (source === undefined) {
    return target;
  }

  if (Array.isArray(source)) {
    return source as unknown as T;
  }

  if (typeof source !== 'object' || source === null) {
    return source as T;
  }

  if (typeof target !== 'object' || target === null) {
    return source as T;
  }

  const result: Record<string, unknown> = { ...(target as Record<string, unknown>) };
  const typedTarget = target as Record<string, unknown>;
  const typedResult = result as Record<string, unknown>;

  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    const currentValue = typedTarget[key];
    typedResult[key] = mergeDeep(currentValue as never, value as never) as unknown;
  }

  return typedResult as T;
};
