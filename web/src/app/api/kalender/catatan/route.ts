import { randomBytes } from "node:crypto";
import { bacaCatatan, MAKS_CATATAN, type CatatanKalender } from "@/lib/catatan-kalender";
import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { bacaJson, ubahJson } from "@/lib/server/gudang";
import { badan, gagal, ok } from "@/lib/server/rute";

export const dynamic = "force-dynamic";
const BERKAS = "catatan-kalender.json";

/** Catatan kalender cottage. Semua yang melihat kalender membaca, yang bisa mencatat pesanan menulis. */
export async function GET() {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  const semua = await bacaJson<CatatanKalender[]>(BERKAS, []);
  return ok({ catatan: semua.sort((x, y) => x.tanggal.localeCompare(y.tanggal)) });
}

export async function POST(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa menulis catatan kalender.", 403);
  const r = bacaCatatan(await badan(req));
  if ("galat" in r) return gagal(r.galat);
  const baru: CatatanKalender = { id: randomBytes(8).toString("hex"), ...r, oleh: a.nama, dibuat: new Date().toISOString() };
  let penuh = false;
  await ubahJson<CatatanKalender[]>(BERKAS, [], (lama) => {
    if (lama.length >= MAKS_CATATAN) { penuh = true; return lama; }
    return [...lama, baru];
  });
  if (penuh) return gagal(`Catatan sudah ${MAKS_CATATAN}. Hapus catatan lama dulu.`);
  return ok({ catatan: baru });
}

export async function PATCH(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah catatan kalender.", 403);
  const o = await badan(req);
  const r = bacaCatatan(o);
  if ("galat" in r) return gagal(r.galat);
  let hasil: CatatanKalender | null = null;
  await ubahJson<CatatanKalender[]>(BERKAS, [], (lama) => lama.map((c) => (c.id === o.id ? (hasil = { ...c, ...r }) : c)));
  return hasil ? ok({ catatan: hasil }) : gagal("Catatan tidak ditemukan.", 404);
}

export async function DELETE(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa menghapus catatan kalender.", 403);
  const id = new URL(req.url).searchParams.get("id");
  await ubahJson<CatatanKalender[]>(BERKAS, [], (lama) => lama.filter((c) => c.id !== id));
  return ok({ dihapus: true });
}
