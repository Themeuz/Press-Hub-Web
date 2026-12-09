// lib/error-handler.js
// Middlewares finais do app: 404 para rotas inexistentes e conversão de
// qualquer erro em resposta JSON, sem vazar detalhes internos (ex.: Prisma).
const { Prisma } = require('@prisma/client');
const HttpError = require('./http-error');

function notFound(req, res) {
  res.status(404).json({ message: `Rota ${req.method} ${req.path} não encontrada.` });
}

// O Express só reconhece um error handler com 4 parâmetros, por isso o `next`.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const { status, body } = toResponse(err);
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json(body);
}

function toResponse(err) {
  if (err instanceof HttpError) {
    const body = { message: err.message };
    if (err.details) body.details = err.details;
    return { status: err.status, body };
  }

  // Erros do express.json() (body-parser): JSON malformado, corpo grande demais etc.
  if (err.type === 'entity.parse.failed') {
    return { status: 400, body: { message: 'O corpo da requisição não é um JSON válido.' } };
  }
  if (err.expose && Number.isInteger(err.status) && err.status < 500) {
    return { status: err.status, body: { message: err.message } };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const fields = [].concat(err.meta?.target ?? []);
      const body = { message: 'Já existe um registro com esse valor.' };
      if (fields.length > 0) body.details = fields.map((field) => `${field} já está em uso.`);
      return { status: 409, body };
    }
    // Chave estrangeira violada: ex.: DELETE de um User/Game que tem pedidos de chave.
    if (err.code === 'P2003') {
      return {
        status: 409,
        body: { message: 'O registro possui outros registros vinculados e não pode ser alterado ou removido.' },
      };
    }
    if (err.code === 'P2025') {
      return { status: 404, body: { message: 'Registro não encontrado.' } };
    }
  }

  return { status: 500, body: { message: 'Erro interno do servidor.' } };
}

module.exports = { notFound, errorHandler };
