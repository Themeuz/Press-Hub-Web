// lib/validation.js
// Utilitários pequenos de validação compartilhados pelas rotas.
const HttpError = require('./http-error');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Lança 400 com a lista de problemas encontrados, se houver algum.
function assertValid(errors) {
  if (errors.length > 0) {
    throw new HttpError(400, 'Dados inválidos.', errors);
  }
}

module.exports = { isNonEmptyString, assertValid };
