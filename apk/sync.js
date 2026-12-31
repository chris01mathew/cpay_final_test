(() => {
  const sig = t => JSON.stringify([t.date, +t.amount, t.category, t.method, t.note || '']);
  const map = list => Object.fromEntries(list.map(t => [t.id, sig(t)]));
  let busy = false, again = false;
  const status = m => { const e = document.getElementById('sheet-status'); if (e) e.textContent = m; };

  window.syncPending = async manual => {
    const url = localStorage.getItem('cpay_sheet_url');
    if (!url) { if (manual === true) showToast('Add your Sheets URL first', 'info'); return; }
    if (busy) { again = true; return; }
    busy = true;
    try {
      const saved = JSON.parse(localStorage.getItem('cpay_base') || '{}');
      const base = saved.url === url ? saved.rows : {};
      const sent = map(transactions);
      const body = JSON.stringify({
        upsert: transactions.filter(t => base[t.id] !== sent[t.id]),
        remove: Object.keys(base).filter(id => !(id in sent))
      });
      const r = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body })).json();
      if (!r.ok) throw new Error(r.error);
      // keep anything changed in the app while the request was running
      const merged = new Map(r.rows.map(t => [t.id, t]));
      transactions.forEach(t => { if (sent[t.id] !== sig(t)) merged.set(t.id, t); });
      const here = map(transactions);
      Object.keys(sent).forEach(id => { if (!(id in here)) merged.delete(id); });
      transactions = [...merged.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(transactions));
      localStorage.setItem('cpay_base', JSON.stringify({ url, rows: map(r.rows) }));
      renderAll();
      status(`Synced ${new Date().toLocaleTimeString()}`);
    } catch (e) {
      status('Sync failed: ' + e.message);
    } finally {
      busy = false;
      if (again) { again = false; setTimeout(syncPending, 500); }
    }
  };
  window.confirmResetData = () => showToast('Sample data is turned off while syncing', 'info');
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncPending(); });
  setInterval(() => { if (!document.hidden) syncPending(); }, 60000);
})();
