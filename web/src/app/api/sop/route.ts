import { NextResponse } from "next/server";
import { bolehUbahStruktur } from "@/lib/peran";
import { rapikanSop, type Sop } from "@/lib/sop";
import { wajib } from "@/lib/server/akses";
import { bacaJson, ubahJson } from "@/lib/server/gudang";
import { badan, ok } from "@/lib/server/rute";

/** SOP resort. Semua peran membaca, pemilik dan manajer mengubah. */
export async function GET() {
  const a = await wajib("struktur");
  if (a instanceof Response) return a;
  return ok({ sop: rapikanSop(await bacaJson<Sop[] | null>("sop.json", null)) });
}

export async function PUT(req: Request) {
  const a = await wajib("struktur");
  if (a instanceof Response) return a;
  if (!bolehUbahStruktur(a.peran)) return NextResponse.json({ galat: "Hanya pemilik dan manajer yang bisa mengubah SOP." }, { status: 403 });
  const o = await badan(req);
  const baru = rapikanSop(o.sop);
  await ubahJson<Sop[] | null>("sop.json", null, () => baru, 0o644);
  return ok({ sop: baru });
}
