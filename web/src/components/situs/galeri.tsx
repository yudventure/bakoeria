"use client";

import PenampilFoto from "./penampil-foto";
import { useId, useRef, useState } from "react";

export interface FotoGaleri { src: string; srcSet?: string; style?: React.CSSProperties; alt: string; kelas: string; bentuk: string; posisi?: string }

/**
 * Galeri mosaik: tiap foto punya ukuran sendiri, dengan sudut membulat kecil.
 * Foto bisa diklik untuk diperbesar; panah kiri/kanan berpindah foto, Esc menutup.
 */
export default function Galeri({ foto, teks, children, mosaik = foto.length, tetap = 0 }: { foto: FotoGaleri[]; teks: { buka: string; tutup: string; sebelum: string; sesudah: string; lebih?: string; kurang?: string }; children?: React.ReactNode; /** Jumlah foto di mosaik; sisanya tampil setelah "Show more". */ mosaik?: number; /** Foto sesudah mosaik yang selalu tampil (sebaris di bawah mosaik). */ tetap?: number }) {
  const [buka, setBuka] = useState<number | null>(null);
  const [semua, setSemua] = useState(false);
  const atas = foto.slice(0, mosaik);
  const bawah = foto.slice(mosaik, mosaik + tetap);
  const sisa = foto.slice(mosaik + tetap);
  const ubinBawah = (x: FotoGaleri, i: number) => (
    <button key={x.src + i} type="button" onClick={() => setBuka(i)} aria-label={`${teks.buka}, ${x.alt}`} className="group relative aspect-[4/3] overflow-hidden rounded-[1.4rem] outline-none ring-emas-tua ring-offset-2 ring-offset-[#F6F4EF] focus-visible:ring-2">
      <img src={x.src} srcSet={x.srcSet} sizes={x.srcSet ? "(min-width: 1024px) 25vw, 50vw" : undefined} style={x.style} alt={x.alt} loading="lazy" className="size-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.07]" />
    </button>
  );
  const awalSisa = useRef<HTMLDivElement>(null);
  const idSisa = useId();

  return (
    <>
      <div className="grid grid-cols-6 gap-3 sm:gap-4 lg:grid-cols-12 lg:grid-rows-[repeat(6,5.4rem)]">
        {atas.map((x, i) => (
          <button
            key={x.src + i}
            type="button"
            onClick={() => setBuka(i)}
            aria-label={`${teks.buka}, ${x.alt}`}
            style={{ "--tunda": i } as React.CSSProperties}
            className={`muncul-foto group relative overflow-hidden outline-none ring-emas-tua ring-offset-2 ring-offset-[#F6F4EF] focus-visible:ring-2 ${x.bentuk} ${x.kelas}`}
          >
            <img src={x.src} srcSet={x.srcSet} sizes={x.srcSet ? "(min-width: 1024px) 45vw, 50vw" : undefined} style={x.style} alt={x.alt} loading="lazy" className={`size-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.07] ${x.posisi ?? ""}`} />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-white/85 text-malam opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" /></svg>
            </span>
          </button>
        ))}
        {children}
      </div>

      {bawah.length > 0 && <div className="muncul mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-4">{bawah.map((x, j) => ubinBawah(x, mosaik + j))}</div>}

      {/* Foto selebihnya: kisi rapi yang terbuka dengan tombol teks "Show more". */}
      {sisa.length > 0 && (
        <>
          <div ref={awalSisa} id={`${idSisa}`} hidden={!semua} className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-4">
            {sisa.map((x, j) => ubinBawah(x, mosaik + tetap + j))}
          </div>
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              data-lebih
              aria-expanded={semua}
              aria-controls={idSisa}
              onClick={() => {
                setSemua(!semua);
                if (semua) awalSisa.current?.previousElementSibling?.scrollIntoView({ block: "end", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
              }}
              className="rounded-md px-1 text-[14px] font-bold tracking-wide text-emas-tua underline-offset-4 outline-none transition hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-emas-tua/40"
            >
              {semua ? teks.kurang ?? "Show less" : teks.lebih ?? "Show more"}
            </button>
          </div>
        </>
      )}

      <PenampilFoto foto={foto} ke={buka} setKe={setBuka} teks={{ tutup: teks.tutup, sebelum: teks.sebelum, sesudah: teks.sesudah }} />
    </>
  );
}
