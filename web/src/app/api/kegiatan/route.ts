import { tanggalSah } from "@/lib/booking";
import { JENIS } from "@/lib/kegiatan";
import { bolehReservasi, bolehUbahStruktur } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { bacaKapasitas, bacaReservasi, PenuhError, reservasiDalam, simpanKapasitas, simpanReservasi } from "@/lib/server/kegiatan";
import { badan, gagal, ok, tanpaDb } from "@/lib/server/rute";

export async function GET(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  const t = tanpaDb();
  if (t) return t;
  const u = new URL(req.url).searchParams;
  const dari = u.get("dari"), sampai = u.get("sampai");
  if (!tanggalSah(dari) || !tanggalSah(sampai) || sampai <= dari) return gagal("Rentang tanggal tidak sah.");
  return ok({ reservasi: await reservasiDalam(dari, sampai), kapasitas: await bacaKapasitas() });
}

export async function POST(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehReservasi(a.peran)) return gagal("Peran Anda tidak bisa mencatat reservasi.", 403);
  const t = tanpaDb();
  if (t) return t;
  const r = bacaReservasi(await badan(req));
  if ("galat" in r) return gagal(r.galat);
  try {
    return ok({ reservasi: await simpanReservasi(r.data, a.nama) }, 201);
  } catch (e) {
    if (e instanceof PenuhError) return gagal(e.message, 409);
    throw e;
  }
}

/** Kapasitas per sesi tiap jenis. */
export async function PUT(req: Request) {
  const a = await wajib("kalender");
  if (a instanceof Response) return a;
  if (!bolehUbahStruktur(a.peran)) return gagal("Hanya pemilik dan manajer yang bisa mengubah kapasitas.", 403);
  const o = await badan(req);
  const lama = await bacaKapasitas();
  const baru = { ...lama };
  for (const j of JENIS) {
    const n = Math.floor(Number((o as Record<string, unknown>)[j]));
    if (Number.isFinite(n) && n >= 0 && n <= 200) baru[j] = n;
  }
  await simpanKapasitas(baru);
  return ok({ kapasitas: baru });
}
