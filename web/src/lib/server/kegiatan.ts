import "server-only";
import { idBaru, jalankan, kueri, transaksi } from "@/lib/db";
import { tanggalSah } from "@/lib/booking";
import { JENIS, KAPASITAS_BAWAAN, LABEL_JENIS, LABEL_SESI, SATUAN, SESI, sisa, type JenisKegiatan, type Reservasi, type Sesi, type TipeSelam } from "@/lib/kegiatan";
import { bacaJson, ubahJson } from "./gudang";

const BERKAS = "kapasitas-kegiatan.json";
export async function bacaKapasitas(): Promise<Record<JenisKegiatan, number>> {
  const k = await bacaJson<Partial<Record<JenisKegiatan, number>>>(BERKAS, {});
  return Object.fromEntries(JENIS.map((j) => [j, Number.isFinite(k[j]) && (k[j] as number) >= 0 ? (k[j] as number) : KAPASITAS_BAWAAN[j]])) as Record<JenisKegiatan, number>;
}
export const simpanKapasitas = (k: Record<JenisKegiatan, number>) => ubahJson<Record<JenisKegiatan, number>>(BERKAS, KAPASITAS_BAWAAN, () => k, 0o644);

const PILIH = `SELECT a.*, g.name AS g_name, r.name AS r_name FROM activity_reservations a
  LEFT JOIN bookings b ON b.id = a.booking_id LEFT JOIN guests g ON g.id = b.guest_id LEFT JOIN rooms r ON r.id = b.room_id`;
const bentuk = (rows: Record<string, unknown>[]): Reservasi[] =>
  rows.map((a) => ({
    id: String(a.id),
    kind: a.kind as JenisKegiatan,
    activity: (a.activity as TipeSelam) ?? null,
    date: String(a.date instanceof Date ? a.date.toISOString() : a.date).slice(0, 10),
    session: a.session as Sesi,
    qty: Number(a.qty),
    bookingId: (a.booking_id as string) ?? null,
    guestName: (a.guest_name as string) ?? null,
    bookingName: (a.g_name as string) ?? null,
    roomName: (a.r_name as string) ?? null,
    notes: (a.notes as string) ?? null,
    createdBy: (a.created_by as string) ?? null,
  }));

export async function reservasiDalam(dari: string, sampai: string) {
  return bentuk(await kueri(`${PILIH} WHERE a.date >= ? AND a.date < ? ORDER BY a.date, FIELD(a.session, 'hari', 'pagi', 'siang', 'sore'), a.created_at`, [dari, sampai]));
}

export interface DataReservasi { kind: JenisKegiatan; activity: TipeSelam | null; date: string; session: Sesi; qty: number; bookingId: string | null; guestName: string | null; notes: string | null }

export class PenuhError extends Error {}

/** Simpan baru atau ubah, dengan pemeriksaan kapasitas di dalam transaksi yang mengunci reservasi hari itu. */
export async function simpanReservasi(d: DataReservasi, aktor: string | null, id?: string): Promise<Reservasi> {
  const kap = (await bacaKapasitas())[d.kind];
  return transaksi(async (k) => {
    const lain = bentuk(await kueri(`${PILIH} WHERE a.kind = ? AND a.date = ? FOR UPDATE`, [d.kind, d.date], k));
    const ada = sisa(lain, d.kind, d.date, d.session, kap, id);
    if (d.qty > ada) {
      throw new PenuhError(ada <= 0
        ? `${LABEL_JENIS[d.kind]} sudah penuh pada sesi ${LABEL_SESI[d.session].toLowerCase()} itu (kapasitas ${kap} ${SATUAN[d.kind]}).`
        : `Tinggal ${ada} ${SATUAN[d.kind]} untuk ${LABEL_JENIS[d.kind].toLowerCase()} pada sesi ${LABEL_SESI[d.session].toLowerCase()} itu.`);
    }
    const nilai = [d.kind, d.kind === "selam" ? d.activity ?? "diving" : null, d.date, d.session, d.qty, d.bookingId, d.guestName?.trim() || null, d.notes?.trim() || null];
    const baru = id ?? idBaru();
    if (id) await jalankan("UPDATE activity_reservations SET kind = ?, activity = ?, date = ?, session = ?, qty = ?, booking_id = ?, guest_name = ?, notes = ? WHERE id = ?", [...nilai, id], k);
    else await jalankan("INSERT INTO activity_reservations (kind, activity, date, session, qty, booking_id, guest_name, notes, created_by, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [...nilai, aktor, baru], k);
    return bentuk(await kueri(`${PILIH} WHERE a.id = ?`, [baru], k))[0];
  });
}

export const hapusReservasi = (id: string) => jalankan("DELETE FROM activity_reservations WHERE id = ?", [id]);

/** Membaca badan reservasi. Dipakai POST dan PATCH /api/kegiatan. */
export function bacaReservasi(o: Record<string, unknown>): { data: DataReservasi } | { galat: string } {
  if (!JENIS.includes(o.kind as JenisKegiatan)) return { galat: "Pilih jenis kegiatan atau alat." };
  if (!tanggalSah(o.date)) return { galat: "Isi tanggal." };
  if (!SESI.includes(o.session as Sesi)) return { galat: "Pilih sesi." };
  const qty = Math.floor(Number(o.qty));
  if (!Number.isFinite(qty) || qty < 1 || qty > 99) return { galat: "Isi jumlah, paling sedikit 1." };
  const bookingId = typeof o.bookingId === "string" && o.bookingId ? o.bookingId.slice(0, 32) : null;
  const guestName = typeof o.guestName === "string" ? o.guestName.slice(0, 120) : null;
  if (!bookingId && !guestName?.trim()) return { galat: "Pilih tamu yang menginap atau tulis nama tamu." };
  return { data: { kind: o.kind as JenisKegiatan, activity: o.activity === "snorkeling" ? "snorkeling" : ("diving" as TipeSelam), date: o.date as string, session: o.session as Sesi, qty, bookingId, guestName, notes: typeof o.notes === "string" ? o.notes.slice(0, 400) : null } };
}

