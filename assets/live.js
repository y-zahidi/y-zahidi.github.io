/* ──────────────────────────────────────────────────────────
 * live feed · real attack sources, read by the visitor's browser.
 * addresses: IPsum, rebuilt daily from 30+ public blocklists.
 * attacked services: SANS Internet Storm Center (CC BY-NC-SA 4.0).
 * address to country: country.is. when either one is out of
 * reach the page shows its saved copy and says so.
 * ──────────────────────────────────────────────────────── */
(() => {
  const $ = (id) => document.getElementById(id);
  const byCode = Object.fromEntries(Object.entries(NAMES).map(([en, code]) => [code, en]));
  const plain = new Intl.DisplayNames('en', { type: 'region' });
  const num = new Intl.NumberFormat('en');
  const PORTS = { 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'Email', 53: 'DNS', 80: 'Web', 443: 'Secure web', 445: 'Windows file sharing', 1433: 'SQL Server', 2222: 'SSH, second port', 2323: 'Telnet, second port', 3306: 'MySQL', 3389: 'Remote Desktop', 5060: 'Internet calls', 5432: 'PostgreSQL', 5555: 'Android debug', 5900: 'VNC', 6379: 'Redis', 8080: 'Web, second port', 8443: 'Secure web, second port', 8728: 'MikroTik router' };
  const KEEP = 30 * 60e3;

  const get = async (url, { as = 'json', ...opt } = {}) => {
    const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(9000), referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return [await r[as](), r.headers.get('last-modified')];
  };
  const read = async () => {
    try { const c = JSON.parse(sessionStorage.getItem('feed')); if (c && Date.now() - c.got < KEEP) return c; } catch (_) {}
    const [[list], [ports, at]] = await Promise.all([
      get('https://raw.githubusercontent.com/stamparm/ipsum/master/levels/4.txt', { as: 'text' }),
      get('https://isc.sans.edu/api/topports/records/10?json'),
    ]);
    const all = list.split('\n').filter((ip) => /^\d+(\.\d+){3}$/.test(ip)), step = Math.max(1, Math.floor(all.length / 500));
    const pick = all.filter((_, i) => i % step === 0).slice(0, 500); // evenly spread over the list, the same for every visitor
    const lots = Array.from({ length: Math.ceil(pick.length / 100) }, (_, i) => pick.slice(i * 100, i * 100 + 100));
    const geo = (await Promise.all(lots.map((ips) => get('https://api.country.is/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ips) })))).flatMap(([x]) => x);
    const sum = new Map();
    for (const { country: c } of geo) if (/^[A-Z]{2}$/.test(c)) sum.set(c, (sum.get(c) || 0) + 1);
    if (!sum.size) throw new Error('empty feed');
    const out = {
      live: true, got: Date.now(), at: at ? new Date(at).toISOString() : new Date().toISOString(), listed: all.length, sample: pick.length,
      rows: [...sum].sort((a, b) => b[1] - a[1]),
      ports: Object.values(ports).filter((p) => Number(p.records) > 0).map((p) => [Number(p.targetport), Number(p.records)]),
    };
    try { sessionStorage.setItem('feed', JSON.stringify(out)); } catch (_) {}
    return out;
  };

  const bars = (el, rows) => {
    if (!el) return;
    const top = Math.max(...rows.map((r) => r.n));
    el.replaceChildren(...rows.map((r) => {
      const li = document.createElement('li'), name = document.createElement('span'), n = document.createElement('b'), bar = document.createElement('i');
      name.textContent = r.name;
      n.textContent = num.format(r.n); bar.style.setProperty('--w', Math.max(2, r.n / top * 100) + '%');
      li.append(name, n, bar); return li;
    }));
  };
  const show = (d) => {
    const when = new Date(d.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
    const b = $('feedState');
    if (b) { b.dataset.live = String(d.live); b.textContent = (d.live ? 'Live data, read today. Services updated ' : 'Live feed out of reach. Saved copy from ') + when; }
    bars($('feedFrom'), d.rows.slice(0, 7).map(([c, n]) => ({ name: byCode[c] || plain.of(c), n })));
    bars($('feedPorts'), d.ports.slice(0, 7).map(([p, n]) => ({ name: PORTS[p] ? `${PORTS[p]} (${p})` : 'Port ' + p, n })));
    if ($('feedSize')) $('feedSize').textContent = `${num.format(d.listed)} addresses are on at least four public blocklists${d.live ? ' today' : ''}. This is an even sample of ${d.sample}.`;
    window.FEED = d;
    document.dispatchEvent(new CustomEvent('feed', { detail: d }));
  };
  const refresh = () => read().then(show, () => { if (!window.FEED?.live) show({ ...SAVED, live: false }); });
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, KEEP + 5e3);

  /* Kaspersky's own live map, only after a click: it is their page and may set cookies */
  const box = $('kasper'), btn = $('kasperLoad');
  btn?.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://cybermap.kaspersky.com/en/widget/dynamic/dark';
    f.title = 'Kaspersky cyberthreat live map'; f.allow = 'fullscreen'; f.referrerPolicy = 'no-referrer';
    document.addEventListener('securitypolicyviolation', (e) => {
      if (!/frame|child/.test(e.effectiveDirective)) return;
      f.remove(); box.dataset.on = 'false'; $('kasperNote').textContent = 'This preview page blocks outside maps. The button works on a normal website.';
    });
    box.dataset.on = 'true'; box.append(f);
  });
})();
