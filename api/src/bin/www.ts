import app from '../app';
import Server from '@bootstrap/server';
import { connectDatabase, disconnectDatabase } from '@database/client';
import appConfig from '@config/app';
import logger from '@app/Support/Logger';

const server = new Server(app).start();
void connectDatabase();

let stopping = false;

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'Encerrando servidor HTTP.');
  setTimeout(() => {
    logger.error('Prazo de encerramento excedido.');
    process.exit(1);
  }, appConfig.shutdownTimeoutMs).unref();

  try {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
    logger.info('Servidor encerrado.');
  } catch (err) {
    logger.error({ err }, 'Falha ao encerrar o servidor.');
    process.exitCode = 1;
  }
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
