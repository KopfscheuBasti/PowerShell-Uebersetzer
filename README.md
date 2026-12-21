# PowerShell-Übersetzer · PowerShell Translator

**Paste PowerShell code and read in plain words what it does.**

🇩🇪 [Deutsche Anleitung → README.de.md](README.de.md)

👉 **Try it:** https://kopfscheubasti.github.io/PowerShell-Uebersetzer/

![Screenshot](docs/screenshot.png)

## What is this?

PowerShell is everywhere in Windows administration, but a script can look like secret code if you have never learned it. This tool breaks any PowerShell code into small pieces and explains each one in simple language:

- **In short:** what the whole code does, in a few sentences
- **Safety check:** green = only reads, yellow = changes something, red = deletes things or is risky (e.g. downloads and runs code from the internet)
- **Colour-coded code:** commands, parameters, paths, variables… hover or tap a word to see what it means
- **Step by step:** every line and every part of a pipe chain explained
- **Mini glossary:** terms like *pipe*, *variable* or *parameter* explained once

When you open it, you choose how deep you want to go:

| Level | You get |
|---|---|
| 🟢 **Beginner** | "Just tell me what happens." Short, no jargon. |
| 🟡 **Advanced** | Every step with all parameters and values. |
| 🔴 **Expert** | Plus background, pitfalls and tips for better code. |

German and English are built in and can be switched at any time.

## Is my code safe?

**Yes. Your code never leaves your browser.** There is no server, no AI service and no tracking. Everything runs locally on your computer. You can even download the project and open `index.html` without an internet connection.

That makes it fine to paste scripts with server names or internal paths. Still, as a good habit: do not paste passwords.

## How does it work?

No AI involved – the tool understands PowerShell like a small compiler would:

1. **Tokenizer** (`js/engine.js`) splits the code into building blocks (command, parameter, string, variable, …).
2. **Parser** (same file) recognises the structure: pipes, `if`, loops, functions, `try/catch`, …
3. **Dictionary** (`data/commands.js`, `data/commands-cloud.js`, `data/reference.js`) contains hand-written explanations for 450+ commands, parameters, aliases, operators and well-known programs (winget, robocopy, msiexec, …).
4. **Cloud knowledge** (`data/cloud.js`, `data/catalog.js`): Microsoft Graph, Entra ID, Intune, Azure, Exchange Online, SharePoint/PnP and Teams. A catalogue of ~26,000 real command names tells the tool which module a command belongs to, and a word list for name parts (e.g. `DeviceManagement` + `ManagedDevice`) lets it explain commands that have no hand-written entry.
5. **Explainer** (`js/explainer.js`) turns all of that into sentences – and checks for risky patterns.

Commands it does not know are still broken down, and it says honestly that it does not know them yet.

### Where does the command catalogue come from?

`data/catalog.js` contains only command **names** and their module, collected by `tools/build-catalog.py` from the public repositories [microsoftgraph/entra-powershell](https://github.com/microsoftgraph/entra-powershell), [microsoftgraph/msgraph-sdk-powershell](https://github.com/microsoftgraph/msgraph-sdk-powershell), [Azure/azure-powershell](https://github.com/Azure/azure-powershell) and [pnp/powershell](https://github.com/pnp/powershell). All explanations are written for this project.

## Help make it better

The dictionary grows with the community. Missing a command or found a wrong explanation?

- **Easiest:** [open an issue](https://github.com/KopfscheuBasti/PowerShell-Uebersetzer/issues/new/choose) – there are ready-made forms.
- **Do it yourself:** add the command to `data/commands.js` and send a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

Please never post passwords or company data in issues.

## License

[Apache License 2.0](LICENSE) – you may use, change and share this project, also commercially. Conditions: keep the license and the [NOTICE](NOTICE) file, and credit the original author.

**Originally created by [KopfscheuBasti](https://github.com/KopfscheuBasti) · [twitch.tv/KopfscheuBasti](https://twitch.tv/KopfscheuBasti)**

> The explanations are generated automatically and may contain mistakes. When in doubt, do not run scripts from others.
