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
- Free vs Pro: all free until 2027-09-10. Then Pro = full battery details, year made,
  10-min stress test, SSD stress test, full Windows RAM test, comparison, print/PDF.
- Permanent addresses used by the app: `arsolutionbd.com/lapscope`, `/lapscope/buy`,
  `/lapscope/code`, `/api/lapscope/activate`, `/api/lapscope/check`,
  `/downloads/LapScope-latest.zip`, `/downloads/version.json`, `/api/download` (v4.2 update button).

## New version
1. Change the number everywhere: `grep -rn "4\.2" LapScope` (both `.bat`, `checker.ps1`
   header + `$AppVersion` + banner, `core.js` header + `AR.APP_VERSION`, header and footer of
   both pages, `README.txt`). Leave history lines alone. Add "NEW IN vX.Y" to `README.txt`.
2. Test the pages in headless Chromium against a mock of the local service (both languages,
   dark mode, mobile width). PowerShell changes need a run on a real Windows laptop.
3. Commit, tag `vX.Y`, then: `git archive --format=zip -o LapScope-latest.zip vX.Y LapScope`
   Cloud sessions cannot push tags (403): the owner creates the tag on the Release page.
4. GitHub Release `vX.Y` with that file; the name `LapScope-latest.zip` never changes.
5. Update `version.json` (and page text) in the website repo, only after the Release is up:
   v4.2+ copies read it once a day and point people to the download.
