# SatyexStudio v2 — Fresh Setup Guide (₹0 Hosting)

Brand-new **Cloud & Charcoal** web-only version with **Active Admin Panel**, **Live Order Tracker**, **Continue with Facebook**, **AI Tools**, and **SatyexBot**.

## 1. Create New Supabase Project
1. Sign up/log in at [supabase.com](https://supabase.com) with your new Gmail and create a project.
2. Go to **Authentication → Providers → Email** → turn **OFF "Confirm email"** → **Save**.
3. *(Optional)* Turn ON **Facebook** provider in **Authentication → Providers → Facebook** with your Facebook App ID & Secret.
4. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon / publishable key**

## 2. Update `config.js`
Open `config.js` and paste:
- `supabaseUrl`
- `supabaseAnonKey`
- `adminEmail` (your new Gmail)

## 3. Deploy Fresh on Vercel
1. Upload this entire `satyexstudio-v2` folder to a **new GitHub repo**.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import that repo.
3. Under **Environment Variables**, add `GEMINI_API_KEY` (from Google AI Studio) for AI Logo Studio / Reel Hooks / Audit / SatyexBot.
4. Click **Deploy**.

## 4. Create Your Admin Account & Run `schema.sql`
1. Open your live Vercel URL → click **Sign In → Create Account** → sign up with your **new Gmail** (no email confirmation needed!).
2. Open **Supabase Dashboard → SQL Editor → New Query**.
3. Paste all of `schema.sql`, replace `'YOUR_NEW_ADMIN_EMAIL@gmail.com'` with your exact Gmail, and click **Run**.
4. Refresh your website — the **Admin** tab will now appear automatically only for you!
