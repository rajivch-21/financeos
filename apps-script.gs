// ═══════════════════════════════════════════════════════════════
// FinanceOS — Google Apps Script Backend
// HOW TO USE:
//   1. Paste this entire file into Apps Script editor
//   2. Select "setupSheets" from dropdown → click Run → Authorize
//   3. Then Deploy → New Deployment → Web App
//      (Execute as: Me, Access: Anyone)
//   4. Copy the Web App URL into your FinanceOS app
// ═══════════════════════════════════════════════════════════════

const ss = SpreadsheetApp.getActiveSpreadsheet();

const SHEETS = {
  EXPENSES: 'Expenses',
  ACCOUNTS: 'Accounts',
  DEBTS:    'Debts',
  BUDGETS:  'Budgets',
  SETTINGS: 'Settings'
};

// ── RESPONSE HELPER ───────────────────────────────────────────
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── GET ROUTER ────────────────────────────────────────────────
function doGet(e) {
  try {
    const action = e.parameter.action;
    let result;
    if      (action === 'getAll')      result = getAllData();
    else if (action === 'getExpenses') result = getExpenses(e.parameter);
    else if (action === 'getAccounts') result = getAccounts();
    else if (action === 'getDebts')    result = getDebts();
    else if (action === 'getBudgets')  result = getBudgets();
    else result = { error: 'Unknown action: ' + action };
    return jsonResponse({ ok: true, data: result });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.toString() });
  }
}

// ── POST ROUTER ───────────────────────────────────────────────
function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action  = payload.action;
    let result;
    if      (action === 'addExpense')    result = addExpense(payload.data);
    else if (action === 'deleteExpense') result = deleteExpense(payload.id);
    else if (action === 'updateAccount') result = updateAccount(payload.key, payload.value);
    else if (action === 'updateDebt')    result = updateDebt(payload.key, payload.value);
    else if (action === 'updateBudget')  result = updateBudget(payload.cat, payload.value);
    else result = { error: 'Unknown action' };
    return jsonResponse({ ok: true, data: result });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.toString() });
  }
}

// ══════════════════════════════════════════════════════════════
//  SETUP — Run this ONCE from the editor to create all sheets
// ══════════════════════════════════════════════════════════════
function setupSheets() {
  setupExpensesSheet();
  setupAccountsSheet();
  setupDebtsSheet();
  setupBudgetsSheet();
  setupSettingsSheet();

  ss.getSheetByName(SHEETS.EXPENSES).setTabColor('#4f8ef7');
  ss.getSheetByName(SHEETS.ACCOUNTS).setTabColor('#2dd4a0');
  ss.getSheetByName(SHEETS.DEBTS).setTabColor('#f75a5a');
  ss.getSheetByName(SHEETS.BUDGETS).setTabColor('#f7c94f');
  ss.getSheetByName(SHEETS.SETTINGS).setTabColor('#7a8599');

  SpreadsheetApp.getUi().alert('SUCCESS: FinanceOS sheets created!\n\nNext: Deploy > New Deployment > Web App\n(Execute as: Me, Access: Anyone)');
}

function getOrCreateSheet(name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  const hr = sheet.getRange(1, 1, 1, headers.length);
  hr.setBackground('#11141a').setFontColor('#4f8ef7').setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}

function setupExpensesSheet() {
  const sheet = getOrCreateSheet(SHEETS.EXPENSES,
    ['ID', 'Date', 'Category', 'Amount', 'Currency', 'Account', 'Note', 'Timestamp']);
  sheet.setColumnWidths(1, 8, [130, 100, 150, 100, 80, 160, 260, 180]);
}

function setupAccountsSheet() {
  const sheet = getOrCreateSheet(SHEETS.ACCOUNTS,
    ['Key', 'Name', 'Type', 'Currency', 'Balance', 'IsDebt', 'LastUpdated']);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(2, 1, 10, 7).setValues([
      ['fab_bal',    'FAB',                  'Current Account + Debit',  'AED',      0, false, ''],
      ['mash_bal',   'Mashreq CC',           'Credit Card',              'AED',   7682, true,  ''],
      ['eib_bal',    'Emirates Islamic CC',  'Credit Card (RTA)',         'AED',   5337, true,  ''],
      ['enbd_bal',   'Emirates NBD Noon CC', 'Credit Card',              'AED',     53, true,  ''],
      ['tabby_bal',  'Tabby',                'Buy Now Pay Later',         'AED',    700, true,  ''],
      ['hsbc_bal',   'HSBC India',           'Savings + Debit',           'INR',      0, false, ''],
      ['hdfc_bal',   'HDFC',                 'Savings + Debit + CC',      'INR',      0, false, ''],
      ['icici_bal',  'ICICI Amazon CC',      'Credit Card Outstanding',   'INR', 110000, true,  ''],
      ['jupiter_bal','Jupiter (Federal)',    'Savings + Debit',           'INR',      0, false, ''],
      ['kotak_bal',  'Kotak Mahindra',       'Savings + Debit',           'INR',      0, false, ''],
    ]);
  }
}

function setupDebtsSheet() {
  const sheet = getOrCreateSheet(SHEETS.DEBTS,
    ['Key', 'Name', 'Bank', 'EMI', 'Outstanding', 'Currency', 'Category', 'Notes']);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(2, 1, 20, 8).setValues([
      ['edu_loan',    'Education Loan',           'CBI',        30000,      0, 'INR', 'Your', ''],
      ['kotak_hiewa', 'Hiewa Loan_1',              'Kotak',      45000,      0, 'INR', 'Your', ''],
      ['hdfc_h2_b',   'Hiewa Loan_2 - Bujjatha',  'HDFC',       14900,      0, 'INR', 'Your', ''],
      ['hdfc_h3_b',   'Hiewa Loan_3 - Bujjatha',  'HDFC',       13500,      0, 'INR', 'Your', ''],
      ['h4_sharat',   'Hiewa Loan_4 - Sharat',    'n/a',         8300,      0, 'INR', 'Your', ''],
      ['rk_uncle',    'Debt - RK Uncle',           'Personal',   30000, 700000, 'INR', 'Your', ''],
      ['icici_amz',   'ICICI Amazon CC',           'ICICI',     110000, 110000, 'INR', 'Your', ''],
      ['hdfc_cc',     'HDFC CC Personal',          'HDFC',       11036,      0, 'INR', 'Your', ''],
      ['mom',         'Mom Transfer',              'Family',     20000,      0, 'INR', 'Your', ''],
      ['mash_cc',     'Mashreq CC',                'Mashreq',     7682,   7682, 'AED', 'AED',  ''],
      ['eib_cc',      'Emirates Islamic CC',       'EIB',         5337,   5337, 'AED', 'AED',  ''],
      ['enbd_cc',     'Emirates NBD Noon CC',      'ENBD',          53,     53, 'AED', 'AED',  ''],
      ['tabby_cc',    'Tabby',                     'Tabby',        150,    700, 'AED', 'AED',  ''],
      ['tj_h5_c',     'Hiewa Loan_5 - Chinnari',  'HDFC',       19000,      0, 'INR', 'TJ',   ''],
      ['tj_h6_b',     'Hiewa Loan_6 - Bharat',    'HDFC',       14000,      0, 'INR', 'TJ',   ''],
      ['tj_h6_mv',    'Hiewa Loan_6 - Tj',         'Money View', 11500,      0, 'INR', 'TJ',   ''],
      ['tj_h7',       'Hiewa Loan_7 - Tj',         'Navi',       30000,      0, 'INR', 'TJ',   ''],
      ['tj_h8',       'Hiewa Loan_8 - Tj',         'HDFC',       13000,      0, 'INR', 'TJ',   ''],
      ['tj_personal', 'Personal Loan - Tj',        'HDFC',       26000,      0, 'INR', 'TJ',   ''],
      ['tj_cc',       'TJ CC Bill',                'n/a',            0,      0, 'INR', 'TJ',   'Update monthly'],
    ]);
  }
}

function setupBudgetsSheet() {
  const sheet = getOrCreateSheet(SHEETS.BUDGETS, ['Category', 'Budget_AED', 'Notes']);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(2, 1, 9, 3).setValues([
      ['Food & Dining',     400, ''],
      ['Groceries',         300, ''],
      ['Shopping',          200, ''],
      ['Transport',         150, 'Salik, fuel, taxi, RTA'],
      ['Entertainment',     100, ''],
      ['Travel',            200, ''],
      ['Bills & Utilities', 600, 'Rent + e& tracked separately'],
      ['Health',            100, ''],
      ['Other',             150, ''],
    ]);
  }
}

function setupSettingsSheet() {
  const sheet = getOrCreateSheet(SHEETS.SETTINGS, ['Key', 'Value', 'Notes']);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(2, 1, 7, 3).setValues([
      ['owner',       'Rajiv',  ''],
      ['aed_income',  13000,    'Monthly AED income'],
      ['inr_income',  256000,   'Monthly INR income'],
      ['aed_rent',    2000,     'Monthly rent AED'],
      ['aed_mobile',  500,      'e& bill AED'],
      ['tj_transfer', 113500,   'Monthly INR to send TJ'],
      ['version',     '2.0',    'FinanceOS version'],
    ]);
  }
}

// ══════════════════════════════════════════════════════════════
//  READ FUNCTIONS
// ══════════════════════════════════════════════════════════════
function getAllData() {
  return {
    expenses: getExpenses({}),
    accounts: getAccounts(),
    debts:    getDebts(),
    budgets:  getBudgets(),
    settings: getSettings()
  };
}

function getExpenses(params) {
  const sheet = ss.getSheetByName(SHEETS.EXPENSES);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 8).getValues()
    .filter(r => r[0] !== '')
    .map(r => ({
      id:       r[0].toString(),
      date:     r[1] instanceof Date ? Utilities.formatDate(r[1], Session.getScriptTimeZone(), 'yyyy-MM-dd') : r[1].toString(),
      cat:      r[2],
      amount:   r[3],
      currency: r[4],
      account:  r[5],
      note:     r[6],
      timestamp:r[7]
    }))
    .filter(e => !params.month || e.date.startsWith(params.month));
}

function getAccounts() {
  const sheet = ss.getSheetByName(SHEETS.ACCOUNTS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues()
    .map(r => ({ key:r[0], name:r[1], type:r[2], currency:r[3], balance:r[4], isDebt:r[5], lastUpdated:r[6] }));
}

function getDebts() {
  const sheet = ss.getSheetByName(SHEETS.DEBTS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 8).getValues()
    .map(r => ({ key:r[0], name:r[1], bank:r[2], emi:r[3], outstanding:r[4], currency:r[5], category:r[6], notes:r[7] }));
}

function getBudgets() {
  const sheet = ss.getSheetByName(SHEETS.BUDGETS);
  if (!sheet || sheet.getLastRow() <= 1) return {};
  const obj = {};
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues()
    .forEach(r => { if (r[0]) obj[r[0]] = r[1]; });
  return obj;
}

function getSettings() {
  const sheet = ss.getSheetByName(SHEETS.SETTINGS);
  if (!sheet || sheet.getLastRow() <= 1) return {};
  const obj = {};
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues()
    .forEach(r => { if (r[0]) obj[r[0]] = r[1]; });
  return obj;
}

// ══════════════════════════════════════════════════════════════
//  WRITE FUNCTIONS
// ══════════════════════════════════════════════════════════════
function addExpense(exp) {
  const sheet = ss.getSheetByName(SHEETS.EXPENSES);
  const id = Date.now().toString();
  const ts = new Date().toISOString();
  sheet.appendRow([id, exp.date, exp.cat, exp.amount, exp.currency, exp.account||'', exp.note||'', ts]);
  const row = sheet.getLastRow();
  sheet.getRange(row, 4).setNumberFormat('#,##0.00').setFontColor(exp.currency === 'INR' ? '#a78bfa' : '#4f8ef7');
  return { id, timestamp: ts };
}

function deleteExpense(id) {
  const sheet = ss.getSheetByName(SHEETS.EXPENSES);
  const vals = sheet.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (vals[i][0].toString() === id.toString()) { sheet.deleteRow(i + 1); return { deleted: true }; }
  }
  return { deleted: false };
}

function updateAccount(key, value) {
  const sheet = ss.getSheetByName(SHEETS.ACCOUNTS);
  const vals = sheet.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (vals[i][0] === key) {
      sheet.getRange(i+1, 5).setValue(value);
      sheet.getRange(i+1, 7).setValue(new Date().toISOString());
      return { updated: true };
    }
  }
  return { updated: false };
}

function updateDebt(key, value) {
  const sheet = ss.getSheetByName(SHEETS.DEBTS);
  const vals = sheet.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (vals[i][0] === key) { sheet.getRange(i+1, 5).setValue(value); return { updated: true }; }
  }
  return { updated: false };
}

function updateBudget(cat, value) {
  const sheet = ss.getSheetByName(SHEETS.BUDGETS);
  const vals = sheet.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (vals[i][0] === cat) { sheet.getRange(i+1, 2).setValue(value); return { updated: true }; }
  }
  sheet.appendRow([cat, value, '']);
  return { added: true };
}

// ══════════════════════════════════════════════════════════════
//  TEST — Run after setupSheets to verify everything is working
// ══════════════════════════════════════════════════════════════
function testScript() {
  const accounts = getAccounts();
  const debts    = getDebts();
  const budgets  = getBudgets();
  SpreadsheetApp.getUi().alert(
    'TEST RESULTS\n\n' +
    'Accounts: ' + accounts.length + ' rows\n' +
    'Debts: '    + debts.length    + ' rows\n' +
    'Budgets: '  + Object.keys(budgets).length + ' categories\n\n' +
    (accounts.length >= 10 && debts.length >= 20 ? '✅ All good! Ready to deploy.' : '⚠ Some sheets may be empty. Re-run setupSheets.')
  );
}
