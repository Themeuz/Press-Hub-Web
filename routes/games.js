// routes/games.js
// Erros lançados aqui (inclusive em funções async) vão para o errorHandler:
// o Express 5 encaminha promises rejeitadas automaticamente.
const express = require('express');
const prisma = require('../lib/prisma');
const HttpError = require('../lib/http-error');
const { isNonEmptyString, parseId, assertValid } = require('../lib/validation');
const { parsePagination, paginate } = require('../lib/pagination');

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

// GET /games?page&limit: lista paginada de jogos (veja lib/pagination.js)
router.get('/', async (req, res) => {
  res.json(await paginate(prisma, prisma.game, parsePagination(req.query)));
});

// GET /games/:id: busca um jogo
router.get('/:id', async (req, res) => {
  const game = await prisma.game.findUnique({ where: { id: parseId(req.params.id) } });
  if (!game) {
    throw new HttpError(404, 'Jogo não encontrado.');
  }
  res.json(game);
});

// POST /games: cria um jogo
router.post('/', async (req, res) => {
  const game = await prisma.game.create({ data: parseGameInput(req.body) });
  res.status(201).json(game);
});

// PUT /games/:id: substitui os dados do jogo (todos os campos são obrigatórios)
router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const game = await prisma.game.update({ where: { id }, data: parseGameInput(req.body) });
  res.json(game);
});

// DELETE /games/:id: remove um jogo
router.delete('/:id', async (req, res) => {
  await prisma.game.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).end();
});

module.exports = router;
