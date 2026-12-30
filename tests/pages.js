// Test of the report and comparison pages in headless Chromium with made-up laptops.
//   node tests/pages.js [folder for screenshots]        (needs Playwright; no internet, no Windows)
// A small server fills the placeholders that checker.ps1 fills and answers its /api addresses.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'LapScope'), SHOTS = process.argv[2] || '';

const LAPTOP = {version:'test', generated:'2026-12-30 15:00', isAdmin:true, id:'SAMPLE1',
  system:{manufacturer:'Dell Inc.', model:'Latitude 5420', family:'Latitude', serial:'SAMPLE1', chassis:[10], pcSystemType:2, biosVersion:'1.30', biosDate:'2023-05-01', firmware:'UEFI', os:'Microsoft Windows 11 Pro', osVersion:'10.0.26200', osArch:'64-bit', osInstall:'2025-01-01', board:'Dell 0ABC'},
  windows:{activated:true, licenseStatus:1, channel:'OEM', oemKeyInBios:'x'}, cpu:{name:'11th Gen Intel(R) Core(TM) i5-1145G7 @ 2.60GHz', maker:'GenuineIntel', cores:4, threads:8, maxMHz:2611},
  ram:{totalGB:16, usableGB:15.7, slots:2, modules:[{gb:16, speed:3200, maxSpeed:3200, maker:'Samsung', part:'M471A2K43EB1-CWE', slot:'DIMM A', type:26, form:12, sn:'0'}]},
  gpu:[{name:'Intel(R) Iris(R) Xe Graphics', res:'1920 x 1080', refresh:60}], monitors:[{maker:'AUO', name:'', year:2021, week:5, inches:14}],
  disks:[{name:'SAMSUNG MZVLB256', media:'SSD', bus:'NVMe', sizeGB:256, health:'Healthy', powerOnHours:5200, tempC:41, wear:12, readErr:0, writeErr:0, readErrUnc:0, writeErrUnc:0, powerCycles:900, sys:true, pcie:{gen:4, now:3, lanes:4, lanesNow:4}},
    {name:'ST1000LM035', media:'HDD', bus:'SATA', sizeGB:1000, health:'Healthy', powerOnHours:15000, tempC:35, wear:0, readErr:120, writeErr:0, readErrUnc:0, writeErrUnc:0}],
  volumes:[{drive:'C:', sizeGB:255, freeGB:80, fs:'NTFS'}], battery:{present:true, chargePercent:80, batteries:[{id:'DELL', maker:'SMP', design:63000, full:48000, cycles:'310', manufactured:'2021-03-01'}]},
  problemDevices:[], devices:{camera:['Cam'], wifi:['Intel AX201'], bluetooth:['BT'], audio:['Realtek'], fingerprint:{}, touchscreen:{}, ethernet:['I219'], cardReader:{}},
  security:{tpm:'2.0', secureBoot:true, bitlocker:[], biosPw:{checked:true, set:false, vendor:'Dell'}, corp:{}}, events:{bsod:0, whea:0, unexpected:1}, thermal:[48], thermalZones:[{n:'CPUZ', t1:46, t2:48}]};
const copy = (o, f) => { const c = JSON.parse(JSON.stringify(o)); if (f) f(c); return c; };
const OLD = copy(LAPTOP, d => { d.id = 'OLD'; d.system.serial = 'OLD'; d.speed = {drive:'C:', mbps:480}; d.disks = [{name:'Old SATA', media:'SSD', bus:'SATA', sizeGB:512, health:'Healthy', readErr:3, writeErr:0, wear:5}]; });

// one server per scenario: o = {data, temps:[°C per reading, the last one repeats] or null, update, laptops}
function serve(o) {
  const st = {mb:0, saved:null, tempReads:0};
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x').pathname, json = x => { s.setHeader('content-type', 'application/json'); s.end(JSON.stringify(x)); };
    if (q.method === 'POST') { let b = ''; q.on('data', d => b += d).on('end', () => {
      if (u === '/api/update/status') return json(o.update || {state:'current', version:''});
      if (u === '/api/temp') { const T = o.temps, t = T && T[Math.min(st.tempReads++, T.length - 1)]; return json({zones:T ? [{n:'CPUZ', t}] : []}); }
      if (u === '/api/disktest/start') st.mb = JSON.parse(b).mb;
      if (u === '/api/disktest/status') return json({state:'done', phase:'read', done:16, rdone:16, total:16, mb:st.mb, drive:'C:', w:Array(16).fill(1400), r:Array(16).fill(3100), bad:0, cached:false, err:'', sec:4});
      if (u === '/api/state') st.saved = JSON.parse(b);
      if (u === '/api/license/activate') return json({ok:false, error:'limit'});
      json({ok:true});
    }); return; }
    if (u === '/Data/laptops.js') { s.setHeader('content-type', 'application/javascript'); return s.end('window.AR_LAPTOPS=' + JSON.stringify(o.laptops || [])); }
    let b; try { b = fs.readFileSync(path.join(ROOT, u), 'utf8'); } catch (e) { s.statusCode = 404; return s.end(); }
    s.setHeader('content-type', u.endsWith('.js') ? 'application/javascript' : 'text/html; charset=utf-8');
    if (u.endsWith('.html')) b = b.replace('/*__DATA__*/null', () => JSON.stringify(o.data || LAPTOP)).replace("/*__TOKEN__*/''", "'a'").replace("/*__ID__*/''", "'SAMPLE1'").replace("/*__TODAY__*/''", `'${o.today || '2026-12-30'}'`);
    s.end(b);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({st, url:`http://127.0.0.1:${srv.address().port}/app/`, close:() => srv.close()})));
}
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };

(async () => {
  const browser = await chromium.launch();
  const open = async (o = {}, hash = '#en', file = 'report.html', w = 1280) => {
    const srv = await serve(o), ctx = await browser.newContext({viewport:{width:w, height:900}, colorScheme:'light'});
    await ctx.route('https://**', r => { ok(false, 'page asked the internet: ' + r.request().url()); r.abort(); });
    if (o.charging != null) await ctx.addInitScript(c => { navigator.getBattery = async () => ({charging:c, level:.8, addEventListener(){}}); }, o.charging);
    await ctx.addInitScript(() => { window.busy = 0; const W = Worker; window.Worker = class extends W { constructor(u) { super(u); busy++; } terminate() { busy--; super.terminate(); } }; });
    const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'page error: ' + e.message));
    if (o.clock) await p.clock.install();
    await p.goto(srv.url + file + hash); await p.waitForTimeout(400);
    p.srv = srv; p.done = async () => { await ctx.close(); srv.close(); }; return p;
  };
  const text = (p, s) => p.locator(s).innerText();
  const shot = async (p, s, n) => { if (SHOTS) await p.locator(s).first().screenshot({path:path.join(SHOTS, n + '.png')}); };
  const part = (n, f) => f().catch(e => ok(false, n + ': ' + e.message.split('\n')[0]));

  await part('report', async () => {
    const p = await open({update:{state:'ready', version:'9.9'}});
    let k = await text(p, '#keyspecs'), f = await text(p, '#flags');
    ok(/256 GB NVMe SSD · Gen 4/.test(k) && /running at Gen 3/.test(k) && /\+ 1000 GB HDD/.test(k) && /Health 88%/.test(k), 'storage card: Windows SSD first, Gen 4 at Gen 3, second drive');
    ok(!/Storage problem/.test(f) && /corrected 120/.test(f), 'errors corrected by the drive are only information');
    ok(/10 hands-on tests left/.test(await text(p, '#gradebox')), 'tests-left button');
    ok(/Version 9.9 is downloaded/.test(await text(p, '#updateBar')), 'update notice');
    ok(!/Solution BD\./.test(await text(p, 'footer')), 'company name without a dot');
    ok(!/Windows 10/.test(f), 'Windows 11 laptop: no Windows 10 note');
    await p.locator('.goDisk').click(); await p.locator('#diskQuick').click(); await p.waitForTimeout(1600);
    ok(p.srv.st.mb === 1024 && /write 1,?400 · read 3,?100/.test(await text(p, '#keyspecs')), 'SSD speed check: 1 GB, result on the card');
    const cut = await p.evaluate(() => [...document.querySelectorAll('#details .card')].filter(c => c.scrollWidth > c.clientWidth + 1).map(c => c.querySelector('b').textContent));
    ok(!cut.length, 'details: no table cut off ' + cut);
    await p.done();
  });
  await part('details, desktop with 4 RAM sticks', async () => {
    const p = await open({data:copy(LAPTOP, d => { d.ram.modules = [1, 2, 3, 4].map(i => Object.assign({}, d.ram.modules[0], {slot:'DIMM ' + i})); })});
    ok(await p.evaluate(() => { const c = document.querySelector('#details .card.wide'); return !!c && c.scrollWidth <= c.clientWidth + 1 && c.querySelectorAll('tr').length === 5; }), 'details: 4 RAM sticks in one wide table');
    await p.done();
  });
  await part('seller claim', async () => {
    const p = await open();
    await p.selectOption('#cCond', 'new'); await p.waitForTimeout(500);
    ok(/Condition.*Mismatch/s.test(await text(p, '#claimOut')) && /drive on for 15000 hours, battery 310 cycles/.test(await text(p, '#flags')), 'sold as new, but used: red warning with the numbers');
    await p.selectOption('#cCond', 'used'); ok(/Match/.test(await text(p, '#claimOut')) && !/Mismatch/.test(await text(p, '#claimOut')), 'sold as used: match');
    await p.waitForTimeout(900); ok(p.srv.st.saved && p.srv.st.saved.claims.cCond === 'used', 'choice is saved');
    await p.done();
    const fresh = copy(LAPTOP, d => { d.disks = [Object.assign({}, d.disks[0], {powerOnHours:6})]; d.battery.batteries[0].cycles = '2'; });
    const q = await open({data:fresh}); await q.selectOption('#cCond', 'new');
    ok(/no sign of use: drive on for 6 hours, battery 2 cycles/.test(await text(q, '#claimOut')) && !/Mismatch/.test(await text(q, '#claimOut')), 'really new: match'); await q.done();
    const none = copy(LAPTOP, d => { d.disks.forEach(x => delete x.powerOnHours); d.battery.batteries[0].cycles = '0'; });
    const r = await open({data:none}); await r.selectOption('#cCond', 'new');
    ok(/Cannot be checked/.test(await text(r, '#claimOut')) && !/Condition/.test(await text(r, '#flags')), 'nothing reported: says so, no warning'); await r.done();
  });
  await part('Windows 10', async () => {
    const w10 = cpu => copy(LAPTOP, d => { d.system.os = 'Microsoft Windows 10 Pro'; if (cpu) d.cpu.name = cpu; });
    let p = await open({data:w10()}); ok(/Windows 10:.*supports Windows 11/s.test(await text(p, '#flags')), 'Windows 10, newer processor'); await p.done();
    p = await open({data:w10('Intel(R) Core(TM) i5-6300U CPU @ 2.40GHz')}); ok(/not supported by Windows 11/.test(await text(p, '#flags')), 'Windows 10, processor too old'); await p.done();
  });
  // stress test with a fake clock: 60 s pass in a moment
  const stress = async (temps, extra = {}) => {
    const p = await open(Object.assign({clock:true, temps}, extra), extra.hash || '#en');
    await p.locator('[data-p=pStress]').click(); await p.locator('#pStress [data-s="60"]').click();
    const asked = await text(p, '#stressAsk'); if (extra.look) await extra.look(p);
    await p.locator('#askGo').click(); await p.waitForTimeout(150);
    for (let i = 0; i < 64; i++) { await p.clock.runFor(1000); await p.waitForTimeout(15); }
    await p.waitForTimeout(700);
    return {p, asked, out:await text(p, '#stressOut'), t:(p.srv.st.saved && p.srv.st.saved.tests.stress) || {}};
  };
  await part('stress: normal', async () => {
    const {p, asked, t} = await stress([55, 80, 88, 90], {charging:true, look:async p => {
      ok(await p.evaluate(() => busy === 0), 'stress: nothing runs before "Start"');
      await p.locator('#askNo').click(); ok(await p.locator('#stressAsk').isHidden(), 'stress: Cancel closes the question'); await p.locator('#pStress [data-s="60"]').click(); }});
    ok(/Save all open work/.test(asked) && /Plug in the charger/.test(asked) && /stops by itself/.test(asked), 'stress: asks first');
    ok(t.dur === 60 && !t.hot && t.temp.max === 90, 'stress 90°C: runs to the end'); await p.done();
  });
  await part('stress: too hot', async () => {
    const {p, out, t} = await stress([55, 99, 101, 101, 102], {charging:false, hash:'#bn', look:async p => { ok(/চার্জার লাগানো নেই/.test(await text(p, '#askChg')), 'stress: says the charger is missing'); await shot(p, '#pStress', 'stress-ask'); }});
    ok(t.hot === 102 && t.dur >= 35 && t.dur < 45, `stress stays at 102°C: stopped by itself (${t.dur} s)`);
    ok(await p.evaluate(() => busy === 0) && /নিজে থেমেছে/.test(out), 'stress: load is off, reason shown');
    ok(/থামানো হয়েছে/.test(await text(p, '#summary')) && /টেস্ট নিজে থেমেছে/.test(await text(p, '#flags')), 'stress: shown in the summary and warnings');
    await shot(p, '#pStress', 'stress-hot'); await shot(p, '#summary', 'summary-hot'); await p.done();
  });
  await part('stress: other sensors', async () => {
    let r = await stress([55, 101, 101, 101, 100, 92, 88]); ok(r.t.dur === 60 && !r.t.hot, 'stress: short turbo peak does not stop it'); await r.p.done();
    r = await stress([101]); ok(r.t.dur === 60 && !r.t.hot, 'stress: stuck sensor does not stop it'); await r.p.done();
    r = await stress([60, 106, 107]); ok(r.t.hot === 107 && r.t.dur < 12, `stress: 105°C or more stops at once (${r.t.dur} s)`); await r.p.done();
    r = await stress(null, {data:copy(LAPTOP, d => { d.thermal = []; d.thermalZones = []; })}); ok(r.t.dur === 60 && !r.t.temp && /cannot stop by itself/.test(r.asked), 'stress: no temperature, says it cannot stop by itself'); await r.p.done();
  });
  await part('licence limit', async () => {
    const p = await open({today:'2027-09-11'}); await p.locator('#proBtn').click();
    await p.locator('#proCode').fill('LS7K-9QPM-4XWT'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(/Try again after 30 days/.test(await p.evaluate(() => document.body.innerText)), 'code moved too often: "try again after 30 days"'); await p.done();
  });
  await part('comparison', async () => {
    const st = {tests:{disk:{ok:1, w:[1400, 1400], r:[3100], bad:0}, stress:{drop:4, dur:38, hot:102, ok:.6, temp:{min:55, max:102, n:9}}}};
    const p = await open({laptops:[{id:'SAMPLE1', hw:LAPTOP, state:st}, {id:'OLD', hw:OLD, state:{tests:{stress:{en:'✔ 3 min, speed drop 5% (normal up to 15%)', bn:'', ok:1}}}}]}, '#en', 'compare.html'), t = await text(p, '#content');
    ok(/PCIe Gen 4 x4/.test(t) && /SATA \(PCIe Gen/.test(t) && /480 MB\/s/.test(t), 'comparison: old saved laptops still work');
    ok(/102°C/.test(t) && /Stopped: too hot/.test(t) && /5%/.test(t), 'comparison: heat stop and older stress result'); await p.done();
  });
  await part('phone', async () => {
    const p = await open({}, '#bn', 'report.html', 375);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');
    ok(await p.evaluate(() => [...document.querySelectorAll('.topbar .tb-btn')].filter(b => b.offsetWidth).every(b => b.offsetHeight < 42 && b.getBoundingClientRect().right <= innerWidth)), 'phone: top buttons on one line');
    if (SHOTS) await p.screenshot({path:path.join(SHOTS, 'phone.png'), fullPage:true}); await p.done();
  });
  if (SHOTS) for (const [n, h, th] of [['full-bn', '#bn', 'light'], ['full-en', '#en', 'light'], ['full-dark', '#bn', 'dark']]) {
    const p = await open({}, h); await p.evaluate(t => document.documentElement.setAttribute('data-theme', t), th); await p.screenshot({path:path.join(SHOTS, n + '.png'), fullPage:true}); await p.done(); }
  await browser.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
