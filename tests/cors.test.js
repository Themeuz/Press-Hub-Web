// O node:test roda cada arquivo em um processo separado, então definir
// CORS_ORIGIN aqui (antes de carregar o app) não afeta os outros testes.
// Usa uma rota inexistente: o CORS roda antes do 404 e o banco não é tocado.
process.env.CORS_ORIGIN = 'http://localhost:5173';

const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');

const ALLOWED = 'http://localhost:5173';
const BLOCKED = 'http://evil.example.com';

describe('CORS', () => {
  test('libera a origem configurada', async () => {
    const res = await request(app).get('/rota-inexistente').set('Origin', ALLOWED);

    assert.equal(res.headers['access-control-allow-origin'], ALLOWED);
  });

  test('não libera uma origem fora da lista', async () => {
    const res = await request(app).get('/rota-inexistente').set('Origin', BLOCKED);

    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });

  test('responde ao preflight da origem configurada', async () => {
    const res = await request(app)
      .options('/users')
      .set('Origin', ALLOWED)
      .set('Access-Control-Request-Method', 'POST');

    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], ALLOWED);
  });
});
