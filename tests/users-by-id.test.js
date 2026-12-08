const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

describe('/users/:id', () => {
  let ana;

  beforeEach(async () => {
    await resetDb();
    ana = await prisma.user.create({ data: { email: 'ana@example.com', name: 'Ana' } });
  });
  after(() => prisma.$disconnect());

  describe('GET /users/:id', () => {
    test('retorna o usuário', async () => {
      const res = await request(app).get(`/users/${ana.id}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.id, ana.id);
      assert.equal(res.body.email, 'ana@example.com');
    });

    test('responde 404 quando o usuário não existe', async () => {
      const res = await request(app).get('/users/9999');

      assert.equal(res.status, 404);
      assert.ok(res.body.message);
    });

    test('responde 400 quando o id não é um inteiro positivo', async () => {
      for (const id of ['abc', '0', '-1', '1.5']) {
        const res = await request(app).get(`/users/${id}`);
        assert.equal(res.status, 400, `id "${id}" deveria ser recusado`);
      }
    });
  });

  describe('PUT /users/:id', () => {
    test('atualiza o usuário', async () => {
      const res = await request(app)
        .put(`/users/${ana.id}`)
        .send({ email: 'ana.souza@example.com', name: 'Ana Souza' });

      assert.equal(res.status, 200);
      assert.equal(res.body.email, 'ana.souza@example.com');
      assert.equal(res.body.name, 'Ana Souza');

      const saved = await prisma.user.findUnique({ where: { id: ana.id } });
      assert.equal(saved.email, 'ana.souza@example.com');
    });

    test('substitui o recurso inteiro: name omitido vira null', async () => {
      const res = await request(app).put(`/users/${ana.id}`).send({ email: 'ana@example.com' });

      assert.equal(res.status, 200);
      assert.equal(res.body.name, null);
    });

    test('responde 404 quando o usuário não existe', async () => {
      const res = await request(app).put('/users/9999').send({ email: 'x@example.com' });

      assert.equal(res.status, 404);
    });

    test('responde 400 para dados inválidos', async () => {
      const res = await request(app).put(`/users/${ana.id}`).send({ email: 'invalido' });

      assert.equal(res.status, 400);
      const saved = await prisma.user.findUnique({ where: { id: ana.id } });
      assert.equal(saved.email, 'ana@example.com');
    });

    test('responde 409 ao usar o email de outro usuário', async () => {
      await prisma.user.create({ data: { email: 'bia@example.com' } });

      const res = await request(app).put(`/users/${ana.id}`).send({ email: 'bia@example.com' });

      assert.equal(res.status, 409);
    });
  });

  describe('DELETE /users/:id', () => {
    test('remove o usuário e responde 204', async () => {
      const res = await request(app).delete(`/users/${ana.id}`);

      assert.equal(res.status, 204);
      assert.equal(await prisma.user.count(), 0);
    });

    test('responde 404 quando o usuário não existe', async () => {
      const res = await request(app).delete('/users/9999');

      assert.equal(res.status, 404);
      assert.equal(await prisma.user.count(), 1);
    });
  });
});
