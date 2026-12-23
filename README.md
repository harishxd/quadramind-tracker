# Quadramind Tank Tracker

Live project tracking for fermenter tank factories.
Team 11 (Quadramind): Harish H, Khyati Ratan, Ruchitha H N, Sahana J R.

## What it does
- **Welcome page (#welcome):** opens first. Says what the site is, explains the 6 stages, and asks if you are the factory or a client.
- **Factory view (#factory):** every tank order through 6 stages:
  Design approval, Cutting & rolling, Welding, Polishing, Pressure testing, Dispatch.
  Shows how many tanks are at each stage, on-track / delayed / late counts, and search + filters.
- **Order pop-up:** move an order to the next stage, put it on hold with a reason, add updates, copy a client link.
- **Client view (#client):** a customer types their order ID (e.g. FT-1042) and sees where their tank is.
- **New order (#new):** add a new tank order.

Delay rule: if the share of time passed is more than 20% ahead of the share of stages finished, the order is "Delayed".
If the promised date has passed and it isn't dispatched, it's "Late".

Data is sample data, saved in the browser with localStorage (each browser has its own copy).

## Files
- `index.html`  the page structure (welcome page, 3 views + pop-up)
- `style.css`   all the colours and layout
- `script.js`   sample data, status logic, drawing, buttons
- `icon.svg`    the logo, also used as the browser tab icon

The other icons are from [Lucide](https://lucide.dev) (ISC licence) and sit at the top of `index.html`.

## Deploy on Vercel (free)

### Option A: GitHub + Vercel (best, updates automatically)
1. Go to github.com, sign in as harishxd, click **New repository**, name it `quadramind-tracker`, keep it Public, click **Create repository**.
2. On the new repo page click **uploading an existing file**, drag in `index.html`, `style.css`, `script.js`, `icon.svg`, `README.md`, then click **Commit changes**.
3. Go to vercel.com, click **Sign Up / Log in** and choose **Continue with GitHub**.
4. Click **Add New... > Project**, find `quadramind-tracker`, click **Import**.
5. Framework Preset: **Other**. Leave Build Command and Output Directory empty. Click **Deploy**.
6. After about a minute you get a link like `quadramind-tracker.vercel.app`. Every time you change a file on GitHub, Vercel redeploys by itself.

### Option B: Vercel CLI (from your laptop)
1. Put the 4 files (`index.html`, `style.css`, `script.js`, `icon.svg`) in one folder, open PowerShell in that folder.
2. `npm i -g vercel`
3. `vercel` and follow the questions (log in, accept defaults). For the final public link run `vercel --prod`.

## Run it on your laptop
Just double-click `index.html`, or in VS Code use the Live Server extension.
