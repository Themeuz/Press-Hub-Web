// Testes unitários de lib/config.js: não usam o banco.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { parsePort, parseCorsOrigins } = require('../lib/config');

describe('parsePort', () => {
  test('usa 3000 quando PORT não está definida', () => {
    assert.equal(parsePort(undefined), 3000);
  });

  test('usa 3000 quando PORT está vazia', () => {
    assert.equal(parsePort(''), 3000);
  });

  for (const [value, expected] of [['8080', 8080], ['1', 1], ['65535', 65535]]) {
    test(`lê PORT="${value}" como ${expected}`, () => {
      assert.equal(parsePort(value), expected);
    });
  }

  for (const value of ['abc', '0', '65536', '3.5', '-1', '80abc', ' 80']) {
    test(`recusa PORT="${value}"`, () => {
      assert.throws(() => parsePort(value), /PORT/);
    });
  }
});

describe('parseCorsOrigins', () => {
  test('é vazio quando CORS_ORIGIN não está definida', () => {
    assert.deepEqual(parseCorsOrigins(undefined), []);
  });

  test('é vazio quando CORS_ORIGIN está vazia', () => {
    assert.deepEqual(parseCorsOrigins(''), []);
  });

  test('separa a lista por vírgula, removendo espaços e itens vazios', () => {
    const origins = parseCorsOrigins(' http://localhost:5173 , ,https://presshub.example.com,');

    assert.deepEqual(origins, ['http://localhost:5173', 'https://presshub.example.com']);
  });

  for (const value of ['localhost:5173', 'http://a.com/', 'http://a.com/app', '*', ' , ']) {
    test(`recusa CORS_ORIGIN="${value}"`, () => {
      assert.throws(() => parseCorsOrigins(value), /CORS_ORIGIN/);
    });
  }
});
