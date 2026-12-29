/**
 * Satu rombongan bisa memakai beberapa kamar, dan tiap kamar tersimpan sebagai
 * pesanan sendiri. Daftar tamu di bawah kalender menyatukannya: nama tamu,
 * tanggal datang, tanggal pulang, dan sumber yang sama berarti satu pesanan.
 * Pesanan tanpa nama tidak pernah digabung, karena belum tentu orang yang sama.
 */
export interface AnggotaRombongan { id: string; roomName: string; checkIn: string; checkOut: string; channel: string; pax: number | null; totalAmount: number | null; notes: string | null; guest: { name: string } | null }

export interface Rombongan<T> { kunci: string; nama: string | null; checkIn: string; checkOut: string; channel: string; kamar: T[]; tamu: number; /** Ada kamar yang jumlah tamunya belum diisi. */ tamuKurang: boolean; total: number }

const rapi = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

export function kelompokRombongan<T extends AnggotaRombongan>(daftar: T[]): Rombongan<T>[] {
  const peta = new Map<string, T[]>();
  for (const p of daftar) {
    const nama = p.guest?.name?.trim();
    const k = nama ? [p.checkIn, p.checkOut, p.channel, rapi(nama)].join("|") : p.id;
    peta.set(k, [...(peta.get(k) ?? []), p]);
  }
  return [...peta.values()]
    .map((kamar) => {
      const urut = [...kamar].sort((a, b) => a.roomName.localeCompare(b.roomName, undefined, { numeric: true }));
      const p = urut[0];
      return {
        kunci: p.id, nama: p.guest?.name?.trim() || null, checkIn: p.checkIn, checkOut: p.checkOut, channel: p.channel, kamar: urut,
        tamu: urut.reduce((n, x) => n + (x.pax ?? 0), 0), tamuKurang: urut.some((x) => !x.pax), total: urut.reduce((n, x) => n + (x.totalAmount ?? 0), 0),
      };
    })
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.kamar[0].roomName.localeCompare(b.kamar[0].roomName, undefined, { numeric: true }));
}

/** Baris yang ditulis sinkron iCal ("Dari iCal Booking.com: CLOSED…"), bukan catatan tim. */
const OTOMATIS = /^Dari iCal\b/i;
const baris = (s: string | null | undefined) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
export const catatanTim = (s: string | null | undefined) => baris(s).filter((x) => !OTOMATIS.test(x)).join("\n");
/** Catatan tim yang diubah, dengan baris otomatisnya tetap di atas. */
export const simpanCatatanTim = (lama: string | null | undefined, baru: string) => [...baris(lama).filter((x) => OTOMATIS.test(x)), ...baris(baru)].join("\n").slice(0, 2000);
