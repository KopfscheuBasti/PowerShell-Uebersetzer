# Mithelfen · Contributing

Danke, dass du helfen willst! · Thanks for helping!

## Einen Befehl ergänzen · Add a command

Öffne `data/commands.js` und füge einen Eintrag hinzu. · Open `data/commands.js` and add an entry:

```js
'Get-Beispiel': { r: 0, pos: ['Path'],
  de: ['Liest {Path|%}{!Path|etwas} aus.', 'Ausführlichere Erklärung für Fortgeschrittene.', 'Optional: Tipp für Experten.'],
  en: ['Reads {Path|%}{!Path|something}.', 'More detailed explanation for advanced users.', 'Optional: expert tip.'],
  p: { Tiefe: ['wie tief gesucht wird', 'how deep to search'] } },
```

| Feld · Field | Bedeutung · Meaning |
|---|---|
| `r` | Risiko · risk: `0` = liest nur · read only, `1` = ändert etwas · changes something, `2` = löscht / gefährlich · deletes / dangerous |
| `pos` | Parameter, die man ohne Namen angeben kann, in Reihenfolge · parameters that can be given without a name, in order |
| `sw` | Schalter ohne Wert (z. B. `-Force`) · switches without a value |
| `de` / `en` | `[einfacher Satz, Detail, Experten-Tipp]` · `[simple sentence, detail, expert tip]` |
| `p` | Erklärungen für besondere Parameter · explanations for special parameters |

**Platzhalter im einfachen Satz · Placeholders in the simple sentence:**

- `{Path|in %}` – nur wenn `-Path` angegeben ist, `%` = Wert · only if `-Path` is given, `%` = value
- `{!Path|...}` – nur wenn `-Path` fehlt · only if `-Path` is missing
- `{<|...}` / `{!<|...}` – wenn etwas über die Pipe kommt / nicht kommt · if something comes / does not come through the pipe

**Cloud-Befehle · cloud commands:** Handgeschriebene Einträge gehören nach `data/commands-cloud.js`. Fehlende Namensteile (z. B. `ManagedDevice`) trägst du in `data/cloud.js` bei `WORDS` ein: `Teil=Deutsch|Englisch`. · Hand-written entries go into `data/commands-cloud.js`. Missing name parts go into `WORDS` in `data/cloud.js`.

Den Befehls-Katalog aktualisierst du mit · Refresh the command catalogue with: `python3 tools/build-catalog.py`

Allgemeine Parameter (`-Force`, `-Recurse`, `-WhatIf` …), Kurznamen, Programme und Operatoren stehen in `data/reference.js`. · Common parameters, aliases, programs and operators live in `data/reference.js`.

## Regeln · Rules

- Erklärungen so schreiben, dass es jemand ohne IT-Wissen versteht. · Write explanations someone without IT knowledge understands.
- Immer Deutsch **und** Englisch. · Always German **and** English.
- Keine externen Bibliotheken, kein Build-Schritt, kein Tracking – alles muss offline im Browser laufen. · No external libraries, no build step, no tracking – everything must run offline in the browser.
- Testen: `index.html` im Browser öffnen und ein Beispiel mit dem neuen Befehl einfügen. · Test: open `index.html` in a browser and paste an example using the new command.

Mit einem Beitrag stimmst du zu, dass er unter der Apache License 2.0 steht. · By contributing you agree that your contribution is licensed under the Apache License 2.0.
