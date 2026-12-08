import "server-only";
import { headers } from "next/headers";
import { nomorTampil, nomorWa } from "@/lib/konten";
import { satuBooking } from "./buku";
import { alamatSaja, kirimEmail, pengirim } from "./email";
import { bacaRincian, emailReceiptVoucher, emailTerkonfirmasi, halamanInvoice, halamanVoucher, type Bayaran, type DataEmail } from "./email-tamu";
import { alamatTiba, catatKiriman, qrPng, qrSvg, tokenTiba } from "./voucher";
import { tokenBayar } from "./midtrans";
import { bacaKonten, bacaPengaturan } from "./simpanan";
import { LABEL_METHOD, sisaTagihan } from "@/lib/booking";

/** Alamat situs untuk tautan di email: SITE_URL, atau host permintaan ini. */
export async function asalSitus(): Promise<string> {
  const env = process.env.SITE_URL?.trim();
  if (env) return env.replace(/\/+$/, "");
  try { const h = await headers(); return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`; } catch { return "https://bakoeria.com"; }
}

/** Kontak di kaki email, dari isi situs (Website, Kontak). */
export async function kontakEmail(en: boolean) {
  const k = (await bacaKonten(en ? "en" : "id")).kontak;
  return { wa: nomorWa(k.whatsapp), waTampil: nomorTampil(k.whatsapp), email: k.email, alamat: k.alamat };
}

/** Data email dari satu pesanan. Bahasa tamu dari rincian, atau dari catatan pesanan lama. */
export async function dataEmailPesanan(id: string): Promise<{ data: DataEmail; bayar: Bayaran[]; lunas: boolean } | null> {
  const p = await satuBooking(id);
  if (!p) return null;
  const rincian = await bacaRincian(id);
  const en = rincian ? rincian.en : !/Bahasa situs: Indonesia/.test(p.notes ?? "");
  const set = await bacaPengaturan();
  const bayar: Bayaran[] = p.payments.filter((x) => x.kind !== "REFUND").map((x) => {
    const ref = x.reference ?? "";
    return { jumlah: x.amount, tanggal: x.paidAt, cara: x.method === "MIDTRANS" ? `Midtrans${/· ([a-z_]+)$/.exec(ref)?.[1] ? ` (${/· ([a-z_]+)$/.exec(ref)![1].replace(/_/g, " ")})` : ""}` : LABEL_METHOD[x.method], idTransaksi: x.method === "MIDTRANS" ? ref.split(" · ")[1] ?? "" : "" };
  });
  const sisa = sisaTagihan(p.totalAmount, p.payments).sisa ?? 0;
  return {
    data: { asal: await asalSitus(), kontak: await kontakEmail(en), namaResort: set.namaResort, kode: p.code, nama: p.guest?.name ?? "", email: p.guest?.email ?? "", telepon: p.guest?.phone ?? "", cottage: p.roomName, masuk: p.checkIn, keluar: p.checkOut, total: p.totalAmount ?? 0, rincian, en },
    bayar,
    lunas: sisa <= 0 && bayar.length > 0,
  };
}

/** Alamat invoice yang bisa dicetak, dan alamat yang langsung membuka pembayaran Midtrans. */
export async function tautanPesanan(id: string, kode: string, asal: string, en: boolean) {
  const t = await tokenBayar(id);
  return { invoice: `${asal}/api/publik/invoice?kode=${encodeURIComponent(kode)}&t=${t}`, bayar: `${asal}/api/publik/bayar/mulai?kode=${encodeURIComponent(kode)}&t=${t}&bahasa=${en ? "en" : "id"}` };
}

/** Alamat e-voucher yang bisa dicetak, dan gambar QR-nya sebagai PNG (cadangan untuk email lewat Resend). */
export async function tautanVoucher(id: string, kode: string, asal: string) {
  const t = await tokenBayar(id);
  const q = `kode=${encodeURIComponent(kode)}&t=${t}`;
  return { voucher: `${asal}/api/publik/voucher?${q}`, qr: `${asal}/api/publik/voucher/qr?${q}` };
}

/** Isi QR e-voucher: alamat dashboard yang menandai tamu sudah tiba. */
export async function isiQr(id: string, kode: string, asal: string) {
  return alamatTiba(asal, kode, await tokenTiba(id));
}

/**
 * Receipt dan e-voucher check-in ke email tamu. Dipakai saat pembayaran dicatat
 * di dashboard, tombol Kirim ulang, dan pembayaran Midtrans. Setiap kiriman
 * dicatat supaya dashboard bisa menunjukkan sudah terkirim atau belum.
 */
export async function kirimReceiptVoucher(id: string, oleh: string | null = null): Promise<{ ok: boolean; ke: string }> {
  const d = await dataEmailPesanan(id);
  const ke = d?.data.email ?? "";
  if (!d || !ke) return { ok: false, ke };
  const { invoice } = await tautanPesanan(id, d.data.kode, d.data.asal, d.data.en);
  const v = await tautanVoucher(id, d.data.kode, d.data.asal);
  const sisa = Math.max(0, d.data.total - d.bayar.reduce((s, b) => s + b.jumlah, 0));
  const png = await qrPng(await isiQr(id, d.data.kode, d.data.asal));
  const e = emailReceiptVoucher(d.data, d.bayar, { invoice, voucher: v.voucher, qr: "cid:voucher-qr", sisa });
  const ok = await kirimEmail(ke, e.subjek, e.teks, alamatSaja(pengirim()) || undefined, e.html, [{ cid: "voucher-qr", nama: `e-voucher-${d.data.kode}.png`, isi: png, tipe: "image/png", url: v.qr }]);
  await catatKiriman(id, { pada: new Date().toISOString(), ke, ok, oleh }).catch(() => undefined);
  return { ok, ke };
}

/** Pembayaran lunas lewat Midtrans: receipt dan e-voucher ke tamu. */
export async function kirimEmailLunas(id: string) {
  return (await kirimReceiptVoucher(id, "Midtrans")).ok;
}

/** Admin mengonfirmasi pesanan website: email konfirmasi ke tamu. */
export async function kirimEmailTerkonfirmasi(id: string, midtransAktif: boolean) {
  const d = await dataEmailPesanan(id);
  if (!d?.data.email) return false;
  const { bayar } = await tautanPesanan(id, d.data.kode, d.data.asal, d.data.en);
  const e = emailTerkonfirmasi(d.data, { sudahLunas: d.lunas, bayar: midtransAktif ? bayar : "" });
  return kirimEmail(d.data.email, e.subjek, e.teks, alamatSaja(pengirim()) || undefined, e.html);
}

export async function htmlVoucher(id: string) {
  const d = await dataEmailPesanan(id);
  if (!d) return null;
  const sisa = Math.max(0, d.data.total - d.bayar.reduce((s, b) => s + b.jumlah, 0));
  return halamanVoucher(d.data, { qrSvg: await qrSvg(await isiQr(id, d.data.kode, d.data.asal)), sisa });
}

export async function htmlInvoice(id: string) {
  const d = await dataEmailPesanan(id);
  return d ? halamanInvoice(d.data, d.bayar) : null;
}
