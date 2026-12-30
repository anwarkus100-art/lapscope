# A&R LapScope A–Z

Portable Windows 10/11 tool (Windows PowerShell 5.1 + browser pages) that checks a laptop
or PC from a pen drive and compares saved ones. No installation, no build step.
**Next work and decisions: read `NEXT-VERSION.md` first, and update it in the same commit as the work.**

## Working with the owner
- Reply in simple Bangla. Show a short bullet plan first; write code only after "শুরু করো".
- The website goes live (its `main`) only after "লাইভ করো". Work in this repo goes straight to `main`, no pull request.
- The owner often dictates by voice: "প্রফেসর / প্রো ফিচার" = Pro, "প্লান এমডি" = `NEXT-VERSION.md` here, `PLAN.md` on the website.
- **This repo is PUBLIC.** Never commit keys, customer data, sales figures, a `Data/` folder
  (serial numbers, licence) or the owner's private ZIP. The licence private key is never here.

## Owner's work protocol (follow for every version, in this order)
The same 7 steps are in the header of `checker.ps1` ("Engineering procedure").
1. **Research**: official docs, how Windows / the brands really behave; read these notes before the code.
2. **Plan**: short Bangla bullet list to the owner; wait for "শুরু করো".
3. **Design**: which file does what, what is saved where, how it looks (both languages, phone, dark).
4. **Risks**: what can go wrong (false alarm, no admin, no internet, write-protected pen drive, privacy) and the answer to each.
5. **Code**: smallest change; PowerShell 5.1; keep old saved data readable.
6. **Test**: Windows test + Chromium pages + the owner's real laptop. Say plainly what was not tested.
7. **Deliver**: ZIP, link, website; go live only after the owner says so. Then update this file and `NEXT-VERSION.md`.

## Files
| Path | Role |
|---|---|
| `LapScope/1 - Check Laptop.bat` | Starts `checker.ps1 -Mode check` (admin) |
| `LapScope/2 - Compare Laptops.bat` | Starts the comparison page (no scan) |
| `LapScope/app/checker.ps1` | Scan, saving to `Data\`, local service on 127.0.0.1; its header lists changes and risks |
| `LapScope/app/core.js` | Shared logic: scoring, locks, licence check, language, QR |
| `LapScope/app/report.html`, `compare.html` | Report and comparison pages |
| `download/LapScope-latest.zip` | The published version; the website button and the automatic update download it |
| `tests/pages.js` | Page tests in headless Chromium: `node tests/pages.js [folder for screenshots]` (made-up laptops only) |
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

## Facts already checked (don't read the code again for these)
**Free period** (tested 2026-12-25 in v4.1 and v4.2 with the dates 2027-09-10 and 2027-09-11):
- `AR.PRO_FREE_UNTIL = '2027-09-10'` in `core.js`, the same in v4.0, v4.1 and v4.2. That day is still free; from
  2027-09-11 Pro locks by itself, also without internet. Keep the date in every new version unless the owner changes it.
- "Today" is never earlier than the newest date in `Data\.seen`, so turning the clock back does not help.
- Always free: the scan, the short tests, the 1 GB SSD speed check.
- v4.2+ gets a changed date through the automatic update; v4.0 / v4.1 cannot be changed any more.

**Old versions (v4.0, v4.1) cannot update themselves.** All four ZIPs ever published were read (2026-12-25). Their only
contact with the website is the Pro licence: `activate` (when a code is entered) and `check` (every 7 days, only if
`Data\license.json` exists). They use only `ok`, `license`, `error` and `status` from the reply; nothing in it can show
a message, download or run a file. So these users must download v4.2 once by hand; after that updates are automatic.
They reach the website through links in the app (home, `/lapscope/buy`, `/lapscope/code`): put the "new version" notice there.

**Live state (v4.3 since 2026-12-30):** arsolutionbd.com serves the version in `version.json`; `/api/download` leads to the ZIP in this repo and
`version.json` has its SHA-256. The website repo's `main` holds the sales design (`PLAN.md`, "Pro sales").
**Do not replace `download/LapScope-latest.zip` without updating `version.json` right after:** in between, updates fail the
SHA-256 check (harmless, tried again later).

**Update:** v4.2+ reads `version.json` once a day while open -> ZIP from this repo -> SHA-256 must match -> installs
on close or at the next start. No match = download button only. It never touches `Data\`.

**System safety** (v4.2 code read 2026-12-29, not a new test run):
- No driver, service, kernel call, registry write, BIOS change or partition/format command. It reads through WMI/CIM,
  event logs and `powercfg`. Keep it that way in every version.
- So the code has no direct way to cause a blue screen, but load can expose a weak laptop: CPU stress (from v4.3 it
  stops by itself when too hot: `AR.STRESS_STOP` in `core.js`; needs a laptop that reports its temperature), RAM test (max 1 GB, 30 s), SSD test (temporary file, normally 1-4 GB). All start only by button.
- Nothing starts by itself later: no scheduled task or startup entry. "Finish" or closing the black window ends it; closing
  only the browser leaves the window open until 6 hours without use.

## Pro licence: what the website must answer (server not built yet)
Both are `POST` with JSON `{"code":"LS7K-9QPM-4XWT","device":"<pen drive ID>","app":"4.2"}`.
| Address | Reply |
|---|---|
| `/api/lapscope/activate` | `{"ok":true,"license":{...}}` or `{"ok":false,"error":"invalid"}` (also `locked`, `limit`) |
| `/api/lapscope/check` | `{"status":"ok"}` or `{"status":"locked"}` (`locked` turns Pro off on that pen drive) |
- `license` = `{"v":1,"code","holder","device","issued","sig"}`; all text except `v`; `device` exactly as received;
  `issued` as `YYYY-MM-DD`; no `|` in `holder`.
- `sig` = ECDSA P-256 / SHA-256 over the UTF-8 text `LSPRO1|code|holder|device|issued`, raw 64-byte r+s
  (WebCrypto / IEEE P1363, not DER), base64url. It must match the public key `AR.LIC_PUB` in `core.js`.
- Always answer with HTTP **200**, also for errors: other codes appear in the app as "no internet".
- Send `Content-Type: application/json; charset=utf-8`, or PowerShell 5.1 breaks Bangla names.
- `activate` waits 20 s, `check` only 4 s. `device` = volume serial of the drive LapScope runs from:
  deleting and copying LapScope again keeps it, formatting changes it, a laptop's C: has its own. The same code + same
  `device` must always get a licence again. Rule for a new `device`: see `NEXT-VERSION.md`.
- **Copies** (tested 2026-12-25, v4.1 and v4.2): a licence copied to another pen drive, or edited, does not work there;
  Pro stays locked. The server must count the different `device` values per code and answer `limit` / `locked`.
  Known gap: a full disk image can copy the volume serial too.
- **Term: lifetime** (owner, 2026-12-30). Planned for the version after v4.3: two packages, Pro (Tk 100, limited number of laptops)
  and Max (Tk 199-200, unlimited); limit and price still open, see `NEXT-VERSION.md`. The package must be inside the signed text, so it needs a
  new licence format; v4.0-v4.3 know no package or limit. The server sees the version in `app`: do not sell to old versions, ask to update first.
- The private key lives only in the website's secret settings and the owner's backup. Never in a repo.

## New version
1. Change the number: `checker.ps1` (header, `$AppVersion`, banner), `core.js` (header,
   `AR.APP_VERSION`), header and footer of both pages, `README.txt` + "NEW IN vX.Y".
2. Test the pages in headless Chromium with sample data (both languages, dark, phone width).
   Push a branch: the Windows test must pass. SSD generation needs a real NVMe laptop.
   Pages: `tests/pages.js`; `today` in a scenario set to 2027-09-10 / 2027-09-11 tests the Pro lock. Never use a real serial number.
3. `git archive --format=zip -o download/LapScope-latest.zip HEAD LapScope`, commit, push to `main`.
4. Website repo: `version.json` = version, date, size and `sha256` of that exact ZIP, plus the version
   on `/lapscope/`. **This step sends the update to every user's LapScope**, so do it last,
   only after the owner agrees. A ZIP without a matching `sha256` is never installed.
Cloud sessions cannot push tags (403); tags and Releases are not needed.
