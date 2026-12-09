// API /key-requests: criação, listagem, busca e transições de status.
const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

let ana;
let bia;
let game;
let otherGame;

const pending = (data = {}) =>
  prisma.keyRequest.create({ data: { userId: ana.id, gameId: game.id, quantity: 2, ...data } });

describe('/key-requests', () => {
  beforeEach(async () => {
    await resetDb();
    ana = await prisma.user.create({ data: { email: 'ana@example.com' } });
    bia = await prisma.user.create({ data: { email: 'bia@example.com' } });
    game = await prisma.game.create({
      data: { title: 'Hollow Path', platform: 'PC', releaseDate: new Date('2024-01-01') },
    });
    otherGame = await prisma.game.create({
      data: { title: 'Outro', platform: 'Switch', releaseDate: new Date('2024-02-01') },
    });
  });
  after(() => prisma.$disconnect());

  describe('POST /key-requests', () => {
    test('cria um pedido PENDING e responde 201', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 3, message: '  Review no canal  ' });

      assert.equal(res.status, 201);
      assert.equal(res.body.status, 'PENDING');
      assert.equal(res.body.quantity, 3);
      assert.equal(res.body.message, 'Review no canal');
      assert.equal(res.body.reviewedAt, null);
      assert.equal(await prisma.keyRequest.count(), 1);
    });

    test('aceita pedido sem message', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 1 });

      assert.equal(res.status, 201);
      assert.equal(res.body.message, null);
    });

    test('responde 400 listando todos os campos inválidos', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: '1', gameId: 0, quantity: 11, message: 42 });

      assert.equal(res.status, 400);
      assert.equal(res.body.details.length, 4);
    });

    for (const quantity of [0, 11, 1.5, '3']) {
      test(`responde 400 para quantity=${JSON.stringify(quantity)}`, async () => {
        const res = await request(app)
          .post('/key-requests')
          .send({ userId: ana.id, gameId: game.id, quantity });

        assert.equal(res.status, 400);
      });
    }

    test('responde 400 para userId acima do limite do banco', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: 3000000000, gameId: game.id, quantity: 1 });

      assert.equal(res.status, 400);
    });

    test('responde 400 para message com mais de 1000 caracteres', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 1, message: 'a'.repeat(1001) });

      assert.equal(res.status, 400);
    });

    test('guarda message só com espaços como null', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 1, message: '   ' });

      assert.equal(res.status, 201);
      assert.equal(res.body.message, null);
    });

    test('responde 400 quando o corpo não é JSON', async () => {
      const res = await request(app).post('/key-requests').send('texto');

      assert.equal(res.status, 400);
    });

    test('responde 422 quando o usuário ou o jogo não existem', async () => {
      const res = await request(app)
        .post('/key-requests')
        .send({ userId: 9999, gameId: 8888, quantity: 1 });

      assert.equal(res.status, 422);
      assert.equal(res.body.details.length, 2);
      assert.equal(await prisma.keyRequest.count(), 0);
    });

    test('responde 409 quando já existe pedido pendente para o mesmo jogo', async () => {
      await pending();

      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 1 });

      assert.equal(res.status, 409);
      assert.match(res.body.message, /pendente/);
      assert.doesNotMatch(res.body.message, /\d/, 'a mensagem não expõe o id do pedido existente');
    });
  });

  describe('GET /key-requests', () => {
    test('lista paginada por id crescente', async () => {
      await pending();
      await pending({ gameId: otherGame.id });

      const res = await request(app).get('/key-requests?limit=1&page=2');

      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].gameId, otherGame.id);
      assert.deepEqual(res.body.meta, { page: 2, limit: 1, total: 2, totalPages: 2 });
    });

    test('filtra por status, userId e gameId', async () => {
      await pending();
      await pending({ gameId: otherGame.id, status: 'APPROVED', reviewedAt: new Date() });
      await pending({ userId: bia.id });

      const byStatus = await request(app).get('/key-requests?status=APPROVED');
      const byUser = await request(app).get(`/key-requests?userId=${bia.id}`);
      const byGame = await request(app).get(`/key-requests?gameId=${game.id}&userId=${ana.id}`);

      assert.equal(byStatus.body.meta.total, 1);
      assert.equal(byStatus.body.data[0].status, 'APPROVED');
      assert.equal(byUser.body.meta.total, 1);
      assert.equal(byUser.body.data[0].userId, bia.id);
      assert.equal(byGame.body.meta.total, 1);
    });

    test('responde 400 para filtros inválidos', async () => {
      const res = await request(app).get('/key-requests?status=DONE&userId=abc&gameId=3000000000');

      assert.equal(res.status, 400);
      assert.equal(res.body.details.length, 3);
    });
  });

  describe('GET /key-requests/:id', () => {
    test('retorna o pedido', async () => {
      const created = await pending();

      const res = await request(app).get(`/key-requests/${created.id}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.id, created.id);
    });

    test('responde 404 quando não existe', async () => {
      const res = await request(app).get('/key-requests/9999');

      assert.equal(res.status, 404);
    });

    test('responde 400 para id inválido', async () => {
      const res = await request(app).get('/key-requests/abc');

      assert.equal(res.status, 400);
    });
  });

  describe('transições de status', () => {
    test('approve: PENDING → APPROVED com reviewedAt e reviewNote opcional', async () => {
      const created = await pending();

      const res = await request(app)
        .post(`/key-requests/${created.id}/approve`)
        .send({ reviewNote: 'Aprovado para review' });

      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'APPROVED');
      assert.equal(res.body.reviewNote, 'Aprovado para review');
      assert.ok(res.body.reviewedAt);
    });

    test('approve sem corpo também funciona', async () => {
      const created = await pending();

      const res = await request(app).post(`/key-requests/${created.id}/approve`);

      assert.equal(res.status, 200);
      assert.equal(res.body.reviewNote, null);
    });

    test('reject exige reviewNote', async () => {
      const created = await pending();

      const res = await request(app).post(`/key-requests/${created.id}/reject`).send({});

      assert.equal(res.status, 400);
      assert.equal((await prisma.keyRequest.findUnique({ where: { id: created.id } })).status, 'PENDING');
    });

    for (const reviewNote of ['   ', 'a'.repeat(1001)]) {
      test(`reject recusa reviewNote inválido (${reviewNote.length} caracteres)`, async () => {
        const created = await pending();

        const res = await request(app).post(`/key-requests/${created.id}/reject`).send({ reviewNote });

        assert.equal(res.status, 400);
      });
    }

    test('approve recusa reviewNote que não é texto', async () => {
      const created = await pending();

      const res = await request(app).post(`/key-requests/${created.id}/approve`).send({ reviewNote: 5 });

      assert.equal(res.status, 400);
    });

    test('reject: PENDING → REJECTED com reviewNote', async () => {
      const created = await pending();

      const res = await request(app)
        .post(`/key-requests/${created.id}/reject`)
        .send({ reviewNote: 'Fora do perfil da campanha' });

      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'REJECTED');
      assert.equal(res.body.reviewNote, 'Fora do perfil da campanha');
    });

    test('cancel: PENDING → CANCELLED', async () => {
      const created = await pending();

      const res = await request(app).post(`/key-requests/${created.id}/cancel`);

      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'CANCELLED');
      assert.ok(res.body.reviewedAt);
    });

    test('responde 409 ao tentar mudar um pedido já decidido', async () => {
      const created = await pending();
      await request(app).post(`/key-requests/${created.id}/approve`);

      const res = await request(app).post(`/key-requests/${created.id}/cancel`);

      assert.equal(res.status, 409);
      assert.match(res.body.message, /APPROVED/);
    });

    test('responde 404 para pedido inexistente', async () => {
      const res = await request(app).post('/key-requests/9999/approve');

      assert.equal(res.status, 404);
    });

    test('decisões simultâneas: só uma vence, a outra recebe 409', async () => {
      const created = await pending();

      const [a, b] = await Promise.all([
        request(app).post(`/key-requests/${created.id}/approve`),
        request(app).post(`/key-requests/${created.id}/reject`).send({ reviewNote: 'não' }),
      ]);

      assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    });

    test('depois de decidido, um novo pedido pendente pode ser criado', async () => {
      const created = await pending();
      await request(app).post(`/key-requests/${created.id}/cancel`);

      const res = await request(app)
        .post('/key-requests')
        .send({ userId: ana.id, gameId: game.id, quantity: 1 });

      assert.equal(res.status, 201);
    });
  });
});
