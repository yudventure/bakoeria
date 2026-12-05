"use client";

import { useEffect, useRef } from "react";

export interface FotoPenampil { src: string; srcSet?: string; alt: string }

/**
 * Penampil foto layar penuh, dipakai semua galeri dan karosel di situs.
 * Tombol sebelumnya dan berikutnya diam di bawah layar, bersebelahan dengan
 * penghitung foto, tidak menempel di bingkai foto, jadi posisinya tidak
 * berpindah saat ukuran foto berganti. Tombol tutup diam di pojok kanan atas.
 * Panah kiri dan kanan di papan ketik ikut menggeser, Esc menutup.
 */
export default function PenampilFoto({ foto, ke, setKe, teks }: { foto: FotoPenampil[]; ke: number | null; setKe: (i: number | null) => void; teks: { tutup: string; sebelum: string; sesudah: string } }) {
  const kotak = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = kotak.current;
    if (!d) return;
    if (ke != null && !d.open) d.showModal();
    if (ke == null && d.open) d.close();
  }, [ke]);
  const geser = (n: number) => ke != null && setKe((ke + n + foto.length) % foto.length);
  const f = ke != null ? foto[ke] : null;
  const tombol = "grid size-12 place-items-center rounded-full bg-white text-2xl text-malam shadow-lg transition hover:scale-105 active:scale-95";

  return (
    <dialog
      ref={kotak}
      onClose={() => setKe(null)}
      onClick={(e) => e.target === e.currentTarget && setKe(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") geser(-1);
        if (e.key === "ArrowRight") geser(1);
      }}
      className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-[rgba(10,36,64,.9)] backdrop:backdrop-blur-sm"
    >
      {f && (
        <div className="grid h-full place-items-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+108px)] pt-[calc(env(safe-area-inset-top,0px)+64px)]" onClick={(e) => e.target === e.currentTarget && setKe(null)}>
          <figure className="grid max-h-full min-h-0 justify-items-center gap-3">
            <img src={f.src} srcSet={f.srcSet} sizes={f.srcSet ? "96vw" : undefined} alt={f.alt} className="max-h-[calc(100svh-210px)] w-auto max-w-[min(96vw,80rem)] rounded-[1.2rem] object-contain shadow-2xl" />
            <figcaption className="max-w-[90vw] text-center text-sm text-white/85">{f.alt}</figcaption>
          </figure>
        </div>
      )}
      <button type="button" onClick={() => setKe(null)} aria-label={teks.tutup} className={`fixed right-[max(16px,env(safe-area-inset-right,0px))] top-[calc(env(safe-area-inset-top,0px)+16px)] ${tombol}`}><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      {foto.length > 1 && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] flex items-center justify-center gap-4">
          <button type="button" onClick={() => geser(-1)} aria-label={teks.sebelum} className={tombol}><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
          <span className="angka min-w-[4.5rem] text-center text-sm font-bold text-white">{ke != null ? ke + 1 : 0} / {foto.length}</span>
          <button type="button" onClick={() => geser(1)} aria-label={teks.sesudah} className={tombol}><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        </div>
      )}
    </dialog>
  );
}
