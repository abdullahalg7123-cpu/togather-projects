alter table public.transactions
  add column if not exists settles_transaction_id uuid;

create index if not exists transactions_settles_transaction_id_idx
  on public.transactions(settles_transaction_id)
  where settles_transaction_id is not null;
