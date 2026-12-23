import { envInteger, envList, envNumber, envString } from '@config/env';

const appConfig = {
  name: envString(process.env, 'APP_NAME', 'employees-api'),
  port: envNumber(process.env, 'APP_PORT', 3000),
  shutdownTimeoutMs: envInteger('SHUTDOWN_TIMEOUT_MS', 10000),
  jsonBodyLimit: envString(process.env, 'JSON_BODY_LIMIT', '100kb'),
  // Lista de IPs/CIDRs de proxies confiáveis (nunca `true` nem contagem de hops).
  trustProxyList: envList(process.env, 'TRUST_PROXY_LIST', ['loopback']),
  cors: {
    origins: envList(process.env, 'CORS_ORIGINS', []),
  },
} as const;

export default appConfig;
