const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

describe('tratamento de erros', () => {
  beforeEach(resetDb);
  after(() => prisma.$disconnect());

  test('rota inexistente responde 404 em JSON', async () => {
    const res = await request(app).get('/nao-existe');

    assert.equal(res.status, 404);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.ok(res.body.message);
  });

  // A coluna id é Int (int4): acima de 2147483647 o Prisma falhava com 500.
  for (const url of ['/users/2147483648', '/games/3000000000', '/key-requests/3000000000']) {
    test(`id acima do limite do banco responde 400 (${url})`, async () => {
      const res = await request(app).get(url);

      assert.equal(res.status, 400);
    });
  }

  test('JSON malformado responde 400 em JSON', async () => {
    const res = await request(app)
      .post('/users')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    assert.equal(res.status, 400);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.ok(res.body.message);
  });

  test('erro de validação não vaza mensagens internas do Prisma', async () => {
    const res = await request(app).post('/users').send({});

    assert.equal(res.status, 400);
    assert.doesNotMatch(JSON.stringify(res.body), /prisma/i);
    assert.ok(Array.isArray(res.body.details));
  });
});
