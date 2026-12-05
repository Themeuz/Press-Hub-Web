// routes/games.js
// Erros lançados aqui (inclusive em funções async) vão para o errorHandler:
// o Express 5 encaminha promises rejeitadas automaticamente.
const express = require('express');
const prisma = require('../lib/prisma');
const { isNonEmptyString, assertValid } = require('../lib/validation');

const router = express.Router();

// Valida o corpo da requisição e devolve os dados prontos para o Prisma.
// `body` é undefined quando a requisição não tem Content-Type JSON.
function parseGameInput(body = {}) {
  const { title, platform, releaseDate } = body;
  const errors = [];

  if (!isNonEmptyString(title)) {
    errors.push('title é obrigatório.');
  }
  if (!isNonEmptyString(platform)) {
    errors.push('platform é obrigatório.');
  }
  const date = isNonEmptyString(releaseDate) ? new Date(releaseDate) : null;
  if (!date || Number.isNaN(date.getTime())) {
    errors.push('releaseDate é obrigatório e precisa ser uma data válida (ex.: 2024-01-01).');
  }
  assertValid(errors);

  return { title: title.trim(), platform: platform.trim(), releaseDate: date };
}

// GET /games: lista todos os jogos
router.get('/', async (req, res) => {
  const games = await prisma.game.findMany({ orderBy: { id: 'asc' } });
  res.json(games);
});

// POST /games: cria um jogo
router.post('/', async (req, res) => {
  const game = await prisma.game.create({ data: parseGameInput(req.body) });
  res.status(201).json(game);
});

module.exports = router;
