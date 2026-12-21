// GET /api/results — табло бере звідси бали по кожному учаснику й по купе.
const { sheets, ensureTab, SHEET_ID, TAB } = require('./_sheet');

const key = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const api = await sheets();
    await ensureTab(api);
    const r = await api.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: `'${TAB}'!A2:I` });
    const rows = r.data.values || [];
    const map = new Map();
    for (const [time, name, wagon, coupe, seat, score, event, detail] of rows) {
      const k = key(name);
      if (!k) continue;
      const p = map.get(k) || { name: String(name).trim(), coupe: 0, wagon: '', seat: '', score: 0, finished: false, last: '', time: '' };
      p.name = String(name).trim();
      if ([1, 2, 3, 4].includes(+coupe)) p.coupe = +coupe;
      if (wagon) p.wagon = wagon;
      if (seat) p.seat = seat;
      const sc = parseInt(score, 10);
      if (!isNaN(sc)) p.score = sc;
      if (/фініш/i.test(event || '')) p.finished = true;
      p.last = [event, detail].filter(Boolean).join(': ');
      p.time = time;
      map.set(k, p);
    }
    const players = [...map.values()];
    const coupes = [1, 2, 3, 4].map(c => {
      const ps = players.filter(p => p.coupe === c);
      return { coupe: c, total: ps.reduce((a, p) => a + p.score, 0), count: ps.length };
    });
    res.status(200).json({ ok: true, updated: new Date().toISOString(), players, coupes });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: String(e.message || e) });
  }
};
