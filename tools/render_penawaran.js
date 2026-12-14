// Render penawaran HTML (A4 potret) ke PDF.
// Pakai: node tools/render_penawaran.js <html> <pdf>
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const [src,out]=process.argv.slice(2);if(!src||!out){console.error('pakai: node tools/render_penawaran.js <html> <pdf>');process.exit(1)}
const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+path.resolve(src),{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const rusak=await p.evaluate(()=>[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.getAttribute('src')));
if(rusak.length){console.error('gambar gagal dimuat:',rusak);process.exitCode=1}
await p.waitForTimeout(400);fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
await p.pdf({path:out,format:'A4',printBackground:true,preferCSSPageSize:true});await b.close();console.log('ok',out)})()
