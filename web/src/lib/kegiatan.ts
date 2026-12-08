/**
 * Reservasi kegiatan dan alat, logika murni yang dipakai server dan browser.
 *
 * Tiap jenis punya kapasitas per sesi: jumlah penyelam atau peserta per trip
 * untuk diving dan snorkeling, jumlah unit untuk kayak, set alat snorkeling,
 * dan paddle board. Reservasi Seharian memakai kapasitas di semua sesi hari itu.
 */
export type JenisKegiatan = "selam" | "kayak" | "snorkel" | "sup";
export type Sesi = "pagi" | "siang" | "sore" | "hari";
export type TipeSelam = "diving" | "snorkeling";

export const JENIS: JenisKegiatan[] = ["selam", "kayak", "snorkel", "sup"];
export const LABEL_JENIS: Record<JenisKegiatan, string> = { selam: "Diving & snorkeling", kayak: "Kayak", snorkel: "Alat snorkeling", sup: "Paddle board" };
export const SATUAN: Record<JenisKegiatan, string> = { selam: "orang", kayak: "kayak", snorkel: "set", sup: "papan" };
export const SESI: Sesi[] = ["pagi", "siang", "sore", "hari"];
export const LABEL_SESI: Record<Sesi, string> = { pagi: "Pagi", siang: "Siang", sore: "Sore", hari: "Seharian" };
export const LABEL_TIPE: Record<TipeSelam, string> = { diving: "Diving", snorkeling: "Snorkeling trip" };
export const KAPASITAS_BAWAAN: Record<JenisKegiatan, number> = { selam: 8, kayak: 2, snorkel: 8, sup: 2 };
export const WARNA_JENIS: Record<JenisKegiatan, string> = { selam: "#0F6490", kayak: "#2F7A4F", snorkel: "#188B9A", sup: "#B5893B" };

export interface Reservasi {
  id: string;
  kind: JenisKegiatan;
  activity: TipeSelam | null;
  date: string;
  session: Sesi;
  qty: number;
  bookingId: string | null;
  guestName: string | null;
  /** Nama tamu dan kamar dari pesanan yang ditautkan, bila ada. */
  bookingName?: string | null;
  roomName?: string | null;
  notes: string | null;
  createdBy: string | null;
}

/** Sesi yang dipakai satu reservasi. */
export const sesiDipakai = (s: Sesi): Sesi[] => (s === "hari" ? ["pagi", "siang", "sore"] : [s]);

/** Pemakaian tertinggi satu jenis pada satu tanggal, per sesi pagi, siang, dan sore. */
export function pemakaian(daftar: Reservasi[], kind: JenisKegiatan, date: string, kecuali?: string) {
  const n: Record<"pagi" | "siang" | "sore", number> = { pagi: 0, siang: 0, sore: 0 };
  for (const r of daftar) {
    if (r.kind !== kind || r.date !== date || r.id === kecuali) continue;
    for (const s of sesiDipakai(r.session)) n[s as "pagi"] += r.qty;
  }
  return { ...n, puncak: Math.max(n.pagi, n.siang, n.sore) };
}

/** Sisa kapasitas untuk reservasi baru pada sesi itu (Seharian: sisa terkecil). */
export function sisa(daftar: Reservasi[], kind: JenisKegiatan, date: string, session: Sesi, kapasitas: number, kecuali?: string) {
  const p = pemakaian(daftar, kind, date, kecuali);
  return Math.min(...sesiDipakai(session).map((s) => kapasitas - p[s as "pagi"]));
}
