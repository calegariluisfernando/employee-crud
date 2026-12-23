import express, { NextFunction, Request, Response } from 'express';
import Kernel from '@app/Http/Kernel';
import ErrorHandler from '@app/Http/Middleware/ErrorHandler';
import NotFoundHandler from '@app/Http/Middleware/NotFoundHandler';
import ProviderLoader from '@bootstrap/providers';

const app = express();

// Registra a pilha global que toda requisição atravessa antes das rotas.
new Kernel().register(app);

// Carrega os service providers responsáveis por acoplar recursos à aplicação.
new ProviderLoader().boot(app);

// Resposta padrão para requisições que não foram atendidas por nenhuma rota.
const notFoundHandler = new NotFoundHandler();
app.use((req, res) => notFoundHandler.handle(req, res));

// Última camada do pipeline HTTP: converte falhas em resposta JSON controlada.
const errorHandler = new ErrorHandler();
app.use((err: unknown, req: Request, res: Response, next: NextFunction) =>
  errorHandler.handle(err, req, res, next),
);

export default app;
