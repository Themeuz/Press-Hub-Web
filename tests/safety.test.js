// Garante que a trava de tests/helpers/db.js continua impedindo os testes de
// rodar contra um banco que não seja de teste. Cada caso roda em um processo
// separado com uma DATABASE_URL falsa: a trava dispara ao carregar o helper,
// antes de qualquer conexão com o banco.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const helperPath = path.join(__dirname, 'helpers', 'db.js');

function loadHelperWith(databaseUrl) {
  const env = { ...process.env };
  if (databaseUrl === undefined) {
    delete env.DATABASE_URL;
  } else {
    env.DATABASE_URL = databaseUrl;
  }
  return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(helperPath)})`], {
    env,
    encoding: 'utf8',
  });
}

describe('trava do banco de teste', () => {
  test('recusa um banco cujo nome não termina em _test', () => {
    const result = loadHelperWith('postgresql://u:p@localhost:5432/presshub?schema=public');

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Recusando rodar os testes no banco "presshub"/);
  });

  test('não se engana com _test fora do nome do banco', () => {
    const result = loadHelperWith('postgresql://u:p@localhost:5432/presshub?schema=public_test');

    assert.notEqual(result.status, 0);
  });

  // Sem DATABASE_URL, o @prisma/client carrega o .env do projeto ao ser
  // importado. Se ele existir, a trava recebe a URL do banco de
  // desenvolvimento e recusa por esse motivo; se não existir, recusa por
  // falta da variável. Nos dois casos o importante é recusar.
  test('recusa quando DATABASE_URL não está definida', () => {
    const result = loadHelperWith(undefined);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /DATABASE_URL não definida|Recusando rodar os testes/);
  });

  test('aceita um banco cujo nome termina em _test', () => {
    const result = loadHelperWith('postgresql://u:p@localhost:5432/qualquer_test?schema=public');

    assert.equal(result.status, 0, result.stderr);
  });
});
