import pino from 'pino';
import loggingConfig from '@config/logging';

const sensitiveFields = [
  'password',
  'senha',
  'token',
  'accessToken',
  'refreshToken',
  'cpf',
  'authorization',
  'cookie',
  'cookies',
  'body',
];

const logger = pino({
  level: loggingConfig.level,
  redact: {
    paths: [
      ...sensitiveFields.flatMap((field) => [field, `*.${field}`]),
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    err: (err: unknown) => ({ type: err instanceof Error ? err.constructor.name : 'UnknownError' }),
  },
  ...(loggingConfig.pretty ? { transport: { target: 'pino-pretty' } } : {}),
});

export default logger;
