/**
 * Catatan antar jemput perahu tamu ke dan dari resort Bakoeria, per pesanan.
 * Jemput: dari titik (Waisai, Sorong, bandara) ke resort, biasanya hari tiba.
 * Antar: dari resort ke titik, biasanya hari pulang. Disimpan di kolom
 * bookings.transport_json, dipakai server dan browser.
 */
export type ArahTransport = "jemput" | "antar";
export interface Transport {
  id: string;
  arah: ArahTransport;
  tanggal: string;
  /** "HH:MM" atau null bila belum tahu. */
  jam: string | null;
  /** Titik jemput atau tujuan antar, misalnya Pelabuhan Waisai. */
  titik: string;
  perahu: string | null;
  orang: number | null;
  catatan: string | null;
  /** Sudah dijalankan. */
  selesai: boolean;
}

export const LABEL_ARAH: Record<ArahTransport, string> = { jemput: "Jemput", antar: "Antar" };
export const TITIK_UMUM = ["Pelabuhan Waisai", "Pelabuhan Sorong", "Bandara Marinda Waisai", "Bandara DEO Sorong"];
export const MAKS_TRANSPORT = 6;

const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const teks = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);
export const jamSah = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);

/** Ambil jam pertama dari teks bebas, misalnya "ferry from 14:00" atau "jam 9.30". */
export function jamDariTeks(s: string | null | undefined): string | null {
  const m = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(s ?? "");
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
}

/** Bersihkan daftar dari luar (badan permintaan atau isi kolom). Baris tidak sah dibuang. */
export function rapikanTransport(v: unknown): Transport[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, MAKS_TRANSPORT).flatMap((x): Transport[] => {
    if (!x || typeof x !== "object") return [];
    const o = x as Record<string, unknown>;
    const arah = o.arah === "antar" ? "antar" : o.arah === "jemput" ? "jemput" : null;
    const titik = teks(o.titik, 80);
    if (!arah || typeof o.tanggal !== "string" || !RE_TGL.test(o.tanggal) || !titik) return [];
    const orang = Math.floor(Number(o.orang));
    return [{
      id: typeof o.id === "string" && /^[A-Za-z0-9_-]{4,24}$/.test(o.id) ? o.id : Math.random().toString(36).slice(2, 10),
      arah, tanggal: o.tanggal, jam: jamSah(o.jam), titik,
      perahu: teks(o.perahu, 80), orang: Number.isFinite(orang) && orang > 0 && orang < 100 ? orang : null,
      catatan: teks(o.catatan, 300), selesai: o.selesai === true,
    }];
  });
}

export const bacaTransportJson = (s: unknown): Transport[] => {
  if (typeof s !== "string" || !s) return [];
  try { return rapikanTransport(JSON.parse(s)); } catch { return []; }
};

/** Satu baris ringkas: "Jemput 14:00 · Pelabuhan Waisai ke resort · Longboat · 2 orang". */
export function ringkasTransport(t: Transport) {
  const arah = t.arah === "jemput" ? `${t.titik} ke resort` : `resort ke ${t.titik}`;
  return [`${LABEL_ARAH[t.arah]}${t.jam ? ` ${t.jam}` : ""}`, arah, t.perahu, t.orang ? `${t.orang} orang` : null].filter(Boolean).join(" · ");
}
