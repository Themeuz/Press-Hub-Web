// lib/http-error.js
// Erro com status HTTP. As rotas lançam e o errorHandler (lib/error-handler.js)
// transforma em resposta JSON.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

module.exports = HttpError;
