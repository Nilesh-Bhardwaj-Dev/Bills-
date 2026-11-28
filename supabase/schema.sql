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
  cashier TEXT DEFAULT 'admin',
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
CREATE INDEX IF NOT EXISTS idx_bills_cashier ON public.bills(cashier);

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

-- 6. Create app_users table for multi-user management (Admin & Cashiers)
CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'biller', -- 'admin' | 'biller'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indices and privileges for app_users
CREATE INDEX IF NOT EXISTS idx_users_username ON public.app_users(username);
GRANT ALL ON TABLE public.app_users TO anon, authenticated, service_role;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon all operations on app_users" ON public.app_users;
CREATE POLICY "Allow anon all operations on app_users" ON public.app_users
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Seed initial admin and sample cashiers
INSERT INTO public.app_users (username, password, name, role)
VALUES
  ('admin', 'admin@4158', 'Admin', 'admin'),
  ('user1', 'user1@123', 'User 1', 'biller'),
  ('user2', 'user2@123', 'User 2', 'biller')
ON CONFLICT (username) DO NOTHING;
