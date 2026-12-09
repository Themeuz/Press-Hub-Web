// routes/key-requests.js
// Pedidos de chaves promocionais: um parceiro (User) pede N chaves de um Game,
// e o pedido é aprovado, recusado ou cancelado. Só sai de PENDING uma vez.
// Sem autenticação ainda (#13): qualquer cliente pode decidir um pedido.
const express = require('express');
const prisma = require('../lib/prisma');
const HttpError = require('../lib/http-error');
const { isValidId, parseId, assertValid } = require('../lib/validation');
const { parsePagination, paginate } = require('../lib/pagination');

const router = express.Router();

const MAX_QUANTITY = 10; // igual ao CHECK da migration *_key_requests
const MAX_TEXT_LENGTH = 1000; // message e reviewNote
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

// Texto opcional: undefined/null/só espaços viram null; precisa ser string
// de até MAX_TEXT_LENGTH caracteres quando presente.
function readOptionalText(value, field, errors) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    errors.push(`${field} precisa ser texto.`);
    return null;
  }
  const text = value.trim();
  if (text.length > MAX_TEXT_LENGTH) {
    errors.push(`${field} pode ter no máximo ${MAX_TEXT_LENGTH} caracteres.`);
    return null;
  }
  return text || null;
}

// Valida o corpo do POST. `body` é undefined quando a requisição não é JSON.
function parseKeyRequestInput(body = {}) {
  const { userId, gameId, quantity } = body;
  const errors = [];

  if (!isValidId(userId)) errors.push('userId precisa ser um id válido (inteiro positivo).');
  if (!isValidId(gameId)) errors.push('gameId precisa ser um id válido (inteiro positivo).');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    errors.push(`quantity precisa ser um inteiro entre 1 e ${MAX_QUANTITY}.`);
  }
  const message = readOptionalText(body.message, 'message', errors);
  assertValid(errors);

  return { userId, gameId, quantity, message };
}

// Filtros opcionais da listagem: ?status, ?userId, ?gameId.
function parseFilters(query) {
  const where = {};
  const errors = [];

  if (query.status !== undefined) {
    if (STATUSES.includes(query.status)) where.status = query.status;
    else errors.push(`status precisa ser um destes: ${STATUSES.join(', ')}.`);
  }
  for (const field of ['userId', 'gameId']) {
    if (query[field] === undefined) continue;
    const raw = query[field];
    if (typeof raw === 'string' && /^\d+$/.test(raw) && isValidId(Number(raw))) {
      where[field] = Number(raw);
    } else {
      errors.push(`${field} precisa ser um id válido (inteiro positivo).`);
    }
  }
  assertValid(errors);
  return where;
}

// Muda um pedido PENDING para `status`. O updateMany condicional garante que só
// uma decisão vence quando duas chegam ao mesmo tempo (a outra vê count 0).
async function decide(id, status, reviewNote = null) {
  const { count } = await prisma.keyRequest.updateMany({
    where: { id, status: 'PENDING' },
    data: { status, reviewNote, reviewedAt: new Date() },
  });

  const keyRequest = await prisma.keyRequest.findUnique({ where: { id } });
  if (!keyRequest) {
    throw new HttpError(404, 'Pedido não encontrado.');
  }
  if (count === 0) {
    throw new HttpError(409, `O pedido já foi decidido (status ${keyRequest.status}).`);
  }
  return keyRequest;
}

// GET /key-requests?page&limit&status&userId&gameId: lista paginada
router.get('/', async (req, res) => {
  const pagination = parsePagination(req.query);
  const where = parseFilters(req.query);
  res.json(await paginate(prisma, prisma.keyRequest, pagination, where));
});

// GET /key-requests/:id: busca um pedido
router.get('/:id', async (req, res) => {
  const keyRequest = await prisma.keyRequest.findUnique({ where: { id: parseId(req.params.id) } });
  if (!keyRequest) {
    throw new HttpError(404, 'Pedido não encontrado.');
  }
  res.json(keyRequest);
});

// POST /key-requests: cria um pedido PENDING
router.post('/', async (req, res) => {
  const data = parseKeyRequestInput(req.body);

  const [user, game] = await Promise.all([
    prisma.user.findUnique({ where: { id: data.userId }, select: { id: true } }),
    prisma.game.findUnique({ where: { id: data.gameId }, select: { id: true } }),
  ]);
  const missing = [];
  if (!user) missing.push('userId não corresponde a nenhum usuário.');
  if (!game) missing.push('gameId não corresponde a nenhum jogo.');
  if (missing.length > 0) {
    throw new HttpError(422, 'Usuário ou jogo inexistente.', missing);
  }

  // Mensagem clara para o caso comum. Em corrida, o índice único parcial
  // ainda barra o segundo pedido (P2002 → 409 no errorHandler).
  const duplicate = await prisma.keyRequest.findFirst({
    where: { userId: data.userId, gameId: data.gameId, status: 'PENDING' },
    select: { id: true },
  });
  if (duplicate) {
    throw new HttpError(409, 'Já existe um pedido pendente deste usuário para este jogo.');
  }

  const keyRequest = await prisma.keyRequest.create({ data });
  res.status(201).json(keyRequest);
});

// POST /key-requests/:id/approve: { reviewNote? }
router.post('/:id/approve', async (req, res) => {
  const id = parseId(req.params.id);
  const errors = [];
  const reviewNote = readOptionalText(req.body?.reviewNote, 'reviewNote', errors);
  assertValid(errors);
  res.json(await decide(id, 'APPROVED', reviewNote));
});

// POST /key-requests/:id/reject: { reviewNote } obrigatório
router.post('/:id/reject', async (req, res) => {
  const id = parseId(req.params.id);
  const errors = [];
  const reviewNote = readOptionalText(req.body?.reviewNote, 'reviewNote', errors);
  if (errors.length === 0 && reviewNote === null) {
    errors.push('reviewNote é obrigatório ao recusar um pedido.');
  }
  assertValid(errors);
  res.json(await decide(id, 'REJECTED', reviewNote));
});

// POST /key-requests/:id/cancel: cancelamento pelo solicitante
router.post('/:id/cancel', async (req, res) => {
  res.json(await decide(parseId(req.params.id), 'CANCELLED'));
});

module.exports = router;
