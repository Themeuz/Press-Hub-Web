# Press Hub Web - API

[![CI](https://github.com/Themeuz/Press-Hub-Web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Themeuz/Press-Hub-Web/actions/workflows/ci.yml)

Press Hub é um projeto idealizado e concebido por Mariana 'Mari' Amaro, é uma plataforma dedicada a
centralizar e otimizar as parcerias da empresa com seus influenciadores digitais e imprensa.

E este Software tem o objetivo de gerenciar a logistica entre o negócio, os dados e a comunicação com
a empresa e os terceiros, com uma plataforma dedicada puramente a um banco de dados robusto.

**Front-End do projeto:** Click [AQUI](https://github.com/Themeuz/press-hub-frontend).

##  Sobre o Projeto

Falando um pouco mais sobre o Press Hub, ele é uma plataforma integrada e intuitiva projetada com um único objetivo,
permitir um gerenciamento ágil, barato e simples de campanhas, engajamento eficaz de parceiros e um acompanhamento 
detalhado de resultados. Esta API é o foco para ser a espinha dorsal que alimenta todas essas funcionalidades.
Originalmente pensada em automatizar o relacionamento entre funcionário x cliente, a proposta ofertada pela equipe de
desenvolvimento, acaba por trabalhar mais na plataforma a ponto de fazer deste Software uma ferramente 110% funcional para
toda a equipe de Marketing, capacitando os usuários de gerência (colaboradores) a terem acesso a dados que possibilitam 
storytelling interna, relatórios e documentos referentes a influenciadores, chaves, negócios, imprensa, e muito mais.

Estudada para ser simples e completa, com uma arquitetura baseada na lógica de grandes desenvolvimentos web, a interface
de usuário ficou capacitada para atender multiplos usuários, tais como clientes x colaboradores, dos mais experientes em 
tecnologia até os menos envolvidos, com todas as rotas voltadas a terem menos complexidade.

##  Tecnologias Utilizadas
Este projeto teve uma arvore de stack moderno e robusto, utilizando JavaScript:

- **Node.JS:** Como ambiente de execução para o JavaScript roterizar e gerir todo o motor do servidor.
- **Express:** Framework escolhido cuidadosamente para a construção da API RESTful, gerenciado rotas, requisições,
apropriado para CRUD e Software de alta tensidades.
- **PostgreSQL**  Banco de Dados escolhido foi o mais recomendado pelo mercado, algo robusto e confiável.
- **Prisma** ORM de última geração para a comunicação segura e intuitiva para com o Banco de Dados de maneira interna.
- **CORS** Middleware para habilitar compartilhamento de recursos entre o back-end e o front-end, dois repositórios.
- **node:test + Supertest** Testes de integração automatizados contra um banco PostgreSQL de teste.

## Checklist
Atualmente, a API possui as seguintes funcionalidades 100% implementadas:

- [x] **CRUD completo de Usuários** (/users): Sistema completo para criar, ler, atualizar e deletar usuários (parceiros).
- [x] **CRUD completo de Jogos** (/games): Sistema completo para criar, ler, atualizar e deletar jogos na plataforma.
- [x] **Validação e erros padronizados:** Entradas validadas e todas as respostas de erro em JSON.
- [x] **Testes automatizados:** `npm test` cobre todas as rotas.
- [ ] **Rastreador de Hashtag** (/hashtag): Utilizado para rastrear via web-scrapping temas com maior aproveitamento de público. (ainda não existe no código)
- [x] **Sistema de Solicitação de Chaves** (/key-requests): parceiros pedem chaves de jogos para análise e promoção; pedidos são aprovados, recusados ou cancelados.
- [ ] **Medidor de Hype:** indicador de títulos em alta. (ainda não existe no código)
- [ ] **Autenticação e perfis** (admin e parceiro): [#13](https://github.com/Themeuz/Press-Hub-Web/issues/13).

(Projeto pausado -- O foco está na parte UX/UI, ele está linkado [aqui](https://github.com/Themeuz/press-hub-frontend) maiores informações, durante o desenvolvimento.)

## Como rodar localmente

Pré-requisitos: Node.js 18+ e PostgreSQL.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env` e ajuste os valores:
   ```bash
   cp .env.example .env
   ```

   | Variável | Obrigatória | Descrição |
   |---|---|---|
   | `DATABASE_URL` | sim | Conexão com o PostgreSQL. |
   | `PORT` | não | Porta do servidor (padrão `3000`). |
   | `CORS_ORIGIN` | não | Origens liberadas no CORS, separadas por vírgula (ex.: `http://localhost:5173`). Sem ela, nenhuma origem de navegador é liberada. |
3. Gere o client do Prisma e crie as tabelas:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Suba o servidor (porta `PORT`, padrão 3000):
   ```bash
   node server.js
   ```

## Endpoints

| Método | Rota | Descrição | Sucesso |
|---|---|---|---|
| GET | `/users` | Lista os usuários (paginada) | 200 |
| GET | `/users/:id` | Busca um usuário | 200 |
| POST | `/users` | Cria um usuário (`email` obrigatório, `name` opcional) | 201 |
| PUT | `/users/:id` | Substitui os dados de um usuário | 200 |
| DELETE | `/users/:id` | Remove um usuário | 204 |
| GET | `/games` | Lista os jogos (paginada) | 200 |
| GET | `/games/:id` | Busca um jogo | 200 |
| POST | `/games` | Cria um jogo (`title`, `platform` e `releaseDate` obrigatórios) | 201 |
| PUT | `/games/:id` | Substitui os dados de um jogo | 200 |
| DELETE | `/games/:id` | Remove um jogo | 204 |
| GET | `/key-requests` | Lista os pedidos de chaves (paginada; filtros `?status`, `?userId`, `?gameId`) | 200 |
| GET | `/key-requests/:id` | Busca um pedido | 200 |
| POST | `/key-requests` | Cria um pedido `PENDING` (`userId`, `gameId`, `quantity` de 1 a 10, `message` opcional) | 201 |
| POST | `/key-requests/:id/approve` | Aprova um pedido pendente (`reviewNote` opcional) | 200 |
| POST | `/key-requests/:id/reject` | Recusa um pedido pendente (`reviewNote` obrigatório) | 200 |
| POST | `/key-requests/:id/cancel` | Cancela um pedido pendente | 200 |

Um pedido só sai de `PENDING` uma vez: aprovar, recusar ou cancelar um pedido já decidido responde 409. Cada usuário pode ter no máximo um pedido pendente por jogo. Ainda não há autenticação ([#13](https://github.com/Themeuz/Press-Hub-Web/issues/13)), então qualquer cliente pode decidir um pedido.

Exemplo:
```bash
curl -X POST http://localhost:3000/games \
  -H "Content-Type: application/json" \
  -d '{"title": "Hollow Path", "platform": "PC", "releaseDate": "2024-01-01"}'
```

### Paginação

`GET /users` e `GET /games` aceitam `?page` (padrão `1`) e `?limit` (padrão `20`, máximo `100`), ordenados por `id`. Valores que não sejam inteiros positivos, ou `limit` acima de 100, retornam 400.

```bash
curl "http://localhost:3000/games?page=2&limit=10"
```
```json
{
  "data": [{ "id": 11, "title": "...", "platform": "PC", "releaseDate": "2024-01-01T00:00:00.000Z" }],
  "meta": { "page": 2, "limit": 10, "total": 11, "totalPages": 2 }
}
```

### Erros

Toda resposta de erro é JSON no formato `{ "message": "...", "details": ["..."] }` (`details` só aparece quando há uma lista de problemas).

| Status | Quando |
|---|---|
| 400 | Dados inválidos, JSON malformado ou `id` que não é um inteiro positivo |
| 404 | Registro ou rota inexistente |
| 409 | E-mail já cadastrado, pedido pendente duplicado, pedido já decidido, ou remoção de usuário/jogo que tem pedidos |
| 422 | `userId` ou `gameId` de um pedido não existem |
| 500 | Erro inesperado (detalhes ficam só no log do servidor) |

## Testes

Os testes rodam contra um banco separado, cujo nome **precisa** terminar em `_test`, porque as tabelas são apagadas antes de cada teste.

1. Crie o banco de teste (uma vez):
   ```bash
   createdb presshub_test
   ```
2. Copie `.env.test.example` para `.env.test` e ajuste usuário e senha.
3. Rode:
   ```bash
   npm test
   ```
   O `npm test` aplica as migrations no banco de teste antes de rodar.
