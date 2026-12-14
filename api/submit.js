// POST /api/submit — гра надсилає сюди кожну подію гравця (старт, реєстрація, завдання, фініш).
const { sheets, ensureTab, SHEET_ID, TAB } = require('./_sheet');

const clean = (v, n = 200) => {
  let s = String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // щоб текст не став формулою
  return s;
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const name = clean(b.name, 60);
    if (!name) return res.status(400).json({ ok: false, error: 'name required' });
    const coupe = [1, 2, 3, 4].includes(+b.coupe) ? +b.coupe : '';
    const score = Math.max(0, Math.min(500, parseInt(b.score, 10) || 0));
    const time = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kiev' });
    const row = [time, name, clean(b.wagon, 10), coupe, clean(b.seat, 12), score, clean(b.event, 30), clean(b.detail, 900), clean(b.sid, 16)];
    const api = await sheets();
    await ensureTab(api);
    await api.spreadsheets.values.append({
      spreadsheetId: SHEET_ID, range: `'${TAB}'!A:I`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [row] },
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: String(e.message || e) });
  }
};
