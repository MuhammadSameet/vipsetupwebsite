# VIP Setup — Restaurant Ordering & Live Kitchen Platform

Full-stack restaurant ordering web application for **VIP Setup** (Bahadurabad, Karachi), built with React, TypeScript, Tailwind CSS, Motion, Express, SQLite (`better-sqlite3`), Socket.IO, and Stripe.

## Features

- **Cinematic Real-Food Hero Showcase**: Full-bleed TV-commercial reel cycling through *VIP Sriracha Pizza*, *Zingro Pro Max*, and *VIP Loaded Fries* with live Admin Studio synchronization via Socket.IO.
- **Complete VIP Setup Menu**: Search, category filters, Small/Medium/Large pizza pricing, official Extra Toppings matrix, official menu card viewer, and per-product guest reviews.
- **Cart, Checkout & Live Order Tracking**: Slide-over bag, Cash on Delivery & Stripe card payments, and real-time 6-stage Socket.IO order progress tracking.
- **Customer Accounts & Admin Studio**: Email/password sign-up & saved delivery profiles, plus an Admin Studio for live order queue management, product CRUD, inventory updates, customer/review overview, and live hero control.

---

## Secret Keys & Environment Variables

Create a `.env` file in the project root (copied from `.env.example`) and add your secret keys. **Never commit `.env` to GitHub** — it is already listed in `.gitignore`.

```bash
cp .env.example .env
```

### Required / Optional Keys

| Variable | Required? | Where to Get It / Description |
| :--- | :--- | :--- |
| `STRIPE_SECRET_KEY` | Optional (Required for live card payments) | Get from [Stripe Dashboard → API Keys](https://dashboard.stripe.com/apikeys) (`sk_test_...` for testing or `sk_live_...` for production). When left empty, the checkout uses interactive test card simulation alongside Cash on Delivery. |
| `ADMIN_PASSCODE` | Optional | Set a strong passcode to lock the Admin Studio login. If left empty, the first visit to **Admin Studio** lets you claim and set your admin password directly in the UI (stored securely as a salted `scrypt` hash in SQLite). |
| `PORT` | Optional | Server port (defaults to `3000`). |
| `APP_URL` | Optional | Public URL where the app is hosted (e.g. `https://your-domain.com`). |
| `GEMINI_API_KEY` | Optional | Only used if running inside Google AI Studio; not required for storefront operation. |

### Example `.env`

```env
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key_here"
ADMIN_PASSCODE="your-strong-admin-passcode"
PORT=3000
APP_URL="http://localhost:3000"
```

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server (Express + Vite + Socket.IO on port 3000)
npm run dev

# 3. Build for production
npm run build

# 4. Run production server
npm start
```

Open `http://localhost:3000` in your browser. The SQLite database (`vip_setup.db`) is automatically created and seeded on first startup.

---

## Pushing to GitHub

1. **From Google AI Studio (Recommended)**: Click the **GitHub / Save to GitHub** button in the top toolbar to connect your GitHub account and push this repository directly.
2. **From Your Local Machine** (after downloading the code):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: VIP Setup full-stack restaurant app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
   Make sure you add your secret keys in `.env` locally (or in your hosting platform's Environment Variables / Secrets panel) after pushing.
