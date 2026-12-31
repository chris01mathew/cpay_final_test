function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const req = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName('Expenses');
    if (!sh) {
      sh = ss.insertSheet('Expenses');
      ['A:A', 'D:F'].forEach(a => sh.getRange(a).setNumberFormat('@'));
      sh.appendRow(['ID', 'Date', 'Amount', 'Category', 'Method', 'Note']);
    }
    const ids = () => sh.getDataRange().getValues().map(r => String(r[0]));
    req.remove.forEach(id => {
      const i = ids().indexOf(String(id));
      if (i > 0) sh.deleteRow(i + 1);
    });
    req.upsert.forEach(t => {
      let i = ids().indexOf(String(t.id));
      if (i < 1) i = sh.getLastRow();
      sh.getRange(i + 1, 1, 1, 6).setValues([[t.id, t.date, t.amount, t.category, t.method, t.note || '']]);
    });
    const tz = ss.getSpreadsheetTimeZone();
    const rows = [];
    const seen = {};
    const pick = (v, list, other) => list.find(x => x.toLowerCase() === String(v).trim().toLowerCase()) || other;
    sh.getDataRange().getValues().forEach((r, i) => {
      const date = r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd') : String(r[1]);
      const amount = Number(r[2]);
      if (i === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !(amount > 0)) return;
      let id = String(r[0]).replace(/[^\w-]/g, '');
      if (!id || seen[id]) id = Utilities.getUuid(); // blank or copied row
      seen[id] = true;
      if (id !== String(r[0])) sh.getRange(i + 1, 1).setValue(id);
      rows.push({ id, date, amount, category: pick(r[3], ['Food', 'Transportation', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Others'], 'Others'),
        method: pick(r[4], ['GPay', 'PhonePe', 'Card', 'Cash'], 'Cash'), note: String(r[5]) });
    });
    return json({ ok: true, rows });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
