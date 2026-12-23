import { envInteger, envString } from '@config/env';

const maxPoolSize = envInteger('DB_POOL_MAX', 10);
const minPoolSize = envInteger('DB_POOL_MIN', 0, 0);
if (minPoolSize > maxPoolSize) {
  throw new Error('DB_POOL_MIN não pode exceder DB_POOL_MAX.');
}

const user = process.env.MONGO_APP_USERNAME;
const pass = process.env.MONGO_APP_PASSWORD;
if (Boolean(user) !== Boolean(pass)) {
  throw new Error('Configure o usuário e a senha do MongoDB juntos.');
}

export default {
  uri: envString(process.env, 'DATABASE_URL', 'mongodb://127.0.0.1:27017/employees'),
  retryIntervalMs: envInteger('DB_RETRY_INTERVAL_MS', 2000),
  operationTimeoutMs: envInteger('DB_OPERATION_TIMEOUT_MS', 5000),
  options: {
    ...(user && pass ? { user, pass } : {}),
    maxPoolSize,
    minPoolSize,
    maxIdleTimeMS: envInteger('DB_MAX_IDLE_TIME_MS', 30000),
    connectTimeoutMS: envInteger('DB_CONNECT_TIMEOUT_MS', 5000),
    serverSelectionTimeoutMS: envInteger('DB_SERVER_SELECTION_TIMEOUT_MS', 5000),
    waitQueueTimeoutMS: envInteger('DB_WAIT_QUEUE_TIMEOUT_MS', 3000),
    socketTimeoutMS: envInteger('DB_SOCKET_TIMEOUT_MS', 5000),
  },
};
