// app.js
// Monta a aplicação Express (middlewares + rotas) sem iniciar o servidor.
// O server.js faz o listen(); os testes importam este arquivo diretamente.
const express = require('express');
const cors = require('cors');
const usersRouter = require('./routes/users');
const gamesRouter = require('./routes/games');
const keyRequestsRouter = require('./routes/key-requests');
const { notFound, errorHandler } = require('./lib/error-handler');
const { parseCorsOrigins } = require('./lib/config');

const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
const app = express();

// === Middlewares ===
// Só as origens de CORS_ORIGIN recebem Access-Control-Allow-Origin.
// Sem a variável, nenhuma origem de navegador é liberada.
app.use(cors({ origin: corsOrigins }));
app.use(express.json());

// === Rotas ===
app.use('/users', usersRouter);
app.use('/games', gamesRouter);
app.use('/key-requests', keyRequestsRouter);

// === Tratamento de erros (precisa vir depois das rotas) ===
app.use(notFound);
app.use(errorHandler);

module.exports = app;
