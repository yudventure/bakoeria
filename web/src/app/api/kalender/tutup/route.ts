import { malam, tambahHari, tanggalSah } from "@/lib/booking";
import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { aturTutupKamar } from "@/lib/server/buku";
import { badan, gagal, ok, tanpaDb } from "@/lib/server/rute";

/** Malam terbanyak sekali simpan (satu kamar setahun lebih sedikit). */
const MAKS_MALAM = 400;

/**
 * Buka atau tutup kamar per malam, satu tanggal atau banyak sekaligus.
 * Badan: kamar (id kamar), dari dan sampai (malam pertama dan malam terakhir,
 * keduanya ikut), hari (0 Minggu sampai 6 Sabtu, kosong berarti semua hari),
 * aksi tutup atau buka, alasan.
 */
export async function POST(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa membuka atau menutup kamar.", 403);
  const t = tanpaDb();
  if (t) return t;
  const o = await badan(req);
  const kamar = (Array.isArray(o.kamar) ? o.kamar : []).filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 32);
  if (!kamar.length) return gagal("Pilih paling sedikit satu kamar.");
  if (!tanggalSah(o.dari) || !tanggalSah(o.sampai) || o.sampai < o.dari) return gagal("Isi tanggal mulai dan tanggal akhir.");
  if (o.aksi !== "tutup" && o.aksi !== "buka") return gagal("Pilih buka atau tutup.");
  const hari = Array.isArray(o.hari) ? new Set(o.hari.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6)) : new Set<number>();
  const semua = malam(o.dari, tambahHari(o.sampai, 1));
  if (semua.length > MAKS_MALAM) return gagal(`Paling banyak ${MAKS_MALAM} malam sekali simpan.`);
  const dipilih = hari.size ? semua.filter((m) => hari.has(new Date(m + "T00:00:00Z").getUTCDay())) : semua;
  if (!dipilih.length) return gagal("Tidak ada tanggal yang cocok dengan hari yang dipilih.");
  try {
    const hasil = await aturTutupKamar({ roomIds: kamar, malam: dipilih, aksi: o.aksi, alasan: typeof o.alasan === "string" ? o.alasan.slice(0, 300) : null }, a.nama);
    const hitung = (h: string) => hasil.filter((x) => x.hasil === h).length;
    return ok({ hasil, berubah: hitung("ditutup") + hitung("dibuka"), sudah: hitung("sudah"), terisi: hitung("terisi"), ota: hitung("ota") });
  } catch (e) {
    return gagal(e instanceof Error ? e.message : "Gagal menyimpan.", 400);
  }
}
