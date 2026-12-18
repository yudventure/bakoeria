import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { satuBooking, simpanTransport } from "@/lib/server/buku";
import { badan, gagal, ok, sensor, tanpaDb } from "@/lib/server/rute";
import { rapikanTransport } from "@/lib/transport";

type Ctx = { params: Promise<{ id: string }> };

/** Ganti seluruh daftar antar jemput satu pesanan. */
export async function PUT(req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah antar jemput.", 403);
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  if (!(await satuBooking(id))) return gagal("Pesanan tidak ditemukan.", 404);
  const o = await badan(req);
  const p = await simpanTransport(id, rapikanTransport(o.transport), a.nama);
  return ok({ pesanan: p ? sensor(p, a.peran) : null });
}
