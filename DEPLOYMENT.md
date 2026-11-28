# Pretty Bakes & Cafe - Deployment & Database Setup Guide

This guide explains how to initialize your Supabase cloud database and take the app live on Vercel with a single click.

---

## Step 1: Create Database Tables in Supabase (10 Seconds)

1. Open your [Supabase Dashboard](https://supabase.com/dashboard/project/wyvrgthivbtekurvrtpc).
2. In the left navigation sidebar, click on **SQL Editor** (icon: `>_`).
3. Click **New query** (or the **+** button).
4. Open [`supabase/schema.sql`](file:///C:/Bills/supabase/schema.sql) in this project, copy all its contents, and paste into the Supabase SQL Editor.
5. Click the green **Run** button (or press `Ctrl + Enter`).

> [!NOTE]
> That's it! Your `bills` table, indices for fast queries, and real-time synchronization channels are now active.

---

## Step 2: Deploy to Vercel (Free Global Hosting)

### Method A: Deploy with Vercel CLI (Fastest - 1 Command)
Open a terminal in `C:\Bills` and run:
```bash
npx vercel
```
1. Follow the interactive prompts:
   - *Set up and deploy?* -> `Y`
   - *Which scope?* -> select your Vercel account
   - *Link to existing project?* -> `N`
   - *What's your project's name?* -> `pretty-bakes-cafe`
   - *In which directory is your code located?* -> `./`
   - *Want to modify settings?* -> `N`
2. Add your environment variables in Vercel:
   ```bash
   npx vercel env add VITE_SUPABASE_URL production
   # Paste: https://wyvrgthivbtekurvrtpc.supabase.co

   npx vercel env add VITE_SUPABASE_ANON_KEY production
   # Paste: sb_publishable_nsM07MKbG1wwmGGB2e0wCg_vhkTbhff
   ```
3. Deploy to production:
   ```bash
   npx vercel --prod
   ```

### Method B: Deploy via GitHub + Vercel Dashboard
1. Push this folder to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "feat: Cloud POS with Supabase and batch printing"
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
2. Go to [vercel.com/new](https://vercel.com/new) and select **Import** next to your repository.
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`: `https://wyvrgthivbtekurvrtpc.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `sb_publishable_nsM07MKbG1wwmGGB2e0wCg_vhkTbhff`
4. Click **Deploy**. In under a minute, your app will have a live, secure HTTPS URL (e.g. `https://pretty-bakes-cafe.vercel.app`).

---

## Login Information

- **Username**: `admin`
- **Password**: `admin@4158`
