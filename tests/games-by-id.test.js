const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

describe('/games/:id', () => {
  let game;

  beforeEach(async () => {
    await resetDb();
    game = await prisma.game.create({
      data: { title: 'Hollow Path', platform: 'PC', releaseDate: new Date('2024-01-01') },
    });
  });
  after(() => prisma.$disconnect());

  describe('GET /games/:id', () => {
    test('retorna o jogo', async () => {
      const res = await request(app).get(`/games/${game.id}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.id, game.id);
      assert.equal(res.body.title, 'Hollow Path');
    });

    test('responde 404 quando o jogo não existe', async () => {
      const res = await request(app).get('/games/9999');

      assert.equal(res.status, 404);
    });

    test('responde 400 quando o id não é um inteiro positivo', async () => {
      const res = await request(app).get('/games/abc');

      assert.equal(res.status, 400);
    });
  });

  describe('PUT /games/:id', () => {
    test('atualiza o jogo', async () => {
      const res = await request(app)
        .put(`/games/${game.id}`)
        .send({ title: 'Hollow Path II', platform: 'Switch', releaseDate: '2025-06-30' });

      assert.equal(res.status, 200);
      assert.equal(res.body.title, 'Hollow Path II');
      assert.equal(res.body.platform, 'Switch');
      assert.equal(res.body.releaseDate, '2025-06-30T00:00:00.000Z');
    });

    test('responde 404 quando o jogo não existe', async () => {
      const res = await request(app)
        .put('/games/9999')
        .send({ title: 'X', platform: 'PC', releaseDate: '2024-01-01' });

      assert.equal(res.status, 404);
    });

    test('responde 400 para dados inválidos sem alterar o jogo', async () => {
      const res = await request(app).put(`/games/${game.id}`).send({ title: '' });

      assert.equal(res.status, 400);
      const saved = await prisma.game.findUnique({ where: { id: game.id } });
      assert.equal(saved.title, 'Hollow Path');
    });
  });

  describe('DELETE /games/:id', () => {
    test('remove o jogo e responde 204', async () => {
      const res = await request(app).delete(`/games/${game.id}`);

      assert.equal(res.status, 204);
      assert.equal(await prisma.game.count(), 0);
    });

    test('responde 404 quando o jogo não existe', async () => {
      const res = await request(app).delete('/games/9999');

      assert.equal(res.status, 404);
      assert.equal(await prisma.game.count(), 1);
    });
  });
});
