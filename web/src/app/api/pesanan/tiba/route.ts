import { bolehCatat } from "@/lib/peran";
import { kueri } from "@/lib/db";
import { wajib } from "@/lib/server/akses";
import { satuBooking, ubahBooking } from "@/lib/server/buku";
import { badan, gagal, jawabBentrok, ok, sensor, tanpaDb } from "@/lib/server/rute";
import { tokenTibaSah } from "@/lib/server/voucher";

/** Pesanan dari QR e-voucher (kode dan token tiba), hanya untuk staf yang sudah masuk. */
async function dariVoucher(kode: unknown, t: unknown) {
  const k = typeof kode === "string" ? kode.trim().toUpperCase() : "";
  if (!/^[A-Z]{2}-[A-Z0-9]{3,12}$/.test(k)) return null;
  const id = (await kueri<{ id: string }>("SELECT id FROM bookings WHERE code = ?", [k]))[0]?.id;
  if (!id || !(await tokenTibaSah(id, t))) return null;
  return satuBooking(id);
}

export async function GET(req: Request) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  const t = tanpaDb();
  if (t) return t;
  const q = new URL(req.url).searchParams;
  const p = await dariVoucher(q.get("kode"), q.get("t"));
  if (!p) return gagal("E-voucher ini tidak dikenali. Mungkin pesanannya sudah dihapus, atau QR-nya bukan dari Bakoeria.", 404);
  return ok({ pesanan: sensor(p, a.peran) });
}

/** Menandai tamu sudah tiba (Menginap) dari QR e-voucher. */
export async function POST(req: Request) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah pesanan.", 403);
  const t = tanpaDb();
  if (t) return t;
  const o = await badan(req);
  const p = await dariVoucher(o.kode, o.t);
  if (!p) return gagal("E-voucher ini tidak dikenali.", 404);
  if (p.status === "CHECKED_IN") return ok({ pesanan: sensor(p, a.peran), sudah: true });
  if (p.status !== "CONFIRMED") return gagal("Hanya pesanan yang terkonfirmasi yang bisa ditandai tiba.");
  try {
    return ok({ pesanan: sensor(await ubahBooking(p.id, { status: "CHECKED_IN" }, a.nama), a.peran) });
  } catch (e) {
    return jawabBentrok(e);
  }
}
