# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install dependencies: `npm install`
- Generate the Prisma client: `npx prisma generate`
- Apply migrations to the database: `npx prisma migrate deploy` (or `npx prisma migrate dev` while developing new schema changes)
- Run the server: `node server.js` (listens on port 3000, hardcoded)
- Smoke test: `curl http://localhost:3000/games` (or `/users`) should return a JSON array from the database (`[]` when empty)
- Tests: `npm test`. Integration tests with `node:test` + `supertest` against a real Postgres. Needs `.env.test` (copy `.env.test.example`) whose `DATABASE_URL` points at a database whose name ends in `_test`. `pretest` runs `prisma migrate deploy` on that database first. Tests TRUNCATE all tables before each test, and `tests/helpers/db.js` refuses to run against any other database. Run a single file with `node --env-file=.env.test --test tests/users.test.js`. Files run serially (`--test-concurrency=1`) because they share the test database. There is no lint script.

Requires a `.env` file in the repo root with `DATABASE_URL` pointing to a PostgreSQL database. `.env` is git-ignored and is not committed.

## Architecture

This is a small Express 5 + Prisma + PostgreSQL REST API (the back-end of the "Press Hub" platform, per README.md).

- `app.js` builds the Express app: `cors()`, `express.json()`, `routes/users.js` at `/users` and `routes/games.js` at `/games`. It does not listen and does not load `.env`. Tests import it directly.
- `server.js` is the runtime entry point. It loads `.env` via `dotenv`, requires `app.js`, and listens on 3000. On `SIGINT` it disconnects Prisma.
- `routes/users.js` and `routes/games.js` are Express routers with `GET /` and `POST /` only. There is no input validation. Bad input surfaces as a 400 with Prisma's error message.
- `lib/prisma.js` exports the single shared `PrismaClient`. Always import it from there. Do not create `new PrismaClient()` elsewhere.
- `prisma/schema.prisma` is the data model: `User` (unique `email`, optional `name`) and `Game` (`title`, `platform`, `releaseDate`). The datasource URL comes from `env("DATABASE_URL")`. `prisma/migrations/` holds the SQL that creates both tables. Schema changes need a new migration.
- `Documentação Sistema` (no extension, Portuguese) describes an older ESM version of `server.js` with `import` syntax and `/users/:id`, `PUT`, and `DELETE` routes that do not exist in the current code. Do not treat it as the spec for the current code.
- README.md's checklist marks full user and game CRUD and a `/hashtag` scraper as done. The code has only GET and POST for users and games, and there is no `/hashtag` route. REQUISITOS.md.txt is the product requirements (in English) and covers features not yet built.
