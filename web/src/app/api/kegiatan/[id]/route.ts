import { bolehReservasi } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { bacaReservasi, hapusReservasi, PenuhError, simpanReservasi } from "@/lib/server/kegiatan";
import { badan, gagal, ok, tanpaDb } from "@/lib/server/rute";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehReservasi(a.peran)) return gagal("Peran Anda tidak bisa mengubah reservasi.", 403);
  const t = tanpaDb();
  if (t) return t;
  const r = bacaReservasi(await badan(req));
  if ("galat" in r) return gagal(r.galat);
  try {
    return ok({ reservasi: await simpanReservasi(r.data, a.nama, (await ctx.params).id) });
  } catch (e) {
    if (e instanceof PenuhError) return gagal(e.message, 409);
    throw e;
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehReservasi(a.peran)) return gagal("Peran Anda tidak bisa menghapus reservasi.", 403);
  const t = tanpaDb();
  if (t) return t;
  await hapusReservasi((await ctx.params).id);
  return ok({ dihapus: true });
}
