const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

describe('/users', () => {
  beforeEach(resetDb);
  after(() => prisma.$disconnect());

  describe('GET /users', () => {
    test('retorna [] quando não há usuários', async () => {
      const res = await request(app).get('/users');

      assert.equal(res.status, 200);
      assert.deepEqual(res.body, []);
    });

    test('retorna os usuários cadastrados', async () => {
      await prisma.user.createMany({
        data: [
          { email: 'ana@example.com', name: 'Ana' },
          { email: 'bia@example.com' },
        ],
      });

      const res = await request(app).get('/users');

      assert.equal(res.status, 200);
      assert.equal(res.body.length, 2);
      const emails = res.body.map((u) => u.email).sort();
      assert.deepEqual(emails, ['ana@example.com', 'bia@example.com']);
      for (const user of res.body) {
        assert.equal(typeof user.id, 'number');
        assert.ok(user.createdAt);
      }
    });
  });

  describe('POST /users', () => {
    test('cria um usuário e responde 201', async () => {
      const res = await request(app)
        .post('/users')
        .send({ email: 'ana@example.com', name: 'Ana' });

      assert.equal(res.status, 201);
      assert.equal(typeof res.body.id, 'number');
      assert.equal(res.body.email, 'ana@example.com');
      assert.equal(res.body.name, 'Ana');

      const saved = await prisma.user.findUnique({ where: { email: 'ana@example.com' } });
      assert.ok(saved);
      assert.equal(saved.id, res.body.id);
    });

    test('aceita usuário sem name (campo opcional)', async () => {
      const res = await request(app).post('/users').send({ email: 'bia@example.com' });

      assert.equal(res.status, 201);
      assert.equal(res.body.name, null);
    });

    test('responde 409 para email duplicado', async () => {
      await prisma.user.create({ data: { email: 'ana@example.com' } });

      const res = await request(app).post('/users').send({ email: 'ana@example.com' });

      assert.equal(res.status, 409);
      assert.ok(res.body.message);
      assert.equal(await prisma.user.count(), 1);
    });

    test('responde 400 quando falta o email', async () => {
      const res = await request(app).post('/users').send({ name: 'Sem Email' });

      assert.equal(res.status, 400);
      assert.equal(await prisma.user.count(), 0);
    });

    test('responde 400 para email em formato inválido', async () => {
      const res = await request(app).post('/users').send({ email: 'nao-e-email' });

      assert.equal(res.status, 400);
      assert.equal(await prisma.user.count(), 0);
    });

    test('responde 400 quando name não é texto', async () => {
      const res = await request(app).post('/users').send({ email: 'ana@example.com', name: 123 });

      assert.equal(res.status, 400);
      assert.equal(await prisma.user.count(), 0);
    });

    test('responde 400 em JSON quando o corpo não é JSON', async () => {
      const res = await request(app)
        .post('/users')
        .set('Content-Type', 'text/plain')
        .send('email=ana@example.com');

      assert.equal(res.status, 400);
      assert.match(res.headers['content-type'], /application\/json/);
      assert.equal(await prisma.user.count(), 0);
    });
  });
});
