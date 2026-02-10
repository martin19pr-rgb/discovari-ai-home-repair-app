// Backend logging utility for debugging and monitoring

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

interface LogContext {
  [key: string]: unknown;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLogLevel: LogLevel =
  (process.env.LOG_LEVEL as LogLevel) || 'info';
const currentLogLevelNum = LOG_LEVELS[currentLogLevel];

const formatContext = (context: LogContext): string => {
  return Object.entries(context)
    .map(([key, value]) => {
      if (typeof value === 'object') {
        return `${key}: ${JSON.stringify(value, null, 2)}`;
      }
      return `${key}: ${value}`;
    })
    .join(', ');
};

export const logger = {
  error: (message: string, context?: LogContext) => {
    if (LOG_LEVELS.error <= currentLogLevelNum) {
      console.error(
        `[ERROR] ${message}${context ? ' | ' + formatContext(context) : ''}`,
      );
    }
  },

  warn: (message: string, context?: LogContext) => {
    if (LOG_LEVELS.warn <= currentLogLevelNum) {
      console.warn(
        `[WARN] ${message}${context ? ' | ' + formatContext(context) : ''}`,
      );
    }
  },

  info: (message: string, context?: LogContext) => {
    if (LOG_LEVELS.info <= currentLogLevelNum) {
      console.log(
        `[INFO] ${message}${context ? ' | ' + formatContext(context) : ''}`,
      );
    }
  },

  debug: (message: string, context?: LogContext) => {
    if (LOG_LEVELS.debug <= currentLogLevelNum) {
      console.debug(
        `[DEBUG] ${message}${context ? ' | ' + formatContext(context) : ''}`,
      );
    }
  },
};
