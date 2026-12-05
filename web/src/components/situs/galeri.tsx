"use client";

import { useEffect, useRef, useState } from "react";
import PenampilFoto from "./penampil-foto";

export interface FotoGaleri { src: string; srcSet?: string; style?: React.CSSProperties; alt: string; kelas?: string; bentuk?: string; posisi?: string; w?: number; h?: number }

/** Rasio tinggi banding lebar; foto tanpa ukuran dianggap 3:4 mendatar. */
const rasio = (x: FotoGaleri) => (x.w && x.h ? x.h / x.w : 0.75);

/**
 * Susunan Semua foto: lanskap dan potret diselang-seling (dua lanskap, satu potret),
 * lalu tiap foto masuk ke kolom yang paling pendek. Hasilnya acak tapi rapi, tidak
 * kolom kiri lanskap semua dan kanan potret semua.
 */
function susunKolom(foto: FotoGaleri[], kolom: number): { x: FotoGaleri; i: number }[][] {
  const isi = foto.map((x, i) => ({ x, i }));
  const lanskap = isi.filter((v) => rasio(v.x) < 0.95), lain = isi.filter((v) => rasio(v.x) >= 0.95);
  const urut: typeof isi = [];
  while (lanskap.length || lain.length) {
    if (lanskap.length) urut.push(lanskap.shift()!);
    if (lain.length) urut.push(lain.shift()!);
    if (lanskap.length) urut.push(lanskap.shift()!);
  }
  const hasil: typeof isi[] = Array.from({ length: kolom }, () => []);
  const tinggi = Array(kolom).fill(0);
  const tegak = (v: { x: FotoGaleri }) => rasio(v.x) >= 0.95;
  for (const v of urut) {
    /* Kolom yang tingginya hampir sama dengan yang terpendek; pilih yang foto terakhirnya beda orientasi supaya selang-seling di tiap kolom. */
    const min = Math.min(...tinggi);
    const calon = tinggi.map((t, k) => k).filter((k) => tinggi[k] <= min + 0.7);
    const beda = calon.filter((k) => { const akhir = hasil[k].at(-1); return !akhir || tegak(akhir) !== tegak(v); });
    const pilih = (beda.length ? beda : calon).reduce((a, b) => (tinggi[b] < tinggi[a] ? b : a));
    hasil[pilih].push(v);
    tinggi[pilih] += rasio(v.x) + 0.04;
  }
  return hasil;
}

type TeksGaleri = { buka: string; tutup: string; sebelum: string; sesudah: string; semuaFoto?: string; lihatSemua?: string; satuanFoto?: string; lebih?: string; kurang?: string };

/**
 * Galeri bergaya halaman properti Booking.com.
 * - Di atas: satu foto besar, dua foto bertumpuk di sampingnya, dan (bila ada) kartu
 *   samping dari `children`, misalnya kartu harga.
 * - Di bawahnya: deretan foto kecil; yang terakhir menulis "+N foto" bila masih ada sisa.
 * - "Lihat semua foto" membuka halaman semua foto bersusun (masonry) dengan rasio asli.
 * Setiap foto membuka penampil layar penuh (penampil-foto.tsx).
 */
export default function Galeri({ foto, teks, children }: { foto: FotoGaleri[]; teks: TeksGaleri; children?: React.ReactNode; /** Tidak dipakai lagi, untuk pemanggil lama. */ mosaik?: number; tetap?: number }) {
  const [buka, setBuka] = useState<number | null>(null);
  const [semua, setSemua] = useState(false);
  const [kolom, setKolom] = useState(4);
  useEffect(() => {
    const ukur = () => setKolom(window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 3 : 2);
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);
  const kotak = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = kotak.current;
    if (!d) return;
    if (semua && !d.open) d.showModal();
    if (!semua && d.open) d.close();
  }, [semua]);
  if (!foto.length) return null;

  const t = { semuaFoto: teks.semuaFoto ?? "All photos", lihatSemua: teks.lihatSemua ?? "Show all photos", satuan: teks.satuanFoto ?? "photos" };
  const kecil = foto.slice(3, 8);
  const sisa = foto.length - 8;
  const ubin = (x: FotoGaleri, i: number, kelas: string, sizes: string, lebih?: number) => (
    <button key={x.src + i} type="button" onClick={() => (lebih ? setSemua(true) : setBuka(i))} aria-label={lebih ? `${t.lihatSemua}, ${foto.length} ${t.satuan}` : `${teks.buka}, ${x.alt}`}
      className={`group relative min-h-0 overflow-hidden rounded-xl bg-busa outline-none ring-emas-tua ring-offset-2 ring-offset-[#F6F4EF] focus-visible:ring-2 ${kelas}`}>
      <img src={x.src} srcSet={x.srcSet} sizes={x.srcSet ? sizes : undefined} style={x.style} alt={x.alt} loading="lazy" className={`size-full object-cover transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04] group-hover:brightness-95 ${x.posisi ?? ""}`} />
      {lebih ? <span className="absolute inset-0 grid place-items-center bg-malam/55 text-lg font-bold text-white">+{lebih} {lebih === 1 && t.satuan === "photos" ? "photo" : t.satuan}</span> : null}
    </button>
  );

  return (
    <>
      <div className={`grid gap-2 ${children ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,1.15fr)]" : ""}`}>
        <div className="grid min-w-0 gap-2">
          {/* Foto besar dan dua foto di sampingnya */}
          <div className="relative grid gap-2 sm:h-[clamp(300px,38vw,460px)] sm:grid-cols-3 sm:grid-rows-2">
            {ubin(foto[0], 0, "aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto", "(min-width: 1024px) 50vw, 100vw")}
            {foto[1] && ubin(foto[1], 1, "hidden sm:block", "(min-width: 1024px) 25vw, 33vw")}
            {foto[2] && ubin(foto[2], 2, "hidden sm:block", "(min-width: 1024px) 25vw, 33vw")}
            {foto.length > 1 && (
              <button type="button" onClick={() => setSemua(true)} className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-[13px] font-bold text-malam shadow-lg transition hover:bg-white">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                {t.lihatSemua} ({foto.length})
              </button>
            )}
          </div>
          {/* Deretan foto kecil. Ponsel: foto 2 sampai 5. Layar lebar: foto 4 sampai 8. Yang terakhir menulis sisa fotonya. */}
          {foto.length > 1 && (
            <div className="grid grid-cols-4 gap-2 sm:hidden">
              {foto.slice(1, 5).map((x, j) => ubin(x, j + 1, "aspect-[4/3]", "25vw", j === 3 && foto.length > 5 ? foto.length - 5 : undefined))}
            </div>
          )}
          {kecil.length > 0 && (
            <div className="hidden gap-2 sm:grid" style={{ gridTemplateColumns: `repeat(${Math.max(kecil.length, 4)}, minmax(0, 1fr))` }}>
              {kecil.map((x, j) => ubin(x, j + 3, "aspect-[4/3]", "(min-width: 1024px) 15vw, 20vw", j === kecil.length - 1 && sisa > 0 ? sisa : undefined))}
            </div>
          )}
        </div>
        {children && <div className="grid min-w-0">{children}</div>}
      </div>

      {/* Semua foto, bersusun dengan rasio asli seperti Booking.com */}
      <dialog ref={kotak} onClose={() => setSemua(false)} className="m-0 h-full max-h-none w-full max-w-none bg-[#F6F4EF] p-0 backdrop:bg-malam/60">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-white/95 px-[max(16px,4vw)] py-3 shadow-[0_6px_20px_rgba(10,36,64,.08)] backdrop-blur">
          <p className="font-display text-[22px]">{t.semuaFoto} <span className="text-base text-malam/50">({foto.length})</span></p>
          <button type="button" onClick={() => setSemua(false)} className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-malam hover:bg-busa">
            {teks.tutup}
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="grid items-start gap-3 px-[max(16px,4vw)] py-6" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0, 1fr))` }}>
          {semua && susunKolom(foto, kolom).map((isi, k) => (
            <div key={k} className="grid gap-3">
              {isi.map(({ x, i }) => (
                <button key={x.src + i} type="button" onClick={() => setBuka(i)} aria-label={`${teks.buka}, ${x.alt}`} className="group block w-full overflow-hidden rounded-xl bg-busa" style={{ aspectRatio: x.w && x.h ? `${x.w} / ${x.h}` : undefined }}>
                  <img src={x.src} srcSet={x.srcSet} sizes={x.srcSet ? "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" : undefined} alt={x.alt} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                </button>
              ))}
            </div>
          ))}
        </div>
      </dialog>

      <PenampilFoto foto={foto} ke={buka} setKe={setBuka} teks={{ tutup: teks.tutup, sebelum: teks.sebelum, sesudah: teks.sesudah }} />
    </>
  );
}
