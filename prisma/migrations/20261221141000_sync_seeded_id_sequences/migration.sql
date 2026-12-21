-- Synchronize auto-increment sequences after inserting seeded records
-- with explicit IDs. This ensures future inserts receive unused IDs.

SELECT setval(
    pg_get_serial_sequence('public.users', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM public.users;

SELECT setval(
    pg_get_serial_sequence('public.accounts', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM public.accounts;

SELECT setval(
    pg_get_serial_sequence('public.transactions', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM public.transactions;
