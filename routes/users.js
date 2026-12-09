// routes/users.js
// Erros lançados aqui (inclusive em funções async) vão para o errorHandler:
// o Express 5 encaminha promises rejeitadas automaticamente.
const express = require('express');
const prisma = require('../lib/prisma');
const HttpError = require('../lib/http-error');
const { isNonEmptyString, parseId, assertValid } = require('../lib/validation');
const { parsePagination, paginate } = require('../lib/pagination');

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Valida o corpo da requisição e devolve os dados prontos para o Prisma.
// `body` é undefined quando a requisição não tem Content-Type JSON.
function parseUserInput(body = {}) {
  const { email, name } = body;
  const errors = [];

  if (!isNonEmptyString(email) || !EMAIL_PATTERN.test(email.trim())) {
    errors.push('email é obrigatório e precisa ser um e-mail válido.');
  }
  if (name !== undefined && name !== null && typeof name !== 'string') {
    errors.push('name precisa ser texto.');
  }
  assertValid(errors);

  return { email: email.trim(), name: name ?? null };
}

// GET /users?page&limit: lista paginada de usuários (veja lib/pagination.js)
router.get('/', async (req, res) => {
  res.json(await paginate(prisma, prisma.user, parsePagination(req.query)));
});

// GET /users/:id: busca um usuário
router.get('/:id', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: parseId(req.params.id) } });
  if (!user) {
    throw new HttpError(404, 'Usuário não encontrado.');
  }
  res.json(user);
});

// POST /users: cria um usuário
router.post('/', async (req, res) => {
  const user = await prisma.user.create({ data: parseUserInput(req.body) });
  res.status(201).json(user);
});

// PUT /users/:id: substitui os dados do usuário (name omitido vira null)
router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const user = await prisma.user.update({ where: { id }, data: parseUserInput(req.body) });
  res.json(user);
});

// DELETE /users/:id: remove um usuário
router.delete('/:id', async (req, res) => {
  await prisma.user.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).end();
});

module.exports = router;
