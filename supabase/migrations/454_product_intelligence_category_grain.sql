-- supabase/migrations/454_product_intelligence_category_grain.sql
--
-- src/lib/intelligence/marketplace-intelligence.ts queried a table,
-- `sales_transactions`, that has never existed in this schema -- only
-- `fact_sales_transactions` does (005_impact_warehouse.sql), so every real
-- call fell into the catch block and returned an honest empty result, but
-- never the real computation this session already fixed elsewhere in the
-- same file (real pattern/trend/elasticity math). Pointing it at the real
-- table surfaces a second problem: fact_sales_transactions has no
-- `product_id`, no `quantity`, no `price` -- it's a business-level sales
-- fact at (business_id, transaction_date, amount, product_category), not a
-- per-product, per-unit ledger. There is no product catalog anywhere in
-- this codebase with real UUIDs for marketplace-intelligence.ts's
-- `product_id` to reference.
--
-- Rather than build a product catalog that doesn't exist to feed a UUID
-- column that was never reachable (this table has zero real rows -- every
-- prior write attempt failed upstream), this re-grains product_intelligence
-- from (business_id, product_id) to (business_id, product_category),
-- matching what fact_sales_transactions actually records.
ALTER TABLE product_intelligence RENAME COLUMN product_id TO product_category;
ALTER TABLE product_intelligence ALTER COLUMN product_category TYPE TEXT;
ALTER TABLE product_intelligence DROP COLUMN IF EXISTS product_name;
