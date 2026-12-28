/**
 * Catatan per tanggal di kalender cottage: hal yang perlu diingat tim pada
 * hari itu (servis genset, belanja ke Waisai, tamu VIP, hari libur), bukan
 * pesanan. Tampil di kotak tanggal, di panel tanggal terpilih, dan di
 * Pengingat di bawah kalender.
 */
export interface CatatanKalender {
  id: string;
  tanggal: string;
  /** Hari terakhir untuk catatan beberapa hari, sama dengan tanggal kalau sehari. */
  sampai: string;
  teks: string;
  penting: boolean;
  oleh: string | null;
  dibuat: string;
}

export const MAKS_CATATAN = 2000;
export const MAKS_TEKS_CATATAN = 300;
const TGL = /^\d{4}-\d{2}-\d{2}$/;

/** Isian dari panel menjadi catatan yang sah, atau pesan galat. */
export function bacaCatatan(o: Record<string, unknown>): { tanggal: string; sampai: string; teks: string; penting: boolean } | { galat: string } {
  const tanggal = typeof o.tanggal === "string" && TGL.test(o.tanggal) ? o.tanggal : "";
  if (!tanggal) return { galat: "Pilih tanggalnya." };
  let sampai = typeof o.sampai === "string" && TGL.test(o.sampai) ? o.sampai : tanggal;
  if (sampai < tanggal) sampai = tanggal;
  const teks = typeof o.teks === "string" ? o.teks.replace(/\s+/g, " ").trim().slice(0, MAKS_TEKS_CATATAN) : "";
  if (!teks) return { galat: "Tulis catatannya." };
  return { tanggal, sampai, teks, penting: o.penting === true };
}

/** Catatan yang berlaku pada tanggal itu. */
export const catatanPada = (daftar: CatatanKalender[], t: string) => daftar.filter((c) => c.tanggal <= t && t <= c.sampai);
