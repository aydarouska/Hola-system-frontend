// التصدير (إكسل و PDF) والقراءة من ملفات إكسل. مكتبة exceljs بتتحمّل بس لما المستخدم يحتاجها.
import { getDir } from "./i18n";
const loadExcel = async () => (await import("exceljs")).default;

const MONEY = /^\(?-?[\d,]+\.\d{2}\)?$/;
// بيحوّل نص الخلية لرقم لو هو مبلغ أو عدد، وإلا بيسيبه نص
function cellValue(text) {
  const t = text.replace(/\s+/g, " ").trim();
  if (MONEY.test(t)) {
    const neg = t.startsWith("(") || t.includes("-");
    const n = parseFloat(t.replace(/[(),\-]/g, ""));
    return { v: neg ? -n : n, money: true };
  }
  if (/^-?\d{1,9}$/.test(t) && !/^0\d/.test(t)) return { v: Number(t) };
  return { v: t };
}

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const safeName = (s) => String(s || "تقرير").replace(/[\\/:*?"<>|]/g, "-").slice(0, 80);

// بيقرأ الجداول والعناوين اللي جوه العنصر بالترتيب وبيطلعهم في شيت واحد من اليمين للشمال
export async function exportElementToExcel(el, { title, company, subtitle } = {}) {
  const ExcelJS = await loadExcel();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(safeName(title).slice(0, 31), { views: [{ rightToLeft: getDir() === "rtl" }] });
  let maxCols = 1;
  const widths = [];
  const put = (values, style = {}) => {
    const row = ws.addRow(values.map((x) => x.v));
    values.forEach((x, i) => {
      const c = row.getCell(i + 1);
      if (x.money) c.numFmt = "#,##0.00;[Red]-#,##0.00";
      if (style.bold) c.font = { bold: true };
      if (style.fill) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: style.fill } };
      const len = String(x.v ?? "").length;
      widths[i] = Math.max(widths[i] || 8, Math.min(60, len + 2));
    });
    maxCols = Math.max(maxCols, values.length);
    return row;
  };
  if (company) put([{ v: company }], { bold: true });
  if (title) put([{ v: title }], { bold: true }).getCell(1).font = { bold: true, size: 14 };
  if (subtitle) put([{ v: subtitle }]);
  put([{ v: "" }]);

  const nodes = el.querySelectorAll("table, [data-export-title]");
  for (const node of nodes) {
    if (node.closest(".no-print") || node.closest("[data-export-skip]")) continue;
    if (node.tagName !== "TABLE") { put([{ v: node.dataset.exportTitle || node.textContent.trim() }], { bold: true }); continue; }
    if (node.parentElement.closest("table")) continue;
    for (const tr of node.querySelectorAll("tr")) {
      if (tr.closest(".no-print")) continue;
      const cells = [];
      for (const td of tr.children) {
        if (td.classList.contains("no-print")) continue;
        const span = Number(td.getAttribute("colspan") || 1);
        cells.push(td.tagName === "TH" ? { v: td.textContent.trim() } : cellValue(td.textContent));
        for (let k = 1; k < span; k++) cells.push({ v: "" });
      }
      const head = tr.parentElement.tagName === "THEAD";
      const strong = head || /font-bold/.test(tr.className);
      put(cells, { bold: strong, fill: head ? "FFDBE7FF" : /bg-slate-50|bg-royal-50/.test(tr.className) ? "FFF1F5F9" : undefined });
    }
    put([{ v: "" }]);
  }
  ws.columns.forEach((c, i) => { c.width = widths[i] || 10; });
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${safeName(title)}.xlsx`);
}

// الطباعة / حفظ PDF: بننسخ الجزء المطلوب لوحده في صفحة الطباعة ومعاه رأس فيه اسم الشركة والتاريخ
export function printElement(el, { title, company, subtitle, extra } = {}) {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const box = document.createElement("div");
  box.className = "print-box";
  box.dir = getDir();
  const now = new Date();
  box.innerHTML = `
    <div class="print-head">
      <div><div class="print-company">${esc(company)}</div>${extra ? `<div class="print-sub">${esc(extra)}</div>` : ""}</div>
      <div class="print-title">${esc(title)}${subtitle ? `<div class="print-sub">${esc(subtitle)}</div>` : ""}</div>
      <div class="print-sub">تاريخ الطباعة<br/>${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}</div>
    </div>`;
  const clone = el.cloneNode(true);
  clone.querySelectorAll(".no-print, [data-export-skip], button, input[type=date]").forEach((n) => n.remove());
  box.appendChild(clone);
  document.body.appendChild(box);
  document.body.classList.add("printing");
  const prevTitle = document.title;
  document.title = safeName(title); // اسم ملف الـ PDF الافتراضي
  const done = () => {
    document.body.classList.remove("printing");
    box.remove();
    document.title = prevTitle;
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  setTimeout(() => window.print(), 50);
}

// ---------- القراءة من إكسل ----------
// fields: { key: ["اسم العمود بالعربي", "english", ...] } — ترتيب الأعمدة في الملف مش مهم
const norm = (s) => String(s ?? "").replace(/[\s_\-()/]+/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
function cellText(v) {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if (v.result !== undefined) return cellText(v.result);
    if (v.richText) return v.richText.map((t) => t.text).join("");
    if (v.text !== undefined) return String(v.text);
    return "";
  }
  return String(v);
}
export async function readExcel(file, fields) {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("الملف لازم يكون إكسل بامتداد .xlsx (لو معاك .xls أو .csv افتحه في إكسل واحفظه .xlsx)");
  const ExcelJS = await loadExcel();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("الملف فاضي");
  // أول صف فيه أسماء أعمدة معروفة هو صف العناوين
  const aliases = Object.entries(fields).map(([k, names]) => [k, names.map(norm)]);
  let headRow = 0, map = {};
  for (let r = 1; r <= Math.min(ws.rowCount, 15) && !headRow; r++) {
    const m = {};
    ws.getRow(r).eachCell((c, col) => {
      const n = norm(cellText(c.value));
      for (const [k, names] of aliases) if (!m[k] && names.includes(n)) m[k] = col;
    });
    if (Object.keys(m).length >= 2) { headRow = r; map = m; }
  }
  if (!headRow) throw new Error("مش لاقي صف العناوين. نزّل النموذج واستخدم نفس أسماء الأعمدة");
  const rows = [];
  for (let r = headRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r), obj = {};
    let any = false;
    for (const [k, col] of Object.entries(map)) {
      const v = row.getCell(col).value;
      obj[k] = typeof v === "number" ? v : cellText(v).trim();
      if (obj[k] !== "") any = true;
    }
    if (any) rows.push(obj);
  }
  return { rows, missing: Object.keys(fields).filter((k) => !map[k]), headRow };
}

// نموذج فاضي بعناوين الأعمدة وأمثلة
export async function downloadTemplate(name, headers, samples = [], notes = []) {
  const ExcelJS = await loadExcel();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("البيانات", { views: [{ rightToLeft: getDir() === "rtl", state: "frozen", ySplit: 1 }] });
  const h = ws.addRow(headers);
  h.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D4ED8" } }; });
  samples.forEach((s) => ws.addRow(s));
  ws.columns.forEach((c, i) => { c.width = Math.max(14, String(headers[i]).length + 6); });
  if (notes.length) {
    const n = wb.addWorksheet("تعليمات", { views: [{ rightToLeft: true }] });
    notes.forEach((t) => n.addRow([t]));
    n.getColumn(1).width = 110;
  }
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf]), `${safeName(name)}.xlsx`);
}
