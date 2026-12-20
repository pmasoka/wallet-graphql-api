# Wallet GraphQL API

A wallet backend built with NestJS, GraphQL, Prisma, PostgreSQL and Docker.

## Architecture

- **Wallet Gateway:** GraphQL API and request coordination.
- **Wallet Ledger Service:** users, accounts, transactions and balances.
- **Wallet Stats Service:** monthly income and expense calculations.
- **PostgreSQL:** persistent data storage.
- **Nginx:** load balancing between two gateway replicas.

## Getting started

Requirements: Docker Engine and Docker Compose.

Start the application:

```bash
make up
```

GraphQL endpoint: `http://localhost:3000/graphql`

Check services:

```bash
docker compose ps
```

Stop containers:

```bash
make down
```

The database volume is retained by `make down`. To remove the database and its data, use `docker compose down -v`.

## GraphQL query

```graphql
{
  user(name: "Alice") {
    id
    name
    accounts {
      id
      currency
      balance
      available
    }
    monthlyStats {
      month
      currency
      income
      expense
      count
    }
  }
}
```

## Example responses

### Alice

```json
{
  "data": {
    "user": {
      "id": 1,
      "name": "Alice",
      "accounts": [
        {
          "id": 101,
          "currency": "USD",
          "balance": 5723.68,
          "available": 5423.68
        },
        {
          "id": 102,
          "currency": "USD",
          "balance": 501.23,
          "available": 301.23
        },
        {
          "id": 103,
          "currency": "EUR",
          "balance": 972.62,
          "available": 972.62
        },
        {
          "id": 104,
          "currency": "GBP",
          "balance": 0,
          "available": 0
        }
      ],
      "monthlyStats": [
        {
          "month": "2025-12",
          "currency": "USD",
          "income": 2500.1,
          "expense": 0,
          "count": 1
        },
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 2550.4,
          "expense": 265.66,
          "count": 7
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": 1012,
          "expense": 59.97,
          "count": 4
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 226.77,
          "expense": 1212.33,
          "count": 10
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": 20.69,
          "expense": 0.1,
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 2500.1,
          "expense": 64.5,
          "count": 2
        },
        {
          "month": "2026-12",
          "currency": "USD",
          "income": 0,
          "expense": 9.97,
          "count": 1
        }
      ]
    }
  }
}
```

### Bob

```json
{
  "data": {
    "user": {
      "id": 2,
      "name": "Bob",
      "accounts": [
        {
          "id": 201,
          "currency": "USD",
          "balance": 620.57,
          "available": 560.57
        },
        {
          "id": 202,
          "currency": "EUR",
          "balance": 309.4,
          "available": 309.4
        },
        {
          "id": 203,
          "currency": "EUR",
          "balance": 150,
          "available": 116.67
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 1800,
          "expense": 250,
          "count": 2
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": 460,
          "expense": 0,
          "count": 1
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 125,
          "expense": 575.25,
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": 0.1,
          "expense": 0.7,
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 10,
          "expense": 489.18,
          "count": 6
        },
        {
          "month": "2026-04",
          "currency": "USD",
          "income": 400,
          "expense": 400,
          "count": 2
        }
      ]
    }
  }
}
```

### Charlie

```json
{
  "data": {
    "user": {
      "id": 3,
      "name": "Charlie",
      "accounts": [
        {
          "id": 301,
          "currency": "USD",
          "balance": 1047.23,
          "available": 1047.23
        },
        {
          "id": 302,
          "currency": "GBP",
          "balance": 0,
          "available": 0
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 1250,
          "expense": 77.77,
          "count": 3
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 0,
          "expense": 245,
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 120,
          "expense": 0,
          "count": 1
        }
      ]
    }
  }
}
```
