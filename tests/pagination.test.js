// Testes unitários de parsePagination (lib/pagination.js): não usam o banco.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { parsePagination, MAX_LIMIT } = require('../lib/pagination');

describe('parsePagination', () => {
  test('usa page=1 e limit=20 por padrão', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0 });
  });

  test('calcula o skip a partir de page e limit', () => {
    assert.deepEqual(parsePagination({ page: '3', limit: '10' }), { page: 3, limit: 10, skip: 20 });
  });

  test(`aceita limit igual ao máximo (${MAX_LIMIT})`, () => {
    assert.equal(parsePagination({ limit: String(MAX_LIMIT) }).limit, MAX_LIMIT);
  });

  test(`recusa limit acima do máximo (${MAX_LIMIT})`, () => {
    assert.throws(
      () => parsePagination({ limit: String(MAX_LIMIT + 1) }),
      (err) => err.status === 400 && err.details.some((d) => d.includes(String(MAX_LIMIT)))
    );
  });

  test('recusa page grande demais para calcular o deslocamento', () => {
    assert.throws(
      () => parsePagination({ page: '9007199254740991', limit: '100' }),
      (err) => err.status === 400 && err.details[0].includes('page')
    );
  });

  for (const value of ['0', '-1', '1.5', 'abc', '', ['1', '2']]) {
    test(`recusa page=${JSON.stringify(value)} e limit=${JSON.stringify(value)}`, () => {
      assert.throws(
        () => parsePagination({ page: value, limit: value }),
        (err) => err.status === 400 && err.details.length === 2
      );
    });
  }
});
