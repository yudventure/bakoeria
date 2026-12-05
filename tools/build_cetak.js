// Merender bahan cetak di cetak/ menjadi PDF di dist/cetak/ dan pratinjau PNG di research/cetak/.
// Jalankan dari akar repo: python3 cetak/buat_aturan.py && node tools/build_cetak.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const BERKAS = [
  ['gantungan-pintu', 'Bakoeria-Door-Hanger'],
  ['aturan-resort', 'Bakoeria-House-Rules'],
  ['surat-sambutan', 'Bakoeria-Welcome-Letter'],
];
(async () => {
  fs.mkdirSync('dist/cetak', { recursive: true });
  fs.mkdirSync('research/cetak', { recursive: true });
  const b = await chromium.launch();
  for (const [sumber, nama] of BERKAS) {
    const p = await b.newPage({ deviceScaleFactor: 2 });
    await p.goto('file://' + path.resolve('cetak', sumber + '.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.pdf({ path: `dist/cetak/${nama}.pdf`, printBackground: true, preferCSSPageSize: true });
    const hal = await p.$$('.halaman');
    for (let i = 0; i < hal.length; i++) await hal[i].screenshot({ path: `research/cetak/${sumber}-${i + 1}.png` });
    // Periksa isi yang luber dari halaman.
    const luber = await p.$$eval('.halaman', (h) => h.map((x) => x.scrollHeight - x.clientHeight));
    console.log(nama, 'halaman', hal.length, 'luber', luber.join(','));
    await p.close();
  }
  await b.close();
})();
