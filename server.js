// Linha 1: Garante que as variáveis de ambiente (do .env) sejam carregadas
require('dotenv').config();

const app = require('./app');
const prisma = require('./lib/prisma');

// Define a porta (deve ser 3000 para o back-end)
const PORT = 3000;

// === LIGA O SERVIDOR ===
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
});

// Fecha a conexão do Prisma ao desligar o servidor
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit();
});
