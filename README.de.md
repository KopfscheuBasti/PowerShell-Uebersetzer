# PowerShell-Übersetzer

**PowerShell-Code einfügen – und in einfachen Worten lesen, was er tut.**

🇬🇧 [English version → README.md](README.md)

👉 **Direkt ausprobieren:** https://kopfscheubasti.github.io/PowerShell-Uebersetzer/

![Screenshot](docs/screenshot.png)

## Was ist das?

In der Windows-Welt läuft fast alles über PowerShell. Wer es nie gelernt hat, sieht in einem Skript aber nur Geheimschrift. Dieses Tool zerlegt beliebigen PowerShell-Code in kleine Stücke und erklärt jedes davon in einfacher Sprache:

- **Kurz gesagt:** was der ganze Code macht, in wenigen Sätzen
- **Sicherheits-Check:** grün = liest nur, gelb = ändert etwas, rot = löscht etwas oder ist riskant (z. B. lädt Code aus dem Internet und führt ihn aus)
- **Farbig zerlegter Code:** Befehle, Parameter, Pfade, Variablen … Maus drüber (oder antippen) zeigt, was das Wort bedeutet
- **Schritt für Schritt:** jede Zeile und jedes Glied einer Pipe-Kette erklärt
- **Mini-Lexikon:** Begriffe wie *Pipe*, *Variable* oder *Parameter* einmal verständlich erklärt

Beim Öffnen wählst du, wie tief es gehen soll:

| Stufe | Du bekommst |
|---|---|
| 🟢 **Einsteiger** | „Sag mir einfach, was passiert.“ Kurz, ohne Fachbegriffe. |
| 🟡 **Fortgeschritten** | Jeder Schritt mit allen Parametern und Werten. |
| 🔴 **Experte** | Dazu Hintergründe, Stolperfallen und Tipps für besseren Code. |

Deutsch und Englisch sind eingebaut und jederzeit umschaltbar.

## Ist mein Code sicher?

**Ja. Dein Code verlässt nie deinen Browser.** Es gibt keinen Server, keine KI und kein Tracking. Alles läuft lokal auf deinem Rechner. Du kannst das Projekt sogar herunterladen und `index.html` ganz ohne Internet öffnen.

Skripte mit Servernamen oder internen Pfaden kannst du also bedenkenlos einfügen. Passwörter solltest du aus Gewohnheit trotzdem nicht reinkopieren.

## Wie funktioniert das?

Ganz ohne KI – das Tool versteht PowerShell so ähnlich wie ein kleiner Compiler:

1. **Zerleger** (`js/engine.js`) teilt den Code in Bausteine (Befehl, Parameter, Text, Variable …).
2. **Strukturerkennung** (gleiche Datei) erkennt Pipes, `if`, Schleifen, Funktionen, `try/catch` …
3. **Wörterbuch** (`data/commands.js`, `data/commands-cloud.js`, `data/reference.js`) mit handgeschriebenen Erklärungen zu über 450 Befehlen, Parametern, Kurznamen, Operatoren und bekannten Programmen (winget, robocopy, msiexec …).
4. **Cloud-Wissen** (`data/cloud.js`, `data/catalog.js`): Microsoft Graph, Entra ID, Intune, Azure, Exchange Online, SharePoint/PnP und Teams. Ein Katalog mit rund 26.000 echten Befehlsnamen verrät, zu welchem Modul ein Befehl gehört. Eine Wortliste für Namensteile (z. B. `DeviceManagement` + `ManagedDevice`) erklärt auch Befehle, die keinen eigenen Eintrag haben.
5. **Erklärer** (`js/explainer.js`) macht daraus Sätze – und prüft auf riskante Muster.

Unbekannte Befehle werden trotzdem zerlegt, und das Tool sagt ehrlich, dass es sie noch nicht kennt.

### Woher kommt der Befehls-Katalog?

`data/catalog.js` enthält nur Befehls**namen** und ihr Modul. Gesammelt werden sie mit `tools/build-catalog.py` aus den öffentlichen Repositories [microsoftgraph/entra-powershell](https://github.com/microsoftgraph/entra-powershell), [microsoftgraph/msgraph-sdk-powershell](https://github.com/microsoftgraph/msgraph-sdk-powershell), [Azure/azure-powershell](https://github.com/Azure/azure-powershell) und [pnp/powershell](https://github.com/pnp/powershell). Alle Erklärungen sind für dieses Projekt selbst geschrieben.

## Mithelfen

Das Wörterbuch wächst mit der Community. Ein Befehl fehlt oder eine Erklärung ist falsch?

- **Am einfachsten:** [Issue aufmachen](https://github.com/KopfscheuBasti/PowerShell-Uebersetzer/issues/new/choose) – es gibt fertige Formulare.
- **Selbst ergänzen:** Befehl in `data/commands.js` eintragen und einen Pull Request schicken. Siehe [CONTRIBUTING.md](CONTRIBUTING.md).

Bitte niemals Passwörter oder Firmendaten in Issues posten.

## Lizenz

[Apache License 2.0](LICENSE) – du darfst das Projekt nutzen, verändern und weitergeben, auch kommerziell. Bedingung: Lizenz und [NOTICE](NOTICE)-Datei bleiben erhalten, und der ursprüngliche Autor wird genannt.

**Ursprünglich entwickelt von [KopfscheuBasti](https://github.com/KopfscheuBasti) · [twitch.tv/KopfscheuBasti](https://twitch.tv/KopfscheuBasti)**

> Die Erklärungen werden automatisch erzeugt und können Fehler enthalten. Fremde Skripte im Zweifel nicht ausführen.
