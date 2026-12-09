// Sem CORS_ORIGIN, nenhuma origem de navegador é liberada.
// Roda em processo próprio (node:test), então apagar a variável não afeta outros arquivos.
delete process.env.CORS_ORIGIN;

const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');

test('sem CORS_ORIGIN, nenhuma origem recebe Access-Control-Allow-Origin', async () => {
  const res = await request(app).get('/rota-inexistente').set('Origin', 'http://localhost:5173');

  assert.equal(res.headers['access-control-allow-origin'], undefined);
});
