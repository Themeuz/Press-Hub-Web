// routes/users.js
// Erros lançados aqui (inclusive em funções async) vão para o errorHandler:
// o Express 5 encaminha promises rejeitadas automaticamente.
const express = require('express');
const prisma = require('../lib/prisma');
const { isNonEmptyString, assertValid } = require('../lib/validation');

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

// GET /users: lista todos os usuários
router.get('/', async (req, res) => {
  const users = await prisma.user.findMany({ orderBy: { id: 'asc' } });
  res.json(users);
});

// POST /users: cria um usuário
router.post('/', async (req, res) => {
  const user = await prisma.user.create({ data: parseUserInput(req.body) });
  res.status(201).json(user);
});

module.exports = router;
