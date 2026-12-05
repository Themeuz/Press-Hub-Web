// lib/prisma.js
// Instância única do PrismaClient, compartilhada por toda a aplicação.
// O cache de módulos do Node garante que este arquivo é executado uma só vez.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
