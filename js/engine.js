/*
 * PowerShell-Übersetzer – engine.js
 * Zerlegt PowerShell-Code in Bausteine (Tokenizer) und baut daraus eine
 * einfache Struktur (Parser). Läuft komplett im Browser, nichts wird verschickt.
 *
 * Copyright 2026 KopfscheuBasti
 * Licensed under the Apache License, Version 2.0 – see LICENSE and NOTICE.
 */
(function (root) {
  'use strict';

  const KEYWORDS = new Set([
    'if', 'elseif', 'else', 'foreach', 'for', 'while', 'do', 'until', 'switch',
    'function', 'filter', 'param', 'begin', 'process', 'end', 'return', 'break',
    'continue', 'throw', 'exit', 'try', 'catch', 'finally', 'trap', 'class', 'enum',
    'using', 'data', 'dynamicparam', 'workflow', 'configuration'
  ]);
  const AFTER_BRACE_KEYWORDS = new Set(['else', 'elseif', 'catch', 'finally', 'while', 'until']);

  const BASE_OPS = ['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'like', 'notlike', 'match', 'notmatch',
    'contains', 'notcontains', 'in', 'notin', 'replace', 'split'];
  const OPERATORS = new Set(['join', 'and', 'or', 'not', 'xor', 'band', 'bor', 'bxor', 'bnot',
    'shl', 'shr', 'is', 'isnot', 'as', 'f']);
  BASE_OPS.forEach(o => { OPERATORS.add(o); OPERATORS.add('c' + o); OPERATORS.add('i' + o); });

  const isSQ = c => c === "'" || c === '\u2018' || c === '\u2019' || c === '\u201A' || c === '\u201B';
  const isDQ = c => c === '"' || c === '\u201C' || c === '\u201D' || c === '\u201E';
  const isWS = c => c === ' ' || c === '\t' || c === '\f' || c === '\u00a0' || c === '\v';
  const isNL = c => c === '\n' || c === '\r';

  /* ------------------------------------------------------------------ */
  /* Tokenizer                                                           */
  /* ------------------------------------------------------------------ */
  function tokenize(src) {
    src = String(src || '');
    const toks = [];
    const n = src.length;
    let i = 0;

    // Modus: 'start' = Anfang einer Anweisung, 'cmd' = in den Argumenten eines
    // Befehls, 'expr' = in einem Ausdruck (Rechnen, Vergleichen ...)
    let mode = 'start';
    let cmdPos = true;          // nächstes Wort wäre ein Befehlsname
    let afterBrace = false;     // direkt nach "}" (für else/catch/...)
    let expectFuncName = false; // nach "function"
    let redirectPending = false;
    const stack = [];           // offene Klammern

    function push(type, start, end, extra) {
      const t = { type, text: src.slice(start, end), start, end };
      if (extra) Object.assign(t, extra);
      t.index = toks.length;
      toks.push(t);
      if (redirectPending && type !== 'redirect') { t.redirTarget = true; redirectPending = false; }
      if (type !== 'rbrace') afterBrace = false;
      return t;
    }
    function last() { return toks.length ? toks[toks.length - 1] : null; }
    function adjacentToOperand() {
      const p = last();
      if (!p || p.end !== i) return false;
      return ['variable', 'rparen', 'rbracket', 'member', 'string', 'type', 'rbrace', 'word', 'number'].includes(p.type);
    }
    function newStatement() { cmdPos = true; mode = 'start'; }
    function operand(t) {
      if (cmdPos) {
        const p = last() && last() !== t ? last() : toks[toks.length - 2];
        if (p && p.type === 'callop') { t.role = 'command'; mode = 'cmd'; }
        else mode = 'expr';
        cmdPos = false;
      }
    }
    function open(closer, kind) {
      const prev = toks.length > 1 ? toks[toks.length - 2] : null;
      const afterParam = closer === ')' && prev && prev.type === 'keyword' && prev.text.toLowerCase() === 'param';
      stack.push({ closer, kind, mode, cmdPos, afterParam });
      if (kind === 'index') { mode = 'expr'; cmdPos = false; }
      else { mode = 'start'; cmdPos = true; }
    }
    function close(closer) {
      while (stack.length) {
        const s = stack.pop();
        if (s.closer === closer) {
          mode = s.mode === 'start' ? 'expr' : s.mode;
          cmdPos = false;
          if (s.afterParam) { mode = 'start'; cmdPos = true; }
          return s;
        }
      }
      mode = 'expr'; cmdPos = false;
      return null;
    }
    function inHash() { return stack.length && stack[stack.length - 1].kind === 'hash'; }

    while (i < n) {
      const c = src[i];

      // Zeilenumbruch
      if (isNL(c)) {
        let j = i + (c === '\r' && src[i + 1] === '\n' ? 2 : 1);
        const p = last();
        const nextLinePipe = /^[ \t]*\|(?!\|)/.test(src.slice(j, j + 200));
        if ((p && p.type === 'pipe') || nextLinePipe) { i = j; continue; }
        push('newline', i, j);
        i = j;
        newStatement();
        continue;
      }
      if (isWS(c)) { i++; continue; }

      // Zeilenfortsetzung mit Backtick
      if (c === '`' && isNL(src[i + 1])) {
        push('linecont', i, i + 1);
        i++;
        if (src[i] === '\r') i++;
        if (src[i] === '\n') i++;
        continue;
      }

      // Kommentare
      if (c === '<' && src[i + 1] === '#') {
        const e = src.indexOf('#>', i + 2);
        const end = e < 0 ? n : e + 2;
        push('comment', i, end, { block: true });
        i = end;
        continue;
      }
      if (c === '#') {
        let e = i;
        while (e < n && !isNL(src[e])) e++;
        push('comment', i, e);
        i = e;
        continue;
      }

      // Here-Strings @" ... "@ und @' ... '@
      if (c === '@' && (isDQ(src[i + 1]) || isSQ(src[i + 1])) && /^[ \t]*\r?\n/.test(src.slice(i + 2, i + 60))) {
        const dq = isDQ(src[i + 1]);
        const re = dq ? /\r?\n[ \t]*["\u201C\u201D\u201E]@/g : /\r?\n[ \t]*['\u2018\u2019]@/g;
        re.lastIndex = i + 2;
        const m = re.exec(src);
        const end = m ? m.index + m[0].length : n;
        const t = push('string', i, end, { expandable: dq, here: true });
        operand(t);
        i = end;
        continue;
      }

      // Strings
      if (isSQ(c)) {
        let j = i + 1;
        while (j < n) {
          if (isSQ(src[j])) { if (isSQ(src[j + 1])) { j += 2; continue; } j++; break; }
          j++;
          if (j >= n) break;
        }
        const t = push('string', i, Math.min(j, n), { expandable: false });
        operand(t);
        i = Math.min(j, n);
        continue;
      }
      if (isDQ(c)) {
        let j = i + 1, depth = 0;
        while (j < n) {
          const d = src[j];
          if (d === '`') { j += 2; continue; }
          if (d === '$' && src[j + 1] === '(') { depth++; j += 2; continue; }
          if (d === ')' && depth > 0) { depth--; j++; continue; }
          if (isDQ(d) && depth === 0) { if (isDQ(src[j + 1])) { j += 2; continue; } j++; break; }
          j++;
        }
        j = Math.min(j, n);
        const t = push('string', i, j, { expandable: true });
        operand(t);
        i = j;
        continue;
      }

      // Variablen, $( ... )
      if (c === '$') {
        if (src[i + 1] === '(') {
          const t = push('subexpr', i, i + 2);
          if (cmdPos) { mode = 'expr'; cmdPos = false; }
          open(')', 'stmt');
          i += 2;
          void t;
          continue;
        }
        if (src[i + 1] === '{') {
          const e = src.indexOf('}', i + 2);
          const end = e < 0 ? n : e + 1;
          const t = push('variable', i, end, { braced: true });
          operand(t);
          i = end;
          continue;
        }
        const m = /^\$(?:[A-Za-z_][\w]*:(?=[\w?]))?[\w?]+|^\$[\$\?\^_]/.exec(src.slice(i, i + 200));
        if (m) {
          const t = push('variable', i, i + m[0].length);
          operand(t);
          i += m[0].length;
          continue;
        }
        push('word', i, i + 1);
        i++;
        continue;
      }

      // @{ @( @splat
      if (c === '@') {
        if (src[i + 1] === '{') { push('hashstart', i, i + 2); if (cmdPos && mode === 'start') { mode = 'expr'; cmdPos = false; } open('}', 'hash'); i += 2; continue; }
        if (src[i + 1] === '(') { push('arraystart', i, i + 2); if (cmdPos && mode === 'start') { mode = 'expr'; cmdPos = false; } open(')', 'stmt'); i += 2; continue; }
        const m = /^@[\w]+/.exec(src.slice(i, i + 100));
        if (m) { const t = push('splat', i, i + m[0].length); operand(t); i += m[0].length; continue; }
        push('operator', i, i + 1);
        i++;
        continue;
      }

      // Klammern
      if (c === '(') { push('lparen', i, i + 1); if (cmdPos && mode === 'start') { /* (…) am Anfang = Ausdruck */ } open(')', 'stmt'); i++; continue; }
      if (c === '{') { push('lbrace', i, i + 1); open('}', 'block'); i++; continue; }
      if (c === ')') { push('rparen', i, i + 1); close(')'); i++; continue; }
      if (c === '}') {
        push('rbrace', i, i + 1);
        const s = close('}');
        i++;
        afterBrace = true;
        if (s && s.kind === 'block' && s.mode === 'start') { /* Block war eigene Anweisung */ cmdPos = true; mode = 'start'; }
        continue;
      }
      if (c === ']') { push('rbracket', i, i + 1); close(']'); i++; continue; }
      if (c === '[') {
        if (adjacentToOperand() && !(last().type === 'type')) {
          push('lbracket', i, i + 1);
          open(']', 'index');
          i++;
          continue;
        }
        // Typ oder Attribut: bis zur passenden ]
        let depth = 0, j = i;
        while (j < n) {
          const d = src[j];
          if (d === '[') depth++;
          else if (d === ']') { depth--; if (depth === 0) { j++; break; } }
          else if (isSQ(d) || isDQ(d)) {
            const q = d; j++;
            while (j < n && src[j] !== q && !isNL(src[j])) j++;
          }
          j++;
        }
        j = Math.min(j, n);
        const text = src.slice(i, j);
        if (mode === 'cmd' && !cmdPos && !/^\[[A-Za-z_][\w.`,\[\]\s]*\]$/.test(text)) {
          // eckige Klammer in einem Befehlsargument, z. B. Platzhalter
          let k = i;
          while (k < n && !isWS(src[k]) && !isNL(src[k]) && !/[|;(){},]/.test(src[k])) k++;
          push('word', i, k);
          i = k;
          continue;
        }
        const t = push('type', i, j, { attribute: /\(/.test(text) || /^\[(CmdletBinding|Parameter|Alias|Validate\w*|OutputType|AllowNull|AllowEmpty\w*)/i.test(text) });
        if (cmdPos) { mode = 'expr'; cmdPos = false; }
        if (t.attribute) { /* Attribut vor param/Variable */ }
        i = j;
        continue;
      }

      // Anweisungs-Trenner
      if (c === ';') { push('semi', i, i + 1); newStatement(); i++; continue; }
      if (c === '|') {
        if (src[i + 1] === '|') { push('operator', i, i + 2, { chain: true }); newStatement(); i += 2; continue; }
        push('pipe', i, i + 1);
        cmdPos = true; mode = 'start';
        i++;
        continue;
      }
      if (c === '&') {
        if (src[i + 1] === '&') { push('operator', i, i + 2, { chain: true }); newStatement(); i += 2; continue; }
        if (cmdPos) { push('callop', i, i + 1); mode = 'cmd'; i++; continue; }
        push('operator', i, i + 1);
        i++;
        continue;
      }
      if (c === ',') { push('comma', i, i + 1); if (mode !== 'cmd') cmdPos = false; i++; continue; }

      // Umleitung > >> 2> 2>&1 *>
      if ((/[1-6*]/.test(c) && src[i + 1] === '>') || c === '>') {
        const m = /^(?:[1-6*])?>>?(?:&[12])?/.exec(src.slice(i, i + 6));
        const t = push('redirect', i, i + m[0].length);
        if (!/&/.test(m[0])) redirectPending = true;
        void t;
        i += m[0].length;
        continue;
      }

      // Punkt: dot-source, Member, Bereich ..
      if (c === '.') {
        if (cmdPos && isWS(src[i + 1])) { push('callop', i, i + 1, { dot: true }); mode = 'cmd'; i++; continue; }
        if (src[i + 1] === '.' && mode !== 'cmd') { push('operator', i, i + 2); cmdPos = false; i += 2; continue; }
        if (adjacentToOperand() && /[A-Za-z_]/.test(src[i + 1] || '')) {
          const m = /^\.[A-Za-z_]\w*/.exec(src.slice(i, i + 200));
          const isMethod = src[i + m[0].length] === '(';
          push('member', i, i + m[0].length, { method: isMethod });
          i += m[0].length;
          continue;
        }
        if (adjacentToOperand() && (src[i + 1] === '$' || isDQ(src[i + 1]) || isSQ(src[i + 1]))) {
          push('member', i, i + 1, { dynamic: true });
          i++;
          continue;
        }
      }
      if (c === ':' && src[i + 1] === ':' && adjacentToOperand()) {
        const m = /^::[A-Za-z_]\w*/.exec(src.slice(i, i + 200));
        if (m) {
          const isMethod = src[i + m[0].length] === '(';
          push('member', i, i + m[0].length, { static: true, method: isMethod });
          i += m[0].length;
          continue;
        }
      }

      // Zuweisung und Rechenzeichen (nicht in Befehlsargumenten)
      if (mode !== 'cmd' || cmdPos) {
        const am = /^(?:[+\-*\/%]?=|\+\+|--)(?!=)/.exec(src.slice(i, i + 3));
        if (am && !(c === '-' && /[A-Za-z]/.test(src[i + 1] || ''))) {
          if (am[0] === '++' || am[0] === '--') { push('operator', i, i + 2); i += 2; continue; }
          push('assign', i, i + am[0].length);
          newStatement();
          i += am[0].length;
          continue;
        }
      }

      // Minus: Parameter, Operator, negative Zahl
      if (c === '-' || c === '\u2013' || c === '\u2014') {
        const nm = /^[-\u2013\u2014]([A-Za-z_][\w]*)(:?)/.exec(src.slice(i, i + 200));
        if (nm) {
          const name = nm[1].toLowerCase();
          if (mode === 'cmd' && !cmdPos) {
            push('param', i, i + nm[0].length, { colon: nm[2] === ':' });
            i += nm[0].length;
            continue;
          }
          if (OPERATORS.has(name)) {
            push('operator', i, i + nm[0].length - nm[2].length, { word: true });
            if (cmdPos) { mode = 'expr'; cmdPos = false; }
            cmdPos = false;
            i += nm[0].length - nm[2].length;
            continue;
          }
          if (!cmdPos) {
            push('operator', i, i + nm[0].length - nm[2].length, { word: true, unknown: true });
            i += nm[0].length - nm[2].length;
            continue;
          }
        }
        if (/\d/.test(src[i + 1] || '') && (mode !== 'cmd' || cmdPos)) {
          const m = /^-(?:0x[0-9a-f]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?)(?:kb|mb|gb|tb|pb)?/i.exec(src.slice(i, i + 60));
          const t = push('number', i, i + m[0].length);
          operand(t);
          i += m[0].length;
          continue;
        }
        if (mode !== 'cmd' || cmdPos) {
          push('operator', i, i + 1);
          cmdPos = false;
          i++;
          continue;
        }
      }
      // % und ? als Kurzformen von ForEach-Object / Where-Object
      if (cmdPos && (c === '%' || c === '?') && (isWS(src[i + 1] || ' ') || src[i + 1] === '{' || isNL(src[i + 1] || ''))) {
        push('command', i, i + 1);
        mode = 'cmd'; cmdPos = false;
        i++;
        continue;
      }
      if (mode !== 'cmd' && /[+*\/%!<]/.test(c)) {
        push('operator', i, i + 1);
        if (cmdPos) { mode = 'expr'; }
        cmdPos = false;
        i++;
        continue;
      }
      if (c === '=' && mode !== 'cmd') { push('operator', i, i + 1); i++; continue; }

      // Zahlen
      if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
        const m = /^(?:0x[0-9a-f]+|\d*\.?\d+(?:e[+-]?\d+)?)(?:kb|mb|gb|tb|pb|l|d)?(?![\w\\:])/i.exec(src.slice(i, i + 60));
        if (m && !(src[i + m[0].length] === '.' && /[A-Za-z]/.test(src[i + m[0].length + 1] || '') && mode === 'cmd')) {
          const t = push('number', i, i + m[0].length);
          operand(t);
          i += m[0].length;
          continue;
        }
      }

      // Wörter (Befehle, Argumente, Schlüssel)
      {
        let j = i;
        const argMode = (mode === 'cmd' && !cmdPos) || redirectPending;
        const stopRe = argMode ? /[\s|;(){},]/ : /[\s|;(){},=\[\]]/;
        while (j < n) {
          const d = src[j];
          if (d === '`' && j + 1 < n && !isNL(src[j + 1])) { j += 2; continue; }
          if (stopRe.test(d)) break;
          if (cmdPos && j > i && (isSQ(d) || isDQ(d))) break;
          if (!argMode && !cmdPos && /[.+\-*\/%!<>]/.test(d) && j > i) break;
          j++;
        }
        if (j === i) j = i + 1;
        const text = src.slice(i, j);
        const lower = text.toLowerCase();

        if (expectFuncName) {
          push('funcname', i, j);
          expectFuncName = false;
          cmdPos = false; mode = 'expr';
          i = j;
          continue;
        }

        if (cmdPos || (afterBrace && AFTER_BRACE_KEYWORDS.has(lower))) {
          const p = last();
          const afterPipe = p && p.type === 'pipe';
          const afterCall = p && p.type === 'callop';
          if (!afterCall && (KEYWORDS.has(lower) || AFTER_BRACE_KEYWORDS.has(lower)) && !(afterPipe && (lower === 'foreach' || lower === 'where'))) {
            push('keyword', i, j);
            if (lower === 'function' || lower === 'filter' || lower === 'class' || lower === 'enum' || lower === 'workflow' || lower === 'configuration') expectFuncName = true;
            cmdPos = true; mode = 'start';
            i = j;
            continue;
          }
          // Schlüssel in @{ Name = ... } oder Name = ... in Attributen
          const rest = src.slice(j, j + 40);
          if (!afterCall && /^[ \t]*=(?!=)/.test(rest) && (inHash() || mode === 'start')) {
            push('key', i, j);
            cmdPos = false; mode = 'expr';
            i = j;
            continue;
          }
          push('command', i, j);
          mode = 'cmd'; cmdPos = false;
          i = j;
          continue;
        }
        if (mode === 'expr' && lower === 'in') { push('keyword', i, j); cmdPos = true; mode = 'start'; i = j; continue; }
        if (inHash() && /^[ \t]*=(?!=)/.test(src.slice(j, j + 40)) && mode !== 'cmd') { push('key', i, j); i = j; continue; }
        push('word', i, j);
        i = j;
      }
    }
    classify(toks);
    return toks;
  }

  /* Pfade, Internetadressen, Registry usw. erkennen */
  const PATH_RE = /^(?:[A-Za-z]:[\\/]|[A-Za-z]:$|\\\\[^\\]|\.{1,2}[\\/]|~[\\/]?|\$env:\w+[\\/]|\$PSScriptRoot|\$HOME[\\/]?|%\w+%[\\/])/i;
  const REG_RE = /^(?:HKLM|HKCU|HKCR|HKU|HKCC|HKEY_[A-Z_]+|Registry::)[:\\]/i;
  const PSDRIVE_RE = /^(?:Env|Cert|Function|Alias|Variable|WSMan|IIS|AD):/i;
  const URL_RE = /^(?:https?|ftp|ftps):\/\//i;
  function unquote(s) {
    if (!s) return s;
    if (s.startsWith('@')) return s.replace(/^@["'\u2018\u2019\u201C\u201D]\r?\n?/, '').replace(/\r?\n?["'\u2018\u2019\u201C\u201D]@$/, '');
    const f = s[0], l = s[s.length - 1];
    if ((isSQ(f) || isDQ(f)) && s.length >= 2 && (isSQ(l) || isDQ(l))) return s.slice(1, -1);
    if (isSQ(f) || isDQ(f)) return s.slice(1);
    return s;
  }
  function classify(toks) {
    for (const t of toks) {
      if (t.type !== 'word' && t.type !== 'string' && t.type !== 'command') continue;
      const v = unquote(t.text).trim();
      if (URL_RE.test(v)) t.sub = 'url';
      else if (REG_RE.test(v)) t.sub = 'registry';
      else if (PSDRIVE_RE.test(v)) t.sub = 'psdrive';
      else if (PATH_RE.test(v) || (/[\\/]/.test(v) && /\.[A-Za-z0-9]{1,5}$/.test(v) && !/\s/.test(v)) || /^[\w.-]+\.(?:ps1|psm1|psd1|txt|log|csv|json|xml|exe|msi|bat|cmd|zip|ini|config|reg|dll)$/i.test(v)) t.sub = 'path';
      if (t.type !== 'command' && /[*?]/.test(v) && !t.sub) t.wildcard = true;
      else if (t.sub === 'path' && /[*?]/.test(v)) t.wildcard = true;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Parser                                                              */
  /* ------------------------------------------------------------------ */
  function parse(tokens) {
    let p = 0;
    const N = tokens.length;
    const T = () => tokens[p];
    const lower = t => (t ? t.text.toLowerCase() : '');

    function skipNL() { while (p < N && (T().type === 'newline' || T().type === 'linecont')) p++; }
    function skipSep() { while (p < N && (T().type === 'newline' || T().type === 'semi' || T().type === 'linecont')) p++; }
    function isCloser(t) { return t && (t.type === 'rbrace' || t.type === 'rparen' || t.type === 'rbracket'); }
    function atEnd() {
      const t = T();
      return !t || t.type === 'newline' || t.type === 'semi' || t.type === 'pipe' || isCloser(t) || t.type === 'comment' || (t.type === 'operator' && t.chain);
    }

    function parseBlock(closerType) {
      const stmts = [];
      let guard = 0;
      while (p < N && guard++ < 100000) {
        skipSep();
        if (p >= N) break;
        const t = T();
        if (isCloser(t)) {
          if (closerType) break;
          p++; // verirrte Klammer überspringen
          continue;
        }
        const before = p;
        const s = parseStatement();
        if (s) stmts.push(s);
        if (p === before) p++; // Sicherheitsnetz gegen Endlosschleifen
      }
      return stmts;
    }

    function parseStatement() {
      const t = T();
      if (t.type === 'comment') { p++; return { kind: 'comment', tok: t, range: [t.index, t.index] }; }
      if (t.type === 'keyword') return parseKeyword();
      const start = p;
      const pl = parsePipeline();
      // Verkettung mit && / ||
      if (T() && T().type === 'operator' && T().chain) {
        const op = T(); p++;
        skipNL();
        const right = p < N && !isCloser(T()) ? parseStatement() : null;
        return { kind: 'chain', left: pl, op, right, range: [start, p - 1] };
      }
      return pl;
    }

    function parsePipeline() {
      const start = p;
      const elements = [];
      let guard = 0;
      while (guard++ < 10000) {
        elements.push(parseElement());
        if (T() && T().type === 'pipe') { p++; continue; }
        break;
      }
      return { kind: 'pipeline', elements, range: [start, p - 1] };
    }

    function parseElement() {
      const start = p;
      const t = T();
      if (!t || atEnd()) return { kind: 'empty', range: [start, start - 1] };
      if (t.type === 'command' || t.type === 'callop') return parseCommand();
      if (t.type === 'keyword') { const k = parseKeyword(); return k; }
      const items = [];
      while (p < N && !atEnd()) {
        const x = T();
        if (x.type === 'assign') {
          p++;
          skipNL();
          const value = (p < N && !atEnd()) ? parseStatement() : null;
          return { kind: 'assign', target: items, op: x, value, range: [start, p - 1] };
        }
        if (x.type === 'linecont') { p++; continue; }
        const before = p;
        items.push(parseTerm());
        if (p === before) p++;
      }
      return { kind: 'expr', items, range: [start, p - 1] };
    }

    function parseGroup(kind, closeType) {
      const open = T();
      const startIdx = p;
      p++;
      const body = parseBlock(closeType);
      let closeTok = null;
      if (T() && T().type === closeType) { closeTok = T(); p++; }
      return { kind, open, body, close: closeTok, range: [startIdx, p - 1] };
    }

    function parseTerm() {
      const t = T();
      switch (t.type) {
        case 'lparen': return parseGroup('group', 'rparen');
        case 'subexpr': return parseGroup('subexpr', 'rparen');
        case 'arraystart': return parseGroup('array', 'rparen');
        case 'lbrace': return parseGroup('scriptblock', 'rbrace');
        case 'hashstart': return parseGroup('hash', 'rbrace');
        case 'lbracket': return parseGroup('index', 'rbracket');
        default:
          p++;
          return { kind: 'tok', tok: t, range: [t.index, t.index] };
      }
    }

    function parseCommand() {
      const start = p;
      let call = null;
      if (T().type === 'callop') { call = T(); p++; }
      const name = (p < N && !atEnd()) ? parseTerm() : null;
      const args = [];
      let guard = 0;
      while (p < N && !atEnd() && guard++ < 10000) {
        const x = T();
        if (x.type === 'linecont') { p++; continue; }
        if (x.type === 'param') {
          p++;
          const prm = { kind: 'param', tok: x, name: x.text.replace(/^[-\u2013\u2014]/, '').replace(/:$/, ''), value: null };
          if (x.colon && p < N && !atEnd()) prm.value = [parseArgTerm()];
          args.push(prm);
          continue;
        }
        if (x.type === 'redirect') {
          p++;
          const target = (p < N && !atEnd() && !/&/.test(x.text)) ? parseTerm() : null;
          args.push({ kind: 'redirect', tok: x, target });
          continue;
        }
        if (x.type === 'comma') { p++; args.push({ kind: 'comma', tok: x }); continue; }
        const before = p;
        args.push({ kind: 'arg', term: parseArgTerm() });
        if (p === before) p++;
      }
      return { kind: 'command', call, name, args, range: [start, p - 1] };
    }

    // Teile, die ohne Leerzeichen aneinanderhängen, sind EIN Argument: $f.FullName, (Get-Date).AddDays(-1)
    function parseArgTerm() {
      const first = parseTerm();
      const parts = [first];
      while (p < N && !atEnd()) {
        const prev = tokens[p - 1];
        const x = T();
        if (x.start !== prev.end) break;
        if (x.type === 'param' || x.type === 'comma' || x.type === 'redirect' || x.type === 'linecont') break;
        parts.push(parseTerm());
      }
      if (parts.length === 1) return first;
      return { kind: 'compound', parts, range: [first.range[0], parts[parts.length - 1].range[1]] };
    }

    function parseKeyword() {
      const kw = T();
      const k = lower(kw);
      const start = p;
      p++;
      const node = { kind: 'keyword', kw: k, tok: kw, flags: [] };
      const body = () => { skipNL(); if (T() && T().type === 'lbrace') node.body = parseGroup('scriptblock', 'rbrace'); };
      switch (k) {
        case 'if': case 'elseif': case 'while': case 'switch': case 'foreach': case 'for': {
          while (T() && (T().type === 'param' || T().type === 'operator')) { node.flags.push(T()); p++; }
          skipNL();
          if (T() && T().type === 'lparen') node.cond = parseGroup('group', 'rparen');
          body();
          if (k === 'if' || k === 'elseif') {
            const save = p;
            skipSep();
            if (T() && T().type === 'keyword' && (lower(T()) === 'elseif' || lower(T()) === 'else')) node.next = parseKeyword();
            else p = save;
          }
          break;
        }
        case 'else': case 'finally': case 'begin': case 'process': case 'end': case 'dynamicparam':
          body();
          break;
        case 'try': {
          body();
          node.handlers = [];
          for (;;) {
            const save = p;
            skipSep();
            if (T() && T().type === 'keyword' && (lower(T()) === 'catch' || lower(T()) === 'finally')) {
              node.handlers.push(parseKeyword());
            } else { p = save; break; }
          }
          break;
        }
        case 'catch': {
          node.types = [];
          while (T() && (T().type === 'type' || T().type === 'comma')) { if (T().type === 'type') node.types.push(T()); p++; }
          body();
          break;
        }
        case 'do': {
          body();
          const save = p;
          skipNL();
          if (T() && T().type === 'keyword' && (lower(T()) === 'while' || lower(T()) === 'until')) {
            node.loopKw = lower(T());
            p++;
            if (T() && T().type === 'lparen') node.cond = parseGroup('group', 'rparen');
          } else p = save;
          break;
        }
        case 'function': case 'filter': case 'workflow': case 'configuration': {
          if (T() && !atEnd() && T().type !== 'lbrace') { node.name = T(); p++; }
          if (T() && T().type === 'lparen') node.cond = parseGroup('group', 'rparen');
          body();
          break;
        }
        case 'class': case 'enum': {
          node.rest = [];
          while (T() && T().type !== 'lbrace' && !atEnd()) { if (!node.name) node.name = T(); node.rest.push(T()); p++; }
          body();
          break;
        }
        case 'param':
          skipNL();
          if (T() && T().type === 'lparen') node.cond = parseGroup('group', 'rparen');
          break;
        case 'trap': {
          node.types = [];
          while (T() && T().type === 'type') { node.types.push(T()); p++; }
          body();
          break;
        }
        case 'return': case 'throw': case 'exit':
          if (p < N && !atEnd()) node.value = parsePipeline();
          break;
        default: {
          node.rest = [];
          while (p < N && !atEnd()) { node.rest.push(T()); p++; }
        }
      }
      node.range = [start, p - 1];
      return node;
    }

    const body = parseBlock(null);
    return { kind: 'script', body };
  }

  const api = { tokenize, parse, unquote, OPERATORS, KEYWORDS };
  root.PSU = root.PSU || {};
  root.PSU.engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
