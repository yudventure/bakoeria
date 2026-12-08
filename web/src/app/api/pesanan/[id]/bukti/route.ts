import { lihatRupiah } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { bacaBukti } from "@/lib/server/bukti-bayar";
import { gagal } from "@/lib/server/rute";

type Ctx = { params: Promise<{ id: string }> };

/** Membuka bukti transfer satu pembayaran. Hanya untuk peran yang boleh melihat rupiah. */
export async function GET(req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!lihatRupiah(a.peran)) return gagal("Peran Anda tidak bisa melihat bukti pembayaran.", 403);
  const { id } = await ctx.params;
  const b = await bacaBukti(new URL(req.url).searchParams.get("pid") ?? "", id);
  if (!b) return gagal("Bukti tidak ditemukan.", 404);
  const nama = encodeURIComponent(b.nama);
  return new Response(new Uint8Array(b.isi), {
    headers: { "Content-Type": b.tipe, "Content-Disposition": `inline; filename*=UTF-8''${nama}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" },
  });
}
