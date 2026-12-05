# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install dependencies: `npm install`
- Generate the Prisma client: `npx prisma generate`
- Apply migrations to the database: `npx prisma migrate deploy` (or `npx prisma migrate dev` while developing new schema changes)
- Run the server: `node server.js` (listens on port 3000, hardcoded)
- Smoke test: `curl http://localhost:3000/games` should return the plain-text string "A ROTA GET /games FUNCIONOU!"
- Tests: none. `npm test` is the default placeholder and exits with an error. There is no lint script and no single-test command.

Requires a `.env` file in the repo root with `DATABASE_URL` pointing to a PostgreSQL database. `.env` is git-ignored and is not present in the repo.

## Architecture

This is a small Express 5 + Prisma + PostgreSQL REST API (the back-end of the "Press Hub" platform, per README.md).

The codebase is in a partially disabled state, so read the code before assuming a route works:

- `server.js` is the only entry point. It creates the Express app, its own `PrismaClient`, and starts listening. Almost all routes are inside a block comment. The only live route is a hardcoded test response for `GET /games`. It does not query the database. `express.json()` and `cors()` are also commented out.
- `routes/users.js` and `routes/games.js` are Express routers, each with its own `PrismaClient`. They export `router` with `GET /` and `POST /` only. They are not mounted in `server.js`. To enable them, `server.js` must call `app.use('/users', ...)` and `app.use('/games', ...)`, and enable `express.json()` before them. Note that the live `GET /games` in `server.js` would shadow the router's `GET /games` once mounted.
- `prisma/schema.prisma` is the data model: `User` (unique `email`, optional `name`) and `Game` (`title`, `platform`, `releaseDate`). The datasource URL comes from `env("DATABASE_URL")`. `prisma/migrations/` holds the SQL that creates both tables. Schema changes need a new migration.
- The Prisma client is instantiated in several places (`server.js` and each router). This is the current pattern, not a deliberate design. Sharing one client is the safer choice when the routes are wired up.
- `dotenv` is required in `server.js` but is not listed in `package.json`. It is present in `node_modules`, probably as a transitive dependency.
- `Documentação Sistema` (no extension, Portuguese) describes an older ESM version of `server.js` with `import` syntax and `/users/:id`, `PUT`, and `DELETE` routes that do not exist in the current code. Do not treat it as the spec for the current code.
- README.md's checklist marks full user and game CRUD and a `/hashtag` scraper as done. The code has only GET and POST for users and games, and there is no `/hashtag` route. REQUISITOS.md.txt is the product requirements (in English) and covers features not yet built.
