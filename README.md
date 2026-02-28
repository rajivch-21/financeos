# FinanceOS 🏦

Personal finance tracker — multi-currency (AED + INR), Google Sheets backend, PWA.

---

## 🚀 Deploy to GitHub Pages (5 minutes)

### Step 1 — Create GitHub repo
1. Go to [github.com/new](https://github.com/new)
2. Name it `financeos` (or anything you like)
3. Set to **Public** (required for free GitHub Pages)
4. Click **Create repository**

### Step 2 — Upload files
Upload ALL these files keeping the folder structure:
```
financeos/
├── index.html
├── app.js
├── manifest.json
├── sw.js
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

**Easiest way:** Drag and drop all files directly into the GitHub repo page.

### Step 3 — Enable GitHub Pages
1. Go to your repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: **main** → **/ (root)**
4. Click **Save**

Wait ~60 seconds. Your app will be live at:
**`https://YOUR-GITHUB-USERNAME.github.io/financeos`**

---

## 📱 Install as App on Phone (PWA)

### Android (Chrome)
1. Open the GitHub Pages URL in Chrome
2. Tap the **⋮ menu** → **Add to Home screen**
3. Tap **Add** — it appears as an app icon

### iPhone (Safari)
1. Open the URL in **Safari** (must be Safari, not Chrome)
2. Tap the **Share button** (box with arrow)
3. Scroll down → **Add to Home Screen**
4. Tap **Add**

The app now opens fullscreen like a native app, works offline, and remembers your data.

---

## 🔗 Connect Google Sheets

See `apps-script.gs` — paste into Google Apps Script, run `setupSheets`, then deploy as Web App.
Paste the Web App URL into FinanceOS on first launch.

---

## 💡 Double-Entry Prevention

When logging expenses:
- Use **💳 Expense (swipe)** = logs actual spend, counted in totals
- Use **✅ CC Payment (bill paid)** = logs the payment, **excluded from totals**

This means you can log both your Noon purchase AND paying the ENBD bill — totals only count the actual spend, not the payment.

---

## 📊 What's Tracked

| Section | Contents |
|---------|----------|
| Dashboard | KPIs, category chart, debt snapshot, recent entries |
| Expenses | Quick logger, filter by month/category/currency, CSV export |
| Accounts | All 10 accounts (UAE + India), balance updater |
| Debt | 20 loans + AED cards, TJ transfer tracker, payoff planner |
| Budget | Variable spend vs target, editable budgets |
