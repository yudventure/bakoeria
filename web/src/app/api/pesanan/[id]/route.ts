import { adalahTutup } from "@/lib/booking";
import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { hapusBooking, riwayat, satuBooking, ubahBooking } from "@/lib/server/buku";
import { asalSitus, kirimEmailTerkonfirmasi, tautanPesanan, tautanVoucher } from "@/lib/server/kabar-pesanan";
import { buktiPesanan, hapusBuktiPesanan } from "@/lib/server/bukti-bayar";
import { lihatRupiah } from "@/lib/peran";
import { bacaKiriman } from "@/lib/server/voucher";
import { konfigMidtrans } from "@/lib/server/midtrans";
import { bacaBooking, badan, gagal, jawabBentrok, ok, sensor, tanpaDb } from "@/lib/server/rute";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  const p = await satuBooking(id);
  if (!p) return gagal("Pesanan tidak ditemukan.", 404);
  const asal = await asalSitus();
  const voucher = { kiriman: await bacaKiriman(id), tautan: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"].includes(p.status) ? (await tautanVoucher(id, p.code, asal)).voucher : "", invoice: lihatRupiah(a.peran) ? (await tautanPesanan(id, p.code, asal, true)).invoice : "" };
  return ok({ pesanan: sensor(p, a.peran), riwayat: await riwayat(id), bukti: lihatRupiah(a.peran) ? await buktiPesanan(id) : {}, voucher });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah pesanan.", 403);
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  const r = bacaBooking(await badan(req), true);
  if ("galat" in r) return gagal(r.galat);
  /* Tutup kamar tidak pernah dibatalkan: membukanya berarti menghapusnya dari kalender. */
  if (r.data.status === "CANCELLED") {
    const lama = await satuBooking(id);
    if (lama && adalahTutup(lama)) {
      if (lama.source === "ICAL") return gagal("Tanggal ini ditutup dari kalender OTA. Buka lagi di OTA itu, nanti terhapus sendiri saat sinkron.");
      await hapusBooking(id, a.nama);
      return ok({ dihapus: true });
    }
  }
  try {
    const sebelum = r.data.status === "CONFIRMED" ? await satuBooking(id) : null;
    const baru = await ubahBooking(id, r.data, a.nama);
    /* Pesanan dari website yang dikonfirmasi admin: tamu otomatis menerima email konfirmasi. */
    if (sebelum && sebelum.status === "TENTATIVE" && baru.status === "CONFIRMED" && baru.source === "WEBSITE" && baru.guest?.email) {
      await kirimEmailTerkonfirmasi(id, Boolean(await konfigMidtrans())).catch((e) => console.error("[pesanan] email konfirmasi gagal", e));
    }
    return ok({ pesanan: sensor(baru, a.peran) });
  } catch (e) {
    return jawabBentrok(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  const lama = await satuBooking(id);
  /* Membuka tutup kamar manual boleh untuk semua yang bisa mencatat; menghapus pesanan tamu hanya pemilik dan manajer. */
  const tutupManual = lama && adalahTutup(lama) && lama.source !== "ICAL";
  if (!(tutupManual ? bolehCatat(a.peran) : ["developer", "pemilik", "manajer"].includes(a.peran))) return gagal("Hanya pemilik dan manajer yang bisa menghapus pesanan. Gunakan status Batal.", 403);
  await hapusBooking(id, a.nama);
  await hapusBuktiPesanan(id).catch(() => undefined);
  return ok({ dihapus: true });
}
