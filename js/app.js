/*
 * PowerShell-Übersetzer – app.js (Oberfläche)
 * Copyright 2026 KopfscheuBasti
 * Licensed under the Apache License, Version 2.0 – see LICENSE and NOTICE.
 */
(function () {
  'use strict';
  const PSU = window.PSU;

  const UI = {
    de: {
      skip: 'Zum Inhalt springen', tagline: 'Code rein – Klartext raus.', levelAria: 'Erklärtiefe',
      lvlBeginner: 'Einsteiger', lvlAdvanced: 'Fortgeschritten', lvlExpert: 'Experte',
      lvlBeginnerD: '„Sag mir einfach, was passiert.“ Kurz und ohne Fachbegriffe.',
      lvlAdvancedD: 'Jeder Schritt mit allen Parametern und Werten erklärt.',
      lvlExpertD: 'Dazu Hintergründe, Stolperfallen und Tipps für besseren Code.',
      inTitle: 'Code einfügen', outTitle: 'Was der Code macht', examples: 'Beispiele', examplePick: 'Beispiel laden …', clear: 'Leeren',
      placeholder: 'Hier deinen PowerShell-Code einfügen …', privacy: 'Dein Code bleibt in deinem Browser. Nichts wird verschickt oder gespeichert.',
      translate: 'Übersetzen', ctrl: 'Strg',
      emptyHint: 'Füge links PowerShell-Code ein oder wähle ein Beispiel. Die Erklärung erscheint dann hier.',
      madeBy: 'Entwickelt von', feedback: 'Feedback geben', license: 'Lizenz: Apache 2.0',
      disclaimer: 'Die Erklärungen werden automatisch erzeugt und können Fehler enthalten. Fremde Skripte im Zweifel nicht ausführen.',
      startTitle: 'Wie genau willst du es wissen?', startSub: 'Du kannst das später jederzeit oben umstellen.',
      hRisk: 'Einschätzung', hSummary: 'Kurz gesagt', hCode: 'Dein Code – farbig zerlegt', hSteps: 'Schritt für Schritt', hGloss: 'Mini-Lexikon',
      codeHint: 'Fahre mit der Maus über ein Wort (oder tippe darauf), um zu sehen, was es bedeutet.',
      stats: (s) => `${s.lines} Zeile${s.lines === 1 ? '' : 'n'} · ${s.commands} Befehl${s.commands === 1 ? '' : 'e'}${s.functions ? ` · ${s.functions} eigene Funktion${s.functions === 1 ? '' : 'en'}` : ''}`,
      legend: { command: 'Befehl', param: 'Parameter', string: 'Text / Pfad', variable: 'Variable', number: 'Zahl', operator: 'Operator / Pipe', keyword: 'Steuerung', type: 'Typ', member: 'Eigenschaft', comment: 'Kommentar' },
      riskBadge: ['', 'ändert', 'Achtung'],
      tooLong: 'Der Code ist sehr lang – die Erklärung kann einen Moment dauern.'
    },
    en: {
      skip: 'Skip to content', tagline: 'Code in – plain words out.', levelAria: 'Level of detail',
      lvlBeginner: 'Beginner', lvlAdvanced: 'Advanced', lvlExpert: 'Expert',
      lvlBeginnerD: '"Just tell me what happens." Short and without jargon.',
      lvlAdvancedD: 'Every step explained with all parameters and values.',
      lvlExpertD: 'Plus background, pitfalls and tips for better code.',
      inTitle: 'Paste code', outTitle: 'What the code does', examples: 'Examples', examplePick: 'Load an example …', clear: 'Clear',
      placeholder: 'Paste your PowerShell code here …', privacy: 'Your code stays in your browser. Nothing is sent or stored.',
      translate: 'Translate', ctrl: 'Ctrl',
      emptyHint: 'Paste PowerShell code on the left or pick an example. The explanation will appear here.',
      madeBy: 'Made by', feedback: 'Give feedback', license: 'License: Apache 2.0',
      disclaimer: 'Explanations are generated automatically and may contain mistakes. When in doubt, do not run scripts from others.',
      startTitle: 'How much detail do you want?', startSub: 'You can change this at the top at any time.',
      hRisk: 'Assessment', hSummary: 'In short', hCode: 'Your code – colour-coded', hSteps: 'Step by step', hGloss: 'Mini glossary',
      codeHint: 'Hover over a word (or tap it) to see what it means.',
      stats: (s) => `${s.lines} line${s.lines === 1 ? '' : 's'} · ${s.commands} command${s.commands === 1 ? '' : 's'}${s.functions ? ` · ${s.functions} custom function${s.functions === 1 ? '' : 's'}` : ''}`,
      legend: { command: 'Command', param: 'Parameter', string: 'Text / path', variable: 'Variable', number: 'Number', operator: 'Operator / pipe', keyword: 'Control', type: 'Type', member: 'Property', comment: 'Comment' },
      riskBadge: ['', 'changes', 'careful'],
      tooLong: 'The code is very long – the explanation may take a moment.'
    }
  };

  const EXAMPLES = [
    { de: 'Alte Log-Dateien löschen', en: 'Delete old log files', code:
`# Löscht alle .log-Dateien, die älter als 30 Tage sind
Get-ChildItem -Path "C:\\Logs" -Filter *.log -Recurse |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
    Remove-Item -Force` },
    { de: 'Druckdienst prüfen und starten', en: 'Check and start print service', code:
`$dienst = Get-Service -Name Spooler
if ($dienst.Status -ne 'Running') {
    Start-Service -Name Spooler
    Write-Host "Druckdienst wurde gestartet." -ForegroundColor Green
} else {
    Write-Host "Läuft schon."
}` },
    { de: 'Große Dateien archivieren', en: 'Archive large files', code:
`$files = Get-ChildItem C:\\Temp -File
foreach ($f in $files) {
    if ($f.Length -gt 100MB -and -not (Test-Path "D:\\Archiv\\$($f.Name)")) {
        Copy-Item $f.FullName -Destination D:\\Archiv\\
    }
}` },
    { de: 'Inaktive AD-Benutzer als Excel-Liste', en: 'Inactive AD users as CSV', code:
`Import-Module ActiveDirectory
$grenze = (Get-Date).AddDays(-90)
Get-ADUser -Filter * -Properties LastLogonDate |
    Where-Object { $_.LastLogonDate -lt $grenze } |
    Select-Object Name, SamAccountName, LastLogonDate |
    Export-Csv -Path "C:\\Reports\\inaktiv.csv" -NoTypeInformation -Encoding UTF8` },
    { de: 'Funktion mit Fehlerbehandlung', en: 'Function with error handling', code:
`function Update-Apps {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$LogPfad,
        [int]$Versuche = 3
    )
    try {
        winget upgrade --all --silent --accept-source-agreements
        Add-Content -Path $LogPfad -Value "$(Get-Date): Update ok"
    } catch {
        Write-Warning "Update fehlgeschlagen: $_"
    }
}
Update-Apps -LogPfad "C:\\Logs\\updates.txt"` },
    { de: '⚠️ Verdächtiger Einzeiler', en: '⚠️ Suspicious one-liner', code:
`powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "iex (New-Object Net.WebClient).DownloadString('https://example.com/a.ps1')"` },
    { de: 'Top-5 Programme nach CPU', en: 'Top 5 processes by CPU', code:
`Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name, CPU, Id | Format-Table -AutoSize` },
    { de: '☁️ Entra-Gruppen auslesen', en: '☁️ Read Entra groups', code:
`Connect-Entra -Scopes 'GroupMember.Read.All'
Get-EntraGroup -All | Select-Object Id, DisplayName, MailNickname, Description` },
    { de: '☁️ Intune: veraltete Geräte finden', en: '☁️ Intune: find stale devices', code:
`Connect-MgGraph -Scopes 'DeviceManagementManagedDevices.Read.All' -NoWelcome
$grenze = (Get-Date).AddDays(-60)
Get-MgDeviceManagementManagedDevice -All |
    Where-Object { $_.LastSyncDateTime -lt $grenze } |
    Select-Object DeviceName, UserPrincipalName, OperatingSystem, LastSyncDateTime |
    Export-Csv -Path "C:\\Reports\\intune-alt.csv" -NoTypeInformation` },
    { de: '☁️ Postfach-Vollzugriff vergeben', en: '☁️ Grant mailbox full access', code:
`Connect-ExchangeOnline -UserPrincipalName admin@firma.de
Add-MailboxPermission -Identity "buchhaltung@firma.de" -User "max@firma.de" -AccessRights FullAccess -AutoMapping $true` },
    { de: 'Registry-Wert setzen', en: 'Set a registry value', code:
`$pfad = "HKLM:\\SOFTWARE\\Firma\\Einstellungen"
if (-not (Test-Path $pfad)) {
    New-Item -Path $pfad -Force | Out-Null
}
Set-ItemProperty -Path $pfad -Name "AutoUpdate" -Value 1` }
  ];

  const $ = (s) => document.querySelector(s);
  const store = {
    get(k) { try { return localStorage.getItem('psu.' + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('psu.' + k, v); } catch (e) { /* egal */ } }
  };
  const state = {
    lang: store.get('lang') || ((navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en'),
    level: store.get('level') || 'beginner',
    result: null
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const code = $('#code');
  const resultEl = $('#result');
  const tip = $('#tooltip');

  /* ---------- Sprache ---------- */
  function applyLang() {
    const t = UI[state.lang];
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.dataset.i18n; if (typeof t[k] === 'string') el.textContent = t[k]; });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t[el.dataset.i18nPh]; });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t[el.dataset.i18nAria]); });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === state.lang)));
    const kb = document.getElementById('kbdHint');
    if (kb) kb.textContent = t.ctrl + '+Enter';
    fillExamples();
  }
  function applyLevel() {
    document.querySelectorAll('#levelSeg [data-level]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.level === state.level)));
    document.querySelectorAll('.level-card').forEach(b => b.classList.toggle('pre', b.dataset.level === state.level));
  }
  function fillExamples() {
    const sel = $('#examples');
    const t = UI[state.lang];
    sel.innerHTML = `<option value="">${esc(t.examplePick)}</option>` + EXAMPLES.map((e, i) => `<option value="${i}">${esc(e[state.lang])}</option>`).join('');
  }

  /* ---------- Zeilennummern ---------- */
  function updateGutter() {
    const n = Math.max(1, code.value.split('\n').length);
    let s = '';
    for (let i = 1; i <= n; i++) s += i + '\n';
    $('#gutter').textContent = s;
  }
  code.addEventListener('scroll', () => { $('#gutter').scrollTop = code.scrollTop; });

  /* ---------- Übersetzen ---------- */
  let timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 350); }
  function run() {
    const src = code.value;
    if (!src.trim()) { renderEmpty(); return; }
    let r;
    try {
      r = PSU.explainer.explain(src, { lang: state.lang, level: state.level });
    } catch (e) {
      console.error(e);
      resultEl.innerHTML = `<div class="card"><p>${state.lang === 'de' ? 'Hoppla – bei diesem Code bin ich ins Stolpern geraten. Bitte melde das als Feedback auf GitHub, damit ich es verbessern kann.' : 'Oops – I stumbled over this code. Please report it as feedback on GitHub so it can be improved.'}</p><pre class="codeview">${esc(String(e && e.stack || e))}</pre></div>`;
      return;
    }
    state.result = r;
    render(r);
  }
  function renderEmpty() {
    resultEl.innerHTML = `<div class="empty-state"><div class="empty-icon" aria-hidden="true">⌨️</div><p>${esc(UI[state.lang].emptyHint)}</p></div>`;
  }

  function tokClass(t, info) {
    switch (t.type) {
      case 'string': return t.sub ? 'tk-' + t.sub.replace('psdrive', 'path') : 'tk-string';
      case 'word': return t.sub ? 'tk-' + t.sub.replace('psdrive', 'path') : 'tk-word';
      case 'command': return 'tk-command';
      case 'param': return 'tk-param';
      case 'variable': return 'tk-variable';
      case 'splat': return 'tk-splat';
      case 'number': return 'tk-number';
      case 'operator': return 'tk-operator';
      case 'assign': return 'tk-assign';
      case 'redirect': return 'tk-redirect';
      case 'pipe': return 'tk-pipe';
      case 'keyword': return 'tk-keyword';
      case 'type': return t.attribute ? 'tk-attribute' : 'tk-type';
      case 'comment': return 'tk-comment';
      case 'member': return 'tk-member';
      case 'key': return 'tk-key';
      case 'funcname': return 'tk-funcname';
      default: void info; return 'tk-punct';
    }
  }

  function renderCode(r) {
    const src = code.value;
    let html = '';
    let pos = 0;
    r.tokens.forEach((t, i) => {
      if (t.type === 'newline') return;
      if (t.start > pos) html += esc(src.slice(pos, t.start));
      html += `<span class="tk ${tokClass(t, r.tokInfo[i])}" data-i="${i}" tabindex="-1">${esc(src.slice(t.start, t.end))}</span>`;
      pos = t.end;
    });
    html += esc(src.slice(pos));
    // in Zeilen aufteilen (Spans über mehrere Zeilen bleiben ganz – Zeilennummern per Zeilenumbruch)
    const lines = html.split('\n');
    // offene Spans über Zeilengrenzen schließen/öffnen
    let open = null;
    const fixed = lines.map(line => {
      let l = (open ? open : '') + line;
      const opens = [...l.matchAll(/<span [^>]*>/g)].length;
      const closes = (l.match(/<\/span>/g) || []).length;
      if (opens > closes) {
        const m = [...l.matchAll(/<span [^>]*>/g)];
        open = m[m.length - 1][0];
        l += '</span>';
      } else open = null;
      return `<span class="ln">${l || ' '}</span>`;
    });
    return `<pre class="codeview" id="codeview">${fixed.join('')}</pre>`;
  }

  function stepHTML(s, path) {
    if (!s) return '';
    const t = UI[state.lang];
    const range = s.range ? `data-from="${s.range[0]}" data-to="${s.range[1]}"` : '';
    const cls = ['step'];
    if (s.kind === 'comment' || s.kind === 'requires') cls.push('comment');
    if (s.risk === 2) cls.push('r2'); else if (s.risk === 1 && s.kind !== 'comment') cls.push('r1');
    const badge = s.risk > 0 && (!s.children || !s.children.length) && !s.sub ? `<span class="badge r${s.risk}">${esc(t.riskBadge[s.risk])}</span>` : '';
    const codeLine = s.code && s.kind !== 'comment' && s.kind !== 'requires' ? `<code class="step-code" data-from="${s.range ? s.range[0] : ''}" data-to="${s.range ? s.range[1] : ''}">${esc(s.code.length > 300 ? s.code.slice(0, 299) + '…' : s.code)}</code>` : '';
    const showDetails = state.level !== 'beginner' || s.alwaysDetails;
    const det = showDetails && s.details && s.details.length ? `<ul class="step-details">${s.details.map(d => `<li>${d}</li>`).join('')}</ul>` : '';
    const notes = state.level === 'expert' && s.notes && s.notes.length ? `<ul class="step-notes">${s.notes.map(d => `<li>${d}</li>`).join('')}</ul>` : '';
    let sub = '';
    if (s.sub && s.sub.length) {
      sub = `<ol class="sub">${s.sub.filter(Boolean).map((x, i) => {
        const xr = x.range ? `data-from="${x.range[0]}" data-to="${x.range[1]}"` : '';
        const xb = x.risk > 0 ? `<span class="badge r${x.risk}">${esc(t.riskBadge[x.risk])}</span>` : '';
        const xc = x.code ? `<code class="step-code" ${xr}>${esc(x.code.length > 200 ? x.code.slice(0, 199) + '…' : x.code)}</code>` : '';
        const xd = showDetails && x.details && x.details.length ? `<ul class="step-details">${x.details.map(d => `<li>${d}</li>`).join('')}</ul>` : '';
        const xn = state.level === 'expert' && x.notes && x.notes.length ? `<ul class="step-notes">${x.notes.map(d => `<li>${d}</li>`).join('')}</ul>` : '';
        const xk = x.children && x.children.length ? `<ol class="steps">${x.children.map((c, j) => stepHTML(c, path + '.' + i + '.' + j)).join('')}</ol>` : '';
        return `<li class="step-in" ${xr}>${xc}<p class="step-text">${x.text}${xb}</p>${xd}${xn}${xk}</li>`;
      }).join('')}</ol>`;
    }
    const kids = s.children && s.children.length ? `<ol class="steps">${s.children.map((c, j) => stepHTML(c, path + '.' + j)).join('')}</ol>` : '';
    return `<li class="${cls.join(' ')}" ${range}>${codeLine}<p class="step-text">${s.text}${badge}</p>${det}${notes}${sub}${kids}</li>`;
  }

  function render(r) {
    const t = UI[state.lang];
    if (r.empty || r.onlyComments) {
      resultEl.innerHTML = `<div class="card"><p>${esc(r.emptyText)}</p></div>` + (r.onlyComments ? `<div class="card"><h3>${esc(t.hSteps)}</h3><ol class="steps">${r.steps.map((s, i) => stepHTML(s, String(i))).join('')}</ol></div>` : '');
      return;
    }
    const icons = ['✅', '✏️', '⚠️'];
    const warn = r.warnings.length ? `<ul class="warnings">${r.warnings.map(w => `<li class="w${w.level}"><span aria-hidden="true">${w.level === 2 ? '🛑' : w.level === 1 ? '⚠️' : 'ℹ️'}</span><span>${w.text}</span></li>`).join('')}</ul>` : '';
    const legendKeys = [['command', '--t-command'], ['param', '--t-param'], ['string', '--t-string'], ['variable', '--t-variable'], ['number', '--t-number'], ['operator', '--t-operator'], ['keyword', '--t-keyword'], ['type', '--t-type'], ['member', '--t-member'], ['comment', '--t-comment']];
    const used = new Set(r.tokens.map(tk => tk.type));
    const legendMap = { command: ['command'], param: ['param'], string: ['string', 'word'], variable: ['variable', 'splat'], number: ['number'], operator: ['operator', 'pipe', 'assign', 'redirect'], keyword: ['keyword'], type: ['type'], member: ['member', 'key', 'funcname'], comment: ['comment'] };
    const legend = legendKeys.filter(([k]) => legendMap[k].some(x => used.has(x))).map(([k, v]) => `<li><i style="background:var(${v})"></i>${esc(t.legend[k])}</li>`).join('');

    resultEl.innerHTML = `
      <div class="card risk r${r.risk}">
        <div class="risk-icon" aria-hidden="true">${icons[r.risk]}</div>
        <div class="risk-title">${esc(r.riskTitle)}</div>
        <div class="risk-text">${esc(r.riskText)}</div>
        ${warn}
      </div>
      <div class="card summary">
        <h3>${esc(t.hSummary)}</h3>
        ${r.requires.map(q => `<p class="requires">${q}</p>`).join('')}
        <ol>${r.summary.map(s => `<li>${s}</li>`).join('')}</ol>
        <p class="stats">${esc(t.stats(r.stats))}</p>
      </div>
      <div class="card">
        <h3>${esc(t.hCode)}</h3>
        <p class="hint">${esc(t.codeHint)}</p>
        ${renderCode(r)}
        <ul class="legend">${legend}</ul>
      </div>
      <div class="card">
        <h3>${esc(t.hSteps)}</h3>
        <ol class="steps">${r.steps.map((s, i) => stepHTML(s, String(i))).join('')}</ol>
      </div>
      ${r.glossary.length ? `<div class="card gloss"><h3>${esc(t.hGloss)}</h3><dl>${r.glossary.map(g => `<dt>${esc(g.term)}</dt><dd>${esc(g.text)}</dd>`).join('')}</dl></div>` : ''}
    `;
  }

  /* ---------- Tooltip & Verknüpfung Code <-> Schritte ---------- */
  function showTip(el) {
    const r = state.result;
    if (!r) return;
    const i = +el.dataset.i;
    const info = r.tokInfo[i];
    const tk = r.tokens[i];
    if (!info || !tk) { hideTip(); return; }
    tip.innerHTML = `<div class="tt-label">${esc(info.label || '')}</div>${info.title && info.title !== tk.text ? `<div class="tt-title">${esc(info.title)}</div>` : `<div class="tt-title">${esc(tk.text.length > 80 ? tk.text.slice(0, 79) + '…' : tk.text)}</div>`}${info.desc ? `<div class="tt-desc">${esc(info.desc)}</div>` : ''}`;
    tip.hidden = false;
    const b = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = Math.min(Math.max(8, b.left), window.innerWidth - tw - 8);
    let y = b.bottom + 8;
    if (y + th > window.innerHeight - 8) y = b.top - th - 8;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
    // passenden Schritt markieren
    document.querySelectorAll('.step.active, .step-in.active').forEach(s => s.classList.remove('active'));
    let best = null, bestLen = Infinity;
    document.querySelectorAll('.step[data-from], .step-in[data-from]').forEach(s => {
      const a = +s.dataset.from, z = +s.dataset.to;
      if (i >= a && i <= z && z - a < bestLen) { best = s; bestLen = z - a; }
    });
    if (best) best.classList.add('active');
  }
  function hideTip() {
    tip.hidden = true;
    document.querySelectorAll('.step.active, .step-in.active').forEach(s => s.classList.remove('active'));
  }
  function highlightRange(a, z, on) {
    document.querySelectorAll('#codeview .tk').forEach(el => {
      const i = +el.dataset.i;
      el.classList.toggle('hl', on && i >= a && i <= z);
    });
  }
  function showTermTip(el) {
    const r = state.result;
    const info = r && r.termInfo && r.termInfo[el.dataset.term];
    if (!info) return;
    tip.innerHTML = `<div class="tt-label">${esc(state.lang === 'de' ? 'Fachbegriff' : 'Term')}</div><div class="tt-title">${esc(info.term)}</div><div class="tt-desc">${esc(info.text)}</div>`;
    tip.hidden = false;
    const b = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.min(Math.max(8, b.left), window.innerWidth - tw - 8) + 'px';
    tip.style.top = (b.bottom + 8 + th > window.innerHeight - 8 ? b.top - th - 8 : b.bottom + 8) + 'px';
  }
  resultEl.addEventListener('focusin', (e) => { const t = e.target.closest('.term'); if (t) showTermTip(t); });
  resultEl.addEventListener('focusout', (e) => { if (e.target.closest('.term')) tip.hidden = true; });
  resultEl.addEventListener('mouseover', (e) => {
    const term = e.target.closest('.term');
    if (term) { showTermTip(term); return; }
    const tk = e.target.closest('.tk');
    if (tk) { showTip(tk); return; }
    const st = e.target.closest('.step-in[data-from], .step[data-from]');
    if (st && st.dataset.from !== '') highlightRange(+st.dataset.from, +st.dataset.to, true);
  });
  resultEl.addEventListener('mouseout', (e) => {
    if (e.target.closest('.tk')) hideTip();
    if (e.target.closest('.term')) tip.hidden = true;
    const st = e.target.closest('.step-in[data-from], .step[data-from]');
    if (st && !st.contains(e.relatedTarget)) highlightRange(0, -1, false);
  });
  resultEl.addEventListener('click', (e) => {
    const term = e.target.closest('.term');
    if (term) { showTermTip(term); e.stopPropagation(); return; }
    const tk = e.target.closest('.tk');
    if (tk) { showTip(tk); e.stopPropagation(); return; }
    const sc = e.target.closest('.step-code');
    if (sc && sc.dataset.from !== '') {
      const first = document.querySelector(`#codeview .tk[data-i="${sc.dataset.from}"]`);
      if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); highlightRange(+sc.dataset.from, +sc.dataset.to, true); }
    }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.tk') && !e.target.closest('.term')) tip.hidden = true; });
  window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  /* ---------- Bedienung ---------- */
  code.addEventListener('input', () => { updateGutter(); schedule(); });
  code.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const s = code.selectionStart, en = code.selectionEnd;
      code.setRangeText('    ', s, en, 'end');
      updateGutter();
      schedule();
    }
  });
  $('#goBtn').addEventListener('click', run);
  $('#clearBtn').addEventListener('click', () => { code.value = ''; updateGutter(); renderEmpty(); code.focus(); });
  $('#examples').addEventListener('change', (e) => {
    const ex = EXAMPLES[+e.target.value];
    if (!ex) return;
    code.value = ex.code;
    updateGutter();
    run();
    e.target.value = '';
  });
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    state.lang = b.dataset.lang; store.set('lang', state.lang); applyLang();
    if (code.value.trim()) run(); else renderEmpty();
  }));
  document.querySelectorAll('#levelSeg [data-level]').forEach(b => b.addEventListener('click', () => {
    state.level = b.dataset.level; store.set('level', state.level); applyLevel(); if (code.value.trim()) run();
  }));

  /* Auswahl beim Start – jedes Mal */
  const modal = $('#startModal');
  function closeModal() { modal.hidden = true; document.body.classList.remove('modal-open'); document.documentElement.classList.remove('modal-open'); code.focus({ preventScroll: true }); }
  document.querySelectorAll('.level-card').forEach(b => b.addEventListener('click', () => {
    state.level = b.dataset.level; store.set('level', state.level); applyLevel(); closeModal(); if (code.value.trim()) run();
  }));
  modal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  // Start
  applyLang();
  applyLevel();
  updateGutter();
  const params = new URLSearchParams(location.search);
  if (params.get('level')) { state.level = params.get('level'); applyLevel(); }
  if (!params.has('noprompt')) {
    modal.hidden = false;
    document.body.classList.add('modal-open'); document.documentElement.classList.add('modal-open');
    const pre = modal.querySelector(`.level-card[data-level="${state.level}"]`);
    setTimeout(() => (pre || modal.querySelector('.level-card')).focus({ preventScroll: true }), 30);
  }
  if (params.get('example')) {
    const ex = EXAMPLES[+params.get('example')];
    if (ex) { code.value = ex.code; updateGutter(); run(); }
  }
})();
