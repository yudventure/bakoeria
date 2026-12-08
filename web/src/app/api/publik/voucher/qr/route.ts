import { databaseReady, kueri } from "@/lib/db";
import { asalSitus, isiQr } from "@/lib/server/kabar-pesanan";
import { tokenSah } from "@/lib/server/midtrans";
import { qrPng } from "@/lib/server/voucher";

/** Gambar QR e-voucher (PNG), cadangan untuk email yang tidak memuat gambar tertanam. */
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!databaseReady()) return new Response("Not found", { status: 404 });
  const kode = (q.get("kode") ?? "").trim().toUpperCase();
  const id = (await kueri<{ id: string }>("SELECT id FROM bookings WHERE code = ?", [kode]))[0]?.id;
  if (!id || !(await tokenSah(id, q.get("t")))) return new Response("Not found", { status: 404 });
  const png = await qrPng(await isiQr(id, kode, await asalSitus()));
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=86400", "X-Robots-Tag": "noindex, nofollow" } });
}
