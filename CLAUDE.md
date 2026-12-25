# A&R LapScope A–Z

Portable Windows 10/11 tool (Windows PowerShell 5.1 + browser pages) that checks a laptop
or PC from a pen drive and compares saved ones. No installation, no build step.
**Next work and decisions: read `NEXT-VERSION.md` first, and update it in the same commit as the work.**

## Working with the owner
- Reply in simple Bangla. Show a short bullet plan first; write code only after "শুরু করো".
- **This repo is PUBLIC.** Never commit keys, customer data, sales figures, a `Data/` folder
  (serial numbers, licence) or the owner's private ZIP. The licence private key is never here.

## Files
| Path | Role |
|---|---|
| `LapScope/1 - Check Laptop.bat` | Starts `checker.ps1 -Mode check` (admin) |
| `LapScope/2 - Compare Laptops.bat` | Starts the comparison page (no scan) |
| `LapScope/app/checker.ps1` | Scan, saving to `Data\`, local service on 127.0.0.1; its header lists changes and risks |
| `LapScope/app/core.js` | Shared logic: scoring, locks, licence check, language, QR |
| `LapScope/app/report.html`, `compare.html` | Report and comparison pages |
| `download/LapScope-latest.zip` | The published version; the website button and the automatic update download it |
| `tests/app.ps1` | End-to-end test; GitHub Actions runs it on Windows at every push |
| `LapScope/README.txt` | User guide, English + Bangla, "NEW IN" list |

## Rules
- PowerShell must stay 5.1-compatible. PS 5.1 saves an empty list as `{}`: use `AR.arr` in JS.
- Keep encodings: `.bat` ASCII + CRLF; `checker.ps1` and `README.txt` UTF-8 with BOM + CRLF;
  `.js`/`.html` UTF-8 + LF. `.gitattributes` turns off line-ending conversion.
- Every user-visible text in English and Bangla: `L('en', 'বাংলা')`.
- Red lock = BIOS password or Autopilot only. MDM, domain, Azure AD, BitLocker and
  unofficial Windows are blue info with no score penalty.
- Local service: loopback only, random token, Host / Sec-Fetch-Site check. Do not weaken it.
- No laptop data is ever sent. It must work without internet; network errors stay silent.
- Company name in LapScope: "A&R Solution BD", no dot at the end (owner, 2026-12-25).
- Automatic update (owner, 2026-12-25): no switch to turn it off. Never install without a matching
  SHA-256 from `version.json` on arsolutionbd.com; never replace `Data\` or the `.bat` files
  (so keep the `.bat` files working with every future `app\`).
- Free vs Pro: all free until 2027-09-10. Then Pro = full battery details, year made,
  10-min stress test, SSD stress test, full Windows RAM test, comparison, print/PDF.
- Permanent addresses used by the app: `arsolutionbd.com/lapscope`, `/lapscope/buy`,
  `/lapscope/code`, `/api/lapscope/activate`, `/api/lapscope/check`,
  `/downloads/LapScope-latest.zip`, `/downloads/version.json` (read by the automatic update),
  and `https://github.com/anwarkus100-art/lapscope/raw/main/download/LapScope-latest.zip`.

## New version
1. Change the number: `checker.ps1` (header, `$AppVersion`, banner), `core.js` (header,
   `AR.APP_VERSION`), header and footer of both pages, `README.txt` + "NEW IN vX.Y".
2. Test the pages in headless Chromium with sample data (both languages, dark, phone width).
   Push a branch: the Windows test must pass. SSD generation needs a real NVMe laptop.
3. `git archive --format=zip -o download/LapScope-latest.zip HEAD LapScope`, commit, push to `main`.
4. Website repo: `version.json` = version, date, size and `sha256` of that exact ZIP, plus the version
   on `/lapscope/`. **This step sends the update to every user's LapScope**, so do it last,
   only after the owner agrees. A ZIP without a matching `sha256` is never installed.
Cloud sessions cannot push tags (403); tags and Releases are not needed.
