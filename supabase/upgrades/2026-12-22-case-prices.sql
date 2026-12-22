-- Case prices upgrade for projects that already ran schema.sql.
-- Run once in the Supabase SQL editor. (Fresh installs get this from schema.sql.)

-- Wholesale price lists (e.g. BWA Freeport) sell by the case. The entry's
-- price stays the per-item price so stores compare fairly; these two columns
-- keep the case it came from. Both are null for normal flyer and manual prices.
alter table public.price_entries
  add column case_qty int check (case_qty > 0),
  add column case_price numeric(10,2) check (case_price > 0);
