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
