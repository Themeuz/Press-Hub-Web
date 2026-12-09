// Regras de banco do modelo KeyRequest (CHECKs e índice único parcial da migration)
// e o mapeamento de chave estrangeira violada (P2003) para 409 nos DELETEs.
const { describe, test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, resetDb } = require('./helpers/db');
const app = require('../app');

let user;
let game;

function newRequest(data = {}) {
  return prisma.keyRequest.create({
    data: { userId: user.id, gameId: game.id, quantity: 2, ...data },
  });
}

describe('KeyRequest (banco)', () => {
  beforeEach(async () => {
    await resetDb();
    user = await prisma.user.create({ data: { email: 'ana@example.com' } });
    game = await prisma.game.create({
      data: { title: 'Hollow Path', platform: 'PC', releaseDate: new Date('2024-01-01') },
    });
  });
  after(() => prisma.$disconnect());

  test('cria um pedido PENDING sem revisão', async () => {
    const created = await newRequest({ message: 'Review no canal' });

    assert.equal(created.status, 'PENDING');
    assert.equal(created.reviewedAt, null);
    assert.equal(created.reviewedById, null);
  });

  for (const quantity of [0, 11]) {
    test(`recusa quantity=${quantity} (CHECK 1..10)`, async () => {
      await assert.rejects(newRequest({ quantity }), /KeyRequest_quantity_check/);
    });
  }

  test('recusa um segundo pedido PENDING do mesmo usuário para o mesmo jogo', async () => {
    await newRequest();

    await assert.rejects(newRequest(), { code: 'P2002' });
  });

  test('permite pedidos PENDING de outro usuário ou para outro jogo', async () => {
    await newRequest();
    const otherUser = await prisma.user.create({ data: { email: 'bia@example.com' } });
    const otherGame = await prisma.game.create({
      data: { title: 'Outro', platform: 'PC', releaseDate: new Date('2024-01-01') },
    });

    await newRequest({ userId: otherUser.id });
    await newRequest({ gameId: otherGame.id });
    assert.equal(await prisma.keyRequest.count({ where: { status: 'PENDING' } }), 3);
  });

  test('permite decidir um pedido PENDING preenchendo reviewedAt', async () => {
    const created = await newRequest();

    const updated = await prisma.keyRequest.update({
      where: { id: created.id },
      data: { status: 'APPROVED', reviewedAt: new Date(), reviewNote: 'ok' },
    });
    assert.equal(updated.status, 'APPROVED');
  });

  test('permite novo pedido quando o anterior já foi decidido', async () => {
    await newRequest({ status: 'CANCELLED', reviewedAt: new Date() });

    const second = await newRequest();
    assert.equal(second.status, 'PENDING');
  });

  test('recusa pedido decidido sem reviewedAt', async () => {
    await assert.rejects(newRequest({ status: 'APPROVED' }), /KeyRequest_reviewedAt_status_check/);
  });

  test('recusa pedido PENDING com reviewedAt', async () => {
    await assert.rejects(newRequest({ reviewedAt: new Date() }), /KeyRequest_reviewedAt_status_check/);
  });

  describe('DELETE de registros com pedidos vinculados', () => {
    beforeEach(() => newRequest());

    test('DELETE /users/:id responde 409 e não remove o usuário', async () => {
      const res = await request(app).delete(`/users/${user.id}`);

      assert.equal(res.status, 409);
      assert.ok(res.body.message);
      assert.equal(await prisma.user.count(), 1);
    });

    test('DELETE /games/:id responde 409 e não remove o jogo', async () => {
      const res = await request(app).delete(`/games/${game.id}`);

      assert.equal(res.status, 409);
      assert.ok(res.body.message);
      assert.equal(await prisma.game.count(), 1);
    });
  });
});
