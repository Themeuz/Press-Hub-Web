// Linha 1: Garante que as variáveis de ambiente (do .env) sejam carregadas
require('dotenv').config();

// Importações necessárias
const express = require('express');
const cors = require('cors');
const prisma = require('./lib/prisma');
const usersRouter = require('./routes/users');
const gamesRouter = require('./routes/games');

// Cria a aplicação Express
const app = express();

// Define a porta (deve ser 3000 para o back-end)
const PORT = 3000;

// === Middlewares ===
app.use(cors());
app.use(express.json());

// === Rotas ===
app.use('/users', usersRouter);
app.use('/games', gamesRouter);

// === LIGA O SERVIDOR (PRECISA SER A ÚLTIMA COISA!) ===
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
});

// Fecha a conexão do Prisma ao desligar o servidor
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit();
});
