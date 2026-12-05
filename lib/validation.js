// lib/validation.js
// Utilitários pequenos de validação compartilhados pelas rotas.
const HttpError = require('./http-error');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Converte o parâmetro :id da URL em número. Lança 400 se não for um inteiro positivo.
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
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

module.exports = { isNonEmptyString, parseId, assertValid };
