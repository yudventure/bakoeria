import { tanggalSah, type PaymentKind, type PaymentMethod } from "@/lib/booking";
import { bolehCatat, lihatRupiah } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { hapusBukti, MAKS_BUKTI, simpanBukti } from "@/lib/server/bukti-bayar";
import { BentrokError, hapusBayar, satuBooking, tambahBayar, ubahBooking } from "@/lib/server/buku";
import { kirimReceiptVoucher } from "@/lib/server/kabar-pesanan";
import { badan, gagal, ok, tanpaDb } from "@/lib/server/rute";

type Ctx = { params: Promise<{ id: string }> };
const KIND: PaymentKind[] = ["DEPOSIT", "BALANCE", "EXTRA", "REFUND"];
const METHOD: PaymentMethod[] = ["TRANSFER", "CASH", "EWALLET", "CARD", "OTA_PREPAID", "MIDTRANS"];

/**
 * Mencatat pembayaran. Badan JSON, atau multipart bila ada bukti transfer
 * (`berkas`). `konfirmasi` mengubah pesanan Tahanan atau Bentrok menjadi
 * Terkonfirmasi, dan `kirimEmail` mengirim receipt dan e-voucher check-in ke tamu.
 */
export async function POST(req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran) || !lihatRupiah(a.peran)) return gagal("Peran Anda tidak bisa mencatat pembayaran.", 403);
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;

  let o: Record<string, unknown> = {};
  let berkas: File | null = null;
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return gagal("Unggahan terputus. Coba lagi.");
    }
    o = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
    const f = form.get("berkas");
    if (f && typeof f !== "string" && f.size > 0) berkas = f;
  } else o = await badan(req);
  const ya = (v: unknown) => v === true || v === "1" || v === "true";

  const amount = Number(o.amount);
  if (!Number.isFinite(amount) || amount <= 0) return gagal("Isi jumlah pembayaran.");
  if (!KIND.includes(o.kind as PaymentKind)) return gagal("Pilih jenis pembayaran.");
  if (!METHOD.includes(o.method as PaymentMethod)) return gagal("Pilih cara bayar.");
  if (!tanggalSah(o.paidAt)) return gagal("Isi tanggal bayar.");
  if (berkas && berkas.size > MAKS_BUKTI) return gagal("Bukti transfer lebih dari 8 MB.");
  const isiBukti = berkas ? Buffer.from(await berkas.arrayBuffer()) : null;

  const sebelum = await satuBooking(id);
  if (!sebelum) return gagal("Pesanan tidak ditemukan.", 404);
  let p = await tambahBayar(id, { amount, kind: o.kind as PaymentKind, method: o.method as PaymentMethod, paidAt: o.paidAt as string, reference: typeof o.reference === "string" ? o.reference : null }, a.nama);
  const pid = p?.payments.find((x) => !sebelum.payments.some((y) => y.id === x.id))?.id;

  let galatBukti = "";
  if (isiBukti && pid) {
    try {
      await simpanBukti(pid, id, berkas!.name, isiBukti);
    } catch (e) {
      galatBukti = e instanceof Error ? e.message : "Bukti transfer gagal disimpan.";
    }
  }

  let galatKonfirmasi = "";
  if (ya(o.konfirmasi) && p && ["TENTATIVE", "CONFLICT"].includes(p.status)) {
    try {
      p = await ubahBooking(id, { status: "CONFIRMED" }, a.nama);
    } catch (e) {
      galatKonfirmasi = e instanceof BentrokError ? "Pembayaran tersimpan, tetapi pesanan belum bisa dikonfirmasi karena kamarnya bentrok." : "Pembayaran tersimpan, tetapi pesanan belum bisa dikonfirmasi.";
    }
  }

  let email: { ok: boolean; ke: string } | null = null;
  if (ya(o.kirimEmail) && p && ["CONFIRMED", "CHECKED_IN"].includes(p.status)) {
    email = await kirimReceiptVoucher(id, a.nama).catch((e) => {
      console.error("[bayar] receipt dan e-voucher gagal", e);
      return { ok: false, ke: p?.guest?.email ?? "" };
    });
  }
  return ok({ pesanan: p, email, galatBukti, galatKonfirmasi }, 201);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!["developer", "pemilik", "manajer", "keuangan"].includes(a.peran)) return gagal("Hanya pemilik, manajer, dan keuangan yang bisa menghapus pembayaran.", 403);
  const t = tanpaDb();
  if (t) return t;
  const { id } = await ctx.params;
  const pid = new URL(req.url).searchParams.get("pid");
  if (!pid) return gagal("Pembayaran tidak disebut.");
  const p = await hapusBayar(id, pid, a.nama);
  await hapusBukti(pid).catch(() => undefined);
  return ok({ pesanan: p });
}
