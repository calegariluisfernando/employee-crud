import mongoose, { mongo } from 'mongoose';
import { setTimeout as delay } from 'node:timers/promises';
import databaseConfig from '@config/database';
import Employee from '@app/Models/Employee';
import logger from '@app/Support/Logger';

mongoose.set('maxTimeMS', databaseConfig.operationTimeoutMs);
mongoose.set('bufferCommands', false);

const { connection } = mongoose;
const shutdown = new AbortController();
let indexesReady = false;
let initialization: Promise<void> | undefined;

connection.on('connected', () => logger.info('MongoDB conectado.'));
connection.on('disconnected', () => logger.info('MongoDB desconectado.'));
connection.on('error', (err: Error) => logger.error({ err }, 'Erro na conexão com o MongoDB.'));

async function initialize(): Promise<void> {
  const { uri, options, retryIntervalMs } = databaseConfig;
  let wait = retryIntervalMs;
  let connectedOnce = false;

  // Após a primeira conexão, o driver assume a reconexão.
  while (!shutdown.signal.aborted) {
    try {
      if (!connectedOnce) {
        await mongoose.connect(uri, options);
        connectedOnce = true;
      }
      await Employee.createIndexes();
      indexesReady = true;
      return;
    } catch (err) {
      if (shutdown.signal.aborted) return;
      logger.warn({ err, retryMs: wait }, 'Falha ao preparar o MongoDB. Nova tentativa agendada.');
      await delay(wait, undefined, { signal: shutdown.signal }).catch(() => undefined);
      wait = Math.min(wait * 2, 30000);
    }
  }
}

export function connectDatabase(): Promise<void> {
  initialization ??= initialize();
  return initialization;
}

export function isDatabaseConnected(): boolean {
  return connection.readyState === mongoose.ConnectionStates.connected;
}

export async function pingDatabase(): Promise<boolean> {
  if (!indexesReady || !isDatabaseConnected() || !connection.db) return false;
  try {
    await connection.db.command(
      { ping: 1 },
      { signal: AbortSignal.timeout(databaseConfig.operationTimeoutMs) },
    );
    return true;
  } catch {
    return false;
  }
}

export function isDuplicateKey(err: unknown): boolean {
  return err instanceof mongo.MongoServerError && err.code === 11000;
}

export async function disconnectDatabase(): Promise<void> {
  shutdown.abort();
  await initialization;
  await mongoose.disconnect();
}
