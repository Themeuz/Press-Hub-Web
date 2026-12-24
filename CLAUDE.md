# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install dependencies: `npm install`
- Generate the Prisma client: `npx prisma generate`
- Apply migrations to the database: `npx prisma migrate deploy` (or `npx prisma migrate dev` while developing new schema changes)
- Run the server: `node server.js` (listens on `PORT`, default 3000)
- Smoke test: `curl http://localhost:3000/games` (or `/users`) should return a JSON array from the database (`[]` when empty)
- Tests: `npm test`. Integration tests with `node:test` + `supertest` against a real Postgres. Needs `.env.test` (copy `.env.test.example`) whose `DATABASE_URL` points at a database whose name ends in `_test`. `pretest` runs `prisma migrate deploy` on that database first. Tests TRUNCATE all tables before each test, and `tests/helpers/db.js` refuses to run against any other database. Run a single file with `node --env-file=.env.test --test tests/users.test.js`. Files run serially (`--test-concurrency=1`) because they share the test database. There is no lint script.
- CI: `.github/workflows/ci.yml` (GitHub Actions) runs on push to `main` and on every PR. It starts a `postgres:18` service container with a `presshub_test` database, writes `.env.test` from the job's `DATABASE_URL` (the scripts need the file because of `--env-file`), then runs `npm ci`, `npx prisma generate` and `npm test`.

Requires a `.env` file in the repo root with `DATABASE_URL` pointing to a PostgreSQL database. `.env` is git-ignored and is not committed.

Dependencies: `package.json` has `overrides` that force `deepmerge-ts ^8.0.2` and `effect ^3.22.6` under `@prisma/config` (the Prisma CLI, dev-only), because Prisma 6 and even 7.10 pin vulnerable versions. Do not remove them while `npm audit` still flags those packages. Remove them when an upgraded Prisma ships fixed versions. Never run `npm audit fix --force` (it jumps majors).

## Architecture

This is a small Express 5 + Prisma + PostgreSQL REST API (the back-end of the "Press Hub" platform, per README.md).

- `lib/config.js` exports two pure parsers. `parsePort(value)` takes an integer 1-65535 and defaults to 3000; `server.js` uses it. `parseCorsOrigins(value)` takes comma-separated exact origins like `http://localhost:5173`; unset or empty means no browser origin is allowed; `app.js` uses it. Invalid values throw at startup. `.env.example` lists every variable.
- `app.js` builds the Express app: `cors({ origin: parseCorsOrigins(process.env.CORS_ORIGIN) })`, `express.json()`, `routes/users.js` at `/users`, `routes/games.js` at `/games` and `routes/key-requests.js` at `/key-requests`, then `notFound` and `errorHandler` from `lib/error-handler.js` (must stay last). It does not listen and does not load `.env`. Tests import it directly.
- `server.js` is the runtime entry point. It loads `.env` via `dotenv`, requires `app.js`, and listens on 3000. On `SIGINT` it disconnects Prisma.
- `routes/users.js` and `routes/games.js` are Express routers with full CRUD: `GET /`, `GET /:id`, `POST /`, `PUT /:id` and `DELETE /:id` (204). Each validates its body in a `parse*Input()` function before calling Prisma, and `:id` goes through `parseId()`, which returns 400 unless the id is an integer from 1 to 2147483647. That upper bound is the Postgres `Int` maximum; larger ids used to reach Prisma and turn into a 500. Use `isValidId()` from `lib/validation.js` for ids in bodies and query strings. `PUT` replaces the whole resource with the same validation as `POST`, so an omitted optional field (`User.name`) becomes `null`. `GET /` is paginated through `lib/pagination.js`: `parsePagination(req.query)` validates `?page` (default 1) and `?limit` (default 20, max 100; invalid → 400), and `paginate(prisma, model, pagination, where = {})` runs `findMany` (ordered by `id`) and `count` (both filtered by `where`) in one `$transaction`, returning `{ data, meta: { page, limit, total, totalPages } }`. `GET /:id` throws a 404 itself; `PUT` and `DELETE` on a missing id rely on Prisma's `P2025` → 404.
- `routes/key-requests.js` follows the same pattern for `KeyRequest`:
  - `POST /` returns 422 if `userId` or `gameId` doesn't exist, and 409 if a `PENDING` request already exists for that user and game.
  - `GET /` is paginated and filters by `status`, `userId` and `gameId` through `paginate(..., where)`.
  - `GET /:id` returns 404 if the request doesn't exist.
  - `POST /:id/approve`, `/reject` (`reviewNote` required) and `/cancel` go through `decide()`. It runs a conditional `updateMany({ where: { id, status: 'PENDING' } })` so that only one of two simultaneous decisions wins; the other gets 409, and a missing id gets 404.
  - `message` and `reviewNote` are capped at 1000 characters.
  - There is no PUT or DELETE.
- Error handling: route handlers do not use `try/catch`. Express 5 forwards rejected promises to `errorHandler`. To return a client error, `throw new HttpError(status, message, details)` (`lib/http-error.js`). `lib/validation.js` has `assertValid(errors)`, which throws a 400 with `details` listing every problem. `errorHandler` maps malformed JSON to 400, Prisma `P2002` (unique violation) to 409 and `P2025` (record not found) to 404, and anything else to a generic 500 that is logged but never sent to the client.
- Error response shape is always JSON: `{ "message": string, "details"?: string[] }`. Unknown routes return 404 in the same shape. Never send `error.message` from Prisma to the client.
- `lib/prisma.js` exports the single shared `PrismaClient`. Always import it from there. Do not create `new PrismaClient()` elsewhere.
- `prisma/schema.prisma` is the data model: `User` (unique `email`, optional `name`), `Game` (`title`, `platform`, `releaseDate`) and `KeyRequest` (a partner's request for `quantity` promotional keys of a game; `status` is `PENDING`, `APPROVED`, `REJECTED` or `CANCELLED`). The datasource URL comes from `env("DATABASE_URL")`. Schema changes need a new migration. Never edit a migration that is already on `main`.
- `errorHandler` also maps Prisma `P2003` (foreign key violation) to 409. That is what happens when you delete a `User` or `Game` that still has key requests.
- `KeyRequest` relations use `onDelete: NoAction`, not `Restrict`. Postgres `RESTRICT` raises SQLSTATE 23001, which Prisma does not map to `P2003`, so the delete would surface as a 500.
- Hand-written SQL in the `*_key_requests` migration covers rules Prisma cannot express in the schema:
  - `CHECK` that `quantity` is between 1 and 10;
  - `CHECK` that `reviewedAt` is set if and only if `status <> 'PENDING'`;
  - the partial unique index `key_request_one_pending_per_user_game`.

  Because of these, `migrate dev` reports drift and may generate `DROP`s for them. Create migrations with `--create-only` and review the SQL before applying.
- Prisma refuses `migrate reset` when Claude Code runs it. The user must run it.
- `Documentação Sistema` (no extension, Portuguese) describes an older ESM version of `server.js` with `import` syntax. Do not treat it as the spec for the current code.
- README.md's checklist used to mark a `/hashtag` scraper as done. There is no `/hashtag` route in the code. REQUISITOS.md.txt is the product requirements (in English) and covers features not yet built.
