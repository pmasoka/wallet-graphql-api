# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `amount` is `Float` / `DOUBLE PRECISION`. The application stores and returns amounts as numeric values. The README therefore displays amounts such as 100.5, rather than decimal values represented as strings. Floating-point types can introduce precision errors, so Decimal or integer cents would be safer for a real financial system.

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: `SERIAL` ids. PostgreSQL generates IDs automatically using a sequence. If seed records are inserted with manually specified IDs, the sequence may not automatically move forward.

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Chosen: Balance includes completed incoming credits minus completed outgoing debits. Available balance additionally subtracts active held outgoing transactions; failed transactions do not affect either balance.

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->

## Monthly stats

Chosen: UTC calendar months (`YYYY-MM`); completed external credits count as income, completed external debits as expenses, own-account transfers are excluded, refunds count as income when received, and currencies are reported separately without conversion.

## Mutations and concurrency

Chosen: Balance-changing operations use PostgreSQL transactions and row-level `FOR UPDATE` locks. Transfers lock both accounts in ascending ID order to reduce deadlocks. The database locks coordinate concurrent operations across replicas.

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: The gateway calls the ledger service once to load the user, accounts and transaction history. The ledger loads the aggregate with Prisma relations; the gateway then requests monthly statistics from the statistics service, which calculates them from the returned data without another database query.

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: The ledger service runs `prisma migrate deploy` before starting. Prisma migration locking protects migration application when multiple processes attempt it.

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->

## Dockerfile

Chosen: A single-stage `node:22-alpine` image installs Make and npm 11.21.3, installs dependencies, generates the Prisma client and builds all three applications. The image retains development dependencies because the build and runtime use the same stage.

<!-- OWNER: what ends up in the final image and why; its size and start
time -->

## Template conventions

Chosen: The project keeps the NestJS monorepo, CQRS, service boundaries, Prisma migrations and shared contracts. It uses PostgreSQL row locks rather than process-local locks for cross-replica financial consistency.

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->

## What I delegated

Chosen: _not decided yet_

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->
