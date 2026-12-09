// lib/validation.js
// Utilitários pequenos de validação compartilhados pelas rotas.
const HttpError = require('./http-error');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Maior valor de uma coluna Int (int4) do Postgres. Acima disso o Prisma
// falha ao consultar e o erro viraria 500.
const MAX_DB_INT = 2147483647;

// id válido para as colunas Int do banco: inteiro de 1 a MAX_DB_INT.
function isValidId(value) {
  return Number.isInteger(value) && value > 0 && value <= MAX_DB_INT;
}

// Converte o parâmetro :id da URL em número. Lança 400 se não for um id válido.
function parseId(raw) {
  const id = Number(raw);
  if (!isValidId(id)) {
    throw new HttpError(400, 'O id precisa ser um número inteiro positivo.');
  }
  return id;
}

// Lança 400 com a lista de problemas encontrados, se houver algum.
function assertValid(errors) {
  if (errors.length > 0) {
    throw new HttpError(400, 'Dados inválidos.', errors);
  }
}

module.exports = { isNonEmptyString, isValidId, parseId, assertValid };
