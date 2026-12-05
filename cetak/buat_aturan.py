"""Menyusun cetak/aturan-resort.html (A4, bahasa Inggris).
Teks tanpa titik dua, titik koma, dan tanda pisah panjang. Butir memakai ikon, bukan nomor."""
from pathlib import Path

IKON = {
    "api": '<path d="M32 6c2 9 12 14 12 26a12 12 0 0 1-24 0c0-6 3-9 5-12 1 4 3 6 5 6-1-7 0-14 2-20z"/><path d="M32 52a5 5 0 0 1-5-5c0-3 2-5 5-8 3 3 5 5 5 8a5 5 0 0 1-5 5z"/>',
    "karang": '<path d="M32 58V34M32 40l-9-9V20M32 36l10-10V14M23 31l-6-4M42 26l6-3M23 20l-3-6M42 14l2-7"/><path d="M14 58h36"/>',
    "sampah": '<path d="M12 18h40M26 18v-6h12v6M17 18l3 38h24l3-38"/><path d="M28 28v20M36 28v20"/>',
    "hutan": '<path d="M32 6 16 30h8L12 46h40L40 30h8z"/><path d="M32 46v12"/>',
    "cottage": '<path d="M8 30 32 12l24 18"/><path d="M14 26v20h36V26"/><path d="M10 46v10M54 46v10M32 46v10"/><path d="M27 46V34h10v12"/>',
    "laut": '<path d="M6 40c5 0 5-4 10-4s5 4 10 4 5-4 10-4 5 4 10 4 5-4 12-4"/><path d="M6 52c5 0 5-4 10-4s5 4 10 4 5-4 10-4 5 4 10 4 5-4 12-4"/><circle cx="32" cy="18" r="8"/>',
    "kampung": '<path d="M10 56V30l12-10 12 10v26"/><path d="M34 56V36l10-8 10 8v20"/><path d="M6 56h52"/><path d="M19 56V44h6v12"/>',
    "tolong": '<path d="M32 8a24 24 0 1 0 0 48 24 24 0 0 0 0-48z"/><path d="M32 20v14"/><circle cx="32" cy="42" r="1.8" fill="currentColor"/>',
}

TEKS = {
    "en": {
        "label": "House rules",
        "judul": "Living gently between forest and reef",
        "intro": "Bakoeria sits inside a forest that is still untouched, beside a protected reef. Most of these rules exist to keep both exactly as they were when you arrived. Thank you for caring for them with us.",
        "api_judul": "Fire and cigarettes",
        "api_isi": "Leaves, grass and our ironwood cottages catch fire quickly, and help is far away.",
        "api": [
            "No smoking inside the cottages. Smoke only at the outdoor spots with an ashtray.",
            "Never drop a cigarette butt on the ground, the sand or in the sea. Put it out fully in the ashtray.",
            "No campfires, fireworks or open flames. Candles and mosquito coils stay on a plate, away from wood and curtains, and are never left burning when you go out.",
        ],
        "kelompok": [
            ("karang", "Protect the coral", [
                "Do not touch, stand on or kick the coral. Watch your fins near the reef.",
                "Use reef-safe sunscreen only.",
                "Leave shells, coral, sand and sea creatures where they are.",
                "Do not chase, touch or feed turtles, manta rays or fish.",
            ]),
            ("sampah", "Keep it clean", [
                "Use the bins provided. Never leave rubbish on the beach, in the forest or in the sea.",
                "Bring back everything you take on trips, especially plastic.",
                "Use refillable bottles where you can.",
            ]),
            ("hutan", "Forest and wildlife", [
                "Stay on the paths. Go deeper into the forest only with our guide.",
                "Do not feed or disturb animals, and do not pick plants.",
                "Keep voices and music low, birds of paradise are shy.",
            ]),
            ("cottage", "Your cottage", [
                "Check-in from 14.00, check-out by 12.00.",
                "Quiet hours from 22.00 to 06.00.",
                "Electricity runs from 18.00 to 06.00. Starlink Wi-Fi stays on 24 hours. Please switch off the air conditioning and lights when you go out.",
                "Fresh water is precious here, so keep showers short.",
                "Meals on the dining terrace at 06.30, 13.00 and 19.00. Tell us about allergies.",
                "No pets, parties or illegal drugs. Please tell us about any damage.",
            ]),
            ("laut", "Safe at sea", [
                "Do not swim or snorkel alone or after dark.",
                "Tell our team before you take a kayak or paddle board out, and wear a life jacket.",
                "No diving or swimming after drinking alcohol.",
                "Sea trips follow the weather. The captain's decision is final.",
            ]),
            ("kampung", "Our neighbours", [
                "Yenbeser is our neighbouring village. Dress modestly when you visit.",
                "Ask before you take photos of people.",
            ]),
        ],
        "tolong_judul": "Need help, day or night?",
        "tolong_isi": "Find any member of our team, or send us a WhatsApp message on <span style=\"white-space:nowrap\">+62 851-8616-6922</span>.",
        "kaki": "Thank you for keeping Bakoeria wild.",
    },
}


def ikon(k, warna="currentColor"):
    return f'<svg class="ik" viewBox="0 0 64 64" fill="none" stroke="{warna}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">{IKON[k]}</svg>'


def halaman(t, bahasa):
    kartu = "".join(
        f'<div class="kartu"><div class="kp">{ikon(k)}<h3>{j}</h3></div><ul>{"".join(f"<li>{b}</li>" for b in isi)}</ul></div>'
        for k, j, isi in t["kelompok"]
    )
    return f'''<section class="halaman" lang="{bahasa}">
  <img class="motif" src="../web/public/brand/bakoeria-ukiran-pasir.svg" alt="">
  <header><img class="logo" src="../brand/logo/bakoeria-logo-horizontal-warna.svg" alt="Bakoeria Dive Resort"><p class="label">{t["label"]}</p></header>
  <h1>{t["judul"]}</h1>
  <p class="intro">{t["intro"]}</p>
  <div class="api">
    <div class="api-kepala">{ikon("api", "#fff")}<div><h2>{t["api_judul"]}</h2><p>{t["api_isi"]}</p></div></div>
    <ul>{"".join(f"<li>{b}</li>" for b in t["api"])}</ul>
  </div>
  <div class="kisi">{kartu}</div>
  <div class="tolong">{ikon("tolong")}<div><b>{t["tolong_judul"]}</b> {t["tolong_isi"]}</div></div>
  <p class="kaki serif">{t["kaki"]}</p>
</section>'''


CSS = """
@page{size:A4;margin:0}
.halaman{width:210mm;height:297mm;background:var(--kerang);padding:12mm 15mm 10mm;display:flex;flex-direction:column}
.motif{width:150mm;right:-38mm;top:-22mm;opacity:.16}
header{display:flex;align-items:center;justify-content:space-between;position:relative}
.logo{height:13mm}
header .label{font-size:7.5pt;color:var(--pasir-tua)}
h1{font-family:Spectral;font-weight:500;font-size:23pt;line-height:1.08;margin-top:7mm;max-width:150mm;position:relative}
.intro{font-size:9.2pt;line-height:1.55;margin-top:3mm;max-width:165mm;color:#2c4660}
.api{margin-top:5mm;border-radius:4mm;background:linear-gradient(135deg,#0F4F7B,#0F6490 45%,#188B9A);color:#fff;padding:4.2mm 5.5mm}
.api-kepala{display:flex;gap:4mm;align-items:center}
.api .ik{width:11mm;height:11mm;flex:none}
.api h2{font-family:Spectral;font-weight:500;font-size:15pt;line-height:1.1}
.api-kepala p{font-size:8.8pt;opacity:.88;margin-top:.8mm}
.api ul{margin-top:3mm;padding-left:15mm;display:grid;gap:1.4mm}
.api li{font-size:8.7pt;line-height:1.45}
.api li::marker{color:#D7EEF0}
.kisi{columns:2;column-gap:4mm;margin-top:4.5mm}
.kartu{break-inside:avoid;margin-bottom:3.5mm;background:#fff;border-radius:3.5mm;padding:3.4mm 4.2mm;box-shadow:0 .3mm 1.5mm rgba(10,36,64,.06)}
.kp{display:flex;align-items:center;gap:2.6mm;color:var(--ombak)}
.kartu .ik{width:7.5mm;height:7.5mm;flex:none}
.kartu h3{font-family:Spectral;font-weight:500;font-size:12.5pt;color:var(--navy)}
.kartu ul{margin-top:1.6mm;padding-left:4mm;display:grid;gap:1.1mm}
.kartu li{font-size:8.2pt;line-height:1.42}
.kartu li::marker{color:var(--pasir)}
.tolong{margin-top:auto;display:flex;gap:3mm;align-items:center;background:var(--busa);border-radius:3.5mm;padding:3.5mm 4.5mm;font-size:9pt;line-height:1.45;color:var(--ombak)}
.tolong .ik{width:8mm;height:8mm;flex:none}
.tolong div{color:var(--navy)}
.kaki{text-align:center;font-style:italic;font-size:11pt;color:var(--pasir-tua);margin-top:3mm}
"""

html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Bakoeria house rules</title>
<link rel="stylesheet" href="gaya.css"><style>{CSS}</style></head><body>
{halaman(TEKS["en"], "en")}
</body></html>'''
Path(__file__).with_name("aturan-resort.html").write_text(html)
print("aturan-resort.html")
