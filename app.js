/* Tâm hồn ăn uống – app.js  (đọc STYLE.md trước khi sửa giao diện) */
(() => {
'use strict';
const CFG = window.TAMHON_CONFIG || {}, SEED = window.TAMHON_SEED || { recipes: [], staples: [] };
const LS = 'tamhon_v1', LSUI = 'tamhon_ui';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const svg = (id, cls = '') => `<svg class="${cls}"><use href="#${id}"/></svg>`;

/* ================= NGÀY THÁNG ================= */
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pkey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => dkey(new Date());
const addDays = (k, n) => { const d = pkey(k); d.setDate(d.getDate() + n); return dkey(d); };
const fmt = k => { const d = pkey(k); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const fmtS = k => { const d = pkey(k); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DOWL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const dow = k => pkey(k).getDay();
const weekStart = k => { const d = pkey(k); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dkey(d); };
const diffDays = (a, b) => Math.round((pkey(b) - pkey(a)) / 864e5);
const SLOTS = { trua: 'Trưa', toi: 'Tối' };

/* ================= LƯU TRỮ TRÊN MÁY ================= */
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.docs) return Object.assign({ queue: [], lastPull: null, groupId: null, groupName: null, invite: null }, s); } catch (e) {}
  return { docs: {}, queue: [], lastPull: null, groupId: null, groupName: null, invite: null };
}
function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
function put(id, kind, data, deleted = false) {
  S.docs[id] = { id, kind, data, deleted, updated_at: new Date().toISOString() };
  if (!S.queue.includes(id)) S.queue.push(id);
  save(); scheduleSync();
}
function remove(id) { const d = S.docs[id]; put(id, d ? d.kind : 'x', d ? d.data : {}, true); }
const docsOf = kind => Object.values(S.docs).filter(d => d.kind === kind && !d.deleted);

let UI = Object.assign({ tab: 'tu', zone: 'all', rf: 'all', rq: '', tq: '', cal: 'tuan', cur: today(), range: 'tuan' }, (() => { try { return JSON.parse(localStorage.getItem(LSUI)) || {}; } catch (e) { return {}; } })());
UI.cur = UI.cur || today();
UI.tq = ''; UI.rq = ''; // mở app lại thì luôn bỏ ô tìm kiếm cũ, tránh tưởng mất dữ liệu
const saveUI = () => { try { localStorage.setItem(LSUI, JSON.stringify(UI)); } catch (e) {} };

/* ================= CÀI ĐẶT ================= */
function settings() { const d = S.docs['setting:main']; return Object.assign({ people: 2, staples: SEED.staples }, d && !d.deleted ? d.data : {}); }
function setSettings(p) { put('setting:main', 'setting', Object.assign(settings(), p)); }

/* ================= ĐƠN VỊ & TÊN ================= */
const UNITS = ['g', 'kg', 'ml', 'lít', 'quả', 'trái', 'củ', 'bó', 'cây', 'miếng', 'tép', 'gói', 'hộp', 'chai', 'lon', 'muỗng', 'thìa', 'con', 'lá', 'tai', 'bắp', 'vỉ', 'khay', 'túi', 'bịch', 'hũ', 'phần', 'lạng', 'gr', 'l'];
function normUnit(u) {
  u = (u || '').toLowerCase().trim();
  if (['g', 'gr', 'gram', 'gam', 'gờ'].includes(u)) return ['g', 1];
  if (['kg', 'ký', 'kí', 'kilo', 'cân'].includes(u)) return ['g', 1000];
  if (u === 'lạng') return ['g', 100];
  if (u === 'ml') return ['ml', 1];
  if (['l', 'lít', 'lit', 'liter'].includes(u)) return ['ml', 1000];
  if (u === 'trái') return ['quả', 1];
  if (u === 'thìa') return ['muỗng', 1];
  return [u, 1];
}
const toBase = (q, u) => { const [b, f] = normUnit(u); return { q: (+q || 0) * f, u: b }; };
const num = x => { const r = Math.round(x * 100) / 100; return String(r).replace('.', ','); };
function fmtQty(q, u) {
  if (q === '' || q == null || isNaN(+q)) return u ? u : '';
  const x = +q;
  if (u === 'g' && x >= 1000) return num(x / 1000) + ' kg';
  if (u === 'ml' && x >= 1000) return num(x / 1000) + ' lít';
  return num(x) + (u ? ' ' + u : '');
}
const parseNum = s => { s = String(s ?? '').trim().replace(',', '.'); if (!s) return ''; if (s.includes('/')) { const [a, b] = s.split('/'); return (+a) / (+b || 1); } const n = +s; return isNaN(n) ? '' : n; };
const norm = s => (s || '').toLowerCase().normalize('NFC').replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
const alts = s => norm(s).split(/\s*[\/+,]\s*|\s+hoặc\s+/).map(x => x.trim()).filter(Boolean);
function nameMatch(a, b) {
  if (!a || !b) return false; if (a === b) return true;
  const aw = a.split(' '), bw = b.split(' ');
  const pre = (x, y) => x.length <= y.length && x.every((w, i) => w === y[i]);
  return pre(bw, aw) || pre(aw, bw);
}
function parseLine(s) {
  s = String(s).replace(/^[\s\-•*·–]+/, '').trim(); if (!s) return null;
  let m = s.match(/^(\d+(?:[.,]\d+)?(?:\/\d+)?)\s*([^\s\d]+)?\s+(.+)$/);
  if (m && (!m[2] || UNITS.includes(m[2].toLowerCase()))) return { name: m[3].trim(), qty: parseNum(m[1]), unit: (m[2] || '').toLowerCase() };
  m = s.match(/^(.*?)[\s:\-–]*(\d+(?:[.,]\d+)?(?:\/\d+)?)\s*([^\d]*)$/);
  if (m && m[1].trim()) return { name: m[1].replace(/[\s:\-–]+$/, '').trim(), qty: parseNum(m[2]), unit: m[3].trim().split(/\s+/)[0].toLowerCase() };
  return { name: s, qty: '', unit: '' };
}

/* ================= TỦ NHÀ ================= */
const ZONES = [['mat', 'Ngăn mát', '🥬'], ['dongmem', 'Ngăn đông mềm', '🧊'], ['dong', 'Ngăn đông', '❄️'], ['kho', 'Tủ đồ khô', '🫙']];
const zoneName = z => (ZONES.find(x => x[0] === z) || ZONES[0])[1];
function guessZone(n) {
  n = norm(n);
  if (/trứng|đậu hũ|sữa|rau|cải|cà |cà$|hành|tỏi|gừng|sả|ớt/.test(n) && !/khô/.test(n)) return 'mat';
  if (/khô|gạo|bột|mì|miến|nui|đường|nước mắm|tương|sốt|dầu|hạt|mè|tiêu|muối|hộp|gói|chai|lon|rong biển|nếp|bánh tráng|cà phê/.test(n)) return 'kho';
  if (/thịt|sườn|cá|tôm|mực|cua|gà|bò|heo|nạc|ba rọi|ba chỉ|hàu|nghêu|sò|ốc|giò|chả|xương|gan|vịt|nạm|cánh/.test(n)) return 'dongmem';
  return 'mat';
}
const items = () => docsOf('item');
const hasStock = it => it.data.qty === '' || it.data.qty == null || +it.data.qty > 0;
function staples() { return (settings().staples || []).map(norm).filter(Boolean); }
function isStaple(name) { const st = staples(); return alts(name).some(a => st.some(s => nameMatch(a, s))); }
function matchItems(name, pool) { const al = alts(name); return (pool || items()).filter(it => hasStock(it) && al.some(a => nameMatch(a, norm(it.data.name)))); }

function checkIng(ing, mult, pool) {
  if (isStaple(ing.n)) return { st: 'staple' };
  const its = matchItems(ing.n, pool);
  const hasQ = ing.q !== '' && ing.q != null && !isNaN(+ing.q);
  const need = hasQ ? toBase(+ing.q * mult, ing.u) : null;
  if (!its.length) return { st: 'none', need, miss: need, its };
  if (!need) return { st: 'ok', its };
  let have = 0, other = false;
  its.forEach(it => { if (it.data.qty === '' || it.data.qty == null) { other = true; return; } const b = toBase(it.data.qty, it.data.unit); if (b.u === need.u) have += b.q; else other = true; });
  if (have >= need.q - 1e-9 || (other && have === 0)) return { st: 'ok', need, have, its };
  return { st: 'short', need, have, miss: { q: need.q - have, u: need.u }, its };
}
/* Tủ còn lại: trừ trước nguyên liệu của các bữa đã lên lịch (từ hôm nay, chưa nấu) */
function reserve() {
  const people = settings().people, t = today();
  const pool = items().map(it => ({ id: it.id, kind: 'item', data: Object.assign({}, it.data) }));
  const used = {};
  docsOf('meal').map(d => d.data).filter(m => m.date >= t && !m.cooked).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot)).forEach(m => m.dishes.forEach(ds => {
    const r = ds.rid && recipeById(ds.rid); if (!r) return; const mult = people / (r.servings || 2);
    (r.ingredients || []).forEach(i => {
      if (isStaple(i.n) || i.q === '' || i.q == null || isNaN(+i.q)) return;
      const need = toBase(+i.q * mult, i.u);
      matchItems(i.n, pool).forEach(it => {
        if (need.q <= 1e-9 || it.data.qty === '' || it.data.qty == null) return;
        const b = toBase(it.data.qty, it.data.unit); if (b.u !== need.u) return;
        const take = Math.min(b.q, need.q); need.q -= take; used[it.id] = (used[it.id] || 0) + take;
        it.data.qty = Math.round((b.q - take) / normUnit(it.data.unit)[1] * 1000) / 1000;
      });
    });
  }));
  return { pool, used };
}
const availPool = () => reserve().pool;
function recipeStatus(r, people, pool) {
  const mult = (people || settings().people) / (r.servings || 2);
  const rows = (r.ingredients || []).map(i => ({ i, c: checkIng(i, mult, pool) }));
  const real = rows.filter(x => x.c.st !== 'staple');
  const missing = real.filter(x => x.c.st === 'none' || x.c.st === 'short');
  const soon = real.some(x => x.c.its && x.c.its.some(it => it.data.exp && diffDays(today(), it.data.exp) <= 2));
  return { rows, total: real.length, miss: missing.length, missing, mult, soon };
}
function readyBadge(r, pool) {
  if (!(r.ingredients || []).length) return `<span class="badge b-info">Chưa có công thức</span>`;
  const s = recipeStatus(r, null, pool);
  if (!s.miss) return `<span class="badge b-ok">Đủ đồ</span>`;
  return `<span class="badge ${s.miss <= 2 ? 'b-warn' : 'b-bad'}">Thiếu ${s.miss}</span>`;
}

/* ================= CÔNG THỨC ================= */
function recipes() {
  const map = {};
  SEED.recipes.forEach(r => map[r.id] = r);
  for (const d of Object.values(S.docs)) if (d.kind === 'recipe') { const rid = d.id.slice(2); if (d.deleted) delete map[rid]; else map[rid] = d.data; }
  return Object.values(map);
}
const recipeById = id => recipes().find(r => r.id === id);
const TYPES = { man: 'Mặn', canh: 'Canh', rau: 'Rau', khac: 'Khác' };
const typeBadge = t => `<span class="badge b-${t || 'khac'}">${TYPES[t] || 'Khác'}</span>`;

/* ================= BỮA ĂN ================= */
const mealId = (d, s) => `m:${d}:${s}`;
function meal(d, s) { const x = S.docs[mealId(d, s)]; return x && !x.deleted ? x.data : { date: d, slot: s, dishes: [], cooked: false }; }
function setMeal(d, s, m) { m.date = d; m.slot = s; if (!m.dishes.length && !m.cooked) remove(mealId(d, s)); else put(mealId(d, s), 'meal', m); }
function addDish(d, s, dish) { const m = meal(d, s); m.dishes = m.dishes.concat([dish]); setMeal(d, s, m); }
const dishLabel = m => m.dishes.length ? m.dishes.map(x => esc(x.name)).join(' · ') : '';

/* ================= TÍNH ĐỒ CẦN MUA ================= */
function rangeOf(key) {
  const t = today();
  if (key === 'homnay') return [t, t, 'Hôm nay'];
  if (key === 'ngaymai') return [addDays(t, 1), addDays(t, 1), 'Ngày mai'];
  if (key === 'tuansau') { const a = addDays(weekStart(t), 7); return [a, addDays(a, 6), 'Tuần sau']; }
  if (key && key.startsWith('d:')) { const k = key.slice(2); return [k, k, fmt(k)]; }
  if (key && key.startsWith('w:')) { const a = key.slice(2); return [a, addDays(a, 6), 'Tuần ' + fmtS(a)]; }
  const a = weekStart(t); return [a, addDays(a, 6), 'Tuần này'];
}
function shoppingFor(a, b) {
  const people = settings().people, agg = {}, meals = [];
  docsOf('meal').forEach(d => { const m = d.data; if (m.date >= a && m.date <= b && !m.cooked) meals.push(m); });
  meals.forEach(m => m.dishes.forEach(ds => {
    const r = ds.rid && recipeById(ds.rid); if (!r) return;
    const mult = people / (r.servings || 2);
    (r.ingredients || []).forEach(i => {
      if (isStaple(i.n)) return;
      const hasQ = i.q !== '' && i.q != null && !isNaN(+i.q);
      const b = hasQ ? toBase(+i.q * mult, i.u) : { q: 0, u: '' };
      const key = alts(i.n)[0] + '|' + b.u;
      if (!agg[key]) agg[key] = { n: i.n, q: 0, u: b.u, hasQ, dishes: new Set() };
      agg[key].q += b.q; agg[key].hasQ = agg[key].hasQ || hasQ; agg[key].dishes.add(r.name);
    });
  }));
  const need = [], have = [];
  Object.values(agg).forEach(x => {
    const c = checkIng({ n: x.n, q: x.hasQ ? x.q : '', u: x.u }, 1);
    const row = Object.assign({}, x, { dishes: [...x.dishes], c });
    (c.st === 'ok' ? have : need).push(row);
  });
  need.sort((p, q) => p.n.localeCompare(q.n, 'vi')); have.sort((p, q) => p.n.localeCompare(q.n, 'vi'));
  return { meals, need, have };
}

/* ================= SUPABASE & ĐỒNG BỘ ================= */
let sb = null, session = null, syncing = false, syncTimer = null, syncErr = '';
try { if (window.supabase && CFG.supabaseUrl && CFG.supabaseKey) sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); } catch (e) { sb = null; }

function setSync() {
  const el = $('#sync'); if (!el) return;
  let t = '', c = '';
  const n = S.queue.length;
  if (!sb) t = 'Lưu trên máy';
  else if (!session) t = 'Chưa đăng nhập';
  else if (!S.groupId) t = 'Chưa có nhà';
  else if (!navigator.onLine) { t = n ? `Chờ mạng (${n})` : 'Ngoại tuyến'; c = 'wait'; }
  else if (syncing) t = 'Đang đồng bộ…';
  else if (syncErr) { t = 'Lỗi đồng bộ'; c = 'wait'; }
  else if (n) { t = `Chờ gửi (${n})`; c = 'wait'; }
  else { t = 'Đã đồng bộ ✓'; c = 'ok'; }
  el.textContent = t; el.className = 'sync ' + c;
  const sub = $('#subtitle'); if (sub) sub.textContent = S.groupName || (session ? 'Chưa có nhà' : 'Nhà mình');
}
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 900); setSync(); }
async function sync() {
  if (!sb || !session || !S.groupId || syncing || !navigator.onLine) return setSync();
  syncing = true; syncErr = ''; setSync();
  try {
    // 1) gửi thay đổi trên máy lên
    while (S.queue.length) {
      const ids = S.queue.slice(0, 200), snap = {};
      const rows = ids.map(id => S.docs[id]).filter(Boolean).map(d => { snap[d.id] = d.updated_at; return { group_id: S.groupId, id: d.id, kind: d.kind, data: d.data, deleted: !!d.deleted }; });
      if (rows.length) { const { error } = await sb.from('tamhon_docs').upsert(rows, { onConflict: 'group_id,id' }); if (error) throw error; }
      S.queue = S.queue.filter(id => !ids.includes(id) || (S.docs[id] && S.docs[id].updated_at !== snap[id]));
      save(); if (ids.every(id => S.queue.includes(id))) break;
    }
    // 2) kéo thay đổi của người khác về
    let changed = false, more = true;
    while (more) {
      let q = sb.from('tamhon_docs').select('id,kind,data,deleted,updated_at').eq('group_id', S.groupId).order('updated_at', { ascending: true }).limit(1000);
      if (S.lastPull) q = q.gt('updated_at', new Date(new Date(S.lastPull).getTime() - 10000).toISOString());
      const { data, error } = await q; if (error) throw error;
      for (const r of data) {
        if (!S.queue.includes(r.id)) { const l = S.docs[r.id]; if (!l || JSON.stringify(l.data) !== JSON.stringify(r.data) || l.deleted !== r.deleted) changed = true; S.docs[r.id] = { id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updated_at: r.updated_at }; }
        if (!S.lastPull || new Date(r.updated_at) > new Date(S.lastPull)) S.lastPull = r.updated_at;
      }
      more = data.length === 1000;
    }
    save(); if (changed) render();
  } catch (e) { syncErr = (e && e.message) || 'lỗi'; console.warn('sync', e); }
  syncing = false; setSync();
}
async function afterLogin() {
  try {
    await sb.rpc('tamhon_accept_invites');
    const { data, error } = await sb.from('tamhon_members').select('group_id, tamhon_groups(id,name,invite_code)').eq('user_id', session.user.id);
    if (error) throw error;
    const gs = (data || []).map(x => x.tamhon_groups).filter(Boolean);
    const cur = gs.find(g => g.id === S.groupId);
    if (cur) { S.groupName = cur.name; S.invite = cur.invite_code; save(); }
    else if (gs.length) useGroup(gs[0], !S.groupId);
    else groupSheet();
  } catch (e) { toast('Chưa kết nối được nhóm: ' + viErr(e)); }
  setSync(); sync();
}
function useGroup(g, keepLocal) {
  if (!keepLocal) { S.docs = {}; S.queue = []; }
  else S.queue = Object.keys(S.docs);
  S.groupId = g.id; S.groupName = g.name; S.invite = g.invite_code; S.lastPull = null;
  save(); render(); sync();
}
function viErr(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/rate limit|too many/i.test(m)) return 'Supabase đang giới hạn email (khoảng 2 email/giờ cho cả app). Đợi một lúc rồi bấm gửi đúng 1 lần nhé.';
  if (/only request this after/i.test(m)) return 'Vừa gửi rồi, đợi 1 phút rồi thử lại nhé.';
  if (/invalid|expired/i.test(m) && /otp|token/i.test(m)) return 'Mã không đúng hoặc đã hết hạn.';
  if (/Mã mời/.test(m)) return 'Mã mời không đúng.';
  if (/fetch|network/i.test(m)) return 'Không có mạng.';
  return m;
}
/* Đăng nhập từ link trong email: link mở ra trình duyệt kèm "vé" đăng nhập ở cuối địa chỉ */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
let pendingTransfer = null;
(() => {
  const h = location.hash || ''; if (!/access_token=|error_code=|error=/.test(h)) return;
  const p = new URLSearchParams(h.slice(1)); history.replaceState(null, '', location.pathname + location.search);
  if (p.get('error') || p.get('error_code')) { pendingTransfer = { err: p.get('error_code') || p.get('error') }; return; }
  pendingTransfer = { at: p.get('access_token'), rt: p.get('refresh_token') };
})();
function transferSheet() {
  const t = pendingTransfer; pendingTransfer = null; if (!t) return;
  if (t.err) return openSheet(`${shead('Link đã hết hạn')}<p class="sub">Link đăng nhập này đã dùng rồi hoặc đã quá hạn. Mở app hải cẩu, bấm ⚙️ → Đăng nhập để gửi link mới nhé.</p>`);
  if (!t.at || (isIOS && !isStandalone)) {
    // iPhone: app cài ngoài màn hình chính không dùng chung đăng nhập với Safari → đưa mã để dán vào app
    openSheet(`${shead('Còn 1 bước nữa 🦭')}
      <p class="sub">Đây là trình duyệt, chưa phải app hải cẩu. Công chúa copy mã bên dưới, mở app hải cẩu ngoài màn hình chính rồi dán vào ô đăng nhập.</p>
      <input class="in" id="f-transfer" readonly value="${esc(t.rt)}" style="font-size:22px;letter-spacing:2px;text-align:center">
      <button class="btn block" style="margin-top:12px" data-act="copyTransfer">Copy mã</button>
      <p class="mini">Mã chỉ dùng được 1 lần. Không cần mở lại email.</p>`);
    return;
  }
  sb.auth.setSession({ access_token: t.at, refresh_token: t.rt }).then(({ error }) => { if (error) toast(viErr(error)); else toast('Đăng nhập thành công!'); });
}
if (sb) {
  sb.auth.onAuthStateChange((ev, s) => { const was = session; session = s; if ((ev === 'SIGNED_IN' || ev === 'TOKEN_REFRESHED') && !was && s) { closeSheet(); afterLogin(); } if (ev === 'SIGNED_OUT') { session = null; } setSync(); });
  sb.auth.getSession().then(({ data }) => { session = data.session; if (session) afterLogin(); setSync(); transferSheet(); });
}
window.addEventListener('online', () => sync());
window.addEventListener('offline', setSync);
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (sb && !session) sb.auth.getSession().then(({ data }) => { if (data.session && !session) { session = data.session; closeSheet(); afterLogin(); } }); sync(); });
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 20000);

/* ================= GIAO DIỆN CHUNG ================= */
const view = $('#view');
function render() {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  const f = { tu: renderTu, congthuc: renderRecipes, lich: renderCal, dicho: renderShop }[UI.tab] || renderTu;
  const y = window.scrollY; view.innerHTML = f(); if (render.keep) window.scrollTo(0, y); render.keep = false;
  setSync(); if (sheetRefresh) sheetRefresh();
}
const rerender = () => { render.keep = true; render(); };
let sheetRefresh = null;
function openSheet(html, refresh) {
  $('#layer').innerHTML = `<div class="veil" data-veil><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><div id="sheetBody">${html}</div></div></div>`;
  sheetRefresh = refresh || null; document.body.style.overflow = 'hidden';
}
function setSheet(html) { const b = $('#sheetBody'); if (b) { const sc = b.parentElement.scrollTop; b.innerHTML = html; b.parentElement.scrollTop = sc; } }
function closeSheet() { $('#layer').innerHTML = ''; sheetRefresh = null; document.body.style.overflow = ''; }
const shead = t => `<div class="shead"><h2>${t}</h2><button class="iconbtn" data-act="close" aria-label="Đóng">${svg('i-close')}</button></div>`;
let toastT = null;
function toast(msg, undo) {
  clearTimeout(toastT); const l = document.createElement('div'); l.className = 'toast'; l.setAttribute('role', 'status');
  l.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="btn sm">Hoàn tác</button>' : ''}`;
  document.querySelectorAll('.toast').forEach(t => t.remove()); document.body.appendChild(l);
  if (undo) l.querySelector('button').onclick = () => { undo(); l.remove(); };
  toastT = setTimeout(() => l.remove(), undo ? 6000 : 3500);
}
const emptyBox = (m, text, btn) => `<div class="empty">${svg(m, 'm')}<p>${text}</p>${btn || ''}</div>`;
const hero = (title, sub, m) => `<div class="hero"><div><h2>${title}</h2><p>${sub}</p></div>${svg(m, 'mascot')}</div>`;

/* ================= TAB: TỦ NHÀ ================= */
function expBadge(it) {
  if (!it.data.exp) return '';
  const n = diffDays(today(), it.data.exp);
  if (n < 0) return `<span class="badge b-bad">Hết hạn</span>`;
  if (n === 0) return `<span class="badge b-bad">Hết hạn hôm nay</span>`;
  if (n <= 2) return `<span class="badge b-warn">Còn ${n} ngày</span>`;
  return `<span class="badge b-info">HSD ${fmtS(it.data.exp)}</span>`;
}
function itemRow(it, used) {
  const out = !hasStock(it), u = used && used[it.id];
  const left = u ? toBase(it.data.qty, it.data.unit).q - u : null;
  return `<li class="item ${out ? 'out' : ''}">
    <button class="rowbtn col" data-act="editItem" data-id="${esc(it.id)}">
      <div class="name">${esc(it.data.name)}</div>
      <div class="row wrap" style="gap:6px"><span class="qty">${out ? 'Hết' : esc(fmtQty(it.data.qty, it.data.unit) || 'Có')}</span>${expBadge(it)}${u ? `<span class="badge ${left > 1e-9 ? 'b-info' : 'b-warn'}">còn trống ${left > 1e-9 ? esc(fmtQty(left, toBase(1, it.data.unit).u)) : '0'}</span>` : ''}</div>
    </button>
    ${it.data.qty === '' || it.data.qty == null ? '' : `<span class="step"><button data-act="dec" data-id="${esc(it.id)}" aria-label="Bớt">−</button><button data-act="inc" data-id="${esc(it.id)}" aria-label="Thêm">+</button></span>`}
  </li>`;
}
function renderTu() {
  const all = items(), q = norm(UI.tq), used = reserve().used;
  const list = all.filter(it => !q || norm(it.data.name).includes(q)).sort((a, b) => a.data.name.localeCompare(b.data.name, 'vi'));
  const soon = all.filter(it => hasStock(it) && it.data.exp && diffDays(today(), it.data.exp) <= 2);
  let h = hero('Tủ nhà', `${all.filter(hasStock).length} món đang có${soon.length ? ` · ${soon.length} món sắp hết hạn` : ''}${Object.keys(used).length ? ' · “còn trống” = sau khi trừ món đã lên lịch' : ''}`, 'm-seal');
  h += `<div class="search">${svg('i-search')}<input class="in" data-input="tq" placeholder="Tìm trong tủ…" value="${esc(UI.tq)}" aria-label="Tìm trong tủ"></div>`;
  h += `<div class="chips"><button class="chip ${UI.zone === 'all' ? 'on' : ''}" data-act="zone" data-z="all">Tất cả<b>${list.length}</b></button>` +
    ZONES.map(z => `<button class="chip ${UI.zone === z[0] ? 'on' : ''}" data-act="zone" data-z="${z[0]}">${z[2]} ${z[1]}<b>${list.filter(i => i.data.zone === z[0]).length}</b></button>`).join('') + `</div>`;
  if (q || UI.zone !== 'all') h += `<div class="card" style="background:#FFF7E3;padding:8px 14px"><div class="row"><span class="grow mini">Đang lọc${q ? ` theo “<b>${esc(UI.tq)}</b>”` : ''}${UI.zone !== 'all' ? ` · chỉ xem ${esc(zoneName(UI.zone))}` : ''} – đang hiện ${list.filter(i => UI.zone === 'all' || i.data.zone === UI.zone).length}/${all.length} món</span><button class="btn sm sun" data-act="clearFilter">Xem tất cả</button></div></div>`;
  h += `<div class="row"><button class="btn grow" data-act="addItem">+ Thêm đồ</button><button class="btn sec grow" data-act="pasteItems">Dán danh sách</button></div>`;
  if (!all.length) return h + `<div class="card">${emptyBox('m-seal', 'Tủ đang trống trơn. Thêm đồ vào để em biết nhà mình còn gì nhé!', '<button class="btn" data-act="pasteItems">Dán cả danh sách cho nhanh</button>')}</div>`;
  if (soon.length && UI.zone === 'all' && !q) h += `<div class="card" style="background:#FFF7E3"><h3>⏰ Nên nấu sớm</h3><ul class="list">${soon.map(x => itemRow(x, used)).join('')}</ul></div>`;
  ZONES.filter(z => UI.zone === 'all' || UI.zone === z[0]).forEach(z => {
    const zl = list.filter(i => (i.data.zone || 'mat') === z[0]); if (!zl.length && UI.zone === 'all') return;
    h += `<div class="card"><div class="zonehead"><span class="zi z-${z[0]}">${z[2]}</span><h3 class="grow">${z[1]}</h3><span class="sub">${zl.length} món</span></div>
      ${zl.length ? `<ul class="list">${zl.map(x => itemRow(x, used)).join('')}</ul>` : `<p class="sub">${q ? `Không có món nào khớp “${esc(UI.tq)}” ở đây.` : 'Chưa có gì ở đây.'}</p>`}</div>`;
  });
  return h;
}
function stepOf(u) { const [b, f] = normUnit(u); if (b === 'g' || b === 'ml') return f > 1 ? 0.5 : 50; return 1; }
function itemSheet(id, preset) {
  const it = id ? S.docs[id] : null, d = it ? it.data : Object.assign({ name: '', qty: '', unit: '', zone: UI.zone !== 'all' ? UI.zone : 'mat', exp: '' }, preset || {});
  openSheet(`${shead(it ? 'Sửa đồ trong tủ' : 'Thêm đồ vào tủ')}
    <label class="f" for="f-name">Tên</label><input class="in" id="f-name" value="${esc(d.name)}" placeholder="Ví dụ: Thịt ba chỉ" autocomplete="off">
    <div class="row"><div class="grow"><label class="f" for="f-qty">Số lượng</label><input class="in" id="f-qty" inputmode="decimal" value="${esc(d.qty === '' ? '' : String(d.qty).replace('.', ','))}" placeholder="500"></div>
    <div class="grow"><label class="f" for="f-unit">Đơn vị</label><input class="in" id="f-unit" list="units" value="${esc(d.unit)}" placeholder="g, quả, bó…"></div></div>
    <datalist id="units">${UNITS.map(u => `<option value="${u}">`).join('')}</datalist>
    <label class="f" for="f-zone">Để ở đâu</label><select class="in" id="f-zone">${ZONES.map(z => `<option value="${z[0]}" ${d.zone === z[0] ? 'selected' : ''}>${z[2]} ${z[1]}</option>`).join('')}</select>
    <label class="f" for="f-exp">Hạn dùng (không bắt buộc)</label><input class="in" id="f-exp" type="date" value="${esc(d.exp || '')}">
    <div class="row" style="margin-top:16px">${it ? `<button class="btn danger" data-act="delItem" data-id="${esc(id)}">Xoá</button>` : ''}<button class="btn block grow" data-act="saveItem" data-id="${esc(id || '')}">Lưu</button></div>`);
  if (!it) setTimeout(() => { const n = $('#f-name'); n && n.focus(); }, 60);
}
function pasteSheet() {
  openSheet(`${shead('Dán danh sách đồ')}
    <p class="sub">Mỗi dòng một món, ghi tên rồi số lượng. Em tự tách ra.</p>
    <textarea class="in" id="f-paste" placeholder="Thịt ba chỉ 500g&#10;Trứng gà 10 quả&#10;Rau muống 1 bó&#10;Cá basa 400g"></textarea>
    <label class="f" for="f-pz">Cất vào</label><select class="in" id="f-pz"><option value="auto">Để em tự đoán chỗ để</option>${ZONES.map(z => `<option value="${z[0]}">${z[2]} ${z[1]}</option>`).join('')}</select>
    <button class="btn block" style="margin-top:16px" data-act="savePaste">Thêm vào tủ</button>`);
}
function addToStock(name, qty, unit, zone) {
  const ex = items().find(it => norm(it.data.name) === norm(name) && (qty === '' || it.data.qty === '' || toBase(1, it.data.unit).u === toBase(1, unit).u));
  if (ex && qty !== '' && ex.data.qty !== '' && ex.data.qty != null) {
    const prev = JSON.parse(JSON.stringify(ex.data));
    const nb = toBase(ex.data.qty, ex.data.unit).q + toBase(qty, unit).q; const [, f] = normUnit(ex.data.unit);
    put(ex.id, 'item', Object.assign({}, ex.data, { qty: Math.round(nb / f * 100) / 100 }));
    return () => put(ex.id, 'item', prev);
  }
  if (ex && !hasStock(ex)) { const prev = JSON.parse(JSON.stringify(ex.data)); put(ex.id, 'item', Object.assign({}, ex.data, { qty, unit })); return () => put(ex.id, 'item', prev); }
  const id = 'i:' + uid(); put(id, 'item', { name, qty, unit, zone: zone || guessZone(name), exp: '' });
  return () => remove(id);
}

/* ================= TAB: CÔNG THỨC ================= */
function renderRecipes() {
  const pool = availPool(), q = norm(UI.rq);
  let list = recipes();
  if (q) list = list.filter(r => norm(r.name).includes(q) || (r.ingredients || []).some(i => norm(i.n).includes(q)));
  const f = UI.rf;
  if (TYPES[f]) list = list.filter(r => r.type === f);
  if (f === 'notion') list = list.filter(r => r.src === 'notion');
  if (f === 'nha') list = list.filter(r => r.src !== 'notion');
  if (f === 'ready') list = list.filter(r => (r.ingredients || []).length && !recipeStatus(r, null, pool).miss);
  list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const chips = [['all', 'Tất cả'], ['ready', '✨ Nấu được ngay'], ['man', 'Mặn'], ['canh', 'Canh'], ['rau', 'Rau'], ['khac', 'Khác'], ['notion', 'Từ Notion'], ['nha', 'Cơm nhà']];
  let h = hero('Công thức', `${recipes().length} món · ${recipes().filter(r => r.src === 'notion').length} món từ Notion`, 'm-mermaid');
  h += `<div class="search">${svg('i-search')}<input class="in" data-input="rq" placeholder="Tìm món hoặc nguyên liệu…" value="${esc(UI.rq)}" aria-label="Tìm công thức"></div>`;
  h += `<div class="chips">${chips.map(c => `<button class="chip ${f === c[0] ? 'on' : ''}" data-act="rf" data-f="${c[0]}">${c[1]}</button>`).join('')}</div>`;
  h += `<button class="btn sec block" data-act="editRecipe">+ Thêm công thức mới</button>`;
  if (!list.length) return h + `<div class="card">${emptyBox('m-mermaid', f === 'ready' ? 'Chưa có món nào đủ đồ. Thêm đồ vào tủ hoặc xem món thiếu ít nhé.' : 'Không tìm thấy món nào.')}</div>`;
  h += `<div class="card"><ul class="list">${list.map(r => `<li><button class="rowbtn" data-act="recipe" data-id="${esc(r.id)}">
    <span class="emoji">${esc(r.emoji || '🍽️')}</span><span class="grow"><span class="name">${esc(r.name)}</span><br><span class="row wrap" style="gap:6px">${typeBadge(r.type)}${readyBadge(r, pool)}</span></span>${svg('i-right', 'chev')}</button></li>`).join('')}</ul></div>`;
  return h;
}
let rPeople = null;
function recipeSheet(id) {
  rPeople = settings().people;
  const draw = () => {
    const r = recipeById(id); if (!r) return closeSheet();
    const s = recipeStatus(r, rPeople, availPool());
    const rows = s.rows.map(({ i, c }) => {
      const q = i.q !== '' && i.q != null && !isNaN(+i.q) ? (() => { const b = toBase(+i.q * s.mult, i.u); return normUnit(i.u)[1] > 1 || ['g', 'ml'].includes(b.u) ? fmtQty(b.q, b.u) : fmtQty(+i.q * s.mult, i.u); })() : '';
      const st = c.st === 'staple' ? `<span class="badge b-info">Gia vị</span>` : c.st === 'ok' ? `<span class="badge b-ok">Có</span>` : c.st === 'short' ? `<span class="badge b-warn">Thiếu ${esc(fmtQty(c.miss.q, c.miss.u))}</span>` : `<span class="badge b-bad">Thiếu</span>`;
      return `<li><span class="grow"><span class="name">${esc(i.n)}</span> <span class="qty">${esc(q)}</span></span>${st}</li>`;
    }).join('');
    setSheet(`${shead(`${esc(r.emoji || '🍽️')} ${esc(r.name)}`)}
      <div class="row wrap">${typeBadge(r.type)}${r.src === 'notion' ? '<span class="badge b-info">Từ Notion</span>' : ''}${(r.ingredients || []).length ? (s.miss ? `<span class="badge b-warn">Thiếu ${s.miss} thứ</span>` : `<span class="badge b-ok">Đủ đồ để nấu</span>`) : ''}</div>
      <div class="row" style="margin-top:12px"><span class="grow name">Nấu cho</span><span class="step"><button data-act="rp" data-d="-1" aria-label="Bớt người">−</button><span>${rPeople} người</span><button data-act="rp" data-d="1" aria-label="Thêm người">+</button></span></div>
      ${r.src === 'notion' ? `<p class="mini">Công thức gốc trong Notion ghi cho khoảng ${r.servings || 4} người; em tự chia lại theo số người.</p>` : ''}
      <h3 style="margin-top:14px">Nguyên liệu</h3><p class="mini">“Có/Thiếu” tính theo tủ còn lại, đã trừ các món khác trong lịch.</p>
      ${rows ? `<ul class="list">${rows}</ul>` : '<p class="sub">Chưa có nguyên liệu. Bấm “Sửa” để thêm.</p>'}
      ${(r.steps || []).length ? `<h3 style="margin-top:14px">Cách làm</h3><ol class="steps">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${r.notion ? `<p><a href="${esc(/^https:\/\//.test(r.notion) ? r.notion : '#')}" target="_blank" rel="noopener" style="color:var(--deep);font-weight:800">Mở trang gốc trong Notion ↗</a></p>` : ''}
      <div class="row wrap" style="margin-top:14px"><button class="btn grow" data-act="planRecipe" data-id="${esc(r.id)}">Thêm vào lịch</button>${s.miss ? `<button class="btn sun grow" data-act="missToShop" data-id="${esc(r.id)}">Đồ thiếu → Đi chợ</button>` : ''}</div>
      <div class="row" style="margin-top:8px"><button class="btn sec grow" data-act="editRecipe" data-id="${esc(r.id)}">Sửa</button><button class="btn danger" data-act="delRecipe" data-id="${esc(r.id)}">Xoá</button></div>`);
  };
  openSheet('', draw); draw();
}
function recipeEditSheet(id) {
  const r = id ? recipeById(id) : { id: '', name: '', emoji: '🍲', type: 'man', servings: 2, ingredients: [], steps: [], notion: '' };
  const ingText = (r.ingredients || []).map(i => `${i.n}${i.q !== '' && i.q != null ? ' ' + String(i.q).replace('.', ',') : ''}${i.u ? ' ' + i.u : ''}`).join('\n');
  openSheet(`${shead(id ? 'Sửa công thức' : 'Công thức mới')}
    <div class="row"><div style="width:84px"><label class="f" for="r-emoji">Biểu tượng</label><input class="in" id="r-emoji" value="${esc(r.emoji || '')}" maxlength="4"></div>
    <div class="grow"><label class="f" for="r-name">Tên món</label><input class="in" id="r-name" value="${esc(r.name)}" placeholder="Ví dụ: Canh chua cá lóc"></div></div>
    <div class="row"><div class="grow"><label class="f" for="r-type">Loại</label><select class="in" id="r-type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="grow"><label class="f" for="r-serv">Công thức cho mấy người</label><input class="in" id="r-serv" inputmode="numeric" value="${esc(r.servings || 2)}"></div></div>
    <label class="f" for="r-ing">Nguyên liệu – mỗi dòng: tên + số lượng</label>
    <textarea class="in" id="r-ing" placeholder="Sườn non 500g&#10;Cà chua 2 quả&#10;Hành lá 2 cây">${esc(ingText)}</textarea>
    <p class="mini">Gia vị cơ bản (muối, đường, nước mắm…) không cần ghi, em coi như nhà luôn có.</p>
    <label class="f" for="r-steps">Cách làm – mỗi dòng một bước</label>
    <textarea class="in" id="r-steps">${esc((r.steps || []).join('\n'))}</textarea>
    <label class="f" for="r-link">Link Notion (không bắt buộc)</label><input class="in" id="r-link" value="${esc(r.notion || '')}" placeholder="https://…">
    <button class="btn block" style="margin-top:16px" data-act="saveRecipe" data-id="${esc(id || '')}">Lưu công thức</button>`);
}

/* ================= TAB: LỊCH ================= */
function slotBtn(d, s) {
  const m = meal(d, s);
  return `<button class="slot ${m.dishes.length ? '' : 'empty'} ${m.cooked ? 'cooked' : ''}" data-act="slot" data-date="${d}" data-slot="${s}">
    <span class="sl">${s === 'trua' ? '☀️' : '🌙'} ${SLOTS[s]}${m.cooked ? ' <span class="badge b-ok">Đã nấu</span>' : ''}</span>
    <span class="dish">${dishLabel(m) || '+ Thêm món'}</span></button>`;
}
function renderCal() {
  const cur = UI.cur, mode = UI.cal;
  let label = '';
  if (mode === 'thang') { const d = pkey(cur); label = `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`; }
  else if (mode === 'tuan') { const a = weekStart(cur); label = `${fmtS(a)} – ${fmtS(addDays(a, 6))}`; }
  else label = `${DOWL[dow(cur)]}, ${fmt(cur)}`;
  let h = hero('Lịch ăn', 'Lên thực đơn trưa & tối, mỗi bữa 1 mặn + 1 canh', 'm-otter');
  h += `<div class="seg" role="tablist">${[['thang', 'Tháng'], ['tuan', 'Tuần'], ['ngay', 'Ngày']].map(([k, v]) => `<button class="${mode === k ? 'on' : ''}" data-act="calMode" data-m="${k}">${v}</button>`).join('')}</div>
    <div class="calnav"><button class="iconbtn" data-act="calMove" data-d="-1" aria-label="Trước">${svg('i-left')}</button><h3>${label}</h3><button class="iconbtn" data-act="calMove" data-d="1" aria-label="Sau">${svg('i-right')}</button></div>`;
  if (cur !== today()) h += `<div style="text-align:center;margin:-4px 0 6px"><button class="chip" data-act="calToday">Về hôm nay</button></div>`;
  if (mode === 'thang') {
    const d = pkey(cur), first = dkey(new Date(d.getFullYear(), d.getMonth(), 1)), start = weekStart(first);
    h += `<div class="month">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<div class="dow">${x}</div>`).join('')}`;
    for (let i = 0; i < 42; i++) {
      const k = addDays(start, i), kd = pkey(k); if (i === 35 && kd.getMonth() !== d.getMonth()) break;
      const t = meal(k, 'trua'), o = meal(k, 'toi');
      h += `<button class="mday ${kd.getMonth() !== d.getMonth() ? 'other' : ''} ${k === today() ? 'today' : ''}" data-act="openDay" data-date="${k}" aria-label="${fmt(k)}">${kd.getDate()}
        <span class="dots">${t.dishes.length ? `<i class="pip ${t.cooked ? 'c' : 't'}"></i>` : ''}${o.dishes.length ? `<i class="pip ${o.cooked ? 'c' : 'o'}"></i>` : ''}</span></button>`;
    }
    h += `</div><p class="mini" style="color:#fff;font-weight:700"><i class="pip t"></i> trưa · <i class="pip o"></i> tối · <i class="pip c"></i> đã nấu</p>`;
  } else if (mode === 'tuan') {
    const a = weekStart(cur);
    for (let i = 0; i < 7; i++) { const k = addDays(a, i); h += `<div class="card daycard ${k === today() ? 'today' : ''}"><div class="dhead"><h3>${DOWL[dow(k)]}</h3><span class="sub">${fmt(k)}</span><span class="grow"></span><button class="btn ghost sm" data-act="openDay" data-date="${k}">Chi tiết</button></div>${slotBtn(k, 'trua')}${slotBtn(k, 'toi')}</div>`; }
    const sh = shoppingFor(a, addDays(a, 6));
    h += `<div class="card"><div class="row"><svg class="m" style="width:56px;height:56px">${'<use href="#m-shark"/>'}</svg><div class="grow"><h3>Tuần này cần mua</h3><p class="sub">${sh.meals.length} bữa đã lên · ${sh.need.length} thứ cần mua</p></div></div><button class="btn sun block" style="margin-top:8px" data-act="goShop" data-r="w:${a}">Xem danh sách đi chợ</button></div>`;
  } else {
    ['trua', 'toi'].forEach(s => {
      const m = meal(cur, s);
      h += `<div class="card"><div class="row"><h3 class="grow">${s === 'trua' ? '☀️' : '🌙'} Bữa ${SLOTS[s].toLowerCase()}</h3>${m.cooked ? '<span class="badge b-ok">Đã nấu</span>' : ''}</div>`;
      if (m.dishes.length) h += `<ul class="list">${m.dishes.map(ds => { const r = ds.rid && recipeById(ds.rid); return `<li><span class="emoji">${esc(ds.emoji || (r && r.emoji) || '🍽️')}</span><span class="grow"><span class="name">${esc(ds.name)}</span><br><span class="row wrap" style="gap:6px">${typeBadge(ds.type)}${r ? readyBadge(r) : '<span class="badge b-info">Món tự ghi</span>'}</span></span>${r ? `<button class="btn ghost sm" data-act="recipe" data-id="${esc(r.id)}">Công thức</button>` : ''}</li>`; }).join('')}</ul>`;
      else h += emptyBox('m-otter', 'Chưa có món nào cho bữa này.');
      h += `<div class="row wrap" style="margin-top:8px"><button class="btn sec grow" data-act="slot" data-date="${cur}" data-slot="${s}">${m.dishes.length ? 'Sửa món' : '+ Thêm món'}</button><button class="btn aqua grow" data-act="suggest" data-date="${cur}" data-slot="${s}">Gợi ý</button>
        ${m.dishes.length ? `<button class="btn ${m.cooked ? 'sec' : ''} grow" data-act="cooked" data-date="${cur}" data-slot="${s}">${m.cooked ? 'Bỏ “đã nấu”' : '✓ Đã nấu xong'}</button>` : ''}</div></div>`;
    });
    h += `<button class="btn sun block" data-act="goShop" data-r="d:${cur}">Đồ cần mua cho ngày ${fmtS(cur)}</button>`;
  }
  return h;
}
let slotF = { t: 'auto', q: '' };
function slotSheet(d, s) {
  slotF = { t: 'auto', q: '' };
  const draw = () => {
    const m = meal(d, s), pool = availPool();
    let t = slotF.t; if (t === 'auto') t = !m.dishes.some(x => x.type === 'man') ? 'man' : !m.dishes.some(x => x.type === 'canh') ? 'canh' : 'all';
    const q = norm(slotF.q);
    let list = recipes().filter(r => (t === 'all' || r.type === t) && (!q || norm(r.name).includes(q)));
    list = list.map(r => ({ r, s: (r.ingredients || []).length ? recipeStatus(r, null, pool).miss : 99 })).sort((a, b) => a.s - b.s || a.r.name.localeCompare(b.r.name, 'vi')).slice(0, 60);
    setSheet(`${shead(`${SLOTS[s]} · ${DOW[dow(d)]} ${fmt(d)}`)}
      ${m.dishes.length ? `<ul class="list">${m.dishes.map((x, i) => `<li><span class="emoji">${esc(x.emoji || '🍽️')}</span><span class="grow name">${esc(x.name)}</span>${typeBadge(x.type)}<button class="iconbtn" style="box-shadow:none;background:var(--badbg)" data-act="rmDish" data-i="${i}" aria-label="Bỏ món">${svg('i-close')}</button></li>`).join('')}</ul>` : '<p class="sub">Chưa có món. Chọn bên dưới nhé – thường là 1 mặn + 1 canh.</p>'}
      ${(() => { const rs = reserve(), ch = items().filter(it => rs.used[it.id]); if (!ch.length) return ''; return `<details class="card" style="background:var(--foam);box-shadow:none;margin:10px 0 0" open><summary class="name" style="cursor:pointer">🧊 Tủ còn lại sau các món đã lên lịch</summary><ul class="list">${ch.map(it => { const p = rs.pool.find(x => x.id === it.id); return `<li><span class="grow name">${esc(it.data.name)}</span><span class="for">có ${esc(fmtQty(it.data.qty, it.data.unit))}</span><span class="badge ${+p.data.qty > 0 ? 'b-ok' : 'b-warn'}">còn ${+p.data.qty > 0 ? esc(fmtQty(p.data.qty, p.data.unit)) : '0'}</span></li>`; }).join('')}</ul></details>`; })()}
      <div class="hr"></div>
      <h3>Tự ghi tên món</h3>
      <div class="row" style="margin-top:6px"><input class="in grow" id="free-name" placeholder="Ví dụ: Cá kho bà ngoại" autocomplete="off"><select class="in" id="free-type" style="width:104px">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${t === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <button class="btn sec block" style="margin-top:8px" data-act="addFree">Thêm món tự ghi</button>
      <div class="hr"></div>
      <h3>Hoặc chọn từ công thức</h3>
      <div class="chips" style="margin-top:6px">${[['man', 'Mặn'], ['canh', 'Canh'], ['rau', 'Rau'], ['khac', 'Khác'], ['all', 'Tất cả']].map(([k, v]) => `<button class="chip ${t === k ? 'on' : ''}" style="background:${t === k ? '' : 'var(--foam)'}" data-act="slotT" data-t="${k}">${v}</button>`).join('')}</div>
      <div class="search">${svg('i-search')}<input class="in" style="border-color:var(--line)" data-input="slotq" placeholder="Tìm món…" value="${esc(slotF.q)}"></div>
      <ul class="list">${list.map(({ r }) => `<li><span class="emoji">${esc(r.emoji || '🍽️')}</span><span class="grow"><span class="name">${esc(r.name)}</span><br>${readyBadge(r, pool)}</span><button class="btn sm" data-act="pickDish" data-id="${esc(r.id)}">+ Chọn</button></li>`).join('')}</ul>
      <button class="btn sun block" style="margin-top:10px" data-act="close">Xong</button>`);
  };
  slotSheet.ctx = { d, s }; openSheet('', draw); draw();
}
function cookedSheet(d, s) {
  const m = meal(d, s);
  if (m.cooked) { m.cooked = false; setMeal(d, s, m); toast('Đã bỏ đánh dấu. Đồ đã trừ khỏi tủ không tự cộng lại.'); return; }
  const people = settings().people, plan = [], pool = items().map(it => ({ id: it.id, data: Object.assign({}, it.data) }));
  m.dishes.forEach(ds => { const r = ds.rid && recipeById(ds.rid); if (!r) return; const mult = people / (r.servings || 2);
    (r.ingredients || []).forEach(i => { if (isStaple(i.n) || i.q === '' || i.q == null || isNaN(+i.q)) return; let need = toBase(+i.q * mult, i.u);
      matchItems(i.n, pool).forEach(it => { if (need.q <= 0 || it.data.qty === '' || it.data.qty == null) return; const b = toBase(it.data.qty, it.data.unit); if (b.u !== need.u) return;
        const take = Math.min(b.q, need.q); need.q -= take; const f = normUnit(it.data.unit)[1]; const left = Math.round((b.q - take) / f * 100) / 100; it.data.qty = left; plan.push({ id: it.id, name: it.data.name, take, u: b.u, left, unit: it.data.unit }); }); }); });
  const merged = {}; plan.forEach(p => { merged[p.id] = merged[p.id] ? Object.assign(merged[p.id], { take: merged[p.id].take + p.take, left: p.left }) : Object.assign({}, p); });
  const rows = Object.values(merged);
  openSheet(`${shead('Nấu xong rồi! 🎉')}
    ${rows.length ? `<p class="sub">Em sẽ trừ những thứ này khỏi tủ:</p><ul class="list">${rows.map(p => `<li><span class="grow name">${esc(p.name)}</span><span class="qty">−${esc(fmtQty(p.take, p.u))}</span><span class="badge ${p.left > 0 ? 'b-info' : 'b-warn'}">còn ${p.left > 0 ? esc(fmtQty(p.left, p.unit)) : 'hết'}</span></li>`).join('')}</ul>` : '<p class="sub">Không có nguyên liệu nào khớp với đồ trong tủ để trừ.</p>'}
    <div class="row" style="margin-top:14px"><button class="btn sec grow" data-act="cookOnly">Chỉ đánh dấu</button><button class="btn grow" data-act="cookDeduct">Trừ khỏi tủ</button></div>`);
  cookedSheet.ctx = { d, s, rows };
}

/* ================= GỢI Ý MÓN ================= */
let sugCtx = null;
function suggestSheet(d, s) {
  const hour = new Date().getHours();
  sugCtx = { d: d || today(), s: s || (hour < 14 ? 'trua' : 'toi') };
  const draw = () => {
    const pool = availPool(), { d, s } = sugCtx;
    const scored = recipes().filter(r => (r.ingredients || []).length).map(r => ({ r, st: recipeStatus(r, null, pool) })).filter(x => x.st.total > 0);
    const ready = scored.filter(x => !x.st.miss).sort((a, b) => (b.st.soon - a.st.soon) || a.r.name.localeCompare(b.r.name, 'vi'));
    const near = scored.filter(x => x.st.miss > 0 && x.st.miss <= 2 && x.st.miss < x.st.total).sort((a, b) => a.st.miss - b.st.miss || (b.st.soon - a.st.soon));
    const row = x => `<li><span class="emoji">${esc(x.r.emoji || '🍽️')}</span><span class="grow"><span class="name">${esc(x.r.name)}</span><br><span class="row wrap" style="gap:6px">${typeBadge(x.r.type)}${x.st.soon ? '<span class="badge b-warn">Dùng đồ sắp hết hạn</span>' : ''}${x.st.miss ? `<span class="mini">thiếu: ${x.st.missing.map(m => esc(m.i.n)).join(', ')}</span>` : ''}</span></span><button class="btn sm" data-act="sugAdd" data-id="${esc(x.r.id)}">+ Thêm</button></li>`;
    const grp = (arr, t) => arr.filter(x => t.includes(x.r.type));
    const cur = meal(d, s);
    setSheet(`${shead('Hôm nay nấu gì?')}
      <div class="row">${svg('m-pearl', 'm mm')}<p class="sub grow" style="margin:0">Em lục tủ nhà mình rồi gợi ý món nấu được ngay, ưu tiên đồ sắp hết hạn.</p></div>
      <div class="row" style="margin-top:8px"><span class="name grow">Thêm vào bữa</span><div class="seg" style="grid-template-columns:1fr 1fr;width:180px">${Object.entries(SLOTS).map(([k, v]) => `<button class="${s === k ? 'on' : ''}" data-act="sugSlot" data-s="${k}">${v}</button>`).join('')}</div></div>
      <p class="mini">${DOWL[dow(d)]} ${fmt(d)} · đang có: ${dishLabel(cur) || 'chưa có món'}</p>
      ${!pool.length ? emptyBox('m-seal', 'Tủ đang trống nên em chưa gợi ý được. Thêm đồ vào tủ trước nhé!', '<button class="btn" data-act="goTu">Mở Tủ nhà</button>') : `
      <h3 style="margin-top:10px">🍖 Món mặn nấu được ngay</h3>${grp(ready, ['man']).length ? `<ul class="list">${grp(ready, ['man']).slice(0, 8).map(row).join('')}</ul>` : '<p class="sub">Chưa có món mặn nào đủ đồ.</p>'}
      <h3 style="margin-top:10px">🥣 Canh & rau nấu được ngay</h3>${grp(ready, ['canh', 'rau']).length ? `<ul class="list">${grp(ready, ['canh', 'rau']).slice(0, 8).map(row).join('')}</ul>` : '<p class="sub">Chưa có món canh nào đủ đồ.</p>'}
      ${grp(ready, ['khac']).length ? `<h3 style="margin-top:10px">🍜 Món khác</h3><ul class="list">${grp(ready, ['khac']).slice(0, 5).map(row).join('')}</ul>` : ''}
      <h3 style="margin-top:10px">🛒 Chỉ thiếu 1–2 thứ</h3>${near.length ? `<ul class="list">${near.slice(0, 10).map(row).join('')}</ul>` : '<p class="sub">Không có món nào gần đủ.</p>'}`}
      <button class="btn sun block" style="margin-top:12px" data-act="close">Xong</button>`);
  };
  openSheet('', draw); draw();
}

/* ================= TAB: ĐI CHỢ ================= */
function renderShop() {
  const [a, b, lab] = rangeOf(UI.range), sh = shoppingFor(a, b), extra = docsOf('shop');
  let h = hero('Đi chợ', `${lab}: ${a === b ? fmt(a) : fmtS(a) + ' – ' + fmtS(b)} · ${sh.meals.length} bữa`, 'm-shark');
  const ch = [['homnay', 'Hôm nay'], ['ngaymai', 'Ngày mai'], ['tuan', 'Tuần này'], ['tuansau', 'Tuần sau']];
  h += `<div class="chips">${ch.map(c => `<button class="chip ${UI.range === c[0] ? 'on' : ''}" data-act="range" data-r="${c[0]}">${c[1]}</button>`).join('')}${UI.range.includes(':') ? `<button class="chip on">${esc(lab)}</button>` : ''}</div>`;
  h += `<div class="card"><div class="row"><h3 class="grow">Cần mua (${sh.need.length})</h3><button class="btn sec sm" data-act="copyShop">Copy</button></div>`;
  if (!sh.meals.length) h += emptyBox('m-shark', 'Chưa lên thực đơn cho khoảng này nên chưa có gì phải mua.', '<button class="btn" data-act="goCal">Lên thực đơn</button>');
  else if (!sh.need.length) h += emptyBox('m-shark', 'Tủ nhà đủ hết rồi, khỏi đi chợ! 🎉');
  else h += `<ul class="list">${sh.need.map((x, i) => `<li><button class="check" data-act="buy" data-i="${i}" aria-label="Đã mua ${esc(x.n)}"></button><span class="grow"><span class="name">${esc(x.n)}</span> <span class="qty">${x.hasQ ? esc(fmtQty(x.c.miss ? x.c.miss.q : x.q, x.u)) : ''}</span><br><span class="for">cho: ${x.dishes.map(esc).join(', ')}</span></span></li>`).join('')}</ul><p class="mini">Tick khi mua xong, em tự cất vào tủ.</p>`;
  h += `</div><div class="card"><h3>Mua thêm</h3><div class="row" style="margin-top:6px"><input class="in grow" id="shop-new" placeholder="Ví dụ: Sữa tươi 2 hộp" autocomplete="off"><button class="btn" data-act="addShop">Thêm</button></div>
    ${extra.length ? `<ul class="list" style="margin-top:6px">${extra.map(x => `<li><button class="check" data-act="buyExtra" data-id="${esc(x.id)}" aria-label="Đã mua ${esc(x.data.name)}"></button><span class="grow name">${esc(x.data.name)} <span class="qty">${esc(fmtQty(x.data.qty, x.data.unit))}</span></span><button class="iconbtn" style="box-shadow:none;background:var(--foam)" data-act="rmShop" data-id="${esc(x.id)}" aria-label="Xoá">${svg('i-close')}</button></li>`).join('')}</ul>` : ''}</div>`;
  if (sh.have.length) h += `<div class="card"><details><summary class="name" style="cursor:pointer;min-height:44px;display:flex;align-items:center">✅ Đã có sẵn trong tủ (${sh.have.length})</summary><ul class="list">${sh.have.map(x => `<li><span class="grow name">${esc(x.n)}</span><span class="for">${x.dishes.map(esc).join(', ')}</span></li>`).join('')}</ul></details></div>`;
  render.shop = sh;
  return h;
}
function shopText() {
  const [a, b, lab] = rangeOf(UI.range), sh = shoppingFor(a, b);
  const lines = sh.need.map(x => `- ${x.n}${x.hasQ ? ' ' + fmtQty(x.c.miss ? x.c.miss.q : x.q, x.u) : ''}`).concat(docsOf('shop').map(x => `- ${x.data.name} ${fmtQty(x.data.qty, x.data.unit)}`.trim()));
  return `🛒 Đi chợ – ${lab} (${a === b ? fmt(a) : fmtS(a) + '–' + fmtS(b)})\n${lines.join('\n') || '(không cần mua gì)'}`;
}

/* ================= CÀI ĐẶT, ĐĂNG NHẬP, NHÓM ================= */
function settingsSheet() {
  const st = settings();
  openSheet(`${shead('Cài đặt')}
    <div class="card" style="margin-top:4px;background:var(--foam);box-shadow:none">
      <h3>Tài khoản & nhà</h3>
      ${!sb ? '<p class="sub">Không tải được phần đồng bộ, app đang lưu trên máy này.</p>' : !session ? `<p class="sub">Đăng nhập bằng email để 2 vợ chồng dùng chung và không mất dữ liệu.</p><button class="btn block" data-act="login">Đăng nhập bằng email</button>` : `
        <p class="sub">Đang đăng nhập: <b>${esc(session.user.email)}</b></p>
        ${S.groupId ? `<p class="name">🏠 ${esc(S.groupName || 'Nhà mình')}</p><p class="sub">Mã mời: <b style="font-size:20px;letter-spacing:2px;color:var(--night)">${esc(S.invite || '…')}</b></p>
          <div class="row wrap"><button class="btn sm sun" data-act="copyInvite">Copy mã mời</button><button class="btn sm sec" data-act="members">Thành viên & mời</button></div>` : `<button class="btn block" data-act="groupSetup">Tạo nhà / nhập mã mời</button>`}
        <div class="row wrap" style="margin-top:8px"><button class="btn sm sec" data-act="syncNow">Đồng bộ ngay</button><button class="btn sm ghost" data-act="logout">Đăng xuất</button></div>
        ${!isStandalone ? `<button class="btn sun block" style="margin-top:8px" data-act="handoff">Chuyển đăng nhập sang app hải cẩu</button>` : ''}
        ${syncErr ? `<p class="mini" style="color:#A3221B">Lỗi gần nhất: ${esc(syncErr)}</p>` : ''}`}
    </div>
    <div class="row"><span class="grow name">Nhà mình thường ăn</span><span class="step"><button data-act="people" data-d="-1" aria-label="Bớt">−</button><span>${st.people} người</span><button data-act="people" data-d="1" aria-label="Thêm">+</button></span></div>
    <label class="f" for="f-staples">Gia vị luôn có sẵn (không tính vào đi chợ), cách nhau dấu phẩy</label>
    <textarea class="in" id="f-staples" style="min-height:90px">${esc((st.staples || []).join(', '))}</textarea>
    <button class="btn sec block" style="margin-top:8px" data-act="saveStaples">Lưu danh sách gia vị</button>
    <div class="hr"></div>
    <h3>Sao lưu dữ liệu</h3>
    <div class="row wrap" style="margin-top:8px"><button class="btn sec grow" data-act="export">Xuất file JSON</button><label class="btn sec grow" style="cursor:pointer">Nhập file JSON<input type="file" accept="application/json,.json" id="f-import" hidden></label></div>
    <div class="hr"></div>
    <h3>Cài app lên màn hình chính</h3>
    <p class="mini"><b>iPhone (Safari):</b> bấm nút Chia sẻ ⬆️ → “Thêm vào MH chính”.<br><b>Android (Chrome):</b> bấm ⋮ → “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.</p>
    <p class="mini">Phiên bản ${esc(CFG.version || '1.0.0')}</p>`);
}
let loginEmail = '';
function loginSheet(step) {
  if (step === 'code') openSheet(`${shead('Mở email để đăng nhập')}
    ${loginEmail ? `<p class="sub">Em đã gửi email tới <b>${esc(loginEmail)}</b>.</p>` : ''}
    <ol class="steps" style="font-size:16px"><li>Mở email <b>mới nhất</b> “Your sign-in link”.</li><li><b>Bấm vào</b> chữ <b>Sign in</b>. Trang web sẽ hiện một <b>mã</b>, bấm <b>Copy mã</b>.</li><li>Quay lại app này, dán mã vào ô dưới rồi bấm Xác nhận.</li></ol>
    <input class="in" id="f-code" autocomplete="one-time-code" placeholder="Dán mã vào đây">
    <button class="btn block" style="margin-top:12px" data-act="verifyCode">Xác nhận</button>
    <button class="btn ghost block" data-act="login">Gửi lại / đổi email</button>`);
  else openSheet(`${shead('Đăng nhập')}
    <p class="sub">Không cần mật khẩu. Nhập email, em gửi mã đăng nhập vào hộp thư.</p>
    <input class="in" id="f-email" type="email" inputmode="email" autocomplete="email" placeholder="ten@gmail.com" value="${esc(loginEmail)}">
    <button class="btn block" style="margin-top:12px" data-act="sendCode">Gửi email đăng nhập</button>
    <button class="btn ghost block" data-act="haveCode">Đã có mã từ email? Dán vào đây</button>`);
}
function groupSheet() {
  openSheet(`${shead('Chọn nhà của mình')}
    <p class="sub">Mỗi “nhà” có chung tủ lạnh, thực đơn và danh sách đi chợ.</p>
    <div class="card" style="background:var(--foam);box-shadow:none"><h3>🏠 Tạo nhà mới</h3><input class="in" id="f-gname" value="Nhà mình" style="margin-top:8px"><button class="btn block" style="margin-top:8px" data-act="createGroup">Tạo nhà</button><p class="mini">Đồ đã nhập trên máy này sẽ được đưa lên nhà mới.</p></div>
    <div class="card" style="background:var(--foam);box-shadow:none"><h3>🔑 Có mã mời?</h3><input class="in" id="f-gcode" placeholder="Ví dụ: A1B2C3" style="margin-top:8px;text-transform:uppercase"><button class="btn sec block" style="margin-top:8px" data-act="joinGroup">Vào nhà bằng mã</button></div>`);
}
async function membersSheet() {
  openSheet(`${shead('Thành viên')}<p class="sub">Đang tải…</p>`);
  let mem = [], inv = [];
  try {
    const r1 = await sb.from('tamhon_members').select('email,role').eq('group_id', S.groupId); mem = r1.data || [];
    const r2 = await sb.from('tamhon_invites').select('email').eq('group_id', S.groupId); inv = r2.data || [];
  } catch (e) {}
  setSheet(`${shead('Thành viên')}
    <ul class="list">${mem.map(m => `<li><span class="emoji">${m.role === 'owner' ? '👑' : '🦦'}</span><span class="grow name">${esc(m.email || 'Thành viên')}</span></li>`).join('')}${inv.map(m => `<li><span class="emoji">✉️</span><span class="grow">${esc(m.email)}</span><span class="badge b-warn">Đã mời</span></li>`).join('')}</ul>
    <div class="hr"></div><h3>Mời bằng email</h3>
    <p class="sub">Người được mời chỉ cần mở app và đăng nhập bằng đúng email này là tự vào nhà.</p>
    <div class="row"><input class="in grow" id="f-inv" type="email" placeholder="email@gmail.com"><button class="btn" data-act="invite">Mời</button></div>
    <p class="mini" style="margin-top:10px">Hoặc gửi mã mời <b>${esc(S.invite || '')}</b> kèm link app cho họ.</p>
    <div class="hr"></div><button class="btn danger block" data-act="leaveGroup">Rời khỏi nhà này</button>`);
}

/* ================= SỰ KIỆN ================= */
const A = {
  close: closeSheet,
  settings: settingsSheet,
  zone: d => { UI.zone = d.z; saveUI(); rerender(); },
  clearFilter: () => { UI.tq = ''; UI.zone = 'all'; saveUI(); render(); },
  addItem: () => itemSheet(),
  editItem: d => itemSheet(d.id),
  pasteItems: pasteSheet,
  inc: d => { const it = S.docs[d.id]; if (!it) return; const st = stepOf(it.data.unit); put(d.id, 'item', Object.assign({}, it.data, { qty: Math.round(((+it.data.qty || 0) + st) * 100) / 100 })); rerender(); },
  dec: d => { const it = S.docs[d.id]; if (!it) return; const st = stepOf(it.data.unit); put(d.id, 'item', Object.assign({}, it.data, { qty: Math.max(0, Math.round(((+it.data.qty || 0) - st) * 100) / 100) })); rerender(); },
  saveItem: d => {
    const name = $('#f-name').value.trim(); if (!name) return toast('Nhập tên món nhé');
    const data = { name, qty: parseNum($('#f-qty').value), unit: $('#f-unit').value.trim(), zone: $('#f-zone').value, exp: $('#f-exp').value || '' };
    if (d.id) put(d.id, 'item', data); else put('i:' + uid(), 'item', data);
    closeSheet(); rerender(); toast(d.id ? 'Đã lưu' : `Đã cất ${name} vào ${zoneName(data.zone)}`);
  },
  delItem: d => { const prev = S.docs[d.id]; remove(d.id); closeSheet(); rerender(); toast('Đã xoá ' + prev.data.name, () => { put(d.id, 'item', prev.data); rerender(); }); },
  savePaste: () => {
    const z = $('#f-pz').value, rows = $('#f-paste').value.split(/\n+/).map(parseLine).filter(Boolean);
    if (!rows.length) return toast('Chưa có dòng nào');
    rows.forEach(r => addToStock(r.name, r.qty, r.unit, z === 'auto' ? guessZone(r.name) : z));
    closeSheet(); rerender(); toast(`Đã thêm ${rows.length} món vào tủ`);
  },
  rf: d => { UI.rf = d.f; saveUI(); rerender(); },
  recipe: d => recipeSheet(d.id),
  rp: d => { rPeople = Math.max(1, rPeople + (+d.d)); sheetRefresh && sheetRefresh(); },
  editRecipe: d => recipeEditSheet(d.id),
  saveRecipe: d => {
    const name = $('#r-name').value.trim(); if (!name) return toast('Nhập tên món nhé');
    const old = d.id ? recipeById(d.id) : null;
    const r = Object.assign({}, old || {}, {
      id: d.id || 'u-' + uid(), name, emoji: $('#r-emoji').value.trim() || '🍽️', type: $('#r-type').value, servings: Math.max(1, +parseNum($('#r-serv').value) || 2),
      ingredients: $('#r-ing').value.split(/\n+/).map(parseLine).filter(Boolean).map(x => ({ n: x.name, q: x.qty, u: x.unit })),
      steps: $('#r-steps').value.split(/\n+/).map(x => x.trim()).filter(Boolean), notion: $('#r-link').value.trim(), src: old ? old.src : 'tu-ghi'
    });
    put('r:' + r.id, 'recipe', r); recipeSheet(r.id); rerender(); toast('Đã lưu công thức');
  },
  delRecipe: d => { const r = recipeById(d.id); put('r:' + d.id, 'recipe', r, true); closeSheet(); rerender(); toast('Đã xoá ' + r.name, () => { put('r:' + d.id, 'recipe', r); rerender(); }); },
  planRecipe: d => {
    const r = recipeById(d.id);
    openSheet(`${shead('Thêm vào lịch')}<p class="name">${esc(r.emoji || '')} ${esc(r.name)}</p>
      <label class="f" for="f-pd">Ngày</label><input class="in" type="date" id="f-pd" value="${esc(UI.tab === 'lich' ? UI.cur : today())}">
      <label class="f" for="f-ps">Bữa</label><select class="in" id="f-ps"><option value="trua">☀️ Trưa</option><option value="toi" ${new Date().getHours() >= 14 ? 'selected' : ''}>🌙 Tối</option></select>
      <button class="btn block" style="margin-top:14px" data-act="planSave" data-id="${esc(r.id)}">Thêm</button>`);
  },
  planSave: d => { const r = recipeById(d.id), dt = $('#f-pd').value || today(), s = $('#f-ps').value; addDish(dt, s, { rid: r.id, name: r.name, type: r.type, emoji: r.emoji }); closeSheet(); rerender(); toast(`Đã thêm vào bữa ${SLOTS[s].toLowerCase()} ${fmt(dt)}`); },
  missToShop: d => { const r = recipeById(d.id), s = recipeStatus(r); s.missing.forEach(m => { const q = m.c.miss; put('s:' + uid(), 'shop', { name: m.i.n, qty: q ? Math.round(q.q * 100) / 100 : '', unit: q ? q.u : '' }); }); closeSheet(); UI.tab = 'dicho'; saveUI(); render(); toast(`Đã thêm ${s.missing.length} thứ vào “Mua thêm”`); },
  calMode: d => { UI.cal = d.m; saveUI(); render(); },
  calMove: d => { const n = +d.d; if (UI.cal === 'thang') { const x = pkey(UI.cur); UI.cur = dkey(new Date(x.getFullYear(), x.getMonth() + n, 1)); } else UI.cur = addDays(UI.cur, UI.cal === 'tuan' ? 7 * n : n); saveUI(); render(); },
  calToday: () => { UI.cur = today(); saveUI(); render(); },
  openDay: d => { UI.cur = d.date; UI.cal = 'ngay'; saveUI(); render(); window.scrollTo(0, 0); },
  slot: d => slotSheet(d.date, d.slot),
  slotT: d => { slotF.t = d.t; sheetRefresh(); },
  pickDish: d => { const { d: dt, s } = slotSheet.ctx, r = recipeById(d.id); addDish(dt, s, { rid: r.id, name: r.name, type: r.type, emoji: r.emoji }); rerender(); toast('Đã thêm ' + r.name); },
  addFree: () => { const n = $('#free-name').value.trim(); if (!n) return toast('Gõ tên món trước nhé'); const { d, s } = slotSheet.ctx; addDish(d, s, { name: n, type: $('#free-type').value, emoji: '🍽️' }); rerender(); },
  rmDish: d => { const { d: dt, s } = slotSheet.ctx, m = meal(dt, s); m.dishes = m.dishes.filter((_, i) => i !== +d.i); setMeal(dt, s, m); rerender(); },
  cooked: d => { cookedSheet(d.date, d.slot); rerender(); },
  cookOnly: () => { const { d, s } = cookedSheet.ctx, m = meal(d, s); m.cooked = true; setMeal(d, s, m); closeSheet(); rerender(); toast('Đã đánh dấu nấu xong'); },
  cookDeduct: () => { const { d, s, rows } = cookedSheet.ctx, prev = []; rows.forEach(p => { const it = S.docs[p.id]; prev.push([p.id, it.data]); put(p.id, 'item', Object.assign({}, it.data, { qty: p.left })); }); const m = meal(d, s); m.cooked = true; setMeal(d, s, m); closeSheet(); rerender(); toast(`Đã trừ ${rows.length} thứ khỏi tủ`, () => { prev.forEach(([id, dt]) => put(id, 'item', dt)); const mm = meal(d, s); mm.cooked = false; setMeal(d, s, mm); rerender(); }); },
  suggest: d => suggestSheet(d.date, d.slot),
  sugSlot: d => { sugCtx.s = d.s; sheetRefresh(); },
  sugAdd: d => { const r = recipeById(d.id); addDish(sugCtx.d, sugCtx.s, { rid: r.id, name: r.name, type: r.type, emoji: r.emoji }); rerender(); toast(`Đã thêm ${r.name} vào bữa ${SLOTS[sugCtx.s].toLowerCase()}`); },
  goTu: () => { closeSheet(); UI.tab = 'tu'; saveUI(); render(); },
  goShop: d => { UI.range = d.r; UI.tab = 'dicho'; saveUI(); render(); window.scrollTo(0, 0); },
  goCal: () => { UI.tab = 'lich'; UI.cal = 'tuan'; saveUI(); render(); },
  range: d => { UI.range = d.r; saveUI(); rerender(); },
  buy: d => { const x = render.shop && render.shop.need[+d.i]; if (!x) return; const q = x.hasQ ? (x.c.miss ? x.c.miss.q : x.q) : ''; let qty = q, unit = x.u; if (q !== '' && unit === 'g' && q >= 1000) { qty = Math.round(q / 10) / 100; unit = 'kg'; } if (q !== '') qty = Math.round(qty * 100) / 100; const z = guessZone(x.n); const undo = addToStock(x.n, qty, unit, z); rerender(); toast(`Đã cất ${x.n} vào ${zoneName(z)}`, () => { undo(); rerender(); }); },
  addShop: () => { const v = $('#shop-new').value.trim(); if (!v) return; const p = parseLine(v); put('s:' + uid(), 'shop', { name: p.name, qty: p.qty, unit: p.unit }); rerender(); setTimeout(() => { const i = $('#shop-new'); i && i.focus(); }, 30); },
  buyExtra: d => { const x = S.docs[d.id]; if (!x) return; remove(d.id); const undo = addToStock(x.data.name, x.data.qty, x.data.unit); rerender(); toast(`Đã cất ${x.data.name} vào tủ`, () => { undo(); put(d.id, 'shop', x.data); rerender(); }); },
  rmShop: d => { remove(d.id); rerender(); },
  copyShop: async () => { const t = shopText(); try { await navigator.clipboard.writeText(t); toast('Đã copy, dán vào Zalo được rồi'); } catch (e) { openSheet(`${shead('Danh sách đi chợ')}<p class="sub">Giữ tay để chọn và copy:</p><textarea class="in" style="min-height:240px" readonly>${esc(t)}</textarea>`); } },
  people: d => { setSettings({ people: Math.max(1, settings().people + (+d.d)) }); settingsSheet(); rerender(); },
  saveStaples: () => { setSettings({ staples: $('#f-staples').value.split(/[,\n]+/).map(x => x.trim()).filter(Boolean) }); toast('Đã lưu gia vị'); rerender(); },
  export: () => { const blob = new Blob([JSON.stringify({ app: 'tamhon', version: 1, exportedAt: new Date().toISOString(), docs: S.docs }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tam-hon-an-uong-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Đã xuất file sao lưu'); },
  login: () => loginSheet(),
  sendCode: async () => {
    const email = $('#f-email').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Email chưa đúng');
    loginEmail = email; const btn = document.querySelector('[data-act="sendCode"]'); btn.disabled = true; btn.textContent = 'Đang gửi…';
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
    if (error) { btn.disabled = false; btn.textContent = 'Gửi email đăng nhập'; return toast(viErr(error)); }
    loginSheet('code');
  },
  verifyCode: async () => {
    const raw = $('#f-code').value.trim(); if (!raw) return;
    let txt = raw; for (let k = 0; k < 4; k++) { try { const d = decodeURIComponent(txt); if (d === txt) break; txt = d; } catch (e) { break; } }
    let res;
    const m = txt.match(/[?&#]token=([^&#\s]+)/), rt = txt.match(/refresh_token=([^&#\s]+)/);
    if (rt) res = await sb.auth.refreshSession({ refresh_token: rt[1] });
    else if (m) { const t = (txt.match(/[?&#]type=([a-z_]+)/) || [])[1]; res = await sb.auth.verifyOtp({ token_hash: m[1], type: ['magiclink', 'signup', 'invite', 'email'].includes(t) ? t : 'email' }); }
    else if (/^\d{6,10}$/.test(raw.replace(/\s/g, ''))) res = await sb.auth.verifyOtp({ email: loginEmail, token: raw.replace(/\s/g, ''), type: 'email' });
    else res = await sb.auth.refreshSession({ refresh_token: raw.replace(/\s/g, '') });
    if (res.error) return toast(/refresh|token/i.test(res.error.message || '') ? 'Mã không đúng hoặc đã dùng rồi. Gửi lại link mới nhé.' : viErr(res.error));
    session = res.data.session || session; closeSheet(); toast('Đăng nhập thành công!'); afterLogin();
  },
  haveCode: () => loginSheet('code'),
  handoff: async () => {
    const { data } = await sb.auth.getSession(); const rt = data.session && data.session.refresh_token;
    if (!rt) return toast('Trang này chưa đăng nhập');
    // Trình duyệt này nhường đăng nhập cho app: xoá phiên trên trình duyệt (không báo máy chủ) để mã còn dùng được
    try { sb.auth.stopAutoRefresh(); } catch (e) {}
    try { Object.keys(localStorage).filter(k => /^sb-.*-auth-token/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    session = null; S.groupId = null; S.groupName = null; S.invite = null; S.lastPull = null; save(); setSync();
    pendingTransfer = { rt }; transferSheet();
  },
  copyTransfer: async () => { const v = $('#f-transfer').value; try { await navigator.clipboard.writeText(v); toast('Đã copy mã, mở app hải cẩu để dán nhé'); } catch (e) { const i = $('#f-transfer'); i.focus(); i.select(); toast('Giữ tay vào mã để copy'); } },
  logout: async () => { await sb.auth.signOut(); session = null; S.groupId = null; S.groupName = null; S.invite = null; S.lastPull = null; save(); closeSheet(); render(); toast('Đã đăng xuất. Dữ liệu vẫn còn trên máy này.'); },
  groupSetup: groupSheet,
  createGroup: async () => { const { data, error } = await sb.rpc('tamhon_create_group', { p_name: $('#f-gname').value }); if (error) return toast(viErr(error)); closeSheet(); useGroup(data, true); toast('Đã tạo nhà ' + data.name); },
  joinGroup: async () => { const code = $('#f-gcode').value.trim(); if (!code) return; const { data, error } = await sb.rpc('tamhon_join_group', { p_code: code }); if (error) return toast(viErr(error)); closeSheet(); useGroup(data, false); toast('Đã vào ' + data.name); },
  copyInvite: async () => { const t = `Vào app Tâm hồn ăn uống: ${location.origin + location.pathname}\nĐăng nhập bằng email rồi nhập mã mời: ${S.invite}`; try { await navigator.clipboard.writeText(t); toast('Đã copy lời mời'); } catch (e) { toast('Mã mời: ' + S.invite); } },
  members: membersSheet,
  invite: async () => { const e = $('#f-inv').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Email chưa đúng'); const { error } = await sb.from('tamhon_invites').upsert({ group_id: S.groupId, email: e }); if (error) return toast(viErr(error)); toast('Đã mời ' + e); membersSheet(); },
  leaveGroup: async () => { if (!confirmLeave()) return; await sb.from('tamhon_members').delete().eq('group_id', S.groupId).eq('user_id', session.user.id); S.groupId = null; S.groupName = null; S.invite = null; S.docs = {}; S.queue = []; S.lastPull = null; save(); closeSheet(); render(); groupSheet(); },
  syncNow: () => { sync(); toast('Đang đồng bộ…'); },
};
let leaveArmed = 0;
function confirmLeave() { if (Date.now() - leaveArmed < 4000) return true; leaveArmed = Date.now(); toast('Bấm lần nữa để rời nhà (dữ liệu trên máy này sẽ được xoá)'); return false; }

document.addEventListener('click', e => {
  const veil = e.target.closest('[data-veil]'); if (veil && e.target === veil) return closeSheet();
  const t = e.target.closest('[data-tab]'); if (t) { UI.tab = t.dataset.tab; saveUI(); render(); window.scrollTo(0, 0); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const f = A[a.dataset.act]; if (f) { e.preventDefault(); f(a.dataset, a); }
});
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.input; if (!k) return;
  if (k === 'slotq') { slotF.q = e.target.value; clearTimeout(window.__sq); window.__sq = setTimeout(() => { sheetRefresh(); const i = document.querySelector('[data-input="slotq"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); return; }
  UI[k] = e.target.value; saveUI(); clearTimeout(window.__rq);
  window.__rq = setTimeout(() => { render.keep = true; render(); const i = document.querySelector(`[data-input="${k}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#layer').innerHTML) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'shop-new') A.addShop();
  if (e.key === 'Enter' && e.target.id === 'f-email') A.sendCode();
  if (e.key === 'Enter' && e.target.id === 'f-code') A.verifyCode();
});
document.addEventListener('change', e => {
  if (e.target.id !== 'f-import' || !e.target.files[0]) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const j = JSON.parse(fr.result); if (!j || !j.docs) throw 0; let n = 0;
      Object.values(j.docs).forEach(d => { if (!d || !d.id || !d.kind) return; const l = S.docs[d.id]; if (!l || new Date(d.updated_at) > new Date(l.updated_at)) { S.docs[d.id] = { id: String(d.id), kind: String(d.kind), data: d.data || {}, deleted: !!d.deleted, updated_at: d.updated_at || new Date().toISOString() }; if (!S.queue.includes(d.id)) S.queue.push(d.id); n++; } });
      save(); scheduleSync(); closeSheet(); render(); toast(`Đã nhập ${n} mục`);
    } catch (err) { toast('File không đúng định dạng sao lưu'); }
  };
  fr.readAsText(e.target.files[0]);
});
$('#sync').addEventListener('click', settingsSheet);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
window.__tamhon = { S, recipes, shoppingFor, parseLine, recipeStatus };
})();
