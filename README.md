# AI Agent Reviewer

Self-hosted TypeScript service that automates code reviews for Bitbucket Data Center and Server pull requests using LLM providers such as OpenAI, Ollama, and LM Studio. The server exposes a webhook endpoint for pull request events, queues review jobs, and publishes inline and summary comments back to Bitbucket.

## Features

- **Webhook-driven reviews** – listens to `pr:opened`, `pr:modified`, `pr:reopened`, and `pr:from_ref_updated` events.
- **Configurable LLM providers** – switch between OpenAI, Ollama, and LM Studio endpoints with customizable models, temperature, token limits, and context window sizes.
- **Bitbucket integration** – posts inline and summary comments using the Bitbucket REST API, respecting configured comment limits and file filters.
- **Web configuration UI** – bundled HTTP page to inspect and update the JSON configuration and view webhook setup instructions.
- **Docker ready** – ships with a production-ready Dockerfile targeting Node.js 20 on Alpine Linux.
- **Type-safe core** – implemented entirely in TypeScript with strict linting and automated tests via Vitest.

## Getting started

### Prerequisites

- Node.js 20+
- npm 9+

### Install dependencies

```bash
npm ci
```

### Run locally in development mode

```bash
npm run dev
```

The server listens on `http://localhost:8080` by default. Visit the root path to access the configuration page.

### Build and start the compiled server

```bash
npm run build
npm start
```

### Run tests and linting

```bash
npm run lint
npm test
```

### Docker usage

```bash
docker build -t ai-agent-reviewer .
docker run -p 8080:8080 \
  -v $(pwd)/data:/app/data \
  ai-agent-reviewer
```

The container writes configuration to `/app/data/config.json`. Mount a persistent volume to retain changes.

## Configuration

Configuration is persisted as JSON (default path `data/config.json`). Fields can be edited through the bundled UI or via the `/api/config` REST endpoint.

```json
{
  "llm": {
    "provider": "openai",
    "endpoint": "https://api.openai.com/v1",
    "apiKey": "sk-...",
    "model": "gpt-4o-mini",
    "temperature": 0.2,
    "maxOutputTokens": 1024,
    "contextWindow": 4096,
    "requestTimeoutMs": 60000
  },
  "bitbucket": {
    "baseUrl": "https://bitbucket.example.com",
    "username": "bot-user",
    "appPassword": "app-password",
    "projectKey": "PROJ"
  },
  "review": {
    "systemPrompt": "You are an experienced software engineer performing thorough yet constructive pull request reviews.",
    "summaryComment": true,
    "maxComments": 15,
    "includeSuggestions": true,
    "allowedFileExtensions": [".ts", ".tsx", ".js", ".jsx", ".json"]
  },
  "server": {
    "port": 8080,
    "host": "0.0.0.0",
    "webhookSecret": "optional-shared-secret",
    "enableMetrics": true
  }
}
```

### Webhook setup

Configure Bitbucket to send pull request events to `POST https://<host>/webhook/bitbucket` with header `X-Event-Key` and optional `X-Webhook-Secret`. The payload should be the standard Bitbucket pull request event JSON.

## Project structure

```
src/
  bitbucket/        Bitbucket REST client and type definitions
  config/           Configuration schema and persistence utilities
  llm/              Provider integrations, prompt builder, response parser
  routes/           Express routers for configuration, webhooks, health checks
  services/         Review orchestration service and helpers
  ui/               HTML configuration page renderer
  utils/            Shared helpers (logging, types)
  workers/          Lightweight async task queue
```

Tests reside under `tests/` and cover configuration management, provider selection, prompt generation, parsing, and task queue behaviour.
