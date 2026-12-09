// lib/pagination.js
// Paginação das listagens: ?page (padrão 1) e ?limit (padrão 20, máximo 100).
// Resposta: { data: [...], meta: { page, limit, total, totalPages } }.
const { assertValid } = require('./validation');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Lê um parâmetro de query que precisa ser inteiro positivo.
// Devolve o padrão quando ausente; registra o erro em `errors` quando inválido.
// Parâmetro repetido (?page=1&page=2) chega como array e é recusado.
function readPositiveInt(query, name, fallback, errors) {
  const raw = query[name];
  if (raw === undefined) return fallback;

  if (typeof raw !== 'string' || !/^\d+$/.test(raw) || Number(raw) < 1) {
    errors.push(`${name} precisa ser um número inteiro positivo.`);
    return undefined;
  }
  return Number(raw);
}

// Valida page e limit da query. Lança 400 com todos os problemas encontrados.
function parsePagination(query = {}) {
  const errors = [];
  const page = readPositiveInt(query, 'page', 1, errors);
  const limit = readPositiveInt(query, 'limit', DEFAULT_LIMIT, errors);

  if (limit !== undefined && limit > MAX_LIMIT) {
    errors.push(`limit pode ser no máximo ${MAX_LIMIT}.`);
  }
  assertValid(errors);

  // page enorme gera um deslocamento sem precisão em JavaScript.
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) {
    assertValid(['page é grande demais.']);
  }
  return { page, limit, skip };
}

// Busca uma página de `model` (delegate do Prisma, ex.: prisma.user) ordenada por id.
// findMany e count rodam na mesma transação para o total bater com os dados.
// `where` (opcional) filtra tanto os dados quanto o total.
async function paginate(prisma, model, { page, limit, skip }, where = {}) {
  const [data, total] = await prisma.$transaction([
    model.findMany({ where, orderBy: { id: 'asc' }, skip, take: limit }),
    model.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

module.exports = { parsePagination, paginate, MAX_LIMIT };
