// Спільний код: доступ до Google Таблиці через сервісний акаунт.
const { google } = require('googleapis');

const SHEET_ID = process.env.GOOGLE_SHEET_ID || '1mE-5y7A8OVs50TWtgcggreb3V72jqbLitUBnVGNEX3E';
const TAB = process.env.SHEET_TAB || 'Гра';
const HEADER = ['Час', 'Ім’я', 'Вагон', 'Купе', 'Квиток', 'Бали', 'Подія', 'Деталі', 'Сесія'];

function credentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const j = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    return { email: j.client_email, key: j.private_key };
  }
  return {
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || process.env.GOOGLE_CLIENT_EMAIL,
    key: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };
}

let sheetsP = null, tabReady = false;
async function sheets() {
  if (!sheetsP) {
    const { email, key } = credentials();
    const auth = new google.auth.JWT({ email, key, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
    sheetsP = auth.authorize().then(() => google.sheets({ version: 'v4', auth }));
  }
  return sheetsP;
}

async function ensureTab(api) {
  if (tabReady) return;
  const meta = await api.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
  const has = (meta.data.sheets || []).some(s => s.properties.title === TAB);
  if (!has) {
    await api.spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests: [{ addSheet: { properties: { title: TAB } } }] } });
    await api.spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: `'${TAB}'!A1:I1`, valueInputOption: 'RAW', requestBody: { values: [HEADER] } });
  }
  tabReady = true;
}

module.exports = { sheets, ensureTab, SHEET_ID, TAB };
