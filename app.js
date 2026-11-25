// Hola System — Frontend مبدئي (كل الأرقام جاية من الـ API)
const $ = s => document.querySelector(s);
const money = c => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const TYPES = { asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' };
const TITLES = { dashboard: 'لوحة التحكم', accounts: 'شجرة الحسابات', entries: 'القيود اليومية', sales: 'المبيعات',
  purchases: 'المشتريات', inventory: 'المخزون', contacts: 'العملاء والموردون', reports: 'التقارير والقوائم المالية' };
const toCents = v => Math.round((parseFloat(v) || 0) * 100);
const today = () => new Date().toISOString().slice(0, 10);
let token = sessionStorage.getItem('hola_token');

function toast(msg, err) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500);
}
async function api(path, method = 'GET', body) {
  let res;
  try {
    res = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('السيرفر مش شغال. شغّل backend/server.js'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') { logout(); throw new Error(data.error); }
  if (!res.ok) throw new Error(data.error || 'حصل خطأ');
  return data;
}
function logout() { token = null; sessionStorage.clear(); $('#app').hidden = true; $('#login').hidden = false; }

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/login', 'POST', { email: f.get('email'), password: f.get('password') });
    token = r.token; sessionStorage.setItem('hola_token', token); sessionStorage.setItem('hola_name', r.name);
    $('#loginErr').textContent = ''; start();
  } catch (err) { $('#loginErr').textContent = err.message; }
};
$('#logout').onclick = logout;
document.querySelectorAll('nav button').forEach(b => (b.onclick = () => show(b.dataset.view)));

function start() {
  $('#login').hidden = true; $('#app').hidden = false;
  $('#userName').textContent = sessionStorage.getItem('hola_name') || '';
  show('dashboard');
}
async function show(view) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $('#title').textContent = TITLES[view];
  $('#view').onclick = null;
  $('#view').innerHTML = '<p class="empty">جاري التحميل...</p>';
  try { await VIEWS[view](); } catch (e) { $('#view').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
const badge = e => e.reversed_by ? '<span class="badge rev">معكوس</span>'
  : `<span class="badge ${e.status}">${e.status === 'posted' ? 'مرحّل' : 'مسودة'}</span>`;

const VIEWS = {
  async dashboard() {
    const d = await api('/dashboard');
    const max = Math.max(1, ...d.expenseByAccount.map(x => x.amount));
    $('#view').innerHTML = `
      <div class="cards">
        <div class="card"><small>إجمالي الإيرادات</small><b>${money(d.revenue)}</b></div>
        <div class="card"><small>إجمالي المصروفات</small><b>${money(d.expenses)}</b></div>
        <div class="card ${d.profit >= 0 ? 'pos' : 'neg'}"><small>صافي الربح</small><b>${money(d.profit)}</b></div>
        <div class="card"><small>النقدية والبنك</small><b>${money(d.cash)}</b></div>
        <div class="card"><small>مستحق من العملاء</small><b>${money(d.receivables)}</b></div>
        <div class="card"><small>مستحق للموردين</small><b>${money(d.payables)}</b></div>
        <div class="card"><small>قيود مسودة تنتظر الترحيل</small><b>${d.drafts}</b></div>
        <div class="card ${d.lowStock ? 'neg' : ''}"><small>أصناف قاربت على النفاد</small><b>${d.lowStock}</b></div>
      </div>
      <div class="grid2">
        <div class="panel"><h2>المصروفات حسب الحساب</h2>
          ${d.expenseByAccount.map(x => `<div class="bar"><span>${esc(x.name)}</span><i style="width:${(x.amount / max) * 100}%"></i><span>${money(x.amount)}</span></div>`).join('') || '<p class="empty">لا توجد مصروفات</p>'}
        </div>
        <div class="panel"><h2>أحدث القيود</h2>${entriesTable(d.recent, false)}</div>
      </div>`;
  },

  async accounts() {
    const acc = await api('/accounts');
    $('#view').innerHTML = `<div class="panel"><table>
      <tr><th>الكود</th><th>اسم الحساب</th><th>النوع</th><th class="num">الرصيد</th></tr>
      ${acc.map(a => `<tr><td>${esc(a.code)}</td><td>${esc(a.name)}</td><td>${TYPES[a.type]}</td><td class="num">${money(a.balance)}</td></tr>`).join('')}
    </table></div>`;
  },

  async entries() {
    const [list, acc] = await Promise.all([api('/entries'), api('/accounts')]);
    const opts = acc.map(a => `<option value="${a.id}">${esc(a.code)} - ${esc(a.name)}</option>`).join('');
    const lineRow = () => `<tr><td><select class="acc">${opts}</select></td>
      <td><input class="dr" type="number" min="0" step="0.01" placeholder="0.00"></td>
      <td><input class="cr" type="number" min="0" step="0.01" placeholder="0.00"></td></tr>`;
    $('#view').innerHTML = `
      <div class="panel"><h2>قيد جديد</h2>
        <div class="row">
          <label>التاريخ<input id="eDate" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
          <label style="flex:3">البيان<input id="eMemo" placeholder="مثال: سداد فاتورة كهرباء"></label>
        </div>
        <table style="margin-top:14px"><tr><th>الحساب</th><th>مدين</th><th>دائن</th></tr><tbody id="eLines">${lineRow()}${lineRow()}</tbody></table>
        <div class="totals"><span>المدين: <span id="tDr">0.00</span></span><span>الدائن: <span id="tCr">0.00</span></span><span id="tDiff"></span></div>
        <div class="row"><button id="addLine" class="btn ghost">+ سطر</button><button id="saveEntry" class="btn primary" disabled>حفظ كمسودة</button></div>
      </div>
      <div class="panel"><h2>كل القيود</h2>${entriesTable(list, true)}</div>`;

    const cents = v => Math.round((parseFloat(v) || 0) * 100);
    const collect = () => [...document.querySelectorAll('#eLines tr')].map(r => ({
      account_id: +r.querySelector('.acc').value, debit: cents(r.querySelector('.dr').value), credit: cents(r.querySelector('.cr').value),
    })).filter(l => l.debit || l.credit);
    const recalc = () => {
      const ls = collect(), dr = ls.reduce((s, l) => s + l.debit, 0), cr = ls.reduce((s, l) => s + l.credit, 0);
      $('#tDr').textContent = money(dr); $('#tCr').textContent = money(cr);
      const ok = dr === cr && dr > 0;
      $('#tDiff').className = ok ? 'ok' : 'bad';
      $('#tDiff').textContent = ok ? 'القيد متوازن ✓' : (dr || cr ? `الفرق: ${money(Math.abs(dr - cr))}` : '');
      $('#saveEntry').disabled = !ok;
    };
    $('#eLines').oninput = recalc;
    $('#addLine').onclick = () => $('#eLines').insertAdjacentHTML('beforeend', lineRow());
    $('#saveEntry').onclick = async () => {
      try {
        await api('/entries', 'POST', { date: $('#eDate').value, memo: $('#eMemo').value, lines: collect() });
        toast('اتحفظ القيد كمسودة'); show('entries');
      } catch (e) { toast(e.message, true); }
    };
    $('#view').onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      try {
        await api(`/entries/${b.dataset.id}/${b.dataset.act}`, 'POST');
        toast(b.dataset.act === 'post' ? 'تم ترحيل القيد' : 'تم إنشاء قيد عكسي'); show('entries');
      } catch (err) { toast(err.message, true); }
    };
  },
};

function entriesTable(list, actions) {
  if (!list.length) return '<p class="empty">لا توجد قيود بعد</p>';
  return `<table><tr><th>#</th><th>التاريخ</th><th>البيان</th><th class="num">المبلغ</th><th>الحالة</th>${actions ? '<th></th>' : ''}</tr>
    ${list.map(e => `<tr><td>${e.id}</td><td>${esc(e.date)}</td><td>${esc(e.memo)}</td><td class="num">${money(e.total)}</td><td>${badge(e)}</td>
      ${actions ? `<td>${e.status === 'draft' ? `<button class="btn sm primary" data-act="post" data-id="${e.id}">ترحيل</button>`
        : !e.reversed_by ? `<button class="btn sm danger" data-act="reverse" data-id="${e.id}">عكس</button>` : ''}</td>` : ''}</tr>`).join('')}</table>`;
}

token ? start() : ($('#login').hidden = false);
