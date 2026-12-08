import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { bacaJson, rahasiaSesi, ubahJson } from "./gudang";

/**
 * E-voucher check-in. QR di voucher berisi alamat dashboard
 * `/kelola#tiba=<kode>.<token>`. Staf yang sudah masuk memindainya dengan
 * kamera ponsel, dashboard membuka kartu tamu itu, dan satu ketukan menandainya
 * sudah tiba. Token ada setelah tanda #, jadi tidak pernah sampai ke log server,
 * dan berbeda dari token invoice sehingga tidak bisa dipakai untuk hal lain.
 */
export async function tokenTiba(id: string) {
  return createHmac("sha256", await rahasiaSesi()).update(`tiba:${id}`).digest("base64url").slice(0, 20);
}
export async function tokenTibaSah(id: string, t: unknown) {
  const benar = await tokenTiba(id);
  return typeof t === "string" && t.length === benar.length && timingSafeEqual(Buffer.from(t), Buffer.from(benar));
}
export const alamatTiba = (asal: string, kode: string, token: string) => `${asal}/kelola#tiba=${kode}.${token}`;

const OPSI = { errorCorrectionLevel: "M" as const, margin: 2, color: { dark: "#133250", light: "#FFFFFF" } };
export const qrPng = (isi: string) => QRCode.toBuffer(isi, { ...OPSI, type: "png", width: 480 });
export const qrSvg = (isi: string) => QRCode.toString(isi, { ...OPSI, type: "svg" });

/** Catatan kiriman receipt dan e-voucher per pesanan, lima terakhir. */
export interface Kiriman { pada: string; ke: string; ok: boolean; oleh: string | null }
const BERKAS = "kiriman-voucher.json";
export const bacaKiriman = async (id: string) => (await bacaJson<Record<string, Kiriman[]>>(BERKAS, {}))[id] ?? [];
export const catatKiriman = (id: string, k: Kiriman) =>
  ubahJson<Record<string, Kiriman[]>>(BERKAS, {}, (l) => ({ ...l, [id]: [k, ...(l[id] ?? [])].slice(0, 5) }));
