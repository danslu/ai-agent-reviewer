export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const levelWeights: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const envLevel = (process.env.LOG_LEVEL as LogLevel | undefined) ?? 'info';
const minLevelWeight = levelWeights[envLevel] ?? levelWeights.info;

const format = (level: LogLevel, message: unknown, ...context: unknown[]): void => {
  const timestamp = new Date().toISOString();
  const payload = [
    `[${timestamp}]`,
    level.toUpperCase(),
    typeof message === 'string' ? message : JSON.stringify(message),
    ...context,
  ];

  switch (level) {
    case 'debug':
      console.debug(...payload);
      break;
    case 'info':
      console.info(...payload);
      break;
    case 'warn':
      console.warn(...payload);
      break;
    case 'error':
      console.error(...payload);
      break;
  }
};

const shouldLog = (level: LogLevel): boolean => levelWeights[level] >= minLevelWeight;

export const logger = {
  debug(message: unknown, ...context: unknown[]): void {
    if (shouldLog('debug')) {
      format('debug', message, ...context);
    }
  },
  info(message: unknown, ...context: unknown[]): void {
    if (shouldLog('info')) {
      format('info', message, ...context);
    }
  },
  warn(message: unknown, ...context: unknown[]): void {
    if (shouldLog('warn')) {
      format('warn', message, ...context);
    }
  },
  error(message: unknown, ...context: unknown[]): void {
    if (shouldLog('error')) {
      format('error', message, ...context);
    }
  },
};
