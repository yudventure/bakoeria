import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { satuBooking } from "@/lib/server/buku";
import { kirimReceiptVoucher } from "@/lib/server/kabar-pesanan";
import { gagal, ok, tanpaDb } from "@/lib/server/rute";
import { bacaKiriman } from "@/lib/server/voucher";

type Ctx = { params: Promise<{ id: string }> };

/** Kirim (ulang) receipt dan e-voucher check-in ke email tamu. */
export async function POST(_req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengirim email ke tamu.", 403);
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  const p = await satuBooking(id);
  if (!p) return gagal("Pesanan tidak ditemukan.", 404);
  if (!["CONFIRMED", "CHECKED_IN"].includes(p.status)) return gagal("E-voucher hanya untuk pesanan yang sudah terkonfirmasi.");
  if (!p.guest?.email) return gagal("Pesanan ini tidak punya email tamu. Isi lewat Ubah dulu.");
  const r = await kirimReceiptVoucher(id, a.nama);
  if (!r.ok) return gagal(`Email ke ${r.ke} gagal terkirim. Periksa pengaturan email di Pengaturan, lalu coba lagi.`, 502, { kiriman: await bacaKiriman(id) });
  return ok({ ...r, kiriman: await bacaKiriman(id) });
}
