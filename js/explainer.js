/*
 * PowerShell-Übersetzer – explainer.js
 * Macht aus dem zerlegten Code verständliche Sätze (Deutsch/Englisch, 3 Stufen).
 *
 * Copyright 2026 KopfscheuBasti
 * Licensed under the Apache License, Version 2.0 – see LICENSE and NOTICE.
 */
(function (root) {
  'use strict';
  const PSU = root.PSU && root.PSU.engine ? root.PSU : (typeof require !== 'undefined' ? {
    engine: require('./engine.js'), ref: require('../data/reference.js'),
    commands: Object.assign({}, require('../data/commands.js'), require('../data/commands-cloud.js')),
    cloud: require('../data/cloud.js'), catalogData: (() => { try { return require('../data/catalog.js'); } catch (e) { return null; } })()
  } : {});
  const E = PSU.engine, R = PSU.ref, CMDS = PSU.commands, CL = PSU.cloud || { words: {}, actions: {}, prefixes: [], areas: {}, params: {}, graphModules: {}, azureModules: {} };

  /* ---------- Katalog echter Befehlsnamen (data/catalog.js) ---------- */
  let CATALOG = null;
  function catalog() {
    if (CATALOG) return CATALOG;
    CATALOG = new Map();
    const d = PSU.catalogData || root.PSU && root.PSU.catalogData;
    if (!d) return CATALOG;
    const A = d.a, idx = {};
    for (let i = 0; i < A.length; i++) idx[A[i]] = i;
    for (const mod in d.m) {
      let prev = '';
      for (const part of d.m[mod].split('|')) {
        const k = idx[part[0]];
        const dot = part.lastIndexOf('.');
        const noun = prev.slice(0, k) + part.slice(1, dot);
        prev = noun;
        for (const ch of part.slice(dot + 1)) {
          const key = (d.v[idx[ch]] + '-' + noun).toLowerCase();
          const had = CATALOG.get(key);
          if (had && !/Beta/.test(had.module) && /Beta/.test(mod)) continue;
          CATALOG.set(key, { name: d.v[idx[ch]] + '-' + noun, module: mod });
        }
      }
    }
    return CATALOG;
  }

  /* ---------- Namensteile von Cloud-Befehlen übersetzen ---------- */
  const WORD_LOWER = {};
  Object.keys(CL.words || {}).forEach(k => { WORD_LOWER[k.toLowerCase()] = CL.words[k]; });
  const ACTION_LOWER = {};
  Object.keys(CL.actions || {}).forEach(k => { ACTION_LOWER[k.toLowerCase()] = CL.actions[k]; });
  function splitWords(s) { return String(s).match(/[A-Z]{2,}(?=[A-Z][a-z]|\d|$)|[A-Z]?[a-z]+\d*|[A-Z]\d*|\d+/g) || []; }
  function decodeNoun(noun, lang, isInvoke) {
    let pref = null;
    for (const p of CL.prefixes || []) {
      if (noun.startsWith(p.p) && (noun.length === p.p.length || /[A-Z0-9]/.test(noun[p.p.length]))) { pref = p; break; }
    }
    const rest = pref ? noun.slice(pref.p.length) : noun;
    const w = splitWords(rest);
    const segs = [];
    let action = null, raw = [], pendingMod = null, unknown = 0, i = 0;
    const flushRaw = () => { if (raw.length) { segs.push({ t: (lang === 'de' ? '„' : '"') + raw.join(' ') + (lang === 'de' ? '“' : '"'), raw: true }); unknown += raw.length; raw = []; } };
    if (isInvoke) {
      for (let j = Math.min(w.length, 6); j >= 1; j--) {
        const a = ACTION_LOWER[w.slice(0, j).join('').toLowerCase()];
        if (a) { action = a; i = j; break; }
      }
    }
    while (i < w.length) {
      let hit = null, len = 0;
      for (let j = Math.min(w.length, i + 7); j > i; j--) {
        const key = w.slice(i, j).join('').toLowerCase();
        if (WORD_LOWER[key]) { hit = WORD_LOWER[key]; len = j - i; break; }
        if (j === i + 1) {
          if (CL.words['~' + w[i]]) { hit = CL.words['~' + w[i]]; len = 1; break; }
          if (CL.words['+' + w[i]] && (segs.length || raw.length)) { hit = CL.words['+' + w[i]]; len = 1; break; }
        }
      }
      if (!hit) { raw.push(w[i]); i++; continue; }
      flushRaw();
      const txt = hit[lang] || hit.de;
      if (hit.kind === 'skip') { i += len; continue; }
      if (hit.kind === 'mod') pendingMod = txt;
      else if (hit.kind === 'suf' && segs.length) segs[segs.length - 1].t += ' ' + txt;
      else { segs.push({ t: txt + (pendingMod ? ` (${pendingMod})` : '') }); pendingMod = null; }
      i += len;
    }
    flushRaw();
    if (pendingMod) segs.push({ t: pendingMod });
    return { prefix: pref, chain: segs.map(x => x.t).join(' › '), segs, action, unknown, words: w.length };
  }

  /* ---------- Texte der Erklärungen ---------- */
  const T = {
    de: {
      q: (s) => `„${s}“`,
      andJoin: ' und ', orJoin: ' oder ',
      thenWord: 'Danach',
      pipeIntro: 'Eine Kette (Pipe <code>|</code>): Das Ergebnis jedes Schritts wird direkt an den nächsten weitergereicht.',
      pipeIn: 'Bekommt das Ergebnis vom Schritt davor über die Pipe.',
      resultOf: (s) => `das Ergebnis von ${s}`,
      computed: 'einen berechneten Wert',
      codeBlock: 'einen Code-Block',
      hashtable: 'eine Sammlung von Einstellungen',
      listOf: (n) => `eine Liste${n ? ` (${n} Einträge)` : ''}`,
      emptyList: 'eine leere Liste',
      emptyHash: 'eine leere Sammlung',
      text: (s) => `den Text ${s}`,
      textVars: 'Variablen darin werden durch ihren Inhalt ersetzt.',
      number: (s) => `die Zahl ${s}`,
      property: (p, o) => `${p} von ${o}`,
      currentItem: 'des aktuellen Elements',
      method: (m, o) => `das Ergebnis der Aktion ${m}() von ${o}`,
      staticCall: (m, c) => `das Ergebnis der .NET-Funktion ${m}() aus ${c}`,
      staticProp: (m, c) => `den Wert ${m} aus ${c}`,
      isEmpty: (x) => `${x} leer ist`,
      notEmpty: (x) => `${x} nicht leer ist`,
      hasValue: (x) => `${x} einen Inhalt hat (nicht leer/0/falsch)`,
      not: (x) => `NICHT gilt: ${x}`,
      cmp: (l, op, r) => `${l} ${op} ${r}`,
      unitHint: { kb: 'Kilobyte', mb: 'Megabyte', gb: 'Gigabyte', tb: 'Terabyte', pb: 'Petabyte' },
      // Anweisungen
      outputs: (x) => `Gibt ${x} aus.`,
      runsMethod: (m, o) => `Führt die Aktion <code>${m}()</code> von ${o} aus.`,
      runsStatic: (m, c) => `Ruft die .NET-Funktion <code>${m}()</code> aus ${c} auf.`,
      dotnetNote: '.NET ist die Programmier-Bibliothek von Windows. PowerShell kann deren Funktionen direkt benutzen.',
      voidNote: 'Das Ergebnis wird absichtlich weggeworfen.',
      increment: (x) => `Erhöht ${x} um 1.`,
      decrement: (x) => `Verringert ${x} um 1.`,
      assignValue: (t, v) => `Speichert ${v} in ${t}.`,
      assignCmd: (s, t) => `${s} Das Ergebnis wird in ${t} gespeichert (gemerkt).`,
      assignAdd: (t, v) => `Fügt ${v} zu ${t} hinzu.`.replace('zu der ', 'zur '),
      assignOther: (t, op, v) => `Ändert ${t} (${op}) mit ${v}.`,
      assignHash: (t, keys) => `Legt in ${t} eine Sammlung von Einstellungen an${keys ? ': ' + keys : ''}.`,
      assignObject: (t, keys) => `Baut in ${t} ein eigenes Objekt${keys ? ' mit den Eigenschaften ' + keys : ''}.`,
      assignList: (t, n) => `Legt in ${t} eine Liste an${n ? ` (${n} Einträge)` : ' (anfangs leer)'}.`,
      variable: (v) => `der Variable <code>${v}</code>`,
      envVar: (v) => `der Umgebungsvariable <code>${v}</code>`,
      typedVar: (v, t) => `der Variable <code>${v}</code> (Typ: ${t})`,
      propTarget: (p, v) => `der Eigenschaft ${p} von <code>${v}</code>`,
      // Befehle
      unknownCmd: (n) => `Führt den Befehl <code>${n}</code> aus.`,
      unknownNote: 'Diesen Befehl kenne ich (noch) nicht – er stammt vermutlich aus einem Zusatzmodul oder ist ein eigenes Skript.',
      genericVerb: (v, noun) => `Dem Namen nach: ${v} ${noun}.`,
      area: (a) => `Bereich: ${a}.`,
      fnCall: (n) => `Ruft die eigene Funktion <code>${n}</code> auf (sie wurde in diesem Skript definiert).`,
      scriptCall: (p) => `Startet das Skript ${p}.`,
      programCall: (p) => `Startet das Programm ${p}.`,
      dotSource: (p) => `Lädt das Skript ${p} in die aktuelle Sitzung („Dot-Sourcing“). Seine Funktionen und Variablen stehen danach zur Verfügung.`,
      callOp: 'Das <code>&amp;</code> davor heißt: „führe das aus“.',
      withArgs: (a) => `Angaben dazu: ${a}`,
      aliasNote: (a, n) => `<code>${a}</code> ist ein Kurzname (Alias) für <code>${n}</code>.`,
      aliasExpert: 'In Skripten besser den vollen Namen schreiben – das ist für andere leichter lesbar.',
      positionalExpert: (names) => `Hier werden Angaben ohne Parameternamen benutzt (positional). Gemeint ist: ${names}. Mit Namen wäre es eindeutiger.`,
      silentExpert: 'Fehler werden hier verschluckt (SilentlyContinue). Man merkt also nicht, wenn etwas schiefgeht.',
      paramUnknown: 'Zusatzangabe für diesen Befehl',
      switchOn: 'eingeschaltet',
      redirect: (t, what) => `${what} wird in ${t} umgeleitet.`,
      redirOut: 'Die Ausgabe', redirErr: 'Fehlermeldungen', redirAll: 'Alle Ausgaben', redirMerge: 'Fehlermeldungen werden mit der normalen Ausgabe zusammengelegt.',
      toNull: 'ins Nichts (weggeworfen)',
      whereIntro: (c) => `Filtert: behält nur die Elemente, bei denen gilt: ${c}.`,
      foreachIntro: 'Macht für jedes einzelne Element nacheinander Folgendes:',
      foreachProp: (p) => `Nimmt von jedem Element nur ${p}.`,
      blockRuns: 'Darin passiert:',
      programSub: (d) => `Unterbefehl: ${d}.`,
      // Schlüsselwörter
      ifStep: (c) => `Prüft, ob gilt: ${c}. Wenn ja, passiert:`,
      elseifStep: (c) => `Sonst – wenn gilt: ${c} – passiert:`,
      elseStep: 'Sonst (wenn nichts davon zutrifft) passiert:',
      foreachStep: (v, list) => `Geht alle Elemente in ${list} einzeln durch. Das jeweils aktuelle Element heißt ${v}. Für jedes passiert:`,
      forStep: (i, c, s) => `Zählschleife: Start mit ${i}, läuft solange ${c}, nach jedem Durchgang ${s}. Jedes Mal passiert:`,
      whileStep: (c) => `Wiederholt, solange gilt: ${c}:`,
      doWhile: (c) => `Macht Folgendes und wiederholt es, solange gilt: ${c}:`,
      doUntil: (c) => `Macht Folgendes und wiederholt es, bis gilt: ${c}:`,
      doPlain: 'Macht Folgendes:',
      switchStep: (v, f) => `Schaut sich den Wert von ${v} an und reagiert je nach Wert unterschiedlich${f ? ' (' + f + ')' : ''}:`,
      switchCase: (v) => `Falls der Wert ${v} ist:`,
      switchDefault: 'In allen anderen Fällen:',
      switchRegex: 'Vergleich mit Suchmustern', switchWild: 'Vergleich mit Platzhaltern wie *',
      fnStep: (n, c) => `Definiert eine eigene Funktion <code>${n}</code> – ein selbstgebautes Mini-Kommando. Der Code darin läuft erst, wenn die Funktion aufgerufen wird${c ? ` (das passiert in diesem Skript ${c}×)` : ' (in diesem Skript wird sie nicht aufgerufen)'}.`,
      fnContains: 'Die Funktion macht:',
      paramStep: 'Legt fest, welche Angaben (Parameter) beim Aufruf mitgegeben werden können:',
      paramItem: (n, t, m, d) => `<code>${n}</code>${t ? ` – ${t}` : ''}${m ? ' – <strong>Pflichtangabe</strong>' : ''}${d ? ` – Standardwert: ${d}` : ''}`,
      tryStep: 'Versucht Folgendes (falls dabei ein Fehler passiert, geht es im catch-Teil weiter):',
      catchStep: (t) => `Falls dabei ein Fehler passiert${t ? ` (Fehlerart: ${t})` : ''}:`,
      finallyStep: 'Zum Schluss – egal ob ein Fehler passiert ist oder nicht:',
      trapStep: 'Fehlerfalle: Wenn irgendwo ein Fehler passiert, wird Folgendes ausgeführt:',
      returnStep: (v) => `Beendet die Funktion${v ? ` und gibt ${v} zurück` : ''}.`,
      throwStep: (v) => `Löst absichtlich einen Fehler aus${v ? `: ${v}` : ''}. Wenn er nicht abgefangen wird, bricht das Skript hier ab.`,
      exitStep: (v) => `Beendet das komplette Skript${v ? ` mit dem Rückgabewert ${v} (0 = Erfolg)` : ''}.`,
      breakStep: 'Bricht die Schleife (bzw. den switch) sofort ab.',
      continueStep: 'Überspringt den Rest und macht mit dem nächsten Durchgang der Schleife weiter.',
      beginStep: 'Einmal ganz am Anfang:',
      processStep: 'Für jedes Element, das über die Pipe hereinkommt:',
      endStep: 'Einmal ganz am Ende:',
      classStep: (n) => `Definiert einen eigenen Datentyp (Klasse) <code>${n}</code>.`,
      enumStep: (n) => `Definiert eine feste Auswahlliste (Enum) <code>${n}</code>.`,
      usingStep: (r) => `Bindet etwas ein: ${r}.`,
      chainAnd: 'Nur wenn das geklappt hat, geht es weiter mit:',
      chainOr: 'Nur wenn das NICHT geklappt hat, geht es weiter mit:',
      attrStep: (a) => `Einstellung für das Skript/die Funktion: ${a}.`,
      // Kommentare
      comment: (c) => `📝 Notiz vom Autor: <em>${c}</em>`,
      requiresAdmin: 'Voraussetzung: Das Skript muss als Administrator laufen.',
      requiresVersion: (v) => `Voraussetzung: mindestens PowerShell-Version ${v}.`,
      requiresModule: (m) => `Voraussetzung: das Modul ${m} muss installiert sein.`,
      requiresOther: (r) => `Voraussetzung: ${r}`,
      synopsis: (s) => `📝 Beschreibung vom Autor: <em>${s}</em>`,
      // Zusammenfassung
      risk0: 'Liest nur – ändert nichts',
      risk1: 'Ändert etwas am System oder an Dateien',
      risk2: 'Achtung – riskanter Code',
      risk0d: 'Dieser Code schaut sich nur Dinge an oder zeigt sie an.',
      risk1d: 'Dieser Code verändert etwas. Prüfe, ob das so gewollt ist.',
      risk2d: 'Dieser Code kann Daten löschen, Schutzfunktionen umgehen oder tief ins System eingreifen. Nur ausführen, wenn du genau weißt, was passiert – Details siehe unten.',
      moreSteps: (n) => `… und ${n} weitere Schritte (siehe unten).`,
      nothing: 'Hier ist (noch) kein Code, den ich erklären kann.',
      onlyComments: 'Der Code enthält nur Kommentare (Notizen) – er tut nichts.',
      // Warnungen
      wDownloadExec: 'Lädt Code aus dem Internet und führt ihn sofort ungeprüft aus. Das ist ein klassischer Weg für Schadsoftware – nur bei absolut vertrauenswürdiger Quelle!',
      wEncoded: 'Enthält versteckten (kodierten) Code. Was wirklich ausgeführt wird, ist nicht direkt lesbar – typisch für Schadsoftware.',
      wBypass: 'Umgeht die Ausführungsrichtlinie (Schutz vor ungewollten Skripten).',
      wHidden: 'Startet etwas in einem unsichtbaren Fenster.',
      wDelete: 'Löscht Dateien oder Ordner. Gelöschtes landet NICHT im Papierkorb.',
      wRecurseForce: 'Löscht ganze Ordner samt Inhalt, ohne nachzufragen (-Recurse -Force). Nicht im Papierkorb wiederherstellbar!',
      wRootDelete: 'Der Löschbefehl zielt auf ein ganzes Laufwerk oder einen Windows-Systemordner!',
      wWildcardDelete: 'Löscht mit Platzhaltern (* oder ?). Das kann mehr treffen als gedacht.',
      wShadow: 'Löscht Windows-Schattenkopien (Sicherungen). Das ist typisch für Erpressersoftware (Ransomware)!',
      wDefender: 'Schaltet Schutzfunktionen von Microsoft Defender ab oder fügt Ausnahmen hinzu.',
      wFirewallOff: 'Schaltet die Windows-Firewall aus.',
      wAdminGroup: 'Gibt einem Konto Administratorrechte.',
      wNewUser: 'Legt ein neues Benutzerkonto an.',
      wPlainPassword: 'Enthält ein Passwort im Klartext. Jeder, der das Skript sieht, kann es lesen.',
      wRunAs: 'Startet etwas mit Administratorrechten.',
      wReboot: 'Startet den Computer neu oder fährt ihn herunter.',
      wFormat: 'Formatiert ein Laufwerk oder löscht eine Festplatte – ALLE Daten darauf gehen verloren!',
      wEventLog: 'Löscht Ereignisprotokolle (Spuren im System).',
      wExecPolicy: 'Ändert die Ausführungsrichtlinie (welche Skripte laufen dürfen).',
      wPersistence: 'Richtet etwas ein, das automatisch immer wieder startet (Dienst oder geplante Aufgabe).',
      wRegistryRun: 'Ändert einen Autostart-Eintrag in der Registry.',
      wWhatIf: 'Enthält -WhatIf: Diese Stelle ist nur ein Probelauf und ändert nichts.',
      wInvokeExpr: 'Führt Text als Code aus (Invoke-Expression). Was genau passiert, hängt vom Inhalt dieses Textes ab.',
      wRemote: 'Führt Befehle auf anderen Computern aus.',
      wFormatMid: 'Format-Table/Format-List steht nicht am Ende der Kette. Danach kann nicht sinnvoll weitergearbeitet werden.',
      byName: 'Diesen Befehl habe ich anhand seines Namens übersetzt – die Erklärung ist deshalb allgemeiner.',
      byNameKnown: (m) => `Echter Befehl aus dem Modul ${m}. Die Erklärung habe ich anhand seines Namens erstellt.`,
      moduleNote: (m, inst, con) => `Modul: ${m}. Installieren mit ${inst}${con ? `, vorher anmelden mit ${con}` : ''}.`,
      betaNote: 'Beta-Version: nutzt eine Vorschau-Schnittstelle von Microsoft, die sich noch ändern kann.',
      wScopeWrite: 'Fragt Schreibrechte in der Cloud an (ReadWrite) – damit kann der Code dort Dinge ändern oder löschen.',
      wLegacy: 'Nutzt ein veraltetes Modul (AzureAD/MSOnline/Intune alt). Microsoft schaltet diese ab – solche Skripte funktionieren bald nicht mehr.',
      cloudVerbs: { Get: 'Liest', New: 'Erstellt neu', Set: 'Ändert', Update: 'Ändert', Remove: 'LÖSCHT', Add: 'Fügt hinzu', Test: 'Prüft', Start: 'Startet', Stop: 'Stoppt', Restart: 'Startet neu', Enable: 'Schaltet ein', Disable: 'Schaltet aus', Clear: 'Leert/löscht', Copy: 'Kopiert', Restore: 'Stellt wieder her', Confirm: 'Bestätigt', Revoke: 'Entzieht', Grant: 'Gewährt', Send: 'Sendet', Reset: 'Setzt zurück', Move: 'Verschiebt', Publish: 'Veröffentlicht', Unpublish: 'Zieht zurück', Export: 'Exportiert', Import: 'Importiert', Sync: 'Synchronisiert', Search: 'Durchsucht', Find: 'Sucht', Connect: 'Verbindet', Disconnect: 'Trennt', Lock: 'Sperrt', Unlock: 'Entsperrt', Invoke: 'Führt aus', Register: 'Registriert', Unregister: 'Entfernt die Registrierung', Resume: 'Setzt fort', Suspend: 'Pausiert', Rename: 'Benennt um', Backup: 'Sichert', Install: 'Installiert', Uninstall: 'Deinstalliert', Initialize: 'Richtet neu ein', Complete: 'Schließt ab', Request: 'Beantragt', Approve: 'Genehmigt', Deny: 'Lehnt ab', Submit: 'Reicht ein', Undo: 'Macht rückgängig', Join: 'Verbindet/tritt bei', Convert: 'Wandelt um', Resize: 'Ändert die Größe', Switch: 'Wechselt', Select: 'Wählt aus', Save: 'Speichert', Skip: 'Überspringt', Deploy: 'Verteilt', Hide: 'Versteckt', Resolve: 'Ermittelt', Release: 'Gibt frei', Close: 'Schließt', Repair: 'Repariert', Wait: 'Wartet auf', Merge: 'Führt zusammen', Compare: 'Vergleicht', Split: 'Teilt auf', Measure: 'Misst', Edit: 'Bearbeitet', Expand: 'Erweitert', Limit: 'Begrenzt' },
      wUnknown: (n) => `Unbekannte Befehle: ${n}. Was diese tun, kann ich nicht sicher sagen.`,
      wShutdownExe: 'Fährt den Computer herunter oder startet ihn neu.',
      wMir: 'Robocopy mit /MIR (oder /PURGE) löscht im Ziel alles, was in der Quelle fehlt.',
      // Tooltips
      tip: {
        command: 'Befehl', cmdlet: 'PowerShell-Befehl', program: 'Programm', function: 'eigene Funktion', param: 'Parameter (Zusatzangabe)',
        string: 'Text', path: 'Pfad (Ort einer Datei/eines Ordners)', url: 'Internetadresse', registry: 'Registry-Pfad (Windows-Einstellungen)', psdrive: 'besonderes PowerShell-Laufwerk',
        variable: 'Variable (gemerkter Wert)', number: 'Zahl', operator: 'Operator (Rechen-/Vergleichszeichen)', pipe: 'Pipe (Weitergabe)', keyword: 'Schlüsselwort (Steuerung)',
        type: 'Typ', attribute: 'Attribut (Einstellung)', comment: 'Kommentar (Notiz, wird nicht ausgeführt)', member: 'Eigenschaft', method: 'Aktion (Methode)', staticm: '.NET-Funktion',
        word: 'Wert', key: 'Schlüssel (Name einer Einstellung)', brace: 'Klammer', hash: 'Sammlung (Hashtable)', array: 'Liste', subexpr: 'Unterausdruck', redirect: 'Umleitung', semi: 'Trenner', comma: 'Komma (Liste)', callop: 'Ausführen-Zeichen', linecont: 'Zeilenfortsetzung', assign: 'Zuweisung', splat: 'Splatting', funcname: 'Funktionsname', wildcard: 'mit Platzhalter'
      },
      tipDesc: {
        pipe: 'Reicht das Ergebnis von links an den Befehl rechts weiter – wie ein Fließband.',
        semi: 'Trennt zwei Anweisungen in derselben Zeile.',
        comma: 'Trennt Einträge einer Liste.',
        lbrace: 'Anfang eines Code-Blocks.', rbrace: 'Ende eines Code-Blocks.',
        lparen: 'Klammer: Das Innere wird zuerst ausgewertet.', rparen: 'Ende der Klammer.',
        hashstart: 'Anfang einer Sammlung aus Schlüssel = Wert (Hashtable).',
        arraystart: 'Anfang einer Liste.', subexpr: 'Unterausdruck: Das Innere wird ausgerechnet und eingesetzt.',
        lbracket: 'Zugriff auf einen Eintrag (z. B. [0] = der erste).', rbracket: 'Ende des Zugriffs.',
        callop: 'Führt den folgenden Befehl/Pfad aus.', dotsource: 'Lädt das folgende Skript in die aktuelle Sitzung.',
        linecont: 'Der Befehl geht in der nächsten Zeile weiter.',
        assign: 'Speichert den Wert rechts in dem, was links steht.',
        splat: 'Übergibt alle Einstellungen aus einer Sammlung auf einmal als Parameter.',
        string: 'Ein Text.', stringExp: 'Ein Text. Variablen darin ($...) werden durch ihren Inhalt ersetzt.', stringLit: 'Ein Text – genau so, wie er dasteht.',
        number: 'Eine Zahl.', comment: 'Wird nicht ausgeführt. Nur eine Notiz für Menschen.',
        userVar: 'Ein Platz, an dem ein Wert gemerkt wird.', key: 'Name einer Einstellung in einer Sammlung.',
        wildcard: '* steht für beliebig viele Zeichen, ? für genau ein Zeichen.',
        word: 'Eine Angabe für den Befehl.', funcname: 'Name der eigenen Funktion.', redirect: 'Leitet eine Ausgabe um (z. B. in eine Datei).',
        unknownOp: 'Operator, den ich nicht kenne.', keyword: 'Steuert den Ablauf des Skripts.'
      },
      kw: {
        if: 'wenn', elseif: 'sonst wenn', else: 'sonst', foreach: 'für jedes', for: 'Zählschleife', while: 'solange', do: 'mache', until: 'bis', switch: 'Fallunterscheidung',
        function: 'eigene Funktion', filter: 'Filter-Funktion', param: 'Parameter-Liste', begin: 'Anfang', process: 'für jedes Element', end: 'Ende', return: 'zurückgeben',
        break: 'abbrechen', continue: 'weiter', throw: 'Fehler auslösen', exit: 'beenden', try: 'versuche', catch: 'bei Fehler', finally: 'zum Schluss', trap: 'Fehlerfalle', class: 'Klasse', enum: 'Auswahlliste', using: 'einbinden', in: 'in'
      },
      gloss: {
        pipe: ['Pipe |', 'Das senkrechte Strich-Zeichen. Es reicht das Ergebnis von links an den Befehl rechts weiter – wie ein Fließband.'],
        variable: ['Variable $', 'Ein beschrifteter Kasten, in dem ein Wert gemerkt wird. Erkennt man am $ davor, z. B. $datei.'],
        param: ['Parameter -', 'Eine Zusatzangabe zu einem Befehl, erkennbar am Minus davor, z. B. -Path oder -Force.'],
        cmdlet: ['Cmdlet / Befehl', 'Ein PowerShell-Befehl. Fast immer im Format Verb-Nomen, z. B. Get-ChildItem = „hole Kind-Elemente“.'],
        alias: ['Alias', 'Ein Kurzname für einen Befehl, z. B. ls für Get-ChildItem.'],
        current: ['$_ (aktuelles Element)', 'Steht für „das Teil, das gerade dran ist“, wenn mehrere Dinge nacheinander durch die Pipe kommen.'],
        scriptblock: ['Code-Block { }', 'Code in geschweiften Klammern. Er wird nicht sofort, sondern bei Bedarf ausgeführt (z. B. für jedes Element).'],
        hashtable: ['Hashtable @{ }', 'Eine Sammlung aus Schlüssel = Wert, wie ein kleines Formular.'],
        array: ['Liste @( )', 'Mehrere Werte hintereinander, z. B. @(1, 2, 3).'],
        path: ['Pfad', 'Der Ort einer Datei oder eines Ordners, z. B. C:\\Users\\Name\\Desktop.'],
        registry: ['Registry', 'Die zentrale Einstellungs-Datenbank von Windows (HKLM: = für den ganzen PC, HKCU: = für den aktuellen Benutzer).'],
        loop: ['Schleife', 'Wiederholt Code mehrmals – z. B. einmal für jede Datei.'],
        condition: ['Bedingung', 'Eine Frage, die mit Ja oder Nein beantwortet wird. Davon hängt ab, was als Nächstes passiert.'],
        function: ['Funktion', 'Ein selbstgebautes Mini-Kommando. Man schreibt Code einmal und kann ihn dann mehrmals aufrufen.'],
        string: ['Text (String)', 'Text in Anführungszeichen. In "doppelten" werden Variablen eingesetzt, in \'einfachen\' nicht.'],
        dotnet: ['.NET', 'Die Programmier-Bibliothek von Windows. PowerShell kann deren Funktionen direkt benutzen, z. B. [System.IO.File]::ReadAllText().'],
        trycatch: ['try / catch', 'Fehlerbehandlung: „Versuche das – und falls es schiefgeht, mach stattdessen das.“'],
        member: ['Eigenschaft .Name', 'Mit einem Punkt greift man auf eine Info eines Objekts zu, z. B. $datei.Length = Größe der Datei.'],
        object: ['Objekt', 'PowerShell arbeitet nicht mit reinem Text, sondern mit „Dingen“, die Eigenschaften haben (z. B. eine Datei mit Name, Größe, Datum).'],
        type: ['Typ [ ]', 'Sagt, welche Art Wert etwas ist, z. B. [string] = Text, [int] = ganze Zahl.'],
        operator: ['Vergleichs-Operator', 'Vergleicht zwei Werte, z. B. -eq (gleich), -gt (größer als), -like (passt zum Muster).'],
        redirect: ['Umleitung >', 'Schickt die Ausgabe woanders hin, z. B. in eine Datei (> datei.txt) oder ins Nichts (> $null).'],
        remote: ['Remoting', 'Befehle auf einem anderen Computer im Netzwerk ausführen.'],
        cloud: ['Cloud-Modul', 'Ein Zusatzpaket für Microsoft 365, Entra ID, Intune oder Azure. Vor der Nutzung muss man es installieren und sich anmelden (Connect-…).']
      }
    },
    en: {
      q: (s) => `"${s}"`,
      andJoin: ' and ', orJoin: ' or ',
      thenWord: 'Then',
      pipeIntro: 'A chain (pipe <code>|</code>): the result of each step is handed straight to the next one.',
      pipeIn: 'Receives the result of the previous step through the pipe.',
      resultOf: (s) => `the result of ${s}`,
      computed: 'a computed value',
      codeBlock: 'a block of code',
      hashtable: 'a collection of settings',
      listOf: (n) => `a list${n ? ` (${n} entries)` : ''}`,
      emptyList: 'an empty list',
      emptyHash: 'an empty collection',
      text: (s) => `the text ${s}`,
      textVars: 'Variables inside are replaced by their content.',
      number: (s) => `the number ${s}`,
      property: (p, o) => `${p} of ${o}`,
      currentItem: 'of the current item',
      method: (m, o) => `the result of the action ${m}() of ${o}`,
      staticCall: (m, c) => `the result of the .NET function ${m}() from ${c}`,
      staticProp: (m, c) => `the value ${m} from ${c}`,
      isEmpty: (x) => `${x} is empty`,
      notEmpty: (x) => `${x} is not empty`,
      hasValue: (x) => `${x} has content (not empty/0/false)`,
      not: (x) => `NOT: ${x}`,
      cmp: (l, op, r) => `${l} ${op} ${r}`,
      unitHint: { kb: 'kilobyte', mb: 'megabyte', gb: 'gigabyte', tb: 'terabyte', pb: 'petabyte' },
      outputs: (x) => `Outputs ${x}.`,
      runsMethod: (m, o) => `Runs the action <code>${m}()</code> of ${o}.`,
      runsStatic: (m, c) => `Calls the .NET function <code>${m}()</code> from ${c}.`,
      dotnetNote: '.NET is the programming library of Windows. PowerShell can use its functions directly.',
      voidNote: 'The result is deliberately thrown away.',
      increment: (x) => `Increases ${x} by 1.`,
      decrement: (x) => `Decreases ${x} by 1.`,
      assignValue: (t, v) => `Stores ${v} in ${t}.`,
      assignCmd: (s, t) => `${s} The result is stored (remembered) in ${t}.`,
      assignAdd: (t, v) => `Adds ${v} to ${t}.`,
      assignOther: (t, op, v) => `Changes ${t} (${op}) with ${v}.`,
      assignHash: (t, keys) => `Creates a collection of settings in ${t}${keys ? ': ' + keys : ''}.`,
      assignObject: (t, keys) => `Builds a custom object in ${t}${keys ? ' with the properties ' + keys : ''}.`,
      assignList: (t, n) => `Creates a list in ${t}${n ? ` (${n} entries)` : ' (empty at first)'}.`,
      variable: (v) => `the variable <code>${v}</code>`,
      envVar: (v) => `the environment variable <code>${v}</code>`,
      typedVar: (v, t) => `the variable <code>${v}</code> (type: ${t})`,
      propTarget: (p, v) => `the property ${p} of <code>${v}</code>`,
      unknownCmd: (n) => `Runs the command <code>${n}</code>.`,
      unknownNote: 'I do not know this command (yet) – it probably comes from an add-on module or is a custom script.',
      genericVerb: (v, noun) => `Judging by the name: ${v} ${noun}.`,
      area: (a) => `Area: ${a}.`,
      fnCall: (n) => `Calls the custom function <code>${n}</code> (defined in this script).`,
      scriptCall: (p) => `Runs the script ${p}.`,
      programCall: (p) => `Starts the program ${p}.`,
      dotSource: (p) => `Loads the script ${p} into the current session ("dot-sourcing"). Its functions and variables are available afterwards.`,
      callOp: 'The <code>&amp;</code> in front means "run this".',
      withArgs: (a) => `Arguments: ${a}`,
      aliasNote: (a, n) => `<code>${a}</code> is a short name (alias) for <code>${n}</code>.`,
      aliasExpert: 'In scripts, prefer the full name – it is easier for others to read.',
      positionalExpert: (names) => `Arguments without parameter names are used here (positional). Meant is: ${names}. With names it would be clearer.`,
      silentExpert: 'Errors are swallowed here (SilentlyContinue), so you will not notice if something goes wrong.',
      paramUnknown: 'extra setting for this command',
      switchOn: 'turned on',
      redirect: (t, what) => `${what} is redirected to ${t}.`,
      redirOut: 'The output', redirErr: 'Error messages', redirAll: 'All output', redirMerge: 'Error messages are merged with the normal output.',
      toNull: 'nowhere (thrown away)',
      whereIntro: (c) => `Filters: keeps only the items where ${c}.`,
      foreachIntro: 'Does the following for each item, one after another:',
      foreachProp: (p) => `Takes only ${p} from each item.`,
      blockRuns: 'Inside it:',
      programSub: (d) => `Sub-command: ${d}.`,
      ifStep: (c) => `Checks whether: ${c}. If yes:`,
      elseifStep: (c) => `Otherwise – if: ${c} – then:`,
      elseStep: 'Otherwise (if none of that applies):',
      foreachStep: (v, list) => `Goes through all items in ${list} one by one. The current item is called ${v}. For each:`,
      forStep: (i, c, s) => `Counting loop: starts with ${i}, runs while ${c}, after each round ${s}. Each time:`,
      whileStep: (c) => `Repeats as long as ${c}:`,
      doWhile: (c) => `Does the following and repeats it as long as ${c}:`,
      doUntil: (c) => `Does the following and repeats it until ${c}:`,
      doPlain: 'Does the following:',
      switchStep: (v, f) => `Looks at the value of ${v} and reacts differently depending on it${f ? ' (' + f + ')' : ''}:`,
      switchCase: (v) => `If the value is ${v}:`,
      switchDefault: 'In all other cases:',
      switchRegex: 'compares with patterns', switchWild: 'compares with wildcards like *',
      fnStep: (n, c) => `Defines a custom function <code>${n}</code> – a home-made mini command. The code inside only runs when the function is called${c ? ` (this happens ${c}× in this script)` : ' (it is not called in this script)'}.`,
      fnContains: 'The function does:',
      paramStep: 'Defines which inputs (parameters) can be given when calling it:',
      paramItem: (n, t, m, d) => `<code>${n}</code>${t ? ` – ${t}` : ''}${m ? ' – <strong>required</strong>' : ''}${d ? ` – default: ${d}` : ''}`,
      tryStep: 'Tries the following (if an error happens, it continues in the catch part):',
      catchStep: (t) => `If an error happens${t ? ` (error type: ${t})` : ''}:`,
      finallyStep: 'At the end – whether an error happened or not:',
      trapStep: 'Error trap: if an error happens anywhere, this runs:',
      returnStep: (v) => `Ends the function${v ? ` and returns ${v}` : ''}.`,
      throwStep: (v) => `Deliberately raises an error${v ? `: ${v}` : ''}. If it is not caught, the script stops here.`,
      exitStep: (v) => `Ends the whole script${v ? ` with the exit code ${v} (0 = success)` : ''}.`,
      breakStep: 'Stops the loop (or switch) immediately.',
      continueStep: 'Skips the rest and continues with the next round of the loop.',
      beginStep: 'Once at the very beginning:',
      processStep: 'For each item coming in through the pipe:',
      endStep: 'Once at the very end:',
      classStep: (n) => `Defines a custom data type (class) <code>${n}</code>.`,
      enumStep: (n) => `Defines a fixed list of choices (enum) <code>${n}</code>.`,
      usingStep: (r) => `Brings something in: ${r}.`,
      chainAnd: 'Only if that worked, it continues with:',
      chainOr: 'Only if that did NOT work, it continues with:',
      attrStep: (a) => `Setting for the script/function: ${a}.`,
      comment: (c) => `📝 Author’s note: <em>${c}</em>`,
      requiresAdmin: 'Requirement: the script must run as administrator.',
      requiresVersion: (v) => `Requirement: at least PowerShell version ${v}.`,
      requiresModule: (m) => `Requirement: the module ${m} must be installed.`,
      requiresOther: (r) => `Requirement: ${r}`,
      synopsis: (s) => `📝 Author’s description: <em>${s}</em>`,
      risk0: 'Read only – changes nothing',
      risk1: 'Changes something on the system or in files',
      risk2: 'Careful – risky code',
      risk0d: 'This code only looks at things or displays them.',
      risk1d: 'This code changes something. Check that this is intended.',
      risk2d: 'This code can delete data, bypass protections or go deep into the system. Only run it if you know exactly what happens – details below.',
      moreSteps: (n) => `… and ${n} more steps (see below).`,
      nothing: 'There is no code here (yet) that I can explain.',
      onlyComments: 'The code only contains comments (notes) – it does nothing.',
      wDownloadExec: 'Downloads code from the internet and runs it immediately without checking. A classic malware technique – only with an absolutely trusted source!',
      wEncoded: 'Contains hidden (encoded) code. What really runs is not directly readable – typical for malware.',
      wBypass: 'Bypasses the execution policy (protection against unwanted scripts).',
      wHidden: 'Starts something in an invisible window.',
      wDelete: 'Deletes files or folders. Deleted items do NOT go to the recycle bin.',
      wRecurseForce: 'Deletes whole folders with their content without asking (-Recurse -Force). Not recoverable from the recycle bin!',
      wRootDelete: 'The delete command targets a whole drive or a Windows system folder!',
      wWildcardDelete: 'Deletes using wildcards (* or ?). That can match more than expected.',
      wShadow: 'Deletes Windows shadow copies (backups). Typical for ransomware!',
      wDefender: 'Turns off Microsoft Defender protection or adds exclusions.',
      wFirewallOff: 'Turns off the Windows firewall.',
      wAdminGroup: 'Gives an account administrator rights.',
      wNewUser: 'Creates a new user account.',
      wPlainPassword: 'Contains a password in plain text. Anyone who sees the script can read it.',
      wRunAs: 'Starts something with administrator rights.',
      wReboot: 'Restarts or shuts down the computer.',
      wFormat: 'Formats a drive or wipes a disk – ALL data on it is lost!',
      wEventLog: 'Clears event logs (traces in the system).',
      wExecPolicy: 'Changes the execution policy (which scripts may run).',
      wPersistence: 'Sets up something that starts automatically again and again (service or scheduled task).',
      wRegistryRun: 'Changes an autostart entry in the registry.',
      wWhatIf: 'Contains -WhatIf: this part is only a dry run and changes nothing.',
      wInvokeExpr: 'Runs text as code (Invoke-Expression). What exactly happens depends on that text.',
      wRemote: 'Runs commands on other computers.',
      wFormatMid: 'Format-Table/Format-List is not at the end of the chain. You cannot meaningfully continue after it.',
      byName: 'I translated this command from its name – so the explanation is more general.',
      byNameKnown: (m) => `Real command from the module ${m}. I built the explanation from its name.`,
      moduleNote: (m, inst, con) => `Module: ${m}. Install with ${inst}${con ? `, sign in first with ${con}` : ''}.`,
      betaNote: 'Beta version: uses a Microsoft preview API that may still change.',
      wScopeWrite: 'Requests write permissions in the cloud (ReadWrite) – the code can change or delete things there.',
      wLegacy: 'Uses an outdated module (AzureAD/MSOnline/old Intune). Microsoft is retiring these – such scripts will stop working soon.',
      cloudVerbs: { Get: 'Reads', New: 'Creates', Set: 'Changes', Update: 'Updates', Remove: 'DELETES', Add: 'Adds', Test: 'Tests', Start: 'Starts', Stop: 'Stops', Restart: 'Restarts', Enable: 'Enables', Disable: 'Disables', Clear: 'Clears', Copy: 'Copies', Restore: 'Restores', Confirm: 'Confirms', Revoke: 'Revokes', Grant: 'Grants', Send: 'Sends', Reset: 'Resets', Move: 'Moves', Publish: 'Publishes', Unpublish: 'Unpublishes', Export: 'Exports', Import: 'Imports', Sync: 'Syncs', Search: 'Searches', Find: 'Finds', Connect: 'Connects', Disconnect: 'Disconnects', Lock: 'Locks', Unlock: 'Unlocks', Invoke: 'Runs', Register: 'Registers', Unregister: 'Unregisters', Resume: 'Resumes', Suspend: 'Suspends', Rename: 'Renames', Backup: 'Backs up', Install: 'Installs', Uninstall: 'Uninstalls', Initialize: 'Initializes', Complete: 'Completes', Request: 'Requests', Approve: 'Approves', Deny: 'Denies', Submit: 'Submits', Undo: 'Undoes', Join: 'Joins', Convert: 'Converts', Resize: 'Resizes', Switch: 'Switches', Select: 'Selects', Save: 'Saves', Skip: 'Skips', Deploy: 'Deploys', Hide: 'Hides', Resolve: 'Resolves', Release: 'Releases', Close: 'Closes', Repair: 'Repairs', Wait: 'Waits for', Merge: 'Merges', Compare: 'Compares', Split: 'Splits', Measure: 'Measures', Edit: 'Edits', Expand: 'Expands', Limit: 'Limits' },
      wUnknown: (n) => `Unknown commands: ${n}. I cannot say for sure what they do.`,
      wShutdownExe: 'Shuts down or restarts the computer.',
      wMir: 'Robocopy with /MIR (or /PURGE) deletes everything in the target that is missing in the source.',
      tip: {
        command: 'Command', cmdlet: 'PowerShell command', program: 'Program', function: 'custom function', param: 'Parameter (extra setting)',
        string: 'Text', path: 'Path (location of a file/folder)', url: 'Web address', registry: 'Registry path (Windows settings)', psdrive: 'special PowerShell drive',
        variable: 'Variable (stored value)', number: 'Number', operator: 'Operator (math/comparison sign)', pipe: 'Pipe (hand-over)', keyword: 'Keyword (control)',
        type: 'Type', attribute: 'Attribute (setting)', comment: 'Comment (note, not run)', member: 'Property', method: 'Action (method)', staticm: '.NET function',
        word: 'Value', key: 'Key (name of a setting)', brace: 'Bracket', hash: 'Collection (hashtable)', array: 'List', subexpr: 'Sub-expression', redirect: 'Redirection', semi: 'Separator', comma: 'Comma (list)', callop: 'Run sign', linecont: 'Line continuation', assign: 'Assignment', splat: 'Splatting', funcname: 'Function name', wildcard: 'with wildcard'
      },
      tipDesc: {
        pipe: 'Hands the result from the left to the command on the right – like a conveyor belt.',
        semi: 'Separates two statements on the same line.',
        comma: 'Separates entries of a list.',
        lbrace: 'Start of a code block.', rbrace: 'End of a code block.',
        lparen: 'Bracket: the inside is evaluated first.', rparen: 'End of the bracket.',
        hashstart: 'Start of a collection of key = value (hashtable).',
        arraystart: 'Start of a list.', subexpr: 'Sub-expression: the inside is calculated and inserted.',
        lbracket: 'Access to an entry (e.g. [0] = the first).', rbracket: 'End of the access.',
        callop: 'Runs the following command/path.', dotsource: 'Loads the following script into the current session.',
        linecont: 'The command continues on the next line.',
        assign: 'Stores the value on the right in what is on the left.',
        splat: 'Passes all settings from a collection at once as parameters.',
        string: 'A text.', stringExp: 'A text. Variables inside ($...) are replaced by their content.', stringLit: 'A text – exactly as written.',
        number: 'A number.', comment: 'Not run. Just a note for humans.',
        userVar: 'A place where a value is stored.', key: 'Name of a setting in a collection.',
        wildcard: '* stands for any number of characters, ? for exactly one.',
        word: 'A value for the command.', funcname: 'Name of the custom function.', redirect: 'Redirects output (e.g. into a file).',
        unknownOp: 'Operator I do not know.', keyword: 'Controls the flow of the script.'
      },
      kw: {
        if: 'if', elseif: 'else if', else: 'else', foreach: 'for each', for: 'counting loop', while: 'while', do: 'do', until: 'until', switch: 'case distinction',
        function: 'custom function', filter: 'filter function', param: 'parameter list', begin: 'begin', process: 'for each item', end: 'end', return: 'return',
        break: 'break', continue: 'continue', throw: 'raise error', exit: 'exit', try: 'try', catch: 'on error', finally: 'finally', trap: 'error trap', class: 'class', enum: 'enum', using: 'using', in: 'in'
      },
      gloss: {
        pipe: ['Pipe |', 'The vertical bar. It hands the result from the left to the command on the right – like a conveyor belt.'],
        variable: ['Variable $', 'A labelled box where a value is stored. Recognisable by the $ in front, e.g. $file.'],
        param: ['Parameter -', 'An extra setting for a command, recognisable by the minus in front, e.g. -Path or -Force.'],
        cmdlet: ['Cmdlet / command', 'A PowerShell command. Almost always in Verb-Noun format, e.g. Get-ChildItem = "get child items".'],
        alias: ['Alias', 'A short name for a command, e.g. ls for Get-ChildItem.'],
        current: ['$_ (current item)', 'Means "the piece that is currently being handled" when several things come through the pipe one by one.'],
        scriptblock: ['Code block { }', 'Code in curly braces. It does not run immediately but when needed (e.g. for each item).'],
        hashtable: ['Hashtable @{ }', 'A collection of key = value, like a small form.'],
        array: ['List @( )', 'Several values in a row, e.g. @(1, 2, 3).'],
        path: ['Path', 'The location of a file or folder, e.g. C:\\Users\\Name\\Desktop.'],
        registry: ['Registry', 'The central settings database of Windows (HKLM: = whole PC, HKCU: = current user).'],
        loop: ['Loop', 'Repeats code several times – e.g. once for every file.'],
        condition: ['Condition', 'A question answered with yes or no. What happens next depends on it.'],
        function: ['Function', 'A home-made mini command. You write code once and can call it several times.'],
        string: ['Text (string)', 'Text in quotes. In "double" quotes variables are inserted, in \'single\' quotes not.'],
        dotnet: ['.NET', 'The programming library of Windows. PowerShell can use its functions directly, e.g. [System.IO.File]::ReadAllText().'],
        trycatch: ['try / catch', 'Error handling: "Try this – and if it goes wrong, do that instead."'],
        member: ['Property .Name', 'A dot accesses a detail of an object, e.g. $file.Length = size of the file.'],
        object: ['Object', 'PowerShell does not work with plain text but with "things" that have properties (e.g. a file with name, size, date).'],
        type: ['Type [ ]', 'Says what kind of value something is, e.g. [string] = text, [int] = whole number.'],
        operator: ['Comparison operator', 'Compares two values, e.g. -eq (equals), -gt (greater than), -like (matches pattern).'],
        redirect: ['Redirection >', 'Sends output somewhere else, e.g. into a file (> file.txt) or nowhere (> $null).'],
        remote: ['Remoting', 'Running commands on another computer on the network.'],
        cloud: ['Cloud module', 'An add-on package for Microsoft 365, Entra ID, Intune or Azure. You must install it and sign in (Connect-…) before using it.']
      }
    }
  };

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lc = (s) => String(s || '').toLowerCase();
  const lowerFirst = (t) => (t && t.length > 1 && t[1] === t[1].toLowerCase()) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const trunc = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  const CMD_LOWER = {};
  Object.keys(CMDS).forEach(k => { CMD_LOWER[k.toLowerCase()] = k; });
  const ALIAS_LOWER = {};
  Object.keys(R.aliases).forEach(k => { ALIAS_LOWER[k.toLowerCase()] = R.aliases[k]; });
  const COMMON_LOWER = {};
  Object.keys(R.commonParams).forEach(k => { COMMON_LOWER[k.toLowerCase()] = k; });

  function explain(src, opts) {
    opts = opts || {};
    const lang = opts.lang === 'en' ? 'en' : 'de';
    const level = opts.level || 'beginner'; // beginner | advanced | expert
    const L = T[lang];
    const adv = level !== 'beginner';
    const exp = level === 'expert';

    const tokens = E.tokenize(src);
    const ast = E.parse(tokens);
    const tokInfo = new Array(tokens.length);
    const gloss = new Set();
    const warnings = [];
    const warnKeys = new Set();
    const unknownCmds = new Set();
    let maxRisk = 0;
    const userFunctions = {};
    const fnCalls = {};

    function warn(key, level, text) {
      if (warnKeys.has(key)) return;
      warnKeys.add(key);
      warnings.push({ key, level, text: text || L[key] });
      if (level > maxRisk) maxRisk = level;
    }
    function bump(r) { if (r > maxRisk) maxRisk = r; }
    function setTip(tok, info, force) {
      if (!tok) return;
      if (tokInfo[tok.index] && !force) return;
      tokInfo[tok.index] = info;
    }
    function codeOf(range) {
      if (!range || range[1] < range[0]) return '';
      const a = tokens[range[0]], b = tokens[range[1]];
      if (!a || !b) return '';
      return src.slice(a.start, b.end);
    }
    function codeOfTerm(t) { return t ? codeOf(t.range) : ''; }
    const C = (s) => `<code>${esc(trunc(s, 80))}</code>`;
    function methodHint(name) { const m = R.methods && R.methods[lc(name)]; return m ? m[lang] : ''; }
    function dateHint(code) {
      const m = /Get-Date\s*\)\s*\.Add(Days|Hours|Minutes|Months|Years)\(\s*(-?\d+)\s*\)/i.exec(code);
      if (!m) return '';
      const n = Math.abs(+m[2]);
      const unit = { days: ['Tagen', 'days'], hours: ['Stunden', 'hours'], minutes: ['Minuten', 'minutes'], months: ['Monaten', 'months'], years: ['Jahren', 'years'] }[lc(m[1])][lang === 'de' ? 0 : 1];
      if (+m[2] < 0) return lang === 'de' ? ` = jetzt vor ${n} ${unit}` : ` = ${n} ${unit} ago`;
      return lang === 'de' ? ` = jetzt in ${n} ${unit}` : ` = ${n} ${unit} from now`;
    }
    function CH(code) {
      let h = C(code) + esc(dateHint(code));
      return h;
    }

    /* Eigene Funktionen sammeln */
    (function walk(x, depth) {
      if (!x || typeof x !== 'object' || depth > 400) return;
      if (Array.isArray(x)) { x.forEach(y => walk(y, depth + 1)); return; }
      if (x.kind === 'keyword' && (x.kw === 'function' || x.kw === 'filter' || x.kw === 'workflow') && x.name) userFunctions[lc(x.name.text)] = x.name.text;
      for (const k in x) { if (k === 'tok' || k === 'range' || k === 'open' || k === 'close' || k === 'name' || k === 'op' || k === 'flags' || k === 'types' || k === 'rest') continue; walk(x[k], depth + 1); }
    })(ast.body, 0);

    /* ---------- Befehl erkennen ---------- */
    function resolveCommand(nameText) {
      let raw = String(nameText || '');
      let name = raw;
      const qual = /^[\w.]+\\([A-Za-z]+-[\w]+)$/.exec(raw);
      if (qual) name = qual[1];
      const l = lc(name);
      if (CMD_LOWER[l]) return { kind: 'cmdlet', name: CMD_LOWER[l], entry: CMDS[CMD_LOWER[l]], module: (catalog().get(l) || {}).module };
      const nonBeta = l.replace(/-(mg|entra)beta/, '-$1');
      if (nonBeta !== l && CMD_LOWER[nonBeta]) return { kind: 'cmdlet', name: name, entry: CMDS[CMD_LOWER[nonBeta]], beta: true, module: (catalog().get(l) || {}).module };
      if (ALIAS_LOWER[l] && !userFunctions[l]) {
        const target = ALIAS_LOWER[l];
        const tl = lc(target);
        if (CMD_LOWER[tl]) return { kind: 'cmdlet', name: CMD_LOWER[tl], entry: CMDS[CMD_LOWER[tl]], alias: raw };
      }
      if (userFunctions[l]) return { kind: 'function', name: userFunctions[l] };
      const base = l.replace(/^.*[\\/]/, '');
      const baseNoExt = base.replace(/\.(exe|com|bat|cmd)$/, '');
      if (R.programs[base]) return { kind: 'program', name: raw, entry: R.programs[base], key: base };
      if (R.programs[baseNoExt]) return { kind: 'program', name: raw, entry: R.programs[baseNoExt], key: baseNoExt };
      if (/\.ps1$/i.test(base)) return { kind: 'script', name: raw };
      if (/\.(exe|com|bat|cmd|msi)$/i.test(base) || /[\\/]/.test(raw)) return { kind: 'exe', name: raw };
      const vn = /^([A-Za-z]+)-([A-Za-z][\w]*)$/.exec(name);
      if (vn) {
        const verbKey = Object.keys(R.verbs).find(v => lc(v) === lc(vn[1]));
        const cat = catalog().get(l);
        if (verbKey || cat) return { kind: 'generic', name: cat ? cat.name : name, verbKey: verbKey || vn[1], verb: R.verbs[verbKey] || { r: 1, de: vn[1], en: vn[1] }, noun: cat ? cat.name.split('-')[1] : vn[2], module: cat && cat.module };
      }
      return { kind: 'unknown', name: raw };
    }

    function canonicalParam(name, entry) {
      const l = lc(name);
      const cands = [];
      if (entry) {
        (entry.pos || []).forEach(p => cands.push(p));
        (entry.sw || []).forEach(p => cands.push(p));
        Object.keys(entry.p || {}).forEach(p => cands.push(p));
      }
      Object.keys(R.commonParams).forEach(p => cands.push(p));
      Object.keys(CL.params || {}).forEach(p => cands.push(p));
      const exact = cands.find(c => lc(c) === l);
      if (exact) return exact;
      if (R.paramAliases[l]) return R.paramAliases[l];
      const pref = [...new Set(cands.filter(c => lc(c).startsWith(l)))];
      if (pref.length === 1 && l.length >= 2) return pref[0];
      return name;
    }
    function isSwitch(canon, entry) {
      if (entry && entry.sw && entry.sw.includes(canon)) return true;
      if (entry && entry.p && entry.p[canon]) return false;
      const cp = R.commonParams[canon] || (CL.params || {})[canon];
      if (cp && cp.sw) return true;
      return false;
    }
    function paramDesc(canon, entry) {
      if (entry && entry.p && entry.p[canon]) return entry.p[canon][lang === 'de' ? 0 : 1];
      const cp = R.commonParams[canon] || (CL.params || {})[canon];
      if (cp) return cp[lang];
      // z. B. -DeviceManagementConfigurationPolicyId -> „ID von …“
      const idm = /^(.+?)Id$/.exec(canon || '');
      if (idm) {
        const d = decodeNoun(idm[1], lang, false);
        if (d.segs.length && !d.unknown) return (lang === 'de' ? 'ID von: ' : 'ID of: ') + d.chain;
      }
      return null;
    }
    /* Graph-Berechtigungen wie 'GroupMember.Read.All' in Worte fassen */
    function scopeText(scope) {
      const parts = String(scope).replace(/["'\s]/g, '').split('.');
      const res = CL.scopeResources && CL.scopeResources[parts[0]];
      const right = CL.scopeRights && CL.scopeRights[parts[1]];
      if (!res && !right) return '';
      const tgt = parts.slice(2).map(x => (CL.scopeTargets[x] ? CL.scopeTargets[x][lang === 'de' ? 0 : 1] : x)).join(' ');
      const i = lang === 'de' ? 0 : 1;
      const a = res ? res[i] : parts[0], b = right ? right[i] : (parts[1] || '');
      return `${lang === 'de' ? a + ' ' + b : b + ' ' + a}${tgt ? ' ' + tgt : ''}`.trim();
    }
    function scopesHTML(values) {
      const out = [];
      let write = false;
      for (const v of values || []) {
        const raw = v.kind === 'tok' ? E.unquote(v.tok.text) : codeOfTerm(v);
        raw.split(',').map(x => x.trim()).filter(Boolean).forEach(sc => {
          const t = scopeText(sc);
          const rt = (sc.replace(/["']/g, '').split('.')[1] || '');
          if (/^(ReadWrite|Write|Manage|PrivilegedOperations|FullControl|Send)$/i.test(rt)) write = true;
          out.push(C(sc.replace(/["']/g, '')) + (t ? ` (= ${esc(t)})` : ''));
        });
      }
      if (write) warn('wScopeWrite', 1);
      return out.join(', ');
    }

    /* Argumente den Parametern zuordnen */
    function bindArgs(cmd, entry) {
      const params = {};
      const order = [];
      const positional = [];
      const redirects = [];
      const a = cmd.args;
      for (let i = 0; i < a.length; i++) {
        const x = a[i];
        if (x.kind === 'param') {
          const canon = canonicalParam(x.name, entry);
          const opName = lc(x.name);
          let values = x.value || null;
          const sw = isSwitch(canon, entry);
          if (!values && !sw && a[i + 1] && a[i + 1].kind === 'arg') {
            values = [a[i + 1].term];
            i++;
            while (a[i + 1] && a[i + 1].kind === 'comma' && a[i + 2] && a[i + 2].kind === 'arg') { values.push(a[i + 2].term); i += 2; }
          }
          const rec = { canon, raw: x.name, tok: x.tok, values, sw: sw && !values, isOp: E.OPERATORS.has(opName) };
          params[canon] = rec;
          order.push(rec);
        } else if (x.kind === 'arg') {
          const vals = [x.term];
          while (a[i + 1] && a[i + 1].kind === 'comma' && a[i + 2] && a[i + 2].kind === 'arg') { vals.push(a[i + 2].term); i += 2; }
          positional.push(vals);
        } else if (x.kind === 'redirect') redirects.push(x);
      }
      const posUsed = [];
      if (entry && positional.length && positional[0].length === 1 && positional[0][0].kind === 'scriptblock') {
        const sbName = ['FilterScript', 'Process', 'ScriptBlock', 'Expression'].find(n => (entry.p && entry.p[n]) || (entry.pos || []).includes(n));
        if (sbName && !params[sbName]) {
          const rec = { canon: sbName, raw: null, tok: null, values: positional.shift(), positional: true };
          params[sbName] = rec; order.push(rec); posUsed.push(rec);
        }
      }
      if (entry && entry.pos) {
        let pi = 0;
        for (const vals of positional) {
          while (pi < entry.pos.length && params[entry.pos[pi]]) pi++;
          if (pi >= entry.pos.length) { posUsed.push({ canon: null, values: vals }); continue; }
          const canon = entry.pos[pi++];
          const rec = { canon, raw: null, tok: null, values: vals, positional: true };
          params[canon] = rec;
          order.push(rec);
          posUsed.push(rec);
        }
      } else positional.forEach(v => posUsed.push({ canon: null, values: v }));
      return { params, order, positional: posUsed, redirects };
    }

    /* ---------- Werte als Text ---------- */
    function valueHTML(term, depth) {
      depth = depth || 0;
      if (!term) return '';
      if (term.kind === 'tok') {
        const t = term.tok;
        if (t.type === 'string') return C(E.unquote(t.text));
        if (t.type === 'variable') return C(t.text);
        return C(t.text);
      }
      if (term.kind === 'group' || term.kind === 'subexpr') {
        const inner = term.body && term.body[0];
        if (inner && inner.kind === 'pipeline' && inner.elements.length === 1 && inner.elements[0].kind === 'command') {
          return L.resultOf(C(codeOf(inner.range)));
        }
        if (inner && term.body.length === 1) return C(codeOf(term.range));
        return L.computed;
      }
      if (term.kind === 'compound') {
        const f = term.parts[0];
        const lastP = term.parts[term.parts.length - 1];
        const memP = [...term.parts].reverse().find(x => x.kind === 'tok' && x.tok.type === 'member');
        const mh = memP && memP.tok.method ? methodHint(memP.tok.text.replace(/^\.|^::/, '')) : '';
        const code = codeOfTerm(term);
        const dh = dateHint(code);
        const base = (f.kind === 'group' || f.kind === 'subexpr') ? L.resultOf(C(code)) : C(code);
        void lastP;
        return base + (dh ? esc(dh) : (mh ? ` (${esc(mh)})` : ''));
      }
      if (term.kind === 'scriptblock') return L.codeBlock;
      if (term.kind === 'hash') return L.hashtable;
      if (term.kind === 'array') return term.body && term.body.length ? C(codeOf(term.range)) : L.emptyList;
      return C(codeOfTerm(term));
    }
    function valuesHTML(values) {
      if (!values) return '';
      if (values.length === 1 && values[0].kind === 'tok' && E.unquote(values[0].tok.text) === '*') return C('*') + (lang === 'de' ? ' (= alle)' : ' (= all)');
      return values.map(v => valueHTML(v)).join(', ');
    }

    /* Platzhalter-Satz ausfüllen */
    function fillTemplate(tpl, ctx) {
      const placeholders = [];
      function render(s) {
        let out = '';
        let i = 0;
        while (i < s.length) {
          const ch = s[i];
          if (ch === '{') {
            let d = 0, j = i;
            for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}') { d--; if (d === 0) break; } }
            const inner = s.slice(i + 1, j);
            const bar = inner.indexOf('|');
            const cond = inner.slice(0, bar);
            let body = inner.slice(bar + 1);
            let ok;
            if (cond === '<') ok = ctx.piped; else if (cond === '!<') ok = !ctx.piped;
            else if (cond[0] === '!') ok = !ctx.has(cond.slice(1));
            else ok = ctx.has(cond);
            if (ok) {
              if (cond[0] !== '!' && cond !== '<') {
                // % auf oberster Ebene ersetzen
                let b2 = '', dd = 0;
                for (const c2 of body) {
                  if (c2 === '{') dd++;
                  if (c2 === '}') dd--;
                  if (c2 === '%' && dd === 0) { placeholders.push(ctx.val(cond)); b2 += '\u0001' + (placeholders.length - 1) + '\u0002'; }
                  else b2 += c2;
                }
                body = b2;
              }
              out += render(body);
            }
            i = j + 1;
          } else { out += esc(ch); i++; }
        }
        return out;
      }
      let html = render(tpl.replace(/[„"]%[“"]/g, '%'));
      html = html.replace(/\u0001(\d+)\u0002/g, (_, n) => placeholders[+n] || '');
      html = html.replace(/\s{2,}/g, ' ').replace(/\s+([.,:;)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s+–\s*([.,])/g, '$1').trim();
      html = html.replace(/,\s*\./g, '.').replace(/:\s*\./g, '.');
      if (html) html = html[0].toUpperCase() + html.slice(1);
      return html;
    }

    /* ---------- Ausdrücke in Worte fassen ---------- */
    function opText(tok) {
      const raw = tok.text.replace(/^[-\u2013\u2014]/, '');
      let k = lc(raw);
      if (/^[ci](eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin|replace|split)$/.test(k)) k = k.slice(1);
      const o = R.operators[k] || R.operators[tok.text];
      if (!o) return esc(tok.text);
      return (o.short ? o.short[lang] : o[lang]);
    }

    let ctxCurrentShort = false;
    function termPhrase(items) {
      // items: Liste von Termen ohne Vergleichs-/Logik-Operatoren
      if (!items.length) return '';
      const first = items[0];
      const code = codeOf([items[0].range[0], items[items.length - 1].range[1]]);
      if (items.length === 1) {
        const t = first;
        if (t.kind === 'tok') {
          const tk = t.tok;
          if (tk.type === 'number') {
            const m = /(kb|mb|gb|tb|pb)$/i.exec(tk.text);
            return C(tk.text) + (m ? ` (${esc(tk.text.slice(0, -2))} ${L.unitHint[lc(m[1])]})` : '');
          }
          if (tk.type === 'string') return C(E.unquote(tk.text));
          return C(tk.text);
        }
        if (t.kind === 'group' || t.kind === 'subexpr') {
          const inner = t.body && t.body[0];
          if (inner && inner.kind === 'pipeline' && inner.elements.length === 1) {
            const el = inner.elements[0];
            if (el.kind === 'command') {
              const ex = explainCommand(el, false, { cond: true });
              let s = ex.condText || ex.text;
              s = s.replace(/\.$/, '');
              return '(' + lowerFirst(s) + ')';
            }
            if (el.kind === 'expr') return condPhrase(el.items);
          }
          return CH(code);
        }
        return CH(code);
      }
      // Variable + Eigenschaften/Methoden
      if (first.kind === 'tok' && (first.tok.type === 'variable' || first.tok.type === 'type') && items.slice(1).every(x => x.kind === 'tok' && x.tok.type === 'member' || x.kind === 'group' || x.kind === 'index')) {
        const mems = items.slice(1).filter(x => x.kind === 'tok');
        const lastMem = mems[mems.length - 1];
        if (lastMem && !lastMem.tok.method && mems.length === 1 && !lastMem.tok.static) {
          const owner = lc(first.tok.text) === '$_' || lc(first.tok.text) === '$psitem' ? L.currentItem : C(first.tok.text);
          const pn = lastMem.tok.text.replace(/^\./, '');
          const ph = R.props && R.props[lc(pn)];
          const prop = C(pn) + (ph && lc(ph[lang]) !== lc(pn) ? ` (${esc(ph[lang])})` : '');
          if (ctxCurrentShort && owner === L.currentItem) return prop;
          if (lang === 'de' && owner === L.currentItem) return `${prop} ${owner}`;
          return L.property(prop, owner === L.currentItem ? (lang === 'en' ? 'the current item' : owner) : owner);
        }
      }
      // (Get-Date).AddDays(-30) & Co.
      const memM = [...items].reverse().find(x => x.kind === 'tok' && x.tok.type === 'member' && x.tok.method);
      const mh = memM ? methodHint(memM.tok.text.replace(/^\.|^::/, '')) : '';
      const dh = dateHint(code);
      return C(code) + (dh ? esc(dh) : (mh ? ` (${esc(mh)})` : ''));
    }

    function splitByOps(items, pred) {
      const parts = [[]];
      const ops = [];
      for (const it of items) {
        if (it.kind === 'tok' && it.tok.type === 'operator' && pred(it.tok)) { ops.push(it.tok); parts.push([]); }
        else parts[parts.length - 1].push(it);
      }
      return { parts, ops };
    }
    const isLogic = (tk) => /^[-\u2013](and|or|xor)$/i.test(tk.text);
    const isCmp = (tk) => tk.word && !/^[-\u2013](and|or|xor|not)$/i.test(tk.text);
    const isNull = (part) => part.length === 1 && part[0].kind === 'tok' && lc(part[0].tok.text) === '$null';

    function condPhrase(items) {
      if (!items || !items.length) return '';
      const lg = splitByOps(items, isLogic);
      if (lg.ops.length) {
        return lg.parts.map((p, i) => condPhrase(p) + (i < lg.ops.length ? ' <strong>' + opText(lg.ops[i]) + '</strong> ' : '')).join('');
      }
      // -not / !
      if (items[0].kind === 'tok' && items[0].tok.type === 'operator' && /^(-not|!)$/i.test(items[0].tok.text)) {
        const rest = items.slice(1);
        if (rest.length === 1 && rest[0].kind === 'tok' && rest[0].tok.type === 'variable') return L.isEmpty(C(rest[0].tok.text));
        return L.not(condPhrase(rest));
      }
      const cp = splitByOps(items, isCmp);
      if (cp.ops.length === 1) {
        const [l, r] = cp.parts;
        const op = lc(cp.ops[0].text.replace(/^[-\u2013]/, ''));
        if (isNull(l) && (op === 'eq' || op === 'ne')) return op === 'eq' ? L.isEmpty(termPhrase(r)) : L.notEmpty(termPhrase(r));
        if (isNull(r) && (op === 'eq' || op === 'ne')) return op === 'eq' ? L.isEmpty(termPhrase(l)) : L.notEmpty(termPhrase(l));
        return L.cmp(termPhrase(l), '<strong>' + opText(cp.ops[0]) + '</strong>', termPhrase(r));
      }
      if (!cp.ops.length && items.length === 1 && items[0].kind === 'tok' && items[0].tok.type === 'variable') return L.hasValue(C(items[0].tok.text));
      if (!cp.ops.length) return termPhrase(items);
      return C(codeOf([items[0].range[0], items[items.length - 1].range[1]]));
    }

    function condFromGroup(g) {
      if (!g || !g.body || !g.body.length) return '';
      const st = g.body[0];
      if (st.kind === 'pipeline' && st.elements.length === 1) {
        const el = st.elements[0];
        if (el.kind === 'expr') return condPhrase(el.items);
        if (el.kind === 'command') {
          const ex = explainCommand(el, false, { cond: true });
          let s = (ex.condText || ex.text).replace(/\.$/, '');
          return lowerFirst(s);
        }
      }
      return C(codeOf(g.range).replace(/^\(|\)$/g, ''));
    }

    /* ---------- Befehle erklären ---------- */
    function explainCommand(cmd, piped, ctxOpts) {
      ctxOpts = ctxOpts || {};
      const res = { text: '', details: [], children: [], risk: 0, notes: [] };
      let skipPosDetails = false;
      const nameTerm = cmd.name;
      let nameText = '';
      if (nameTerm && nameTerm.kind === 'tok') nameText = nameTerm.tok.type === 'string' ? E.unquote(nameTerm.tok.text) : nameTerm.tok.text;
      else if (nameTerm) nameText = codeOfTerm(nameTerm);
      gloss.add('cmdlet');

      // & oder . vor dem Befehl
      if (cmd.call) {
        setTip(cmd.call, { label: L.tip.callop, desc: cmd.call.dot ? L.tipDesc.dotsource : L.tipDesc.callop });
        const nt = nameTerm && nameTerm.tok;
        const isVarOrStr = nt && (nt.type === 'variable' || nt.type === 'string');
        if (cmd.call.dot && nameTerm) {
          res.text = L.dotSource(C(nameText));
          res.risk = 1;
          bindAndDescribeArgs(null);
          return res;
        }
        if (isVarOrStr || (nameTerm && nameTerm.kind !== 'tok')) {
          const info0 = resolveCommand(nameText);
          if (info0.kind === 'cmdlet' || info0.kind === 'program') { /* weiter unten normal */ }
          else {
            res.text = /\.ps1$/i.test(nameText) ? L.scriptCall(C(nameText)) : L.programCall(C(nameText));
            if (adv) res.details.push(L.callOp);
            res.risk = 1;
            bindAndDescribeArgs(null);
            return res;
          }
        }
      }

      const info = resolveCommand(nameText);
      const entry = info.entry;
      const nameTok = nameTerm && nameTerm.kind === 'tok' ? nameTerm.tok : null;

      function bindAndDescribeArgs(e) {
        const b = bindArgs(cmd, e);
        for (const rec of b.order) {
          if (rec.tok) {
            const d = paramDesc(rec.canon, e) || L.paramUnknown;
            setTip(rec.tok, { label: L.tip.param, title: '-' + rec.canon, desc: d });
            gloss.add('param');
          }
        }
        for (const rd of b.redirects) {
          setTip(rd.tok, { label: L.tip.redirect, desc: L.tipDesc.redirect });
          gloss.add('redirect');
          const r = rd.tok.text;
          let what = /^2/.test(r) ? L.redirErr : /^\*/.test(r) ? L.redirAll : L.redirOut;
          if (/&1/.test(r)) { if (adv) res.details.push(L.redirMerge); continue; }
          const tgtCode = rd.target ? codeOfTerm(rd.target) : '';
          const tgt = lc(tgtCode) === '$null' ? L.toNull : C(tgtCode);
          res.details.push(L.redirect(tgt, what));
          if (/>/.test(r) && !/>>/.test(r) && lc(tgtCode) !== '$null') bump(1);
        }
        if (adv && !e && !skipPosDetails && b.positional.length) {
          res.details.push(L.withArgs(b.positional.map(p => valuesHTML(p.values)).join(' · ')));
        }
        // Code-Blöcke als Argumente
        for (const x of cmd.args) {
          if (x.kind === 'arg' && x.term.kind === 'scriptblock') {
            res.blocks = res.blocks || [];
            res.blocks.push(x.term);
          }
        }
        b.order.forEach(rec => { if (rec.values) rec.values.forEach(v => { if (v.kind === 'scriptblock') { res.blocks = res.blocks || []; if (!res.blocks.includes(v)) res.blocks.push(v); } }); });
        return b;
      }

      if (info.kind === 'cmdlet') {
        const b = bindAndDescribeArgs(entry);
        res.risk = entry.r || 0;
        const has = (p) => !!b.params[p];
        const val = (p) => b.params[p] && b.params[p].values ? (p === 'Scopes' ? scopesHTML(b.params[p].values) : valuesHTML(b.params[p].values)) : '';
        const tplCtx = { has, val, piped };
        const tx = entry[lang] || entry.de;

        if (nameTok) setTip(nameTok, { label: L.tip.cmdlet, title: info.name, desc: fillTemplate(tx[0], tplCtx).replace(/<[^>]+>/g, '') });
        if (info.alias) { gloss.add('alias'); }

        // Sonderfälle
        if (info.name === 'Where-Object') {
          let c = '';
          const blk = (res.blocks || [])[0];
          if (blk && blk.body && blk.body[0]) {
            const st = blk.body[0];
            if (st.kind === 'pipeline' && st.elements.length === 1 && st.elements[0].kind === 'expr') c = condPhrase(st.elements[0].items);
            else c = C(codeOf(blk.range).replace(/^\{|\}$/g, '').trim());
            res.blocks = [];
            gloss.add('current');
          } else {
            const opRec = b.order.find(r => r.isOp);
            const prop = b.positional[0] ? valuesHTML(b.positional[0].values) : (b.params.Property ? val('Property') : '');
            if (opRec) {
              const opTok = { text: '-' + opRec.raw, word: true };
              c = L.cmp(prop, '<strong>' + opText(opTok) + '</strong>', opRec.values ? valuesHTML(opRec.values) : '');
            } else if (prop) c = L.hasValue(prop);
          }
          res.text = L.whereIntro(c || '…');
        } else if (info.name === 'ForEach-Object') {
          const blk = (res.blocks || [])[0];
          if (blk && blk.body && blk.body.length === 1 && blk.body[0].kind === 'pipeline' && blk.body[0].elements.length === 1 && blk.body[0].elements[0].kind === 'expr') {
            const items = blk.body[0].elements[0].items;
            ctxCurrentShort = true;
            res.text = L.foreachProp(termPhrase(items));
            ctxCurrentShort = false;
            res.blocks = [];
          } else if (blk) {
            res.text = L.foreachIntro;
          } else if (b.positional[0] || b.params.MemberName) {
            res.text = L.foreachProp(valuesHTML((b.params.MemberName || b.positional[0]).values));
          } else res.text = fillTemplate(tx[0], tplCtx);
          gloss.add('current');
          gloss.add('loop');
        } else {
          res.text = fillTemplate(tx[0], tplCtx);
          if (ctxOpts.cond && entry.c) res.condText = fillTemplate(entry.c[lang === 'de' ? 0 : 1], tplCtx);
        }

        if (info.beta) res.notes.push(L.betaNote);
        if (info.module || /^(Mg|Entra|Az|PnP|SPO|EXO|Cs|AzureAD|Msol)[A-Z]/.test((info.name.split('-')[1] || ''))) cloudNotes(decodeNoun(info.name.split('-')[1] || '', lang, false), info.module, res, info.name);
        if (info.alias) {
          res.details.unshift(L.aliasNote(esc(info.alias), esc(info.name)));
          if (exp) res.notes.push(L.aliasExpert);
        }
        if (adv && tx[1]) res.details.push(esc(tx[1]));
        if (adv) {
          for (const rec of b.order) {
            if (rec.isOp && info.name === 'Where-Object') continue;
            const d = paramDesc(rec.canon, entry);
            const label = rec.tok ? C('-' + rec.canon) : C('-' + rec.canon) + (lang === 'de' ? ' (ohne Namen angegeben)' : ' (given without name)');
            const v = rec.values ? ' = ' + (rec.canon === 'Scopes' ? scopesHTML(rec.values) : valuesHTML(rec.values)) : '';
            res.details.push(`${label}${v}: ${esc(d || L.paramUnknown)}`);
          }
          if (piped) res.details.push(L.pipeIn);
        }
        if (exp && tx[2]) res.notes.push(esc(tx[2]));
        const posRecs = b.order.filter(r => r.positional && !(r.values && r.values.length === 1 && r.values[0].kind === 'scriptblock'));
        if (exp && posRecs.length) res.notes.push(L.positionalExpert(posRecs.map(r => C('-' + r.canon)).join(', ')));
        const ea = b.params.ErrorAction;
        if (exp && ea && ea.values && /silently/i.test(codeOfTerm(ea.values[0]))) res.notes.push(L.silentExpert);

        // Risiko-Muster
        riskPatterns(info.name, b, cmd);
      } else if (info.kind === 'function') {
        bindAndDescribeArgs(null);
        res.text = L.fnCall(esc(info.name));
        fnCalls[lc(info.name)] = (fnCalls[lc(info.name)] || 0) + 1;
        if (nameTok) setTip(nameTok, { label: L.tip.function, title: info.name, desc: L.tipDesc.funcname });
        gloss.add('function');
      } else if (info.kind === 'program') {
        skipPosDetails = true;
        const b = bindAndDescribeArgs(null);
        const pe = info.entry;
        res.risk = pe.r || 0;
        res.text = esc(pe[lang]) + '.';
        res.text = res.text.charAt(0).toUpperCase() + res.text.slice(1);
        if (nameTok) setTip(nameTok, { label: L.tip.program, title: nameText, desc: pe[lang] });
        if (pe.sub && b.positional[0]) {
          const sv = lc(codeOfTerm(b.positional[0].values[0]));
          if (pe.sub[sv]) {
            const s = pe.sub[sv];
            res.text += ' ' + L.programSub(`<code>${esc(sv)}</code> – ${esc(s[lang === 'de' ? 1 : 2])}`);
            res.risk = s[0];
          }
        }
        // Angaben in Original-Reihenfolge (Unterbefehl ausgenommen)
        const argParts = [];
        let skippedSub = !(pe.sub && b.positional[0] && pe.sub[lc(codeOfTerm(b.positional[0].values[0]))]);
        for (const x of cmd.args) {
          if (x.kind === 'param') argParts.push(x.tok.text);
          else if (x.kind === 'arg') { if (!skippedSub) { skippedSub = true; continue; } argParts.push(codeOfTerm(x.term)); }
        }
        if (argParts.length && (adv || pe.sub)) res.details.push(L.withArgs(C(argParts.join(' '))));
        programPatterns(info.key, cmd);
        // powershell.exe -Command "..." / -EncodedCommand ...: Inhalt mit erklären
        if (/^(powershell|pwsh)/.test(info.key) && !ctxOpts.noNest) {
          const a = cmd.args;
          for (let i = 0; i < a.length; i++) {
            if (a[i].kind !== 'param') continue;
            const pn = lc(a[i].name);
            const nxt = a[i + 1] && a[i + 1].kind === 'arg' ? a[i + 1].term : null;
            if (!nxt) continue;
            let inner = null, decoded = false;
            if (/^(c|co|com|comm|comma|comman|command)$/.test(pn)) inner = nxt.kind === 'tok' && nxt.tok.type === 'string' ? E.unquote(nxt.tok.text) : codeOfTerm(nxt);
            if (/^(e|ec|en|enc|enco|encod|encode|encoded|encodedc\w*)$/.test(pn)) { inner = decodeB64(codeOfTerm(nxt).replace(/["']/g, '')); decoded = true; }
            if (inner && inner.trim()) {
              const sub = explain(inner, Object.assign({}, opts, { nested: (opts.nested || 0) + 1 }));
              if (decoded) res.details.push((lang === 'de' ? 'Entschlüsselter versteckter Code: ' : 'Decoded hidden code: ') + C(inner));
              res.text += ' ' + (lang === 'de' ? 'Darin wird folgender Code ausgeführt:' : 'Inside, the following code is run:');
              const strip = (list) => list.forEach(x => { if (!x) return; x.range = null; strip(x.children || []); strip(x.sub || []); });
              strip(sub.steps);
              res.children.push(...sub.steps);
              sub.warnings.forEach(w => warn(w.key, w.level, w.text));
              bump(sub.risk);
              res.risk = Math.max(res.risk, sub.risk);
              break;
            }
          }
        }
      } else if (info.kind === 'script' || info.kind === 'exe') {
        bindAndDescribeArgs(null);
        res.text = info.kind === 'script' ? L.scriptCall(C(nameText)) : L.programCall(C(nameText));
        res.risk = 1;
        if (nameTok) setTip(nameTok, { label: L.tip.program, title: nameText, desc: res.text.replace(/<[^>]+>/g, '') });
      } else {
        const b = bindAndDescribeArgs(null);
        if (info.kind === 'generic') {
          const isInvoke = lc(info.verbKey) === 'invoke';
          const dec = decodeNoun(info.noun, lang, isInvoke);
          const area = areaOf(dec, info.module, info.noun);
          res.risk = info.verb.r;
          if (dec.action) res.risk = Math.max(res.risk === 1 && isInvoke ? 0 : res.risk, dec.action.r);
          const good = dec.segs.length && dec.unknown <= Math.max(1, Math.floor(dec.words / 3));
          if (good || info.module) {
            const vp = verbPhrase(info.verbKey, info.verb);
            if (dec.action) res.text = (lang === 'de' ? `Führt die Aktion „${esc(dec.action[lang])}“ aus – für: ` : `Runs the action "${esc(dec.action[lang])}" – for: `) + esc(dec.chain || info.noun) + '.';
            else res.text = `${vp}: ${esc(dec.chain || info.noun)}.`;
            if (area) res.text += ' ' + L.area(esc(area));
            res.details.push(info.module ? L.byNameKnown(C(info.module)) : L.byName);
            if (!info.module && !good) unknownCmds.add(nameText);
          } else {
            res.text = L.unknownCmd(esc(nameText)) + ' ' + L.genericVerb(esc(info.verb[lang]), (lang === 'de' ? '„' : '"') + esc(info.noun) + (lang === 'de' ? '“' : '"'));
            if (area) res.text += ' ' + L.area(esc(area));
            res.details.push(L.unknownNote);
            unknownCmds.add(nameText);
          }
          cloudNotes(dec, info.module, res, info.name);
          // Bindung der Parameter mit Cloud-Wissen erklären
          if (adv) for (const rec of b.order) {
            const d = paramDesc(rec.canon, null);
            const v = rec.values ? ' = ' + (rec.canon === 'Scopes' ? scopesHTML(rec.values) : valuesHTML(rec.values)) : '';
            res.details.push(`${C('-' + rec.canon)}${v}${d ? ': ' + esc(d) : ''}`);
          }
          for (const rec of b.order) if (rec.tok) setTip(rec.tok, { label: L.tip.param, title: '-' + rec.canon, desc: paramDesc(rec.canon, null) || L.paramUnknown }, true);
          if (nameTok) setTip(nameTok, { label: L.tip.cmdlet, title: info.name, desc: res.text.replace(/<[^>]+>/g, '') });
        } else {
          res.text = L.unknownCmd(esc(nameText));
          unknownCmds.add(nameText);
          res.risk = 1;
          res.details.push(L.unknownNote);
          if (nameTok) setTip(nameTok, { label: L.tip.command, title: nameText, desc: L.unknownNote });
          if (adv) for (const rec of b.order) res.details.push(`${C('-' + rec.canon)}${rec.values ? ' = ' + valuesHTML(rec.values) : ''}`);
        }
      }
      bump(res.risk);
      // Blöcke (z. B. ForEach-Object { ... })
      if (res.blocks && res.blocks.length) {
        for (const blk of res.blocks) res.children.push(...explainBlock(blk.body));
      }
      return res;
    }

    function verbPhrase(verbKey, verb) {
      const t = L.cloudVerbs[verbKey] || L.cloudVerbs[Object.keys(L.cloudVerbs).find(k => lc(k) === lc(verbKey))];
      if (t) return t;
      const v = String(verb[lang] || verbKey).replace(/[:]$/, '').replace(/\s+(von|über|aus|in|zu|to|from|of|about)$/i, '');
      return v.charAt(0).toUpperCase() + v.slice(1);
    }
    function areaOf(dec, module, noun) {
      const i = lang === 'de' ? 0 : 1;
      if (module) {
        let m = /^Microsoft\.Graph\.(?:Beta\.)?(.+)$/.exec(module);
        if (m && CL.graphModules[m[1]]) return CL.graphModules[m[1]][i] + ' (Microsoft Graph)';
        m = /^Az\.(.+)$/.exec(module);
        if (m) return 'Azure – ' + (CL.azureModules[m[1]] ? CL.azureModules[m[1]][i] : m[1]);
        m = /^Microsoft\.Entra(?:\.Beta)?\.?(.*)$/.exec(module);
        if (m) return CL.areas.entra[lang];
        if (/^PnP/.test(module)) return CL.areas.pnp[lang];
      }
      if (dec.prefix && CL.areas[dec.prefix.area]) return CL.areas[dec.prefix.area][lang];
      const hint = R.nounHints.find(h => h.re.test(noun));
      return hint ? hint[lang] : '';
    }
    function cloudNotes(dec, module, res, selfName) {
      const a = dec && dec.prefix ? CL.areas[dec.prefix.area] : null;
      let mod = module || (a && a.mod);
      if (!mod) return;
      const top = /^Microsoft\.Graph\./.test(mod) ? mod : mod;
      const isConnect = /^connect-/i.test(selfName || '');
      if (adv) res.details.push(L.moduleNote(C(mod), C('Install-Module ' + top.replace(/^Microsoft\.Entra\.(?:Beta\.)?\w+$/, m => m.includes('Beta') ? 'Microsoft.Entra.Beta' : 'Microsoft.Entra')), a && a.connect ? C(a.connect) : (/^Az\./.test(mod) ? C('Connect-AzAccount') : /^Microsoft\.Graph/.test(mod) ? C('Connect-MgGraph') : /^Microsoft\.Entra/.test(mod) ? C('Connect-Entra') : /^PnP/.test(mod) ? C('Connect-PnPOnline') : '')).replace(isConnect ? /, (vorher anmelden mit|sign in first with) .*$/ : /$^/, '.'));
      if (dec && dec.prefix && dec.prefix.beta && exp) res.notes.push(L.betaNote);
      if (a && a.legacy) warn('wLegacy', 1);
      gloss.add('cloud');
    }

    /* Besondere Gefahren erkennen */
    function riskPatterns(name, b, cmd) {
      const vtext = (p) => b.params[p] && b.params[p].values ? b.params[p].values.map(codeOfTerm).join(',') : '';
      const allText = codeOf(cmd.range);
      if (name === 'Remove-Item') {
        if (b.params.Recurse && b.params.Force) warn('wRecurseForce', 2); else warn('wDelete', 2);
        const p = vtext('Path') + vtext('LiteralPath');
        if (/^["']?([A-Za-z]:\\?\*?|\\|\/|\$env:(SystemRoot|windir|SystemDrive|ProgramFiles)|C:\\Windows|C:\\Users\\?\*?)["']?$/i.test(p.trim())) warn('wRootDelete', 2);
        if (/[*?]/.test(p)) warn('wWildcardDelete', 1);
        if (/^["']?(HKLM|HKCU|HKEY_LOCAL_MACHINE|HKEY_CURRENT_USER).*\\Run/i.test(p)) warn('wRegistryRun', 1);
      }
      if (b.params.WhatIf) warn('wWhatIf', 0);
      if (name === 'Invoke-Expression') warn('wInvokeExpr', 1);
      if (name === 'Set-ExecutionPolicy') { warn('wExecPolicy', 1); if (/bypass|unrestricted/i.test(allText)) warn('wBypass', 1); }
      if (name === 'Start-Process') {
        if (/runas/i.test(vtext('Verb'))) warn('wRunAs', 1);
        if (/hidden/i.test(vtext('WindowStyle'))) warn('wHidden', 1);
        if (/(^|\s|["'])-(e|ec|enc|encodedcommand)\b/i.test(allText)) warn('wEncoded', 2);
        if (/-ExecutionPolicy\s+["']?(Bypass|Unrestricted)/i.test(allText)) warn('wBypass', 1);
      }
      if (name === 'Restart-Computer' || name === 'Stop-Computer') warn('wReboot', 2);
      if (name === 'Format-Volume' || name === 'Clear-Disk' || name === 'Initialize-Disk') warn('wFormat', 2);
      if (name === 'Clear-EventLog') warn('wEventLog', 2);
      if (name === 'Set-MpPreference' && /Disable\w*\s+(\$true|1)/i.test(allText)) warn('wDefender', 2);
      if (name === 'Set-MpPreference' && /Exclusion/i.test(allText)) warn('wDefender', 2);
      if (name === 'Add-MpPreference') warn('wDefender', 2);
      if (name === 'Set-NetFirewallProfile' && /-Enabled\s+["']?(False|\$false|0)/i.test(allText)) warn('wFirewallOff', 2);
      if ((name === 'Add-LocalGroupMember' || name === 'Add-ADGroupMember') && /admin/i.test(allText)) warn('wAdminGroup', 2);
      if (name === 'New-LocalUser') warn('wNewUser', 1);
      if (name === 'ConvertTo-SecureString' && b.params.AsPlainText) {
        const s = b.params.String || b.positional[0];
        const v = s && s.values && s.values[0];
        if (v && v.kind === 'tok' && v.tok.type === 'string') warn('wPlainPassword', 1);
      }
      if (name === 'New-Service' || name === 'Register-ScheduledTask') warn('wPersistence', 1);
      if ((name === 'Set-ItemProperty' || name === 'New-ItemProperty') && /CurrentVersion\\Run/i.test(allText)) warn('wRegistryRun', 1);
      if (name === 'Invoke-Command' || name === 'Enter-PSSession' || name === 'New-PSSession') { warn('wRemote', 1); gloss.add('remote'); }
    }
    function programPatterns(key, cmd) {
      const t = codeOf(cmd.range);
      if (/^(powershell|pwsh)/.test(key)) {
        if (/(^|\s)[-\/](e|ec|enc|encodedcommand)\s/i.test(t)) warn('wEncoded', 2);
        if (/-(ExecutionPolicy|ep|exec)\s+["']?(Bypass|Unrestricted)/i.test(t)) warn('wBypass', 1);
        if (/-(WindowStyle|w|win)\s+["']?Hidden/i.test(t)) warn('wHidden', 1);
      }
      if (key === 'vssadmin' && /delete/i.test(t)) warn('wShadow', 2);
      if (key === 'wmic' && /shadowcopy.*delete/i.test(t)) warn('wShadow', 2);
      if (key === 'shutdown') warn('wShutdownExe', 2);
      if (key === 'robocopy' && /\/(MIR|PURGE)\b/i.test(t)) warn('wMir', 2);
      if (key === 'wevtutil' && /\bcl\b/i.test(t)) warn('wEventLog', 2);
      if (key === 'net' && /\buser\b.*\/add/i.test(t)) warn('wNewUser', 1);
      if (key === 'net' && /localgroup\s+administra\w*.*\/add/i.test(t)) warn('wAdminGroup', 2);
      if (key === 'netsh' && /firewall.*state\s+off/i.test(t)) warn('wFirewallOff', 2);
      if (key === 'reg' && /\bdelete\b/i.test(t)) bump(2);
      if (key === 'schtasks' && /\/create/i.test(t)) warn('wPersistence', 1);
      if (key === 'certutil' && /(urlcache|decode)/i.test(t)) warn('wEncoded', 1);
      if (key === 'bcdedit' || key === 'mshta' || key === 'rundll32' || key === 'regsvr32') bump(2);
    }

    /* ---------- Anweisungen ---------- */
    function decodeB64(b) {
      try {
        let bin;
        if (typeof atob === 'function') bin = atob(b); else bin = Buffer.from(b, 'base64').toString('binary');
        let out = '';
        for (let i = 0; i + 1 < bin.length; i += 2) out += String.fromCharCode(bin.charCodeAt(i) | (bin.charCodeAt(i + 1) << 8));
        if (!/^[\x09\x0a\x0d\x20-\x7e\u00a0-\u024f]*$/.test(out)) return '';
        return out;
      } catch (e) { return ''; }
    }
    function step(node, text, extra) {
      return Object.assign({ text, details: [], notes: [], children: [], risk: 0, range: node && node.range ? node.range : null, code: node && node.range ? codeOf(node.range) : '' }, extra || {});
    }

    function explainBlock(stmts) {
      const out = [];
      for (const s of stmts || []) {
        let r;
        try { r = explainStatement(s); }
        catch (err) {
          r = step(s, (lang === 'de' ? 'Diesen Teil konnte ich nicht erklären: ' : 'I could not explain this part: ') + C(s && s.range ? codeOf(s.range) : ''), { kind: 'other' });
          if (typeof console !== 'undefined' && opts.debug) console.error(err);
        }
        if (Array.isArray(r)) out.push(...r); else if (r) out.push(r);
      }
      return out;
    }

    function explainStatement(s) {
      if (!s) return null;
      switch (s.kind) {
        case 'comment': return explainComment(s);
        case 'keyword': return explainKeyword(s);
        case 'pipeline': return explainPipeline(s);
        case 'chain': {
          const left = explainStatement(s.left);
          const op = s.op.text === '&&' ? L.chainAnd : L.chainOr;
          const right = s.right ? explainStatement(s.right) : null;
          const arr = [].concat(left || []);
          const st = step(s.right || s, op, { children: [].concat(right || []) });
          arr.push(st);
          return arr;
        }
        default: return null;
      }
    }

    function explainComment(s) {
      const raw = s.tok.text;
      setTip(s.tok, { label: L.tip.comment, desc: L.tipDesc.comment });
      if (/^#requires/i.test(raw)) {
        const parts = [];
        if (/-RunAsAdministrator/i.test(raw)) parts.push(L.requiresAdmin);
        const v = /-Version\s+([\d.]+)/i.exec(raw); if (v) parts.push(L.requiresVersion(esc(v[1])));
        const m = /-Modules?\s+(.+)$/i.exec(raw); if (m) parts.push(L.requiresModule(C(m[1].trim())));
        if (!parts.length) parts.push(L.requiresOther(C(raw)));
        return step(s, parts.join(' '), { kind: 'requires' });
      }
      if (s.tok.block) {
        const syn = /\.SYNOPSIS\s*\r?\n([\s\S]*?)(?:\r?\n\s*\.[A-Z]+|\r?\n\s*#>|$)/i.exec(raw);
        if (syn) return step(s, L.synopsis(esc(trunc(syn[1].replace(/\s+/g, ' ').trim(), 300))), { kind: 'comment' });
        const body = raw.replace(/^<#|#>$/g, '').replace(/\s+/g, ' ').trim();
        if (!body) return null;
        return step(s, L.comment(esc(trunc(body, 240))), { kind: 'comment' });
      }
      const body = raw.replace(/^#+/, '').trim();
      if (!body || /^[-=#*_~\s]+$/.test(body)) return null;
      return step(s, L.comment(esc(trunc(body, 240))), { kind: 'comment' });
    }

    function explainPipeline(pl) {
      const els = pl.elements.filter(e => e.kind !== 'empty');
      if (!els.length) return null;
      if (els.length === 1) return explainElement(els[0], false, pl);
      gloss.add('pipe');
      const subs = els.map((e, i) => explainElement(e, i > 0, e));
      const st = step(pl, L.pipeIntro, { kind: 'pipeline', sub: subs });
      st.risk = Math.max(...subs.map(x => (x && x.risk) || 0));
      // Format-* mitten in der Kette
      els.forEach((e, i) => {
        if (i < els.length - 1 && e.kind === 'command' && e.name && e.name.tok && /^(format-(table|list|wide)|ft|fl|fw)$/i.test(e.name.tok.text)) {
          const next = els[i + 1];
          const nn = next && next.kind === 'command' && next.name && next.name.tok ? lc(next.name.tok.text) : '';
          if (!/^(out-|export-|ft|fl|format-)/.test(nn) || /^export-/.test(nn)) warn('wFormatMid', 0);
        }
      });
      st.summary = subs.map(x => x && x.text).filter(Boolean);
      return st;
    }

    function explainElement(el, piped, node) {
      if (el.kind === 'command') {
        const r = explainCommand(el, piped);
        return step(node || el, r.text, { details: r.details, notes: r.notes, children: r.children, risk: r.risk, kind: 'command' });
      }
      if (el.kind === 'assign') return explainAssign(el);
      if (el.kind === 'expr') return explainExprStatement(el, piped);
      if (el.kind === 'keyword') { const k = explainKeyword(el); return Array.isArray(k) ? k[0] : k; }
      return null;
    }

    function targetHTML(items) {
      if (!items || !items.length) return '…';
      const vars = items.filter(x => x.kind === 'tok' && x.tok.type === 'variable');
      const types = items.filter(x => x.kind === 'tok' && x.tok.type === 'type');
      const mems = items.filter(x => x.kind === 'tok' && x.tok.type === 'member');
      if (vars.length === 1 && items.length === 1) {
        const v = vars[0].tok.text;
        if (/^\$env:/i.test(v)) return L.envVar(esc(v));
        return L.variable(esc(v));
      }
      if (vars.length === 1 && types.length && !mems.length) {
        const tname = types[types.length - 1].tok.text.slice(1, -1);
        const ti = R.types[lc(tname)];
        return L.typedVar(esc(vars[0].tok.text), ti ? esc(ti[lang]) : C(tname));
      }
      if (vars.length === 1 && mems.length) return L.propTarget(C(mems[mems.length - 1].tok.text.replace(/^\./, '')), esc(vars[0].tok.text));
      if (items.length && items[0].kind === 'tok' && items[0].tok.type === 'key') return C(items[0].tok.text);
      return C(codeOf([items[0].range[0], items[items.length - 1].range[1]]));
    }

    function hashKeys(hashNode) {
      const keys = [];
      for (const st of hashNode.body || []) {
        if (st.kind === 'pipeline' && st.elements[0] && st.elements[0].kind === 'assign') {
          const a = st.elements[0];
          const k = a.target[0] && a.target[0].kind === 'tok' ? a.target[0].tok.text : '';
          let v = a.value ? codeOf(a.value.range) : '';
          keys.push({ k: E.unquote(k), v });
        }
      }
      return keys;
    }

    function explainAssign(a) {
      gloss.add('variable');
      const tgt = targetHTML(a.target);
      const op = a.op.text;
      setTip(a.op, { label: L.tip.assign, desc: (R.operators[op] && R.operators[op][lang]) || L.tipDesc.assign });
      const val = a.value;
      let st;
      if (!val) return step(a, L.assignValue(tgt, '…'));
      // Wert ist eine Pipeline mit Befehl(en)
      if (val.kind === 'pipeline') {
        const els = val.elements;
        const onlyExpr = els.length === 1 && els[0].kind === 'expr';
        if (onlyExpr) {
          const items = els[0].items;
          const first = items[0];
          // [PSCustomObject]@{...}
          if (items.length === 2 && first.kind === 'tok' && first.tok.type === 'type' && /pscustomobject|ordered/i.test(first.tok.text) && items[1].kind === 'hash') {
            const keys = hashKeys(items[1]);
            st = step(a, L.assignObject(tgt, keys.map(k => C(k.k)).join(', ')), { kind: 'assign' });
            if (adv) keys.forEach(k => st.details.push(`${C(k.k)} = ${C(k.v)}`));
            explainNested(items[1], st);
            return st;
          }
          if (items.length === 1 && first.kind === 'hash') {
            gloss.add('hashtable');
            const keys = hashKeys(first);
            st = step(a, L.assignHash(tgt, keys.map(k => C(k.k)).join(', ')), { kind: 'assign' });
            if (adv) keys.forEach(k => st.details.push(`${C(k.k)} = ${C(k.v)}`));
            explainNested(first, st);
            return st;
          }
          if (items.length === 1 && first.kind === 'array') {
            gloss.add('array');
            const n = countListItems(first);
            st = step(a, L.assignList(tgt, n), { kind: 'assign' });
            const inner = first.body && first.body[0];
            if (inner && inner.kind === 'pipeline' && inner.elements.some(e => e.kind === 'command')) st.children.push(...explainBlock(first.body));
            return st;
          }
          let v = exprValueHTML(items);
          if (op === '+=') st = step(a, L.assignAdd(tgt, v), { kind: 'assign' });
          else if (op === '=') st = step(a, L.assignValue(tgt, v), { kind: 'assign' });
          else st = step(a, L.assignOther(tgt, esc(op), v), { kind: 'assign' });
          if (adv && first.kind === 'tok' && first.tok.type === 'string' && first.tok.expandable && /\$/.test(first.tok.text)) st.details.push(L.textVars);
          explainNestedItems(items, st);
          return st;
        }
        // Befehl(e)
        const inner = explainPipeline(val);
        if (inner) {
          let s;
          if (inner.kind === 'pipeline') s = inner.summary.join(' <span class="arrow">➜</span> ');
          else s = inner.text;
          st = step(a, op === '+=' ? L.assignAdd(tgt, L.resultOf(C(trunc(codeOf(val.range), 60)))) : L.assignCmd(s, tgt), { kind: 'assign', risk: inner.risk });
          st.details = inner.details || [];
          st.notes = inner.notes || [];
          st.children = inner.children || [];
          if (inner.sub && adv) st.sub = inner.sub;
          return st;
        }
      }
      if (val.kind === 'keyword') {
        const k = explainKeyword(val);
        st = step(a, L.assignValue(tgt, L.resultOf(lang === 'de' ? 'folgendem Ablauf' : 'the following')), { kind: 'assign' });
        st.children = [].concat(k || []);
        return st;
      }
      return step(a, L.assignValue(tgt, C(codeOf(val.range))));
    }

    function countListItems(arr) {
      const b = arr.body && arr.body[0];
      if (!b) return 0;
      if (b.kind === 'pipeline' && b.elements.length === 1 && b.elements[0].kind === 'expr') {
        const commas = b.elements[0].items.filter(x => x.kind === 'tok' && x.tok.type === 'comma').length;
        return commas + 1;
      }
      return 0;
    }

    function exprValueHTML(items) {
      if (items.length === 1) {
        const t = items[0];
        if (t.kind === 'tok') {
          if (t.tok.type === 'string') return L.text(C(E.unquote(t.tok.text)));
          if (t.tok.type === 'number') return L.number(termPhrase(items));
          if (t.tok.type === 'variable') {
            const v = lc(t.tok.text.slice(1));
            if (v === 'true' || v === 'false' || v === 'null') return C(t.tok.text) + ` (${esc(R.vars[v][lang].split(' – ')[0].split('. ')[0])})`;
            return L.variable(esc(t.tok.text));
          }
        }
      }
      // (Get-Date).AddDays(-90) & Co.
      const allCode = codeOf([items[0].range[0], items[items.length - 1].range[1]]);
      const dh0 = dateHint(allCode);
      if (dh0) return (lang === 'de' ? 'das Datum ' : 'the date ') + C(allCode) + ` (${esc(dh0.replace(/^ = /, ''))})`;
      // Methoden-/Static-Aufruf
      const memIdx = items.map((x, i) => (x.kind === 'tok' && x.tok.type === 'member' && x.tok.method) ? i : -1).filter(i => i > 0);
      if (memIdx.length && !items.some(x => x.kind === 'tok' && x.tok.type === 'operator')) {
        const last = items[memIdx[memIdx.length - 1]].tok;
        const m = esc(last.text.replace(/^\.|^::/, ''));
        const owner = C(codeOf([items[0].range[0], items[memIdx[memIdx.length - 1] - 1].range[1]]));
        const mh = methodHint(m);
        if (last.static) { gloss.add('dotnet'); return L.staticCall(m, owner) + (mh ? ` (${esc(mh)})` : ''); }
        gloss.add('member');
        return L.method(m, owner) + (mh ? ` (${esc(mh)})` : '');
      }
      if (items.length >= 2 && items[0].kind === 'tok' && items[0].tok.type === 'type' && items.slice(1).every(x => x.kind === 'tok' && x.tok.type === 'member' && x.tok.static)) {
        gloss.add('dotnet');
        return L.staticProp(C(items[items.length - 1].tok.text.replace(/^::/, '')), C(items[0].tok.text));
      }
      if (items.some(x => x.kind === 'tok' && x.tok.type === 'operator' && (isLogic(x.tok) || isCmp(x.tok)))) {
        return (lang === 'de' ? 'das Ergebnis der Prüfung „' : 'the result of the check "') + condPhrase(items) + (lang === 'de' ? '“ (wahr/falsch)' : '" (true/false)');
      }
      return termPhrase(items);
    }

    function explainNested(node, st) {
      // Befehle in Gruppen/Blöcken innerhalb eines Ausdrucks
      if (!node || !node.body) return;
      for (const s of node.body) {
        if (s.kind === 'pipeline') {
          for (const e of s.elements) {
            if (e.kind === 'assign' && e.value && e.value.kind === 'pipeline' && e.value.elements.some(x => x.kind === 'command')) {
              const sub = explainPipeline(e.value);
              if (sub) { st.risk = Math.max(st.risk, sub.risk || 0); }
            }
            if (e.kind === 'command') { const r = explainCommand(e, false); st.risk = Math.max(st.risk, r.risk); }
          }
        }
      }
    }
    function explainNestedItems(items, st) {
      for (const it of items) {
        if (it.kind === 'group' || it.kind === 'subexpr' || it.kind === 'array') {
          for (const s of it.body || []) {
            if (s.kind === 'pipeline') for (const e of s.elements) {
              if (e.kind === 'command') {
                const r = explainCommand(e, false);
                st.risk = Math.max(st.risk, r.risk);
                if (adv) st.details.push(`${C(codeOf(e.range))}: ${r.text}`);
              }
            }
          }
        }
        if (it.kind === 'scriptblock') st.children.push(...explainBlock(it.body));
        if (it.kind === 'hash') explainNested(it, st);
      }
    }

    function explainExprStatement(el, piped) {
      const items = el.items;
      if (!items.length) return null;
      const first = items[0];
      const last = items[items.length - 1];
      // Attribut alleine ([CmdletBinding()])
      if (items.length === 1 && first.kind === 'tok' && first.tok.type === 'type' && first.tok.attribute) {
        const an = /^\[\s*(\w+)/.exec(first.tok.text);
        const ai = an && R.attributes[lc(an[1])];
        return step(el, L.attrStep(ai ? esc(ai[lang]) : C(first.tok.text)), { kind: 'attr' });
      }
      // $i++ / $i--
      if (items.length === 2 && last.kind === 'tok' && last.tok.type === 'operator' && (last.tok.text === '++' || last.tok.text === '--')) {
        return step(el, last.tok.text === '++' ? L.increment(C(codeOfTerm(first))) : L.decrement(C(codeOfTerm(first))), { kind: 'expr' });
      }
      // [void]... oder ... | Out-Null
      let voidIt = false;
      let use = items;
      if (first.kind === 'tok' && first.tok.type === 'type' && /^\[void\]$/i.test(first.tok.text)) { voidIt = true; use = items.slice(1); }
      // Methoden-Aufrufe
      const memIdx = use.map((x, i) => (x.kind === 'tok' && x.tok.type === 'member' && x.tok.method) ? i : -1).filter(i => i > 0);
      let st;
      if (!use.length) return null;
      if (memIdx.length && !use.some(x => x.kind === 'tok' && x.tok.type === 'operator')) {
        const mi = memIdx[memIdx.length - 1];
        const mt = use[mi].tok;
        const m = esc(mt.text.replace(/^\.|^::/, ''));
        const owner = C(codeOf([use[0].range[0], use[mi - 1].range[1]]));
        const mh = methodHint(m);
        const hint = mh ? ` ${lang === 'de' ? 'Das heißt' : 'That means'}: ${esc(mh)}.` : '';
        if (mt.static) { gloss.add('dotnet'); st = step(el, L.runsStatic(m, owner) + hint, { kind: 'expr' }); if (adv) st.details.push(L.dotnetNote); dotnetRisk(use, st); }
        else { gloss.add('member'); st = step(el, L.runsMethod(m, owner) + hint, { kind: 'expr' }); methodRisk(mt, use, st); }
      } else {
        st = step(el, L.outputs(exprValueHTML(use)), { kind: 'expr' });
      }
      if (voidIt) st.details.unshift(L.voidNote);
      explainNestedItems(use, st);
      if (piped && adv) st.details.push(L.pipeIn);
      bump(st.risk);
      return st;
    }

    function dotnetRisk(items, st) {
      const code = codeOf([items[0].range[0], items[items.length - 1].range[1]]);
      if (/IO\.File\]::(Delete|Move)|IO\.Directory\]::Delete/i.test(code)) st.risk = 2;
      else if (/IO\.File\]::(Write|Append|Copy|Create)/i.test(code)) st.risk = 1;
      if (/FromBase64String/i.test(code)) warn('wEncoded', 1);
    }
    function methodRisk(mt, items, st) {
      const m = lc(mt.text.replace(/^\./, ''));
      if (/^download(file|string|data)/.test(m)) st.risk = Math.max(st.risk, 1);
      if (m === 'delete') st.risk = 2;
    }

    /* param(...) auswerten */
    function explainParamBlock(node) {
      const st = step(node, L.paramStep, { kind: 'param' });
      gloss.add('param');
      if (!node.cond) return st;
      const [a, b] = node.cond.range;
      let depth = 0;
      let cur = null;
      const list = [];
      let pendingTypes = [], pendingMand = false;
      for (let i = a + 1; i < b; i++) {
        const t = tokens[i];
        if (t.type === 'lparen' || t.type === 'lbrace' || t.type === 'hashstart' || t.type === 'arraystart' || t.type === 'subexpr') depth++;
        else if (t.type === 'rparen' || t.type === 'rbrace') depth--;
        if (depth > 0) continue;
        if (t.type === 'type') {
          if (t.attribute) { if (/Mandatory\s*(=\s*\$true)?\s*[,)]/i.test(t.text)) pendingMand = true; }
          else pendingTypes.push(t.text.slice(1, -1));
        } else if (t.type === 'variable' && !cur) {
          cur = { name: t.text, types: pendingTypes, mand: pendingMand, def: '' };
          list.push(cur);
          pendingTypes = []; pendingMand = false;
        } else if (t.type === 'assign' && cur) {
          let j = i + 1, d2 = 0, s = j;
          for (; j < b; j++) {
            const u = tokens[j];
            if (['lparen', 'lbrace', 'hashstart', 'arraystart', 'subexpr'].includes(u.type)) d2++;
            else if (u.type === 'rparen' || u.type === 'rbrace') d2--;
            if (d2 === 0 && u.type === 'comma') break;
          }
          if (j > s) cur.def = src.slice(tokens[s].start, tokens[j - 1].end);
          i = j - 1;
        } else if (t.type === 'comma') {
          cur = null;
        }
      }
      for (const p of list) {
        const tnames = p.types.map(tn => { const ti = R.types[lc(tn)]; return ti ? ti[lang] : tn; });
        st.details.push(L.paramItem(esc(p.name), esc(tnames.join(', ')), p.mand, p.def ? C(p.def) : ''));
      }
      st.alwaysDetails = true;
      return st;
    }

    function explainKeyword(k) {
      const kw = k.kw;
      setTip(k.tok, { label: L.tip.keyword, title: kw, desc: (L.kw[kw] ? `„${L.kw[kw]}“ – ` : '') + L.tipDesc.keyword });
      const body = () => k.body ? explainBlock(k.body.body) : [];
      switch (kw) {
        case 'if': case 'elseif': {
          gloss.add('condition');
          const c = condFromGroup(k.cond);
          const st = step(k, kw === 'if' ? L.ifStep(c) : L.elseifStep(c), { kind: 'if', children: body() });
          st.range = [k.tok.index, k.body ? k.body.open.index : k.tok.index];
          st.code = codeOf([k.tok.index, k.cond ? k.cond.range[1] : k.tok.index]);
          const out = [st];
          if (k.next) out.push(...[].concat(explainKeyword(k.next)));
          return out;
        }
        case 'else': {
          const st = step(k, L.elseStep, { kind: 'else', children: body() });
          st.code = 'else'; st.range = [k.tok.index, k.tok.index];
          return st;
        }
        case 'foreach': {
          gloss.add('loop');
          let v = '…', list = '…';
          const g = k.cond && k.cond.body && k.cond.body[0];
          if (g && g.kind === 'pipeline' && g.elements[0]) {
            const e0 = g.elements[0];
            if (e0.kind === 'expr') {
              const idx = e0.items.findIndex(x => x.kind === 'tok' && x.tok.type === 'keyword' && lc(x.tok.text) === 'in');
              if (idx > 0) {
                v = C(codeOf([e0.items[0].range[0], e0.items[idx - 1].range[1]]));
                const rest = e0.items.slice(idx + 1);
                if (rest.length) list = termPhrase(rest);
              }
            }
          }
          const st = step(k, L.foreachStep(v, list), { kind: 'loop', children: body() });
          st.code = codeOf([k.tok.index, k.cond ? k.cond.range[1] : k.tok.index]);
          st.range = [k.tok.index, k.cond ? k.cond.range[1] : k.tok.index];
          return st;
        }
        case 'for': {
          gloss.add('loop');
          const parts = (k.cond && k.cond.body) || [];
          const p = (i) => parts[i] ? C(codeOf(parts[i].range)) : '…';
          let cond = '…';
          if (parts[1] && parts[1].kind === 'pipeline' && parts[1].elements[0] && parts[1].elements[0].kind === 'expr') cond = condPhrase(parts[1].elements[0].items);
          const st = step(k, L.forStep(p(0), cond, p(2)), { kind: 'loop', children: body() });
          st.code = codeOf([k.tok.index, k.cond ? k.cond.range[1] : k.tok.index]);
          st.range = [k.tok.index, k.cond ? k.cond.range[1] : k.tok.index];
          return st;
        }
        case 'while': {
          gloss.add('loop'); gloss.add('condition');
          const st = step(k, L.whileStep(condFromGroup(k.cond)), { kind: 'loop', children: body() });
          st.code = codeOf([k.tok.index, k.cond ? k.cond.range[1] : k.tok.index]);
          st.range = [k.tok.index, k.cond ? k.cond.range[1] : k.tok.index];
          return st;
        }
        case 'do': {
          gloss.add('loop');
          const c = k.cond ? condFromGroup(k.cond) : '';
          const text = k.loopKw === 'while' ? L.doWhile(c) : k.loopKw === 'until' ? L.doUntil(c) : L.doPlain;
          const st = step(k, text, { kind: 'loop', children: body() });
          st.code = 'do { … }' + (k.loopKw ? ` ${k.loopKw} ${k.cond ? codeOf(k.cond.range) : ''}` : '');
          st.range = [k.tok.index, k.tok.index];
          return st;
        }
        case 'switch': {
          gloss.add('condition');
          const flags = k.flags.map(f => lc(f.text));
          const fl = [];
          if (flags.some(f => /regex/.test(f))) fl.push(L.switchRegex);
          if (flags.some(f => /wildcard/.test(f))) fl.push(L.switchWild);
          const v = k.cond ? termPhraseFromGroup(k.cond) : '…';
          const st = step(k, L.switchStep(v, fl.join(', ')), { kind: 'switch' });
          st.code = codeOf([k.tok.index, k.cond ? k.cond.range[1] : k.tok.index]);
          st.range = [k.tok.index, k.cond ? k.cond.range[1] : k.tok.index];
          // Fälle einsammeln: Werte ... { Block } Werte ... { Block }
          const flatTerms = [];
          for (const cs of (k.body && k.body.body) || []) {
            if (cs.kind === 'comment') { flatTerms.push({ comment: cs }); continue; }
            if (cs.kind !== 'pipeline') continue;
            for (const e0 of cs.elements) {
              if (e0.kind === 'expr') e0.items.forEach(it => flatTerms.push(it));
              else if (e0.kind === 'command') {
                if (e0.name) { flatTerms.push(e0.name); if (e0.name.tok) setTip(e0.name.tok, { label: L.tip.word, desc: L.tipDesc.word }, true); }
                e0.args.forEach(a => { if (a.term) flatTerms.push(a.term); });
              }
            }
          }
          let label = [];
          for (const it of flatTerms) {
            if (it.comment) { const c = explainComment(it.comment); if (c) st.children.push(c); continue; }
            if (it.kind === 'scriptblock') {
              const lab = label.length ? codeOf([label[0].range[0], label[label.length - 1].range[1]]) : '';
              const isDefault = lc(lab) === 'default';
              const cst = step({ range: [label.length ? label[0].range[0] : it.range[0], it.range[1]] }, isDefault ? L.switchDefault : L.switchCase(C(E.unquote(lab))), { kind: 'case', children: explainBlock(it.body) });
              cst.code = lab || '';
              cst.range = label.length ? [label[0].range[0], label[label.length - 1].range[1]] : [it.range[0], it.range[0]];
              st.children.push(cst);
              label = [];
            } else label.push(it);
          }
          return st;
        }
        case 'function': case 'filter': case 'workflow': {
          gloss.add('function');
          const name = k.name ? k.name.text : '?';
          if (k.name) setTip(k.name, { label: L.tip.funcname, title: name, desc: L.tipDesc.funcname });
          const calls = countCalls(name);
          const st = step(k, L.fnStep(esc(name), calls), { kind: 'function' });
          st.code = codeOf([k.tok.index, k.name ? k.name.index : k.tok.index]);
          st.range = [k.tok.index, k.name ? k.name.index : k.tok.index];
          if (k.cond) { const pb = explainParamBlock({ cond: k.cond, range: k.cond.range }); st.children.push(pb); }
          st.children.push(...body());
          return st;
        }
        case 'param': return explainParamBlock(k);
        case 'try': {
          gloss.add('trycatch');
          const st = step(k, L.tryStep, { kind: 'try', children: body() });
          st.code = 'try'; st.range = [k.tok.index, k.tok.index];
          const out = [st];
          for (const h of k.handlers || []) out.push(...[].concat(explainKeyword(h)));
          return out;
        }
        case 'catch': {
          const types = (k.types || []).map(t => t.text).join(', ');
          (k.types || []).forEach(t => setTip(t, { label: L.tip.type, desc: lang === 'de' ? 'Art des Fehlers, der abgefangen wird' : 'kind of error that is caught' }));
          const st = step(k, L.catchStep(types ? C(types) : ''), { kind: 'catch', children: body() });
          st.code = 'catch' + (types ? ' ' + types : ''); st.range = [k.tok.index, k.tok.index];
          return st;
        }
        case 'finally': { const st = step(k, L.finallyStep, { kind: 'finally', children: body() }); st.code = 'finally'; st.range = [k.tok.index, k.tok.index]; return st; }
        case 'trap': { const st = step(k, L.trapStep, { kind: 'catch', children: body() }); st.code = 'trap'; st.range = [k.tok.index, k.tok.index]; return st; }
        case 'begin': case 'process': case 'end': case 'dynamicparam': {
          const st = step(k, kw === 'begin' ? L.beginStep : kw === 'process' ? L.processStep : kw === 'end' ? L.endStep : 'dynamicparam:', { kind: 'block', children: body() });
          st.code = kw; st.range = [k.tok.index, k.tok.index];
          return st;
        }
        case 'return': case 'throw': case 'exit': {
          let v = '';
          let inner = null;
          if (k.value) {
            const els = k.value.elements.filter(e => e.kind !== 'empty');
            if (els.length === 1 && els[0].kind === 'expr') v = exprValueHTML(els[0].items);
            else { v = C(trunc(codeOf(k.value.range), 60)); inner = explainPipeline(k.value); }
          }
          const st = step(k, kw === 'return' ? L.returnStep(v) : kw === 'throw' ? L.throwStep(v) : L.exitStep(v), { kind: 'flow' });
          if (inner && adv) st.children.push(inner);
          if (inner) st.risk = inner.risk || 0;
          return st;
        }
        case 'break': return step(k, L.breakStep, { kind: 'flow' });
        case 'continue': return step(k, L.continueStep, { kind: 'flow' });
        case 'class': return step(k, L.classStep(esc(k.name ? k.name.text : '?')), { kind: 'class' });
        case 'enum': return step(k, L.enumStep(esc(k.name ? k.name.text : '?')), { kind: 'class' });
        case 'using': return step(k, L.usingStep(C((k.rest || []).map(t => t.text).join(' '))), { kind: 'using' });
        default: return step(k, C(codeOf(k.range)), { kind: 'other' });
      }
    }
    function termPhraseFromGroup(g) {
      const st = g.body && g.body[0];
      if (st && st.kind === 'pipeline' && st.elements.length === 1 && st.elements[0].kind === 'expr') return termPhrase(st.elements[0].items);
      return C(codeOf(g.range).replace(/^\(|\)$/g, ''));
    }
    function countCalls(name) {
      const l = lc(name);
      let n = 0;
      tokens.forEach(t => { if (t.type === 'command' && lc(t.text) === l) n++; });
      return n;
    }

    /* ---------- Los geht's ---------- */
    const steps = explainBlock(ast.body);

    /* Globale Muster über den ganzen Text */
    const flat = src;
    const hasIex = tokens.some(t => t.type === 'command' && /^(iex|invoke-expression)$/i.test(t.text)) || /(^|[\s;|("'])(iex|Invoke-Expression)\b/i.test(src);
    const hasDl = /(Invoke-WebRequest|Invoke-RestMethod|\biwr\b|\birm\b|DownloadString|DownloadFile|DownloadData|Net\.WebClient|Start-BitsTransfer|curl|wget)/i.test(flat);
    if (hasIex && hasDl) warn('wDownloadExec', 2);
    if (/FromBase64String/i.test(flat) && hasIex) warn('wEncoded', 2);
    if (/\$(password|passwort|pass|pwd|kennwort|secret|apikey|token)\w*\s*=\s*["'][^"']+["']/i.test(src)) warn('wPlainPassword', 1);
    if (unknownCmds.size) warn('wUnknown', 1, L.wUnknown([...unknownCmds].slice(0, 6).map(n => esc(n)).join(', ')));

    /* Tooltips für alle übrigen Tokens */
    for (const t of tokens) {
      if (tokInfo[t.index]) continue;
      switch (t.type) {
        case 'string': {
          const kind = t.sub;
          if (kind === 'path') { gloss.add('path'); setTip(t, { label: L.tip.path, desc: (t.wildcard ? L.tipDesc.wildcard + ' ' : '') + (t.expandable ? L.tipDesc.stringExp : L.tipDesc.stringLit) }); }
          else if (kind === 'url') setTip(t, { label: L.tip.url, desc: t.expandable ? L.tipDesc.stringExp : L.tipDesc.stringLit });
          else if (kind === 'registry') { gloss.add('registry'); setTip(t, { label: L.tip.registry, desc: L.gloss.registry[1] }); }
          else { setTip(t, { label: L.tip.string, desc: t.expandable && /\$/.test(t.text) ? L.tipDesc.stringExp : (t.expandable ? L.tipDesc.string : L.tipDesc.stringLit) }); gloss.add('string'); }
          break;
        }
        case 'word': {
          const kind = t.sub;
          if (kind === 'path') { gloss.add('path'); setTip(t, { label: L.tip.path, desc: t.wildcard ? L.tipDesc.wildcard : L.tipDesc.word }); }
          else if (kind === 'url') setTip(t, { label: L.tip.url, desc: L.tipDesc.word });
          else if (kind === 'registry') { gloss.add('registry'); setTip(t, { label: L.tip.registry, desc: L.gloss.registry[1] }); }
          else if (kind === 'psdrive') setTip(t, { label: L.tip.psdrive, desc: L.tipDesc.word });
          else setTip(t, { label: t.wildcard ? L.tip.word + ' (' + L.tip.wildcard + ')' : L.tip.word, desc: t.wildcard ? L.tipDesc.wildcard : L.tipDesc.word });
          break;
        }
        case 'variable': {
          gloss.add('variable');
          const raw = t.text.replace(/^\$\{?|\}$/g, '');
          const l = lc(raw);
          let desc;
          const env = /^env:(.+)$/i.exec(raw);
          if (env) desc = (R.envVars[lc(env[1])] ? R.envVars[lc(env[1])][lang] + ' – ' : '') + (lang === 'de' ? 'Umgebungsvariable (Windows-Einstellung)' : 'environment variable (Windows setting)');
          else if (R.vars[l]) { desc = R.vars[l][lang]; if (l === '_' || l === 'psitem') gloss.add('current'); }
          else {
            const sc = /^(script|global|local|private|using):(.+)$/i.exec(raw);
            desc = L.tipDesc.userVar + (sc ? (lang === 'de' ? ` (Bereich: ${sc[1]})` : ` (scope: ${sc[1]})`) : '');
          }
          setTip(t, { label: L.tip.variable, title: t.text, desc });
          break;
        }
        case 'number': {
          const m = /(kb|mb|gb|tb|pb)$/i.exec(t.text);
          setTip(t, { label: L.tip.number, desc: m ? `${t.text.slice(0, -2)} ${L.unitHint[lc(m[1])]}` : L.tipDesc.number });
          break;
        }
        case 'operator': {
          const raw = t.text.replace(/^[-\u2013\u2014]/, '');
          let k = lc(raw);
          if (/^[ci](eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin|replace|split)$/.test(k)) k = k.slice(1);
          const o = R.operators[k] || R.operators[t.text];
          if (t.word) gloss.add('operator');
          setTip(t, { label: L.tip.operator, title: t.text, desc: o ? o[lang] : L.tipDesc.unknownOp });
          break;
        }
        case 'pipe': setTip(t, { label: L.tip.pipe, desc: L.tipDesc.pipe }); gloss.add('pipe'); break;
        case 'type': {
          const inner = t.text.slice(1, -1).trim();
          if (t.attribute) {
            const an = /^(\w+)/.exec(inner);
            const ai = an && R.attributes[lc(an[1])];
            setTip(t, { label: L.tip.attribute, title: t.text, desc: ai ? ai[lang] : '' });
          } else {
            const ti = R.types[lc(inner)] || R.types[lc(inner.replace(/^system\./i, ''))];
            gloss.add('type');
            setTip(t, { label: L.tip.type, title: t.text, desc: ti ? ti[lang] : (lang === 'de' ? '.NET-Typ' : '.NET type') });
          }
          break;
        }
        case 'member': {
          const nm = t.text.replace(/^\.|^::/, '');
          gloss.add('member');
          setTip(t, { label: t.static ? L.tip.staticm : t.method ? L.tip.method : L.tip.member, title: nm, desc: t.method ? (lang === 'de' ? `Führt die Aktion „${nm}“ aus.` : `Runs the action "${nm}".`) + (methodHint(nm) ? ' – ' + methodHint(nm) : '') : (lang === 'de' ? `Greift auf die Info „${nm}“ zu.` : `Accesses the detail "${nm}".`) + (R.props[lc(nm)] ? ' – ' + R.props[lc(nm)][lang] : '') });
          break;
        }
        case 'comment': setTip(t, { label: L.tip.comment, desc: L.tipDesc.comment }); break;
        case 'key': setTip(t, { label: L.tip.key, desc: L.tipDesc.key }); break;
        case 'keyword': setTip(t, { label: L.tip.keyword, title: t.text, desc: (L.kw[lc(t.text)] ? `„${L.kw[lc(t.text)]}“ – ` : '') + L.tipDesc.keyword }); break;
        case 'funcname': setTip(t, { label: L.tip.funcname, desc: L.tipDesc.funcname }); break;
        case 'splat': setTip(t, { label: L.tip.splat, desc: L.tipDesc.splat }); break;
        case 'assign': setTip(t, { label: L.tip.assign, desc: (R.operators[t.text] && R.operators[t.text][lang]) || L.tipDesc.assign }); break;
        case 'redirect': setTip(t, { label: L.tip.redirect, desc: L.tipDesc.redirect }); break;
        case 'callop': setTip(t, { label: L.tip.callop, desc: t.dot ? L.tipDesc.dotsource : L.tipDesc.callop }); break;
        case 'linecont': setTip(t, { label: L.tip.linecont, desc: L.tipDesc.linecont }); break;
        case 'hashstart': gloss.add('hashtable'); setTip(t, { label: L.tip.hash, desc: L.tipDesc.hashstart }); break;
        case 'arraystart': gloss.add('array'); setTip(t, { label: L.tip.array, desc: L.tipDesc.arraystart }); break;
        case 'subexpr': setTip(t, { label: L.tip.subexpr, desc: L.tipDesc.subexpr }); break;
        case 'lbrace': gloss.add('scriptblock'); setTip(t, { label: L.tip.brace, desc: L.tipDesc.lbrace }); break;
        case 'rbrace': setTip(t, { label: L.tip.brace, desc: L.tipDesc.rbrace }); break;
        case 'lparen': setTip(t, { label: L.tip.brace, desc: L.tipDesc.lparen }); break;
        case 'rparen': setTip(t, { label: L.tip.brace, desc: L.tipDesc.rparen }); break;
        case 'lbracket': setTip(t, { label: L.tip.brace, desc: L.tipDesc.lbracket }); break;
        case 'rbracket': setTip(t, { label: L.tip.brace, desc: L.tipDesc.rbracket }); break;
        case 'semi': setTip(t, { label: L.tip.semi, desc: L.tipDesc.semi }); break;
        case 'comma': setTip(t, { label: L.tip.comma, desc: L.tipDesc.comma }); break;
        case 'command': setTip(t, { label: L.tip.command, title: t.text, desc: '' }); break;
        default: break;
      }
    }
    if (tokens.some(t => t.type === 'command' || t.type === 'member')) gloss.add('object');

    /* Risiko der einzelnen Schritte nach oben durchreichen */
    (function propagate(list) {
      for (const s of list) {
        if (s.children && s.children.length) { propagate(s.children); s.risk = Math.max(s.risk || 0, ...s.children.map(c => c.risk || 0)); }
        if (s.sub) { propagate(s.sub.filter(Boolean)); s.risk = Math.max(s.risk || 0, ...s.sub.filter(Boolean).map(c => c.risk || 0)); }
        bump(s.risk || 0);
      }
    })(steps);

    /* Funktionsaufrufe nachträglich zählen (für fnStep) – schon über countCalls erledigt */

    /* Kurzfassung */
    const meaningful = steps.filter(s => s.kind !== 'comment' && s.kind !== 'requires' && s.kind !== 'attr' && s.kind !== 'param');
    const summary = [];
    const sumText = (s) => {
      if (s.kind === 'pipeline' && s.summary) return s.summary.join(' <span class="arrow">➜</span> ');
      let t = s.text;
      const kids = (s.children || []).filter(c => c.kind !== 'comment' && c.kind !== 'param');
      if (kids.length && /:$/.test(t)) {
        const parts = kids.slice(0, 2).map(c => (c.kind === 'pipeline' && c.summary) ? c.summary[0] : c.text);
        t += ' ' + parts.join(' ') + (kids.length > 2 ? ' …' : '');
      }
      return t;
    };
    for (const s of meaningful.slice(0, 6)) summary.push(sumText(s));
    if (meaningful.length > 6) summary.push(L.moreSteps(meaningful.length - 6));
    const requires = steps.filter(s => s.kind === 'requires').map(s => s.text);

    /* Fachbegriffe im Erklärtext markieren (und für Einsteiger kurz erklären) */
    const termsUsed = new Set();
    const TERMS = R.terms || {};
    const termRes = Object.keys(TERMS).map(k => {
      const forms = (lang === 'de' ? TERMS[k].m : TERMS[k].me) || [];
      if (!forms.length) return null;
      const cs = forms.every(f => /^[A-Z]{2,5}\??$/.test(f.replace(/\(\?:[^)]*\)\??|\?/g, '')));
      return { k, re: new RegExp('(^|[^\\wÄÖÜäöüß\\-])(' + forms.join('|') + ')(?![\\wÄÖÜäöüß\\-])', cs ? '' : 'i') };
    }).filter(Boolean);
    function annotate(html, seen) {
      if (!html || typeof html !== 'string') return html;
      const parts = html.split(/(<[^>]+>)/);
      let inCode = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.startsWith('<')) {
          if (/^<(code|abbr|em)\b/i.test(p)) inCode++;
          else if (/^<\/(code|abbr|em)>/i.test(p)) inCode = Math.max(0, inCode - 1);
          continue;
        }
        if (inCode || !p.trim()) continue;
        let txt = p;
        for (const t of termRes) {
          if (seen.marked.has(t.k)) continue;
          const m = t.re.exec(txt);
          if (!m) continue;
          const info = TERMS[t.k][lang];
          const start = m.index + m[1].length;
          const word = m[2];
          let rep = `<abbr class="term" data-term="${t.k}" tabindex="0">${word}</abbr>`;
          if (level === 'beginner' && !seen.noInline && !seen.inline.has(t.k)) { rep += ` <span class="term-inline">[= ${esc(info[1])}]</span>`; seen.inline.add(t.k); }
          txt = txt.slice(0, start) + '\u0003' + seen.store.length + '\u0004' + txt.slice(start + word.length);
          seen.store.push(rep);
          seen.marked.add(t.k);
          termsUsed.add(t.k);
        }
        parts[i] = txt;
      }
      return parts.join('').replace(/\u0003(\d+)\u0004/g, (_, n) => seen.store[+n]);
    }
    function annotateSteps(list, seen) {
      for (const st of list || []) {
        if (!st) continue;
        const local = { marked: new Set(), inline: seen.inline, store: seen.store };
        st.text = annotate(st.text, local);
        st.details = (st.details || []).map(d => annotate(d, local));
        st.notes = (st.notes || []).map(d => annotate(d, local));
        if (st.sub) annotateSteps(st.sub, seen);
        annotateSteps(st.children, seen);
      }
    }
    const sumSeen = { marked: new Set(), inline: new Set(), store: [] };
    const summaryOut = summary.map(x => { const local = { marked: new Set(), inline: sumSeen.inline, store: sumSeen.store }; return annotate(x, local); });
    annotateSteps(steps, { inline: new Set(), store: [] });
    warnings.forEach(w => { w.text = annotate(w.text, { marked: new Set(), inline: new Set(), store: [], noInline: true }); });
    const termInfo = {};
    termsUsed.forEach(k => { termInfo[k] = { term: TERMS[k][lang][0], short: TERMS[k][lang][1], text: TERMS[k][lang][2] }; });

    const empty = !tokens.length;
    const onlyComments = !empty && tokens.every(t => t.type === 'comment' || t.type === 'newline');

    const risk = maxRisk;
    return {
      lang, level, tokens, tokInfo, steps, summary: summaryOut, requires, termInfo,
      risk, riskTitle: L['risk' + risk], riskText: L['risk' + risk + 'd'],
      warnings: warnings.sort((a, b) => b.level - a.level),
      glossary: [...gloss].filter(g => L.gloss[g]).map(g => ({ key: g, term: L.gloss[g][0], text: L.gloss[g][1] })).concat([...termsUsed].map(k => ({ key: 't-' + k, term: TERMS[k][lang][0], text: TERMS[k][lang][2] }))),
      empty, onlyComments,
      emptyText: empty ? L.nothing : onlyComments ? L.onlyComments : '',
      stats: {
        lines: src.split(/\r?\n/).length,
        commands: tokens.filter(t => t.type === 'command').length,
        functions: Object.keys(userFunctions).length
      }
    };
  }

  const api = { explain, T };
  root.PSU = root.PSU || {};
  root.PSU.explainer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
