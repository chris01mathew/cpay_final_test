(() => {
  const P = window.Capacitor?.Plugins || {};
  const KEY = 'cpay_apps';
  const mine = () => JSON.parse(localStorage.getItem(KEY) || '[]');
  const save = a => { localStorage.setItem(KEY, JSON.stringify(a)); draw(); };
  const box = document.createElement('div');
  box.className = 'cp-card';
  document.getElementById('screen-dashboard').children[0].after(box);

  function tile(app, label, fn) {
    const b = document.createElement('button');
    b.className = 'flex flex-col items-center gap-1 min-w-0';
    b.innerHTML = app ? `<img src="${app.icon}" class="w-11 h-11">` : '<span class="w-11 h-11 rounded-xl cp-in flex items-center justify-center text-lg">+</span>';
    const s = document.createElement('span');
    s.className = 'text-[10px] truncate w-full text-center';
    s.textContent = label;
    b.append(s); b.onclick = fn;
    return b;
  }
  function draw() {
    box.innerHTML = '<h3>My apps <span style="font-weight:400">(hold to remove)</span></h3><div class="grid grid-cols-4 gap-3"></div>';
    const g = box.lastChild;
    mine().forEach(a => {
      const t = tile(a, a.name, () => launch(a));
      t.oncontextmenu = e => { e.preventDefault(); if (confirm(`Remove ${a.name}?`)) save(mine().filter(x => x.pkg !== a.pkg)); };
      g.append(t);
    });
    g.append(tile(null, 'Add app', pick));
  }
  async function pick() {
    if (!P.CpayApps) return showToast('Works only in the APK', 'info');
    const { apps } = await P.CpayApps.list();
    const o = document.createElement('div');
    o.className = 'fixed inset-0 z-50 overflow-y-auto p-4';
    o.style.background = 'var(--bg)';
    o.innerHTML = '<div class="flex gap-2 mb-3"><input placeholder="Search apps" class="flex-1 px-3 py-2 text-sm"><button class="px-3 text-sm">Close</button></div><div class="grid grid-cols-4 gap-4"></div>';
    const [input, close] = o.firstChild.children, g = o.lastChild;
    const show = () => {
      g.innerHTML = '';
      apps.filter(a => a.name.toLowerCase().includes(input.value.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach(a => g.append(tile(a, a.name, () => { save([...mine().filter(x => x.pkg !== a.pkg), a]); o.remove(); })));
    };
    input.oninput = show; close.onclick = () => o.remove();
    show(); document.body.append(o);
  }
  async function launch(a) {
    localStorage.setItem('cpay_app', a.name);
    localStorage.setItem('gpay_pending', String(Date.now()));
    try { await P.CpayApps.launch({ pkg: a.pkg }); }
    catch (e) { localStorage.removeItem('gpay_pending'); showToast(`Could not open ${a.name}`, 'error'); }
  }

  const openSheet = window.openPostPaySheet;
  window.openPostPaySheet = () => {
    openSheet();
    const n = localStorage.getItem('cpay_app') || 'GPay';
    document.querySelector('#postpay-content h3').textContent = `Returned from ${n}?`;
    document.getElementById('postpay-note').value = n === 'GPay' ? '' : n;
    document.getElementById('postpay-category').value =
      /swiggy|zomato|eatsure/i.test(n) ? 'Food' : /uber|ola|rapido|metro/i.test(n) ? 'Transportation' :
      /amazon|flipkart|myntra|blinkit|zepto|instamart|bigbasket/i.test(n) ? 'Shopping' : 'Others';
  };

  if (P.CpayApps) {
    window.launchGPayWithPrompt = () => launch({ name: 'GPay', pkg: 'com.google.android.apps.nbu.paisa.user' });
    window.downloadFile = async (data, path) => {
      const { uri } = await P.Filesystem.writeFile({ path, data, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ files: [uri] });
    };
  }
  draw();
})();
