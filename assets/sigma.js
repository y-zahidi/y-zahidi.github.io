/* Converts a subset of Sigma to Wazuh, Splunk, KQL and Suricata, in the browser.
   Supported: one "selection" block, "condition: selection", and the modifiers contains, startswith, endswith, re. */
(() => {
  const ta       = document.getElementById('pgSigma');
  const sel      = document.getElementById('pgExample');
  const status   = document.getElementById('pgStatus');
  const outW     = document.getElementById('pgWazuh');
  const outS     = document.getElementById('pgSplunk');
  const outK     = document.getElementById('pgKql');
  const outU     = document.getElementById('pgSuricata');
  const tabsEl   = document.querySelector('.pg-tabs');
  const panesEl  = document.querySelector('.pg-panes');
  const copyBtn  = document.getElementById('pgCopy');
  if (!ta || !sel) return;

  /* ─── curated examples ─── */
  const EXAMPLES = {
    lsass: [
      "title: LSASS Memory Dump via comsvcs.dll",
      "id: yz-2026-001",
      "description: Detects LSASS process memory dump via comsvcs.dll MiniDump export (T1003.001)",
      "status: experimental",
      "author: Yassir Zahidi",
      "date: 2026/05/01",
      "tags:",
      "  - attack.t1003.001",
      "  - attack.credential_access",
      "logsource:",
      "  product: windows",
      "  category: process_creation",
      "detection:",
      "  selection:",
      "    Image|endswith: '\\rundll32.exe'",
      "    CommandLine|contains:",
      "      - 'comsvcs.dll'",
      "      - 'MiniDump'",
      "  condition: selection",
      "level: high",
    ].join('\n'),
    psencoded: [
      "title: PowerShell Encoded Command",
      "id: yz-2026-002",
      "description: Detects PowerShell -enc / -encodedcommand usage (T1059.001 + T1027)",
      "status: experimental",
      "author: Yassir Zahidi",
      "date: 2026/04/22",
      "tags:",
      "  - attack.t1059.001",
      "  - attack.execution",
      "  - attack.defense_evasion",
      "logsource:",
      "  product: windows",
      "  category: process_creation",
      "detection:",
      "  selection:",
      "    Image|endswith: '\\powershell.exe'",
      "    CommandLine|contains:",
      "      - ' -enc '",
      "      - ' -encodedcommand '",
      "      - ' -ec '",
      "  condition: selection",
      "level: medium",
    ].join('\n'),
    kerberoast: [
      "title: Kerberoasting Service Ticket Request",
      "id: yz-2026-003",
      "description: RC4-encrypted Kerberos service tickets — common kerberoast indicator (T1558.003)",
      "status: experimental",
      "author: Yassir Zahidi",
      "date: 2026/04/14",
      "tags:",
      "  - attack.t1558.003",
      "  - attack.credential_access",
      "logsource:",
      "  product: windows",
      "  service: security",
      "detection:",
      "  selection:",
      "    EventID: 4769",
      "    TicketEncryptionType: '0x17'",
      "    TicketOptions|contains: '0x40810000'",
      "  condition: selection",
      "level: high",
    ].join('\n'),
    suspdns: [
      "title: Suspicious DNS name",
      "id: yz-2026-004",
      "description: Catches DNS-over-HTTPS providers + sketchy TLDs / DGA fingerprints (T1071.004)",
      "status: experimental",
      "author: Yassir Zahidi",
      "date: 2026/03/30",
      "tags:",
      "  - attack.t1071.004",
      "  - attack.command_and_control",
      "logsource:",
      "  category: dns",
      "detection:",
      "  selection:",
      "    QueryName|contains:",
      "      - 'cloudflare-dns.com'",
      "      - 'mozilla.cloudflare-dns.com'",
      "      - 'dns.google'",
      "      - '.zip'",
      "      - '.tk'",
      "  condition: selection",
      "level: medium",
    ].join('\n'),
    impossibletravel: [
      "title: Okta successful login",
      "id: yz-2026-005",
      "description: A user signs in to Okta (T1078), a starting point for spotting logins from unusual places",
      "status: experimental",
      "author: Yassir Zahidi",
      "date: 2026/02/18",
      "tags:",
      "  - attack.t1078",
      "  - attack.initial_access",
      "logsource:",
      "  product: okta",
      "  service: signin",
      "detection:",
      "  selection:",
      "    eventType: 'user.session.start'",
      "    outcome.result: 'SUCCESS'",
      "  condition: selection",
      "level: high",
    ].join('\n'),
  };

  /* ─── tiny YAML subset parser ─── */
  function parseSigma(text) {
    const out = {
      title: '', id: '', description: '', author: '', level: 'medium',
      tags: [], logsource: {}, selection: {}, condition: 'selection',
    };
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    let mode = null;     // null | tags | logsource | detection | selection
    let lastField = null;
    for (const raw of lines) {
      if (!raw.trim() || raw.trim().startsWith('#')) continue;
      // top-level (no leading whitespace)
      if (/^[A-Za-z]/.test(raw)) {
        const m = raw.match(/^([\w-]+):\s*(.*)$/);
        if (!m) { mode = null; lastField = null; continue; }
        const [, key, val] = m;
        if (key === 'tags')        { mode = 'tags';       lastField = null; continue; }
        if (key === 'logsource')   { mode = 'logsource';  lastField = null; continue; }
        if (key === 'detection')   { mode = 'detection';  lastField = null; continue; }
        if (key === 'falsepositives' || key === 'references') { mode = null; lastField = null; continue; }
        if (val !== '') {
          if (key === 'title')       out.title = stripQ(val);
          else if (key === 'id')     out.id = stripQ(val);
          else if (key === 'description') out.description = stripQ(val);
          else if (key === 'author') out.author = stripQ(val);
          else if (key === 'level')  out.level = stripQ(val).toLowerCase();
        }
        mode = null; lastField = null;
        continue;
      }
      // indented
      if (mode === 'tags') {
        const m = raw.match(/^\s*-\s*(.+)$/);
        if (m) out.tags.push(stripQ(m[1].trim()));
        continue;
      }
      if (mode === 'logsource') {
        const m = raw.match(/^\s+(\w+):\s*(.+)$/);
        if (m) out.logsource[m[1]] = stripQ(m[2].trim());
        continue;
      }
      if (mode === 'detection') {
        const ms = raw.match(/^\s*(\w+):\s*$/);
        if (ms && ms[1] === 'selection') { mode = 'selection'; lastField = null; continue; }
        const mc = raw.match(/^\s*condition:\s*(.+)$/);
        if (mc) { out.condition = stripQ(mc[1].trim()); mode = 'detection'; lastField = null; continue; }
      }
      if (mode === 'selection') {
        const mc = raw.match(/^\s*condition:\s*(.+)$/);
        if (mc) { out.condition = stripQ(mc[1].trim()); mode = 'detection'; lastField = null; continue; }
        const ml = raw.match(/^\s+-\s*(.+)$/);
        if (ml && lastField) {
          const v = stripQ(ml[1].trim());
          const slot = out.selection[lastField];
          if (Array.isArray(slot.value)) slot.value.push(v);
          else slot.value = [slot.value, v].filter((x) => x !== '');
          continue;
        }
        const mf = raw.match(/^\s+([A-Za-z][\w.]*)(\|[\w|]+)?:\s*(.*)$/);
        if (mf) {
          const field = mf[1];
          const mod = (mf[2] || '|eq').slice(1);
          const val = mf[3].trim();
          lastField = field;
          if (val === '') {
            out.selection[field] = { mod, value: [] };
          } else {
            out.selection[field] = { mod, value: stripQ(val) };
          }
        }
      }
    }
    return out;
  }
  function stripQ(s) { return String(s).replace(/^['"]|['"]$/g, ''); }

  /* ─── escape helpers ─── */
  function escXml(s)   { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function escRegex(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function escHtml(s)  { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function quote(s)    { return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  function attackTags(tags) { return tags.filter((t) => /^attack\.t\d/i.test(t)).map((t) => t.replace(/^attack\./i, '').toUpperCase()); }
  function modToRegex(mod, v) {
    const e = escRegex(v);
    if (mod === 'startswith') return '^' + e;
    if (mod === 'endswith')   return e + '$';
    if (mod === 'contains')   return e;
    if (mod === 're')         return v;
    return '^' + e + '$';
  }

  /* ─── transpilers ─── */
  function toWazuh(s) {
    const sid = 100200 + (Math.abs(hash(s.id || s.title)) % 19000);
    const lvl = ({ informational: 3, low: 5, medium: 8, high: 12, critical: 14 }[s.level] || 8);
    const ifsid =
      s.logsource.category === 'process_creation' ? '61603' :
      s.logsource.product   === 'windows'         ? '60000' :
      s.logsource.product   === 'linux'           ? '5500'  :
      s.logsource.product   === 'okta'            ? '85601' :
      s.logsource.category  === 'dns'             ? '64000' : null;
    const techs = attackTags(s.tags);
    const groupName = (techs[0] || 'sigma').toLowerCase();
    const out = [];
    out.push(`<group name="${escXml(groupName)},custom_yz,">`);
    out.push(`  <rule id="${sid}" level="${lvl}">`);
    if (ifsid) out.push(`    <if_sid>${ifsid}</if_sid>`);
    for (const [field, { mod, value }] of Object.entries(s.selection)) {
      const wfield = mapWazuhField(field);
      const arr = Array.isArray(value) ? value : [value];
      // a Sigma list means "any of these"; separate <field> lines would mean "all of these"
      const any = arr.filter((v) => v !== '').map((v) => modToRegex(mod, v)).join('|');
      if (any) out.push(`    <field name="${escXml(wfield)}" type="pcre2">${escXml(any)}</field>`);
    }
    out.push(`    <description>${escXml(s.title || 'sigma → wazuh')}</description>`);
    techs.forEach((t) => out.push(`    <mitre><id>${escXml(t)}</id></mitre>`));
    out.push('  </rule>');
    out.push('</group>');
    return out.join('\n');
  }

  function toSplunk(s) {
    const idx =
      s.logsource.category === 'process_creation' ? 'index=windows sourcetype="WinEventLog:Sysmon"' :
      s.logsource.product   === 'windows'         ? 'index=windows' :
      s.logsource.product   === 'linux'           ? 'index=linux'   :
      s.logsource.product   === 'okta'            ? 'index=okta'    :
      s.logsource.category  === 'dns'             ? 'index=dns'     :
      'index=*';
    const where = [];
    for (const [field, { mod, value }] of Object.entries(s.selection)) {
      const arr = Array.isArray(value) ? value : [value];
      const conds = arr.filter((v) => v !== '').map((v) => splunkCond(field, mod, v));
      if (conds.length) where.push(conds.length === 1 ? conds[0] : '(' + conds.join(' OR ') + ')');
    }
    const techs = attackTags(s.tags);
    const lines = [idx];
    if (where.length) lines.push('| where ' + where.join('\n         AND '));
    lines.push(`| eval mitre = ${quote(techs.join(',') || 'sigma')}`);
    lines.push(`| eval rule_name = ${quote(s.title || 'sigma → splunk')}`);
    lines.push('| stats count latest(_time) as last_seen by host, user, mitre, rule_name');
    return lines.join('\n');
  }
  function splunkCond(name, mod, v) {
    const field = name.includes('.') ? `'${name}'` : name; // Splunk needs quotes around names with dots
    const e = String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    if (mod === 'startswith') return `${field} LIKE "${e}%"`;
    if (mod === 'endswith')   return `${field} LIKE "%${e}"`;
    if (mod === 'contains')   return `${field} LIKE "%${e}%"`;
    if (mod === 're')         return `match(${field}, "${e}")`;
    return `${field}="${e}"`;
  }

  function toKql(s) {
    const tbl =
      s.logsource.category === 'process_creation'    ? 'DeviceProcessEvents' :
      s.logsource.category === 'network_connection'  ? 'DeviceNetworkEvents' :
      s.logsource.category === 'dns'                 ? 'DnsEvents'           :
      s.logsource.product   === 'okta'               ? 'SigninLogs'          :
      s.logsource.product   === 'windows'            ? 'SecurityEvent'       :
      s.logsource.product   === 'linux'              ? 'Syslog'              :
      'union *';
    const where = [];
    for (const [field, { mod, value }] of Object.entries(s.selection)) {
      const k = mapKqlField(field, tbl);
      const arr = Array.isArray(value) ? value : [value];
      const conds = arr.filter((v) => v !== '').map((v) => kqlCond(k, mod, v));
      if (conds.length) where.push(conds.length === 1 ? conds[0] : '(' + conds.join(' or ') + ')');
    }
    const techs = attackTags(s.tags);
    const projection = tbl === 'DeviceProcessEvents'
      ? '| project Timestamp, DeviceName, AccountName, FileName, ProcessCommandLine, mitre'
      : tbl === 'SigninLogs'
        ? '| project TimeGenerated, UserPrincipalName, Location, IPAddress, ResultType, mitre'
        : tbl === 'DnsEvents'
          ? '| project TimeGenerated, ClientIP, Name, QueryType, mitre'
          : '| project TimeGenerated, Computer, mitre';
    const lines = [tbl];
    where.forEach((w) => lines.push('| where ' + w));
    lines.push(`| extend mitre = ${quote(techs.join(',') || 'sigma')}`);
    lines.push(projection);
    return lines.join('\n');
  }
  function kqlCond(field, mod, v) {
    const e = String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    if (mod === 'startswith') return `${field} startswith "${e}"`;
    if (mod === 'endswith')   return `${field} endswith "${e}"`;
    if (mod === 'contains')   return `${field} contains "${e}"`;
    if (mod === 're')         return `${field} matches regex "${e}"`;
    if (field === 'EventID' && /^\d+$/.test(v)) return `${field} == ${v}`; // a number in Sentinel
    return `${field} == "${e}"`;
  }

  function toSuricata(s) {
    const isNetwork =
      ['network', 'dns', 'firewall', 'ids', 'proxy', 'http'].some((k) =>
        (s.logsource.category || '').toLowerCase().includes(k) ||
        (s.logsource.service  || '').toLowerCase().includes(k) ||
        (s.logsource.product  || '').toLowerCase().includes(k));
    const fieldsLook = Object.keys(s.selection).join(' ');
    const looksNetworky = /domain|url|http|dns|ip|host|query/i.test(fieldsLook);
    if (!isNetwork && !looksNetworky) {
      return [
        '# This Sigma rule targets ' + (s.logsource.category || s.logsource.product || 'an endpoint/identity') + ' telemetry.',
        '# Suricata only sees network traffic, so there is nothing to translate.',
        '# Choose the suspicious DNS example to see a Suricata rule.',
      ].join('\n');
    }
    const sid = 9000000 + (Math.abs(hash(s.id || s.title)) % 90000);
    const msg = (s.title || 'sigma → suricata').replace(/"/g, '\\"');
    const techs = attackTags(s.tags);
    const refs  = techs.map((t) => `reference:url,attack.mitre.org/techniques/${t.replace('.', '/')}`).join('; ');
    const isDns = (s.logsource.category || '').toLowerCase() === 'dns' ||
                  Object.keys(s.selection).some((k) => /query|dns|host|domain/i.test(k));
    if (isDns) {
      const qn = s.selection.QueryName || s.selection.query || s.selection.dns_query;
      const arr = qn ? (Array.isArray(qn.value) ? qn.value : [qn.value]) : [];
      const ref = refs ? ' ' + refs + ';' : '';
      const one = (v, i) => `alert dns any any -> any any (msg:"YZ ${msg}"; dns.query; content:${quote(v)}; nocase;${qn.mod === 'endswith' ? ' endswith;' : qn.mod === 'startswith' ? ' startswith;' : ''}${ref} classtype:bad-unknown; sid:${sid + i}; rev:1;)`;
      // one rule per value: several contents in one rule would all have to match
      const rules = arr.filter((v) => v !== '').map(one);
      return rules.length ? rules.join('\n') : '# Add a QueryName value to get a Suricata rule.';
    }
    return `alert ip any any -> any any (msg:"YZ ${msg}"; flow:established,to_server;${refs ? ' ' + refs + ';' : ''} classtype:trojan-activity; sid:${sid}; rev:1;)`;
  }

  function mapWazuhField(f) {
    const m = {
      Image: 'win.eventdata.image',
      CommandLine: 'win.eventdata.commandLine',
      ParentImage: 'win.eventdata.parentImage',
      ParentCommandLine: 'win.eventdata.parentCommandLine',
      OriginalFileName: 'win.eventdata.originalFileName',
      User: 'win.eventdata.user',
      TargetFilename: 'win.eventdata.targetFilename',
      DestinationIp: 'win.eventdata.destinationIp',
      DestinationPort: 'win.eventdata.destinationPort',
      QueryName: 'win.eventdata.queryName',
      EventID: 'win.system.eventID',
      TicketEncryptionType: 'win.eventdata.ticketEncryptionType',
      TicketOptions: 'win.eventdata.ticketOptions',
      TargetUserName: 'win.eventdata.targetUserName',
      ServiceName: 'win.eventdata.serviceName',
      eventType: 'data.eventType',
      'outcome.result': 'data.outcome.result',
    };
    return m[f] || f;
  }
  function mapKqlField(f, tbl) {
    if (tbl === 'DeviceProcessEvents') {
      const m = {
        Image: 'FolderPath',
        CommandLine: 'ProcessCommandLine',
        ParentImage: 'InitiatingProcessFolderPath',
        ParentCommandLine: 'InitiatingProcessCommandLine',
        OriginalFileName: 'ProcessVersionInfoOriginalFileName',
        User: 'AccountName',
      };
      return m[f] || f;
    }
    if (tbl === 'SigninLogs') {
      const m = { eventType: 'OperationName', 'outcome.result': 'ResultType' };
      return m[f] || f;
    }
    if (tbl === 'DnsEvents') {
      const m = { QueryName: 'Name' };
      return m[f] || f;
    }
    return f;
  }

  function hash(s) {
    let h = 0;
    s = String(s || 'sigma');
    for (let i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; }
    return h;
  }

  /* ─── highlighting (very lightweight) ─── */
  function paint(kind, text) {
    const html = escHtml(text);
    if (kind === 'wazuh') {
      return html
        .replace(/(&lt;\/?)(\w+)([^&]*?)(\/?&gt;)/g, '<span class="pg-k">$1$2</span>$3<span class="pg-k">$4</span>')
        .replace(/(name|id|level|type)=&quot;([^&]+)&quot;/g, '<span class="pg-n">$1</span>=<span class="pg-s">&quot;$2&quot;</span>');
    }
    if (kind === 'splunk') {
      return html
        .replace(/^(index=\S+)/, '<span class="pg-k">$1</span>')
        .replace(/\b(where|eval|stats|count|by|sort|top|table|head|search|latest)\b/g, '<span class="pg-k">$1</span>')
        .replace(/(LIKE|OR|AND|NOT|IN|by|as)\b/g, '<span class="pg-o">$1</span>')
        .replace(/(&quot;[^&]*?&quot;)/g, '<span class="pg-s">$1</span>');
    }
    if (kind === 'kql') {
      return html
        .replace(/^([A-Z]\w+)/m, '<span class="pg-k">$1</span>')
        .replace(/\|\s*(where|extend|project|summarize|sort|take|order|join|union)\b/g, '| <span class="pg-k">$1</span>')
        .replace(/\b(startswith|endswith|contains|matches regex|or|and|not)\b/g, '<span class="pg-o">$1</span>')
        .replace(/(&quot;[^&]*?&quot;)/g, '<span class="pg-s">$1</span>');
    }
    if (kind === 'suricata') {
      return html
        .replace(/^(alert|drop|reject|pass)\b/gm, '<span class="pg-k">$1</span>')
        .replace(/\b(msg|content|sid|rev|classtype|reference|flow|dns\.query|nocase|startswith|endswith)\b/g, '<span class="pg-o">$1</span>')
        .replace(/(&quot;[^&]*?&quot;)/g, '<span class="pg-s">$1</span>')
        .replace(/^(#.*)$/gm, '<span class="pg-c">$1</span>');
    }
    return html;
  }

  /* ─── main update loop (debounced) ─── */
  let timer = null;
  function update() {
    clearTimeout(timer);
    timer = setTimeout(run, 80);
  }
  function run() {
    const text = ta.value;
    let parsed;
    try { parsed = parseSigma(text); }
    catch (e) {
      status.textContent = 'This text could not be read';
      status.dataset.state = 'error';
      return;
    }
    if (!parsed.title && Object.keys(parsed.selection).length === 0) {
      status.textContent = 'Nothing to convert yet';
      status.dataset.state = 'error';
      [outW, outS, outK, outU].forEach((el) => { if (el) el.innerHTML = '<span class="pg-c"># Write a Sigma rule, or choose an example.</span>'; });
      return;
    }
    try {
      outW.innerHTML = paint('wazuh',    toWazuh(parsed));
      outS.innerHTML = paint('splunk',   toSplunk(parsed));
      outK.innerHTML = paint('kql',      toKql(parsed));
      outU.innerHTML = paint('suricata', toSuricata(parsed));
      const odd = Object.values(parsed.selection).find((f) => !['eq', 'contains', 'startswith', 'endswith', 're'].includes(f.mod));
      const warn = parsed.condition !== 'selection' ? 'Only "condition: selection" is supported, so this result is incomplete'
        : odd ? `"|${odd.mod}" is not supported, so this result is incomplete` : '';
      status.textContent = warn || 'Converted';
      status.dataset.state = warn ? 'error' : 'ok';
    } catch (e) {
      status.textContent = 'This rule could not be converted';
      status.dataset.state = 'error';
    }
  }

  /* ─── tabs ─── */
  if (tabsEl && panesEl) {
    tabsEl.addEventListener('click', (e) => {
      const b = e.target instanceof HTMLElement ? e.target.closest('.pg-tab') : null;
      if (!b) return;
      const which = b.dataset.pgTab;
      tabsEl.querySelectorAll('.pg-tab').forEach((x) => {
        const on = x.dataset.pgTab === which;
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      panesEl.querySelectorAll('.pg-pane-out').forEach((x) => {
        x.classList.toggle('is-active', x.dataset.pgPane === which);
      });
    });
  }

  /* ─── copy button ─── */
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const active = panesEl.querySelector('.pg-pane-out.is-active code');
      if (!active) return;
      const text = active.textContent || '';
      try {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.dataset.copied = '1';
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.dataset.copied = '0'; copyBtn.textContent = 'Copy result'; }, 1200);
        });
      } catch (_) {
        copyBtn.textContent = 'Copy failed';
      }
    });
  }

  /* ─── example switcher ─── */
  sel.addEventListener('change', () => {
    ta.value = EXAMPLES[sel.value] || EXAMPLES.lsass;
    update();
  });

  /* ─── live update ─── */
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', (e) => {
    // Tab → 2 spaces (don't lose focus)
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart, end = ta.selectionEnd;
      ta.value = ta.value.substring(0, start) + '  ' + ta.value.substring(end);
      ta.selectionStart = ta.selectionEnd = start + 2;
      update();
    }
  });

  /* ─── init ─── */
  ta.value = EXAMPLES.lsass;
  run();
})();
