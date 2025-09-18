import { z } from 'zod';

export const providerTypeSchema = z.enum(['openai', 'ollama', 'lmstudio']);

export const llmConfigSchema = z.object({
  provider: providerTypeSchema,
  endpoint: z.string().min(1, 'Endpoint URL is required'),
  apiKey: z.string().min(1, 'API key is required').optional(),
  model: z.string().min(1, 'Model name is required'),
  temperature: z.number().min(0).max(2).default(0.2),
  maxOutputTokens: z.number().int().positive().optional(),
  contextWindow: z.number().int().positive().default(4096),
  requestTimeoutMs: z.number().int().positive().default(60_000),
});

export const bitbucketConfigSchema = z.object({
  baseUrl: z.string().url('Bitbucket base URL must be a valid URL'),
  username: z.string().min(1, 'Username is required'),
  appPassword: z.string().min(1, 'App password is required'),
  projectKey: z.string().optional(),
});

export const reviewConfigSchema = z.object({
  systemPrompt: z
    .string()
    .default(
      'You are an experienced software engineer performing thorough yet constructive pull request reviews.',
    ),
  summaryComment: z.boolean().default(true),
  maxComments: z.number().int().positive().default(15),
  includeSuggestions: z.boolean().default(true),
  allowedFileExtensions: z.array(z.string()).default(['.ts', '.tsx', '.js', '.jsx', '.json']),
});

export const serverConfigSchema = z.object({
  port: z.number().int().positive().default(8080),
  host: z.string().default('0.0.0.0'),
  webhookSecret: z.string().optional(),
  enableMetrics: z.boolean().default(true),
});

export const configurationSchema = z.object({
  llm: llmConfigSchema,
  bitbucket: bitbucketConfigSchema,
  review: reviewConfigSchema,
  server: serverConfigSchema,
});

export type ProviderType = z.infer<typeof providerTypeSchema>;
export type LlmConfig = z.infer<typeof llmConfigSchema>;
export type BitbucketConfig = z.infer<typeof bitbucketConfigSchema>;
export type ReviewConfig = z.infer<typeof reviewConfigSchema>;
export type ServerConfig = z.infer<typeof serverConfigSchema>;
export type Configuration = z.infer<typeof configurationSchema>;

export const DEFAULT_CONFIGURATION: Configuration = {
  llm: {
    provider: 'openai',
    endpoint: 'https://api.openai.com/v1',
    apiKey: undefined,
    model: 'gpt-4o-mini',
    temperature: 0.2,
    maxOutputTokens: 1024,
    contextWindow: 4096,
    requestTimeoutMs: 60_000,
  },
  bitbucket: {
    baseUrl: 'https://bitbucket.example.com',
    username: 'bot-user',
    appPassword: 'CHANGE_ME',
    projectKey: undefined,
  },
  review: {
    systemPrompt:
      'You are an experienced software engineer performing thorough yet constructive pull request reviews.',
    summaryComment: true,
    maxComments: 15,
    includeSuggestions: true,
    allowedFileExtensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
  },
  server: {
    port: 8080,
    host: '0.0.0.0',
    webhookSecret: undefined,
    enableMetrics: true,
  },
};
