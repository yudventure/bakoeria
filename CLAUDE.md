# Aturan kerja repo ini

## "Brand identity" selalu berarti paket lengkap
Saat diminta membuat brand identity, hasil akhirnya wajib mencakup:
1. **File ZIP untuk klien** (`dist/<Nama>-Brand-Identity.zip`) berisi semua aset: logo, warna dan font, website, sosial media, mockup.
2. **Presentasi PDF untuk klien** di dalam ZIP itu (panduan identitas merek).

Bangun ulang dengan `python3 tools/build_pdf.py && node tools/render_pdf.js && python3 tools/build_zip.py`. Rantai lengkap (logo, favicon, sosial media, mockup) ada di bagian akhir `brand/BRAND-GUIDELINES.md`.

## Akurasi logo
Logo klien tidak digambar ulang dengan tangan. Vektorisasi dari file sumber (`tools/trace_mark.py`), cocokkan font secara terukur (`tools/font_match.py`), dan tunjukkan perbandingan dengan aslinya (`tools/banding_logo.py`, hasilnya `research/logo-accuracy.png`).

Logo resmi saat ini adalah v2 (`assets/source/bakoeria-logo-v2.png`: ombak, penyelam, rumah panggung, ukiran). Logo emas v1 sudah tidak dipakai; arsipnya di `research/v1-emas/`.

## Foto karosel dan penampil foto
Setiap foto di galeri atau karosel bisa diklik dan terbuka layar penuh lewat `src/components/situs/penampil-foto.tsx` (ukuran terbesar yang tersimpan). Tombol sebelumnya dan berikutnya diam di bawah layar, bersebelahan dengan penghitung foto, tidak menempel di bingkai foto, dan tombol tutup diam di pojok kanan atas. Galeri atau karosel baru wajib memakai komponen ini, jangan membuat penampil sendiri. Permintaan pemilik, Desember 2026.

## Balasan tamu dan penawaran
Setiap balasan untuk tamu (email, WhatsApp, chat Booking.com) selalu disertai terjemahan bahasa Indonesia lengkap supaya pemilik bisa membacanya.

Cara booking di penawaran dan balasan tamu: selalu arahkan ke dua jalur ini.
1. **bakoeria.com**: harga termurah, pembayaran hanya transfer bank.
2. **thedampier.com**, partner kita: harga sama dengan website, bisa bayar kartu kredit. Halaman Bakoeria: https://thedampier.com/layanan/bakoeria-dive-resort-138

Jangan mengarahkan tamu ke Booking.com untuk membayar dengan kartu. Permintaan pemilik, Desember 2026.
