"use client";

import { useEffect, useRef, useState } from "react";
import { atribut, type Gambar } from "@/lib/foto";

/**
 * Karosel foto di kartu (misalnya perahu antar-jemput: luar, kabin, kursi).
 * Digeser dengan jari atau tetikus (scroll-snap mendatar, tidak ikut bergulir tegak),
 * dengan tombol panah dan titik penanda bila fotonya lebih dari satu.
 * Teksnya string biasa: komponen server tidak boleh mengirim fungsi ke sini.
 */
export default function KaroselFoto({ foto, alt, sizes, teks }: { foto: Gambar[]; alt: string; sizes: string; teks: { sebelum: string; sesudah: string; /** Label tombol perbesar dan tutup penampil. */ buka?: string; tutup?: string; /** "photo" / "foto" */ foto: string; /** "of" / "dari" */ dari: string } }) {
  const jalur = useRef<HTMLDivElement>(null);
  const [ke, setKe] = useState(0);
  /* Penampil layar penuh: foto diperbesar sampai ukuran terbesar yang tersimpan (ukuran asli unggahan). */
  const [besar, setBesar] = useState<number | null>(null);
  const kotak = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = kotak.current;
    if (!d) return;
    if (besar != null && !d.open) d.showModal();
    if (besar == null && d.open) d.close();
  }, [besar]);
  const asli = (g: Gambar) => {
    const calon = (g.srcSet ?? "").split(",").map((x) => x.trim().split(/\s+/)).filter((x) => x[0]).map(([u, w]) => ({ u, w: parseInt(w) || 0 }));
    return calon.length ? calon.reduce((a, b) => (b.w > a.w ? b : a)).u : g.src;
  };
  const geser = (n: number) => setBesar((i) => (i == null ? i : (i + n + foto.length) % foto.length));
  const label = (i: number) => (foto.length > 1 ? `${alt}, ${teks.foto} ${i + 1} ${teks.dari} ${foto.length}` : alt);
  const pergi = (i: number) => {
    const el = jalur.current;
    if (!el) return;
    const n = (i + foto.length) % foto.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="group/karosel relative size-full">
      <div
        ref={jalur}
        data-karosel-foto
        onScroll={(e) => setKe(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {foto.map((g, i) => (
          <button key={g.src + i} type="button" onClick={() => setBesar(i)} aria-label={`${teks.buka ?? "Enlarge photo"}, ${label(i)}`} className="relative size-full shrink-0 snap-center cursor-zoom-in">
            <img {...atribut(g, sizes)} alt={label(i)} loading="lazy" draggable={false} className="size-full object-cover" />
          </button>
        ))}
      </div>
      {foto.length > 1 && (
        <>
          <button type="button" aria-label={teks.sebelum} onClick={() => pergi(ke - 1)} className="absolute left-2.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-lg text-malam shadow transition hover:bg-white sm:opacity-0 sm:group-hover/karosel:opacity-100 sm:focus-visible:opacity-100">‹</button>
          <button type="button" aria-label={teks.sesudah} onClick={() => pergi(ke + 1)} className="absolute right-2.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-lg text-malam shadow transition hover:bg-white sm:opacity-0 sm:group-hover/karosel:opacity-100 sm:focus-visible:opacity-100">›</button>
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
            {foto.map((_, i) => <span key={i} className={`h-1.5 rounded-full shadow transition-all ${i === ke ? "w-5 bg-white" : "w-1.5 bg-white/60"}`} />)}
          </div>
        </>
      )}
      <dialog
        ref={kotak}
        onClose={() => setBesar(null)}
        onClick={(e) => e.target === e.currentTarget && setBesar(null)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") geser(-1); if (e.key === "ArrowRight") geser(1); }}
        className="m-auto max-h-[96svh] max-w-[96vw] overflow-visible bg-transparent p-0 backdrop:bg-[rgba(10,36,64,.9)] backdrop:backdrop-blur-sm"
      >
        {besar != null && foto[besar] && (
          <figure className="relative">
            <img src={asli(foto[besar])} alt={label(besar)} className="max-h-[86svh] w-auto max-w-[94vw] rounded-[1rem] object-contain shadow-2xl" />
            <figcaption className="mt-3 flex items-center justify-between gap-4 text-sm text-white/85">
              <span>{alt}</span>
              {foto.length > 1 && <span className="angka shrink-0">{besar + 1} / {foto.length}</span>}
            </figcaption>
            <button type="button" onClick={() => setBesar(null)} aria-label={teks.tutup ?? "Close"} className="absolute -right-3 -top-3 grid size-10 place-items-center rounded-full bg-white text-xl text-malam shadow-lg">×</button>
            {foto.length > 1 && <>
              <button type="button" onClick={() => geser(-1)} aria-label={teks.sebelum} className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl text-malam shadow-lg">‹</button>
              <button type="button" onClick={() => geser(1)} aria-label={teks.sesudah} className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl text-malam shadow-lg">›</button>
            </>}
          </figure>
        )}
      </dialog>
    </div>
  );
}
