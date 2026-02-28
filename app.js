// ═══════════════════════════════════════════════════════════
// FinanceOS — app.js
// ═══════════════════════════════════════════════════════════

// ── STATE ────────────────────────────────────────────────────
let API_URL = localStorage.getItem('fos_api') || '';
let entryType = 'expense'; // 'expense' | 'payment'

let S = JSON.parse(localStorage.getItem('fos_v3') || 'null') || {
  expenses: [],
  accounts: {
    fab_bal:0, mash_bal:7682, eib_bal:5337, enbd_bal:53, tabby_bal:700,
    hsbc_bal:0, hdfc_bal:0, icici_bal:110000, jupiter_bal:0, kotak_bal:0
  },
  budgets: {
    'Food & Dining':400, Groceries:300, Shopping:200, Transport:150,
    Entertainment:100, Travel:200, 'Bills & Utilities':600, Health:100, Other:150
  }
};

function save() { localStorage.setItem('fos_v3', JSON.stringify(S)); }

// ── CATEGORY COLORS ──────────────────────────────────────────
const CC = {
  'Food & Dining':'#f75a5a', 'Groceries':'#2dd4a0', 'Shopping':'#f7c94f',
  'Transport':'#4f8ef7', 'Entertainment':'#a78bfa', 'Travel':'#f78c4f',
  'Bills & Utilities':'#7a8599', 'Health':'#f75ab8',
  'Transfer to TJ':'#7c5cf6', 'CC Payment':'#2dd4a0', 'Other':'#4a5568'
};

// ── ACCOUNTS CONFIG ──────────────────────────────────────────
const UAE_ACCS = [
  { key:'fab_bal',   name:'FAB',                  type:'Current + Debit',     debt:false },
  { key:'mash_bal',  name:'Mashreq CC',            type:'Credit Card',          debt:true  },
  { key:'eib_bal',   name:'Emirates Islamic CC',   type:'Credit Card (RTA)',    debt:true  },
  { key:'enbd_bal',  name:'Emirates NBD Noon CC',  type:'Credit Card',          debt:true  },
  { key:'tabby_bal', name:'Tabby',                 type:'Buy Now Pay Later',    debt:true  },
];
const IND_ACCS = [
  { key:'hsbc_bal',   name:'HSBC India',           type:'Savings + Debit',              debt:false },
  { key:'hdfc_bal',   name:'HDFC',                 type:'Savings + Debit + CC',         debt:false },
  { key:'icici_bal',  name:'ICICI Amazon CC',      type:'Credit Card Outstanding',      debt:true  },
  { key:'jupiter_bal',name:'Jupiter (Federal)',    type:'Savings + Debit',              debt:false },
  { key:'kotak_bal',  name:'Kotak Mahindra',       type:'Savings + Debit',              debt:false },
];

// ── DEBT CONFIG ──────────────────────────────────────────────
const YOUR_LOANS = [
  { name:'Education Loan',           bank:'CBI',      emi:30000 },
  { name:'Hiewa Loan_1',             bank:'Kotak',    emi:45000 },
  { name:'Hiewa Loan_2 — Bujjatha', bank:'HDFC',     emi:14900 },
  { name:'Hiewa Loan_3 — Bujjatha', bank:'HDFC',     emi:13500 },
  { name:'Hiewa Loan_4 — Sharat',   bank:'—',        emi:8300  },
  { name:'Debt — RK Uncle',          bank:'Personal', emi:30000, os:700000 },
  { name:'ICICI Amazon CC',          bank:'ICICI',    emi:110000, os:110000 },
  { name:'HDFC CC Personal',         bank:'HDFC',     emi:11036 },
  { name:'Mom Transfer',             bank:'Family',   emi:20000 },
];
const TJ_LOANS = [
  { name:'Hiewa Loan_5 — Chinnari', bank:'HDFC',       emi:19000 },
  { name:'Hiewa Loan_6 — Bharat',   bank:'HDFC',       emi:14000 },
  { name:'Hiewa Loan_6 — Tj',       bank:'Money View', emi:11500 },
  { name:'Hiewa Loan_7 — Tj',       bank:'Navi',       emi:30000 },
  { name:'Hiewa Loan_8 — Tj',       bank:'HDFC',       emi:13000 },
  { name:'Personal Loan — Tj',      bank:'HDFC',       emi:26000 },
  { name:'TJ CC Bill',              bank:'—',          emi:0     },
];
const AED_CARDS = [
  { name:'Mashreq CC',              key:'mash_bal', bank:'Mashreq', minDue:7682 },
  { name:'Emirates Islamic CC',     key:'eib_bal',  bank:'EIB',     minDue:5337 },
  { name:'Emirates NBD Noon CC',    key:'enbd_bal', bank:'ENBD',    minDue:53   },
  { name:'Tabby',                   key:'tabby_bal',bank:'Tabby',   minDue:150  },
];

// ── API ──────────────────────────────────────────────────────
async function apiGet(params) {
  if (!API_URL) return null;
  try {
    const r = await fetch(`${API_URL}?${new URLSearchParams(params)}`);
    const j = await r.json();
    return j.ok ? j.data : null;
  } catch { return null; }
}

async function apiPost(body) {
  if (!API_URL) return null;
  try {
    const r = await fetch(API_URL, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify(body)
    });
    const j = await r.json();
    return j.ok ? j.data : null;
  } catch { return null; }
}

// ── SETUP / CONNECT ──────────────────────────────────────────
async function connectSheets() {
  const url = document.getElementById('gsheet-url').value.trim();
  const status = document.getElementById('connect-status');
  if (!url.startsWith('https://script.google.com')) {
    status.textContent = '❌ Must be a script.google.com URL';
    status.style.color = 'var(--red)';
    return;
  }
  status.textContent = '⟳ Testing connection...';
  status.style.color = 'var(--text3)';
  API_URL = url;
  const data = await apiGet({ action: 'getAll' });
  if (data) {
    localStorage.setItem('fos_api', url);
    if (data.expenses) S.expenses = data.expenses;
    if (data.accounts) { data.accounts.forEach(a => { S.accounts[a.key] = a.balance; }); }
    if (data.budgets)  S.budgets = data.budgets;
    save();
    setSyncStatus('connected', 'Synced');
    document.getElementById('setup-modal').style.display = 'none';
    document.getElementById('sheet-badge').textContent = '☁ Sheets';
    document.getElementById('sheet-badge').style.color = 'var(--green)';
    toast('Connected to Google Sheets ✓');
    renderAll();
  } else {
    status.textContent = '❌ Connection failed. Check the URL and Web App permissions.';
    status.style.color = 'var(--red)';
  }
}

function skipSetup() {
  document.getElementById('setup-modal').style.display = 'none';
  setSyncStatus('', 'Offline');
}

async function syncNow() {
  if (!API_URL) { document.getElementById('setup-modal').style.display = 'flex'; return; }
  setSyncStatus('syncing', 'Syncing…');
  const data = await apiGet({ action: 'getAll' });
  if (data) {
    if (data.expenses) S.expenses = data.expenses;
    if (data.accounts) { data.accounts.forEach(a => { S.accounts[a.key] = a.balance; }); }
    if (data.budgets)  S.budgets = data.budgets;
    save();
    setSyncStatus('connected', 'Synced ' + new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));
    toast('Synced ✓');
    renderAll();
  } else {
    setSyncStatus('error', 'Sync failed');
    toast('Sync failed — using local data', 'var(--red)');
  }
}

function setSyncStatus(state, label) {
  const dot = document.getElementById('sync-dot');
  const lbl = document.getElementById('sync-label');
  dot.className = 'sync-dot ' + (state || '');
  lbl.textContent = label;
}

// ── NAVIGATION ───────────────────────────────────────────────
function go(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn, .mnav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  document.querySelectorAll(`[onclick="go('${id}')"]`).forEach(b => b.classList.add('active'));
  if (id === 'dashboard') renderDashboard();
  if (id === 'expenses')  renderTable();
  if (id === 'accounts')  renderAccounts();
  if (id === 'debt')      { renderDebt(); calcPayoff(); }
  if (id === 'budget')    renderBudget();
}

// ── ENTRY TYPE TOGGLE ────────────────────────────────────────
function setEntryType(type) {
  entryType = type;
  const eBtn = document.getElementById('type-expense');
  const pBtn = document.getElementById('type-payment');
  const hint = document.getElementById('type-hint');
  const catSel = document.getElementById('exp-cat');

  eBtn.className = 'type-opt ' + (type === 'expense' ? 'active-expense' : '');
  pBtn.className = 'type-opt ' + (type === 'payment' ? 'active-payment' : '');

  if (type === 'payment') {
    hint.textContent = '✅ This records a CC bill payment — EXCLUDED from expense totals. No double counting.';
    hint.style.color = 'var(--green)';
    catSel.value = 'CC Payment';
  } else {
    hint.textContent = 'Log each purchase as it happens. CC payments are excluded from totals.';
    hint.style.color = 'var(--text3)';
    if (catSel.value === 'CC Payment') catSel.value = 'Food & Dining';
  }
}

// ── ADD EXPENSE ──────────────────────────────────────────────
async function addExpense() {
  const exp = {
    id:       Date.now(),
    date:     document.getElementById('exp-date').value,
    cat:      entryType === 'payment' ? 'CC Payment' : document.getElementById('exp-cat').value,
    amount:   parseFloat(document.getElementById('exp-amount').value),
    currency: document.getElementById('exp-currency').value,
    note:     document.getElementById('exp-note').value,
    account:  document.getElementById('exp-account').value,
    type:     entryType   // 'expense' | 'payment'
  };

  if (!exp.date || !exp.amount || isNaN(exp.amount)) {
    toast('Enter a valid amount', 'var(--red)'); return;
  }

  S.expenses.unshift(exp);
  save();
  document.getElementById('exp-amount').value = '';
  document.getElementById('exp-note').value = '';
  updateMonthFilter();
  renderTable();
  updateKPIs();
  toast(entryType === 'payment' ? '✅ Payment recorded (excluded from totals)' : '💳 Expense logged');

  if (API_URL) {
    setSyncStatus('syncing', 'Saving…');
    const r = await apiPost({ action: 'addExpense', data: exp });
    setSyncStatus(r ? 'connected' : 'error', r ? 'Saved ✓' : 'Save failed');
  }
}

async function deleteExp(id) {
  S.expenses = S.expenses.filter(e => e.id != id);
  save();
  renderTable();
  updateKPIs();
  toast('Deleted');
  if (API_URL) apiPost({ action: 'deleteExpense', id });
}

// ── RENDER TABLE ─────────────────────────────────────────────
function renderTable() {
  const fm   = (document.getElementById('filter-month')?.value) || 'all';
  const fc   = (document.getElementById('filter-cat')?.value)   || 'all';
  const fcur = (document.getElementById('filter-cur')?.value)   || 'all';

  let rows = S.expenses.filter(e => {
    if (fm   !== 'all' && !e.date.startsWith(fm))  return false;
    if (fc   !== 'all' && e.cat !== fc)             return false;
    if (fcur !== 'all' && e.currency !== fcur)      return false;
    return true;
  });

  const wrap = document.getElementById('exp-table-wrap');

  if (!rows.length) {
    wrap.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text3)">No entries match the filter.</div>`;
    document.getElementById('exp-totals').style.display = 'none';
    return;
  }

  wrap.innerHTML = `<div style="overflow-x:auto"><table class="data-table"><thead><tr>
    <th>Date</th><th>Type</th><th>Category</th><th>Amount</th><th>Account</th><th>Note</th><th></th>
  </tr></thead><tbody>` +
  rows.map(e => {
    const c   = CC[e.cat] || '#4a5568';
    const isPmt = e.type === 'payment' || e.cat === 'CC Payment';
    return `<tr ${isPmt ? 'style="opacity:0.6"' : ''}>
      <td class="mono" style="color:var(--text2);font-size:12px">${e.date}</td>
      <td>${isPmt
        ? '<span class="badge badge-green" style="font-size:10px">Payment</span>'
        : '<span class="badge badge-gray" style="font-size:10px">Expense</span>'}</td>
      <td><span class="badge" style="background:${c}22;color:${c}">${e.cat}</span></td>
      <td class="mono" style="color:${e.currency==='AED'?'var(--aed)':'var(--inr)'}">
        ${e.currency==='INR'?'₹':''}${Number(e.amount).toLocaleString('en-IN')} ${e.currency}
      </td>
      <td style="color:var(--text2);font-size:12px">${e.account||'—'}</td>
      <td style="color:var(--text3);font-size:12px">${e.note||'—'}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteExp(${e.id})">✕</button></td>
    </tr>`;
  }).join('') + `</tbody></table></div>`;

  // Totals — EXCLUDE CC payments to avoid double counting
  const expenses = rows.filter(e => e.type !== 'payment' && e.cat !== 'CC Payment');
  const aedT = expenses.filter(e=>e.currency==='AED').reduce((s,e)=>s+Number(e.amount),0);
  const inrT = expenses.filter(e=>e.currency==='INR').reduce((s,e)=>s+Number(e.amount),0);
  const pmtT = rows.filter(e=>e.type==='payment'||e.cat==='CC Payment').length;

  const tot = document.getElementById('exp-totals');
  tot.style.display = 'flex';
  tot.innerHTML = `
    <div style="flex:1"><div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:0.5px">AED Spent</div><div class="mono text-accent">${aedT.toFixed(0)} AED</div></div>
    <div style="flex:1"><div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:0.5px">INR Spent</div><div class="mono text-inr">₹${inrT.toLocaleString('en-IN')}</div></div>
    <div style="flex:1"><div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:0.5px">CC Payments</div><div class="mono text-muted">${pmtT} entries (excluded)</div></div>
    <div style="flex:1"><div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Total Entries</div><div class="mono" style="color:var(--text2)">${rows.length}</div></div>`;
}

// ── ACCOUNTS ─────────────────────────────────────────────────
function renderAccounts() {
  const render = (accs, el, cur) => {
    el.innerHTML = accs.map(a => {
      const bal = S.accounts[a.key] || 0;
      const col = a.debt ? 'var(--red)' : 'var(--green)';
      const fmt = cur === 'INR'
        ? `₹${Number(bal).toLocaleString('en-IN')}`
        : `${Number(bal).toLocaleString()} AED`;
      return `<div class="account-chip">
        <div><div class="account-name">${a.name}</div><div class="account-type">${a.type}</div></div>
        <div><div class="account-bal" style="color:${col}">${fmt}</div></div>
      </div>`;
    }).join('');
  };
  render(UAE_ACCS, document.getElementById('uae-accs'), 'AED');
  render(IND_ACCS, document.getElementById('ind-accs'), 'INR');
}

function prefillCur() {
  const key = document.getElementById('bal-acct').value;
  document.getElementById('bal-cur').value = IND_ACCS.some(a=>a.key===key) ? 'INR' : 'AED';
}

async function updateBal() {
  const key = document.getElementById('bal-acct').value;
  const val = parseFloat(document.getElementById('bal-amt').value);
  if (isNaN(val)) { toast('Enter a valid number', 'var(--red)'); return; }
  S.accounts[key] = val;
  save();
  renderAccounts();
  toast('Balance updated ✓');
  if (API_URL) apiPost({ action:'updateAccount', key, value:val });
}

// ── DEBT ─────────────────────────────────────────────────────
function renderDebt() {
  document.getElementById('your-loans').innerHTML = YOUR_LOANS.map(l => `
    <div class="debt-item">
      <div class="flex-between">
        <div><div class="debt-name">${l.name}</div><div class="debt-bank">${l.bank}</div></div>
        <div style="text-align:right">
          <div class="mono text-inr" style="font-size:13px">₹${l.emi.toLocaleString('en-IN')}/mo</div>
          ${l.os ? `<div class="text-xs opacity-50">O/S ₹${l.os.toLocaleString('en-IN')}</div>` : ''}
        </div>
      </div>
    </div>`).join('');

  document.getElementById('tj-loans').innerHTML = TJ_LOANS.map(l => `
    <div class="debt-item" style="border-color:rgba(124,92,246,0.25)">
      <div class="flex-between">
        <div><div class="debt-name">${l.name}</div><div class="debt-bank">${l.bank}</div></div>
        <div class="mono" style="color:#a78bfa;font-size:13px">${l.emi ? '₹'+l.emi.toLocaleString('en-IN')+'/mo' : 'Update needed'}</div>
      </div>
    </div>`).join('');

  document.getElementById('aed-cards').innerHTML = AED_CARDS.map(c => {
    const bal = S.accounts[c.key] || c.minDue;
    const pct = Math.min(100, (bal/(c.minDue*12))*100);
    return `<div class="debt-item" style="margin-bottom:8px">
      <div class="flex-between" style="margin-bottom:8px">
        <div><div class="debt-name">${c.name}</div><div class="debt-bank">${c.bank}</div></div>
        <div style="text-align:right">
          <div class="mono text-red" style="font-size:14px">${Number(bal).toLocaleString()} AED</div>
          <div class="text-xs opacity-50">Min due ${c.minDue.toLocaleString()} AED</div>
        </div>
      </div>
      <div class="progress-wrap"><div class="progress-fill" style="width:${pct}%;background:var(--red)"></div></div>
    </div>`;
  }).join('');
}

const PP_MAP = { mash:[7682,3.45], eib:[5337,3.45], enbd:[53,0], tabby:[700,0] };
function loadCard() {
  const v = document.getElementById('pp-sel').value;
  const [bal,rate] = PP_MAP[v]||[0,3.45];
  document.getElementById('pp-bal').value  = S.accounts[v+'_bal'] || bal;
  document.getElementById('pp-rate').value = rate;
  calcPayoff();
}

function calcPayoff() {
  const bal  = parseFloat(document.getElementById('pp-bal').value)  || 0;
  const pay  = parseFloat(document.getElementById('pp-pay').value)  || 0;
  const rate = (parseFloat(document.getElementById('pp-rate').value) || 0) / 100;
  const el   = document.getElementById('payoff-out');
  if (!bal || !pay) { el.innerHTML=''; return; }
  if (rate > 0 && pay <= bal * rate) {
    el.innerHTML = `<div style="color:var(--red);padding:12px;background:rgba(247,90,90,0.08);border-radius:8px;font-family:var(--font-body)">
      ⚠ Payment too low — monthly interest alone is ${(bal*rate).toFixed(0)} AED. Minimum to make progress: ${Math.ceil(bal*rate*1.05)} AED.
    </div>`;
    return;
  }
  let b=bal, months=0, totalInt=0;
  const sched=[];
  while(b>0.01 && months<120){
    const int=b*rate, prin=Math.min(pay-int,b);
    b-=prin; totalInt+=int; months++;
    if(months<=6||b<=0.01) sched.push({m:months,prin:prin.toFixed(0),int:int.toFixed(0),bal:Math.max(0,b).toFixed(0)});
  }
  const dDate=new Date(); dDate.setMonth(dDate.getMonth()+months);
  el.innerHTML=`
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px">
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:14px;text-align:center">
        <div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase">Payoff In</div>
        <div class="mono" style="font-size:28px;color:var(--green)">${months}</div>
        <div class="text-xs text-muted">months</div>
      </div>
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:14px;text-align:center">
        <div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase">Total Interest</div>
        <div class="mono" style="font-size:20px;color:var(--red)">${totalInt.toFixed(0)} AED</div>
        <div class="text-xs text-muted">${((totalInt/bal)*100).toFixed(1)}% overhead</div>
      </div>
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:14px;text-align:center">
        <div class="text-xs text-muted" style="font-family:var(--font-heading);font-weight:600;text-transform:uppercase">Debt-Free</div>
        <div class="mono" style="font-size:16px;color:var(--accent)">${dDate.toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</div>
      </div>
    </div>
    <div style="overflow-x:auto"><table class="data-table"><thead><tr>
      <th>Month</th><th>Principal</th><th>Interest</th><th>Balance</th>
    </tr></thead><tbody>
    ${sched.map(s=>`<tr><td class="mono">#${s.m}</td><td class="mono text-green">${s.prin} AED</td><td class="mono text-red">${s.int} AED</td><td class="mono">${s.bal} AED</td></tr>`).join('')}
    </tbody></table></div>`;
}

// ── BUDGET ───────────────────────────────────────────────────
function renderBudget() {
  const now = new Date().toISOString().substring(0,7);
  const tm  = S.expenses.filter(e => e.date.startsWith(now) && e.currency==='AED' && e.type!=='payment' && e.cat!=='CC Payment');
  document.getElementById('budget-month-lbl').textContent =
    new Date(now+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'});

  document.getElementById('budget-bars').innerHTML = Object.entries(S.budgets).map(([cat,budget])=>{
    const spent = tm.filter(e=>e.cat===cat).reduce((s,e)=>s+Number(e.amount),0);
    const pct   = Math.min(100,(spent/budget)*100);
    const col   = pct>90?'var(--red)':pct>70?'var(--yellow)':'var(--green)';
    return `<div style="margin-bottom:14px">
      <div class="flex-between" style="margin-bottom:5px">
        <span style="font-size:13px;font-family:var(--font-body)">${cat}</span>
        <div class="flex-gap">
          <span class="mono text-sm" style="color:${col}">${spent.toFixed(0)}</span>
          <span class="text-xs text-muted">/ <input type="number" value="${budget}"
            style="width:60px;background:var(--bg);border:1px solid var(--border2);border-radius:4px;color:var(--text);padding:2px 6px;font-size:12px;font-family:var(--font-mono);text-align:right"
            onchange="updateBudget('${cat}',this.value)"> AED</span>
        </div>
      </div>
      <div class="progress-wrap"><div class="progress-fill" style="width:${pct}%;background:${col}"></div></div>
    </div>`;
  }).join('');
}

function updateBudget(cat, val) {
  S.budgets[cat] = parseFloat(val)||0;
  save();
  if (API_URL) apiPost({ action:'updateBudget', cat, value:parseFloat(val) });
}

// ── DASHBOARD ────────────────────────────────────────────────
function renderAll() { renderDashboard(); renderAccounts(); renderDebt(); renderBudget(); renderTable(); }

function renderDashboard() { updateKPIs(); renderRecent(); renderChart(); }

function updateKPIs() {
  const now = new Date().toISOString().substring(0,7);
  const tm  = S.expenses.filter(e=>e.date.startsWith(now));
  // Exclude CC payments from spend totals
  const exp = tm.filter(e=>e.type!=='payment'&&e.cat!=='CC Payment');
  const aed = exp.filter(e=>e.currency==='AED').reduce((s,e)=>s+Number(e.amount),0);
  const inr = exp.filter(e=>e.currency==='INR').reduce((s,e)=>s+Number(e.amount),0);
  document.getElementById('kpi-spend').textContent = aed.toFixed(0)+' AED';
  document.getElementById('kpi-sub').textContent   = `${exp.length} entries · ₹${inr.toLocaleString('en-IN')} INR`;
  document.getElementById('cf-var').textContent    = '-'+aed.toFixed(0);
  document.getElementById('cf-net').textContent    = (-2722-aed).toFixed(0)+' AED';
}

function renderRecent() {
  const el = document.getElementById('recent-list');
  if (!S.expenses.length) return;
  el.innerHTML = `<div style="overflow-x:auto"><table class="data-table"><thead><tr>
    <th>Date</th><th>Category</th><th>Amount</th><th>Note</th>
  </tr></thead><tbody>` +
  S.expenses.slice(0,8).map(e => {
    const c = CC[e.cat]||'#4a5568';
    const isPmt = e.type==='payment'||e.cat==='CC Payment';
    return `<tr ${isPmt?'style="opacity:0.55"':''}>
      <td class="mono" style="color:var(--text2);font-size:12px">${e.date}</td>
      <td><span class="badge" style="background:${c}22;color:${c};font-size:11px">${e.cat}</span></td>
      <td class="mono" style="color:${e.currency==='AED'?'var(--aed)':'var(--inr)'}">
        ${e.currency==='INR'?'₹':''}${Number(e.amount).toLocaleString('en-IN')} ${e.currency}
      </td>
      <td style="color:var(--text3);font-size:12px">${e.note||'—'}</td>
    </tr>`;
  }).join('') + `</tbody></table></div>`;
}

function renderChart() {
  const now = new Date().toISOString().substring(0,7);
  const tm  = S.expenses.filter(e=>e.date.startsWith(now)&&e.currency==='AED'&&e.type!=='payment'&&e.cat!=='CC Payment');
  if (!tm.length) return;
  const cats={};
  tm.forEach(e=>{ cats[e.cat]=(cats[e.cat]||0)+Number(e.amount); });
  const max=Math.max(...Object.values(cats));
  document.getElementById('cat-chart').innerHTML = Object.entries(cats).map(([cat,val])=>{
    const c=CC[cat]||'#4a5568', pct=(val/max)*88;
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;height:100%;justify-content:flex-end">
      <div style="width:100%;height:${pct}%;background:${c};border-radius:3px 3px 0 0;min-height:3px"></div>
      <div style="font-size:10px;color:var(--text3);font-family:var(--font-mono);white-space:nowrap;overflow:hidden;max-width:100%;text-overflow:ellipsis;text-align:center">${cat.split(' ')[0]}</div>
    </div>`;
  }).join('');
  document.getElementById('cat-legend').innerHTML = Object.entries(cats).map(([cat,val])=>{
    const c=CC[cat]||'#4a5568';
    return `<span class="badge" style="background:${c}22;color:${c};font-size:11px">${cat}: ${val.toFixed(0)}</span>`;
  }).join('');
}

// ── UTILS ────────────────────────────────────────────────────
function updateMonthFilter() {
  const now=new Date().toISOString().substring(0,7);
  const sel=document.getElementById('filter-month');
  if (!Array.from(sel.options).find(o=>o.value===now)){
    const opt=document.createElement('option');
    opt.value=now;
    opt.textContent=new Date(now+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    sel.insertBefore(opt,sel.options[1]);
  }
}

function exportCSV() {
  const rows=[['Date','Type','Category','Amount','Currency','Account','Note']];
  S.expenses.forEach(e=>rows.push([e.date,e.type||'expense',e.cat,e.amount,e.currency,e.account||'',e.note||'']));
  const csv=rows.map(r=>r.map(v=>`"${v}"`).join(',')).join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);
  a.download='FinanceOS_expenses.csv';
  a.click();
  toast('CSV exported ✓');
}

function toast(msg, color='var(--green)') {
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.style.background=color;
  t.style.color=(color==='var(--green)')?'#0a0c10':'#fff';
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2800);
}

// ── INIT ─────────────────────────────────────────────────────
document.getElementById('exp-date').value = new Date().toISOString().split('T')[0];

if (API_URL) {
  document.getElementById('setup-modal').style.display = 'none';
  setSyncStatus('connected','Saved');
  document.getElementById('sheet-badge').textContent = '☁ Sheets';
  document.getElementById('sheet-badge').style.color = 'var(--green)';
  syncNow();
} else {
  setSyncStatus('','Offline');
}

renderDashboard();
renderAccounts();
calcPayoff();
renderBudget();
