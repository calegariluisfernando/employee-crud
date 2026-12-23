import { envString } from '@config/env';

const loggingConfig = {
  level: envString(process.env, 'LOG_LEVEL', 'info'),
  pretty: envString(process.env, 'NODE_ENV', 'development') === 'development',
  http: {
    enabled: envString(process.env, 'HTTP_LOG_ENABLED', 'true') === 'true',
  },
} as const;

export default loggingConfig;
