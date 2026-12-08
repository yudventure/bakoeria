import { hariIniWit } from "@/lib/booking";
import { kueri } from "@/lib/db";
import { wajib } from "@/lib/server/akses";
import { hapusBanyakBooking } from "@/lib/server/buku";
import { hapusBuktiPesanan } from "@/lib/server/bukti-bayar";
import { badan, gagal, ok, tanpaDb } from "@/lib/server/rute";

const MAKS = 200;

/**
 * Hapus banyak pesanan sekaligus, untuk pesanan uji coba dan hasil sinkron
 * kalender yang keliru. Pesanan iCal yang masih berjalan dilewati, karena
 * sinkron berikutnya akan membuatnya lagi selama masih ada di kalender OTA.
 */
export async function POST(req: Request) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!["developer", "pemilik", "manajer"].includes(a.peran)) return gagal("Hanya pemilik dan manajer yang bisa menghapus pesanan.", 403);
  const t = tanpaDb();
  if (t) return t;
  const o = await badan(req);
  const ids = [...new Set((Array.isArray(o.ids) ? o.ids : []).filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 32))];
  if (!ids.length) return gagal("Pilih pesanan yang akan dihapus.");
  if (ids.length > MAKS) return gagal(`Paling banyak ${MAKS} pesanan sekali hapus.`);
  const baris = await kueri<{ id: string; code: string; source: string; status: string; check_out: string }>(
    "SELECT id, code, source, status, check_out FROM bookings WHERE id IN (?)",
    [ids],
  );
  const hariIni = hariIniWit();
  const dilewati: string[] = [];
  const hapus: string[] = [];
  for (const b of baris) {
    const masihJalan = b.source === "ICAL" && b.status !== "CANCELLED" && String(b.check_out).slice(0, 10) >= hariIni;
    if (masihJalan) dilewati.push(b.code);
    else hapus.push(b.id);
  }
  const jumlah = await hapusBanyakBooking(hapus, a.nama);
  for (const id of hapus) await hapusBuktiPesanan(id).catch(() => undefined);
  return ok({ dihapus: jumlah, dilewati });
}
