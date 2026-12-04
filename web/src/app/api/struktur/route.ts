import { NextResponse } from "next/server";
import { bolehUbahStruktur } from "@/lib/peran";
import { rapikanStruktur, type Jabatan } from "@/lib/struktur";
import { wajib } from "@/lib/server/akses";
import { bacaJson, ubahJson } from "@/lib/server/gudang";
import { badan, ok } from "@/lib/server/rute";

/** Struktur organisasi dan job description. Semua peran membaca, pemilik dan manajer mengubah. */
export async function GET() {
  const a = await wajib("struktur");
  if (a instanceof Response) return a;
  return ok({ struktur: rapikanStruktur(await bacaJson<Jabatan[] | null>("struktur.json", null)), bolehUbah: bolehUbahStruktur(a.peran) });
}

export async function PUT(req: Request) {
  const a = await wajib("struktur");
  if (a instanceof Response) return a;
  if (!bolehUbahStruktur(a.peran)) return NextResponse.json({ galat: "Hanya pemilik dan manajer yang bisa mengubah struktur." }, { status: 403 });
  const o = await badan(req);
  const baru = rapikanStruktur(o.struktur);
  await ubahJson<Jabatan[] | null>("struktur.json", null, () => baru, 0o644);
  return ok({ struktur: baru, bolehUbah: true });
}
