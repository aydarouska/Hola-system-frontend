// Hola System — المبيعات، المشتريات، المخزون، العملاء والموردون، التقارير
// ---------- المبيعات والمشتريات ----------
VIEWS.sales = () => invoiceView('sale');
VIEWS.purchases = () => invoiceView('purchase');
async function invoiceView(kind) {
  const sale = kind === 'sale';
  const [list, contacts, inv] = await Promise.all([api('/invoices?kind=' + kind), api('/contacts'), api('/products')]);
  const cs = contacts.filter(c => c.type === (sale ? 'customer' : 'vendor')), products = inv.products;
  const pOpts = products.map(p => `<option value="${p.id}" data-price="${(sale ? p.price : p.cost) / 100}">${esc(p.name)} (متاح ${p.qty})</option>`).join('');
  const row = () => `<tr><td><select class="prod">${pOpts}</select></td><td><input class="qty" type="number" min="1" step="1" value="1"></td>
    <td><input class="price" type="number" min="0" step="0.01"></td><td class="num sub">0.00</td></tr>`;
  const ready = cs.length && products.length;
  $('#view').innerHTML = `
    <div class="panel"><h2>فاتورة ${sale ? 'مبيعات' : 'مشتريات'} جديدة</h2>
      ${ready ? `<div class="row">
        <label>${sale ? 'العميل' : 'المورد'}<select id="iContact">${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
        <label>التاريخ<input id="iDate" type="date" value="${today()}"></label></div>
      <table style="margin-top:14px"><tr><th>الصنف</th><th>الكمية</th><th>${sale ? 'سعر البيع' : 'سعر الشراء'}</th><th class="num">الإجمالي</th></tr><tbody id="iLines">${row()}</tbody></table>
      <div class="totals"><span>إجمالي الفاتورة: <span id="iTotal">0.00</span></span></div>
      <div class="row"><button id="iAdd" class="btn ghost">+ صنف</button><button id="iSave" class="btn primary">حفظ وترحيل الفاتورة</button></div>`
      : `<p class="empty">${!products.length ? 'ضيف أصناف من شاشة المخزون الأول.' : `ضيف ${sale ? 'عميل' : 'مورد'} من شاشة العملاء والموردون الأول.`}</p>`}
    </div>
    <div class="panel"><h2>فواتير ${sale ? 'المبيعات' : 'المشتريات'}</h2>
      ${list.length ? `<table><tr><th>#</th><th>التاريخ</th><th>${sale ? 'العميل' : 'المورد'}</th><th class="num">الإجمالي</th><th class="num">المدفوع</th><th class="num">الباقي</th><th>الحالة</th><th></th></tr>
        ${list.map(i => { const rest = i.total - i.paid; return `<tr><td>${i.id}</td><td>${esc(i.date)}</td><td>${esc(i.contact)}</td>
          <td class="num">${money(i.total)}</td><td class="num">${money(i.paid)}</td><td class="num">${money(rest)}</td>
          <td><span class="badge ${rest ? 'draft' : 'posted'}">${!rest ? 'مدفوعة' : i.paid ? 'مدفوعة جزئيًا' : 'غير مدفوعة'}</span></td>
          <td>${rest ? `<button class="btn sm primary" data-pay="${i.id}">${sale ? 'تحصيل' : 'سداد'} الباقي (بنك)</button>` : ''}</td></tr>`; }).join('')}</table>`
        : '<p class="empty">لا توجد فواتير بعد</p>'}
    </div>`;
  $('#view').onclick = async e => {
    const b = e.target.closest('[data-pay]'); if (!b) return;
    try { await api(`/invoices/${b.dataset.pay}/pay`, 'POST', {}); toast(sale ? 'تم التحصيل' : 'تم السداد'); show(sale ? 'sales' : 'purchases'); }
    catch (err) { toast(err.message, true); }
  };
  if (!ready) return;
  const rows = () => [...document.querySelectorAll('#iLines tr')];
  const fill = tr => (tr.querySelector('.price').value = tr.querySelector('.prod').selectedOptions[0]?.dataset.price || '');
  const recalc = () => {
    let t = 0;
    rows().forEach(tr => { const s = (parseInt(tr.querySelector('.qty').value) || 0) * toCents(tr.querySelector('.price').value); tr.querySelector('.sub').textContent = money(s); t += s; });
    $('#iTotal').textContent = money(t);
  };
  fill(rows()[0]); recalc();
  $('#iLines').onchange = e => { if (e.target.classList.contains('prod')) fill(e.target.closest('tr')); recalc(); };
  $('#iLines').oninput = recalc;
  $('#iAdd').onclick = () => { $('#iLines').insertAdjacentHTML('beforeend', row()); fill(rows().at(-1)); recalc(); };
  $('#iSave').onclick = async () => {
    try {
      await api('/invoices', 'POST', { kind, contact_id: +$('#iContact').value, date: $('#iDate').value,
        lines: rows().map(tr => ({ product_id: +tr.querySelector('.prod').value, qty: parseInt(tr.querySelector('.qty').value) || 0, price: toCents(tr.querySelector('.price').value) })) });
      toast('اتحفظت الفاتورة واترحّل قيدها'); show(sale ? 'sales' : 'purchases');
    } catch (e) { toast(e.message, true); }
  };
}

// ---------- المخزون ----------
VIEWS.inventory = async () => {
  const { products, moves } = await api('/products');
  $('#view').innerHTML = `
    <div class="panel"><h2>صنف جديد</h2><div class="row">
      <label>الكود (SKU)<input id="pSku"></label><label style="flex:2">اسم الصنف<input id="pName"></label>
      <label>التكلفة<input id="pCost" type="number" min="0" step="0.01"></label><label>سعر البيع<input id="pPrice" type="number" min="0" step="0.01"></label>
      <button id="pSave" class="btn primary">إضافة</button></div>
      <p class="muted" style="margin-top:10px">الكمية بتبدأ بصفر وبتزيد بفواتير المشتريات وتنقص بفواتير المبيعات.</p></div>
    <div class="panel"><h2>الأصناف</h2>${products.length ? `<table>
      <tr><th>الكود</th><th>الصنف</th><th class="num">التكلفة</th><th class="num">سعر البيع</th><th class="num">الكمية</th><th class="num">قيمة المخزون</th><th></th></tr>
      ${products.map(p => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td class="num">${money(p.cost)}</td><td class="num">${money(p.price)}</td>
        <td class="num">${p.qty}</td><td class="num">${money(p.qty * p.cost)}</td><td>${p.qty <= 5 ? '<span class="badge low">مخزون منخفض</span>' : ''}</td></tr>`).join('')}
      <tr class="sum"><td colspan="5">إجمالي قيمة المخزون</td><td class="num">${money(products.reduce((s, p) => s + p.qty * p.cost, 0))}</td><td></td></tr></table>`
      : '<p class="empty">لا توجد أصناف بعد</p>'}</div>
    <div class="panel"><h2>آخر حركات المخزون</h2>${moves.length ? `<table><tr><th>التاريخ</th><th>الصنف</th><th class="num">الكمية</th><th>المرجع</th></tr>
      ${moves.map(m => `<tr><td>${esc(m.date)}</td><td>${esc(m.name)}</td><td class="num">${m.qty > 0 ? '+' : ''}${m.qty}</td><td>${esc(m.ref)}</td></tr>`).join('')}</table>`
      : '<p class="empty">لا توجد حركات بعد</p>'}</div>`;
  $('#pSave').onclick = async () => {
    try {
      await api('/products', 'POST', { sku: $('#pSku').value, name: $('#pName').value, cost: toCents($('#pCost').value), price: toCents($('#pPrice').value) });
      toast('اتضاف الصنف'); show('inventory');
    } catch (e) { toast(e.message, true); }
  };
};

// ---------- العملاء والموردون ----------
VIEWS.contacts = async () => {
  const list = await api('/contacts');
  $('#view').innerHTML = `
    <div class="panel"><h2>جهة جديدة</h2><div class="row">
      <label style="flex:2">الاسم<input id="cName"></label>
      <label>النوع<select id="cType"><option value="customer">عميل</option><option value="vendor">مورد</option></select></label>
      <label>التليفون<input id="cPhone"></label><button id="cSave" class="btn primary">إضافة</button></div></div>
    <div class="panel"><table><tr><th>الاسم</th><th>النوع</th><th>التليفون</th><th class="num">الرصيد المستحق</th></tr>
      ${list.map(c => `<tr><td>${esc(c.name)}</td><td>${c.type === 'customer' ? 'عميل' : 'مورد'}</td><td>${esc(c.phone)}</td><td class="num">${money(c.balance)}</td></tr>`).join('')}</table></div>`;
  $('#cSave').onclick = async () => {
    try { await api('/contacts', 'POST', { name: $('#cName').value, type: $('#cType').value, phone: $('#cPhone').value }); toast('اتضافت الجهة'); show('contacts'); }
    catch (e) { toast(e.message, true); }
  };
};

// ---------- التقارير ----------
VIEWS.reports = async () => {
  const r = await api('/reports');
  const sec = (title, s) => `<tr class="head"><td colspan="2">${title}</td></tr>
    ${s.rows.map(x => `<tr><td>${esc(x.code)} - ${esc(x.name)}</td><td class="num">${money(x.amount)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">لا يوجد</td></tr>'}
    <tr class="sum"><td>إجمالي ${title}</td><td class="num">${money(s.total)}</td></tr>`;
  const b = r.balance, ok = b.assets.total === b.totalLE, c = r.cashflow;
  $('#view').innerHTML = `
    <div class="row"><button class="btn primary" onclick="window.print()">طباعة / حفظ PDF</button>
      <span class="muted">كل الأرقام محسوبة من القيود المرحّلة حتى ${today()}</span></div>
    <div class="panel"><h2>ميزان المراجعة</h2><table><tr><th>الكود</th><th>الحساب</th><th class="num">مدين</th><th class="num">دائن</th></tr>
      ${r.trial.rows.map(x => `<tr><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td class="num">${x.debit ? money(x.debit) : ''}</td><td class="num">${x.credit ? money(x.credit) : ''}</td></tr>`).join('')}
      <tr class="sum"><td colspan="2">الإجمالي ${r.trial.debit === r.trial.credit ? '(متوازن ✓)' : '(غير متوازن!)'}</td><td class="num">${money(r.trial.debit)}</td><td class="num">${money(r.trial.credit)}</td></tr></table></div>
    <div class="panel"><h2>قائمة الدخل (الأرباح والخسائر)</h2><table>${sec('الإيرادات', r.pnl.revenue)}${sec('المصروفات', r.pnl.expenses)}
      <tr class="sum"><td>صافي ${r.pnl.profit >= 0 ? 'الربح' : 'الخسارة'}</td><td class="num">${money(r.pnl.profit)}</td></tr></table></div>
    <div class="panel"><h2>الميزانية العمومية (قائمة المركز المالي)</h2><table>${sec('الأصول', b.assets)}${sec('الالتزامات', b.liabilities)}${sec('حقوق الملكية', b.equity)}
      <tr><td>صافي ربح الفترة</td><td class="num">${money(b.profit)}</td></tr>
      <tr class="sum"><td>إجمالي الالتزامات وحقوق الملكية ${ok ? '(يساوي الأصول ✓)' : '(لا يساوي الأصول!)'}</td><td class="num">${money(b.totalLE)}</td></tr></table></div>
    <div class="panel"><h2>قائمة التدفقات النقدية (مبسطة، طريقة مباشرة)</h2><table>
      <tr><td>مقبوضات تشغيلية</td><td class="num">${money(c.opIn)}</td></tr>
      <tr><td>مدفوعات تشغيلية</td><td class="num">${money(c.opOut)}</td></tr>
      <tr class="sum"><td>صافي التدفق من التشغيل</td><td class="num">${money(c.opIn + c.opOut)}</td></tr>
      <tr><td>صافي التدفق من التمويل (رأس المال)</td><td class="num">${money(c.financing)}</td></tr>
      <tr class="sum"><td>رصيد النقدية والبنك آخر الفترة</td><td class="num">${money(c.closing)}</td></tr></table></div>`;
};
