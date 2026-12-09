// tests/helpers/db.js
// Utilitários de banco para os testes de integração.
const prisma = require('../../lib/prisma');

// Trava de segurança: os testes apagam as tabelas, então só rodam
// contra um banco cujo nome termine em "_test".
function assertTestDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL não definida. Crie o .env.test (veja .env.test.example).');
  }
  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `Recusando rodar os testes no banco "${dbName}": o nome do banco de teste precisa terminar em "_test".`
    );
  }
}

assertTestDatabase();

// Limpa todas as tabelas e reinicia os ids autoincrementais.
async function resetDb() {
  assertTestDatabase();
  await prisma.$executeRaw`TRUNCATE TABLE "KeyRequest", "User", "Game" RESTART IDENTITY CASCADE`;
}

module.exports = { prisma, resetDb };
