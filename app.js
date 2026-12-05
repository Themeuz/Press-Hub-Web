// app.js
// Monta a aplicação Express (middlewares + rotas) sem iniciar o servidor.
// O server.js faz o listen(); os testes importam este arquivo diretamente.
const express = require('express');
const cors = require('cors');
const usersRouter = require('./routes/users');
const gamesRouter = require('./routes/games');
const { notFound, errorHandler } = require('./lib/error-handler');

const app = express();

// === Middlewares ===
app.use(cors());
app.use(express.json());

// === Rotas ===
app.use('/users', usersRouter);
app.use('/games', gamesRouter);

// === Tratamento de erros (precisa vir depois das rotas) ===
app.use(notFound);
app.use(errorHandler);

module.exports = app;
