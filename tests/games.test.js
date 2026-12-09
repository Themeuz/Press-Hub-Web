const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

const validGame = { title: 'Hollow Path', platform: 'PC', releaseDate: '2024-01-01' };

describe('/games', () => {
  beforeEach(resetDb);
  after(() => prisma.$disconnect());

  describe('GET /games', () => {
    test('retorna [] quando não há jogos', async () => {
      const res = await request(app).get('/games');

      assert.equal(res.status, 200);
      assert.deepEqual(res.body, {
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });

    test('retorna os jogos cadastrados', async () => {
      await prisma.game.createMany({
        data: [
          { title: 'Jogo A', platform: 'PC', releaseDate: new Date('2023-05-10') },
          { title: 'Jogo B', platform: 'Switch', releaseDate: new Date('2024-02-20') },
        ],
      });

      const res = await request(app).get('/games');

      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 2);
      const titles = res.body.data.map((g) => g.title).sort();
      assert.deepEqual(titles, ['Jogo A', 'Jogo B']);
    });

    test('pagina por id crescente com page e limit', async () => {
      await prisma.game.createMany({
        data: ['A', 'B', 'C'].map((x) => ({ ...validGame, title: `Jogo ${x}`, releaseDate: new Date('2024-01-01') })),
      });

      const res = await request(app).get('/games?page=2&limit=2');

      assert.equal(res.status, 200);
      assert.deepEqual(res.body.data.map((g) => g.title), ['Jogo C']);
      assert.deepEqual(res.body.meta, { page: 2, limit: 2, total: 3, totalPages: 2 });
    });

    test('responde 400 para page inválida', async () => {
      const res = await request(app).get('/games?page=0');

      assert.equal(res.status, 400);
      assert.ok(Array.isArray(res.body.details));
    });
  });

  describe('POST /games', () => {
    test('cria um jogo e responde 201', async () => {
      const res = await request(app).post('/games').send(validGame);

      assert.equal(res.status, 201);
      assert.equal(typeof res.body.id, 'number');
      assert.equal(res.body.title, validGame.title);
      assert.equal(res.body.platform, validGame.platform);
      assert.equal(res.body.releaseDate, '2024-01-01T00:00:00.000Z');

      const saved = await prisma.game.findUnique({ where: { id: res.body.id } });
      assert.ok(saved);
      assert.equal(saved.title, validGame.title);
    });

    test('responde 400 quando falta releaseDate', async () => {
      const { releaseDate, ...semData } = validGame;

      const res = await request(app).post('/games').send(semData);

      assert.equal(res.status, 400);
      assert.equal(await prisma.game.count(), 0);
    });

    test('responde 400 para releaseDate inválida', async () => {
      const res = await request(app)
        .post('/games')
        .send({ ...validGame, releaseDate: 'não-é-data' });

      assert.equal(res.status, 400);
      assert.equal(await prisma.game.count(), 0);
    });

    test('responde 400 quando falta o title', async () => {
      const { title, ...semTitulo } = validGame;

      const res = await request(app).post('/games').send(semTitulo);

      assert.equal(res.status, 400);
      assert.equal(await prisma.game.count(), 0);
    });

    test('responde 400 quando falta o platform', async () => {
      const { platform, ...semPlataforma } = validGame;

      const res = await request(app).post('/games').send(semPlataforma);

      assert.equal(res.status, 400);
      assert.equal(await prisma.game.count(), 0);
    });

    test('responde 400 quando o title é só espaços', async () => {
      const res = await request(app).post('/games').send({ ...validGame, title: '   ' });

      assert.equal(res.status, 400);
      assert.equal(await prisma.game.count(), 0);
    });

    test('lista todos os campos inválidos de uma vez', async () => {
      const res = await request(app).post('/games').send({});

      assert.equal(res.status, 400);
      assert.equal(res.body.details.length, 3);
    });

    test('responde 400 em JSON quando o corpo não é JSON', async () => {
      const res = await request(app)
        .post('/games')
        .set('Content-Type', 'text/plain')
        .send('title=Jogo');

      assert.equal(res.status, 400);
      assert.match(res.headers['content-type'], /application\/json/);
      assert.equal(await prisma.game.count(), 0);
    });
  });
});
