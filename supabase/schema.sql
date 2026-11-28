-- ==============================================================================
-- Pretty Bakes & Cafe - Supabase Bills Database Schema & Permissions
-- Run this script in your Supabase Dashboard: SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Create bills table
CREATE TABLE IF NOT EXISTS public.bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  customer_name TEXT DEFAULT '',
  order_type TEXT DEFAULT 'Dine In',
  table_no TEXT DEFAULT '1',
  payment_mode TEXT DEFAULT 'Cash',
  cashier TEXT DEFAULT 'biller',
  paper_width TEXT DEFAULT '80mm',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_qty NUMERIC NOT NULL DEFAULT 0,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'saved', -- 'saved' (pending print) | 'printed'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  printed_at TIMESTAMPTZ
);

-- 2. Create indices for instant search and filtering
CREATE INDEX IF NOT EXISTS idx_bills_bill_no ON public.bills(bill_no);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON public.bills(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills(status);
CREATE INDEX IF NOT EXISTS idx_bills_customer ON public.bills(customer_name);

-- 3. GRANT Table and Schema privileges to anon, authenticated, and service_role
-- (CRITICAL: Fixes PostgreSQL 42501 "permission denied for table bills")
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.bills TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 4. Enable Row Level Security (RLS) and add policy
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon all operations" ON public.bills;
CREATE POLICY "Allow anon all operations" ON public.bills
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 5. Enable real-time updates for live syncing across multiple devices
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'bills'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bills;
  END IF;
END $$;
