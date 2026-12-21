#!/usr/bin/env python3
"""
Baut data/catalog.js – eine Liste echter Befehlsnamen aus offiziellen Modulen
(Microsoft Graph, Microsoft Entra, Azure Az, PnP PowerShell).
Gespeichert werden NUR die Befehlsnamen und das Modul, zu dem sie gehören.

Benutzung (braucht git und Internet):
    python3 tools/build-catalog.py
Builds data/catalog.js from the public GitHub repositories (names only).
"""
import json, re, subprocess, tempfile, os, collections, sys

REPOS = {
    'entra': 'https://github.com/microsoftgraph/entra-powershell',
    'graph': 'https://github.com/microsoftgraph/msgraph-sdk-powershell',
    'pnp':   'https://github.com/pnp/powershell',
    'az':    'https://github.com/Azure/azure-powershell',
}
ALPHA = ''.join(c for c in map(chr, range(33, 127)) if c not in '|.\\"\'`')

def files(url, work):
    d = os.path.join(work, re.sub(r'\W', '_', url))
    if not os.path.isdir(d):
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', url, d], check=True)
    return subprocess.run(['git', '-C', d, 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True, check=True).stdout.splitlines()

def main(work):
    cat = collections.defaultdict(set)
    for f in files(REPOS['entra'], work):
        m = re.search(r'module/docs/(entra-powershell-(?:v1\.0|beta))/([^/]+)/([A-Z][a-z]+-Entra\w*)\.md$', f)
        if m:
            sub = m.group(2)
            mod = 'Microsoft.Entra' + ('.Beta' if 'beta' in m.group(1) else '') + ('' if sub.startswith('Microsoft') else '.' + sub)
            cat[mod].add(m.group(3))
    for f in files(REPOS['graph'], work):
        m = re.search(r'^src/([^/]+)/(v1\.0|beta)/.*/([A-Z][a-z]+-Mg\w*)\.md$', f)
        if m:
            cat['Microsoft.Graph.' + ('Beta.' if m.group(2) == 'beta' else '') + m.group(1)].add(m.group(3))
    for n in ['Connect-MgGraph', 'Disconnect-MgGraph', 'Get-MgContext', 'Invoke-MgGraphRequest', 'Get-MgEnvironment', 'Set-MgRequestContext']:
        cat['Microsoft.Graph.Authentication'].add(n)
    for f in files(REPOS['pnp'], work):
        m = re.search(r'^documentation/([A-Z][a-z]+-PnP\w*)\.md$', f)
        if m: cat['PnP.PowerShell'].add(m.group(1))
    for f in files(REPOS['az'], work):
        m = re.search(r'^src/([^/]+)/[^/]+/help/([A-Z][a-z]+-Az\w*)\.md$', f)
        if m: cat['Az.' + m.group(1)].add(m.group(2))
    verbs = sorted({n.split('-')[0] for v in cat.values() for n in v})
    vi = {v: i for i, v in enumerate(verbs)}
    assert len(verbs) <= len(ALPHA)
    out = {}
    for mod, names in sorted(cat.items()):
        by = collections.defaultdict(list)
        for n in names:
            v, noun = n.split('-', 1)
            by[noun].append(vi[v])
        prev, parts = '', []
        for noun in sorted(by):
            k = 0
            while k < len(prev) and k < len(noun) and k < len(ALPHA) - 1 and prev[k] == noun[k]:
                k += 1
            parts.append(ALPHA[k] + noun[k:] + '.' + ''.join(ALPHA[x] for x in sorted(by[noun])))
            prev = noun
        out[mod] = '|'.join(parts)
    data = json.dumps({'a': ALPHA, 'v': verbs, 'm': out}, separators=(',', ':'), ensure_ascii=True)
    total = sum(len(v) for v in cat.values())
    js = ('/* PowerShell-Übersetzer – data/catalog.js – automatisch erzeugt von tools/build-catalog.py.\n'
          ' * Enthält nur Befehlsnamen (' + str(total) + ') und ihre Module. Bitte nicht von Hand bearbeiten. */\n'
          '(function (root) { root.PSU = root.PSU || {}; root.PSU.catalogData = ' + data + ';\n'
          "  if (typeof module !== 'undefined' && module.exports) module.exports = root.PSU.catalogData;\n"
          "})(typeof window !== 'undefined' ? window : globalThis);\n")
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, '..', 'data', 'catalog.js'), 'w', encoding='utf-8') as fh:
        fh.write(js)
    print(len(cat), 'modules,', total, 'commands,', len(js), 'bytes')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp())
