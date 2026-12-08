import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { bacaJson, dirData, ubahJson } from "./gudang";

/**
 * Bukti transfer per pembayaran: foto atau PDF, disimpan di folder data
 * (bukti-bayar/), bukan di folder publik, karena memuat nomor rekening dan nama
 * orang. Hanya dibuka lewat /api/pesanan/<id>/bukti dengan sesi yang boleh
 * melihat rupiah.
 */
export const MAKS_BUKTI = 8 * 1024 * 1024;
export interface Bukti { booking: string; berkas: string; nama: string; tipe: string; ukuran: number; pada: string }
const DAFTAR = "bukti-bayar.json";

/** Jenis berkas dari isinya, bukan dari nama atau tipe yang dikirim peramban. */
function jenis(b: Buffer): { ext: string; tipe: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", tipe: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", tipe: "image/png" };
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return { ext: "webp", tipe: "image/webp" };
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return { ext: "pdf", tipe: "application/pdf" };
  const ftyp = b.subarray(4, 12).toString("latin1");
  if (/^ftyp(heic|heix|mif1|msf1|hevc)/.test(ftyp)) return { ext: "heic", tipe: "image/heic" };
  return null;
}

const folder = async () => {
  const d = path.join(/*turbopackIgnore: true*/ await dirData(), "bukti-bayar");
  await fs.mkdir(/*turbopackIgnore: true*/ d, { recursive: true, mode: 0o700 });
  return d;
};

export async function simpanBukti(pid: string, booking: string, nama: string, isi: Buffer) {
  if (isi.length > MAKS_BUKTI) throw new Error("Bukti transfer lebih dari 8 MB.");
  const j = jenis(isi);
  if (!j) throw new Error("Bukti transfer harus foto (JPG, PNG, WebP, HEIC) atau PDF.");
  const berkas = `${pid.replace(/[^A-Za-z0-9_-]/g, "")}.${j.ext}`;
  await fs.writeFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ await folder(), berkas), isi, { mode: 0o600 });
  const b: Bukti = { booking, berkas, nama: nama.slice(0, 120) || berkas, tipe: j.tipe, ukuran: isi.length, pada: new Date().toISOString() };
  await ubahJson<Record<string, Bukti>>(DAFTAR, {}, (l) => ({ ...l, [pid]: b }));
  return b;
}

export const buktiPesanan = async (booking: string) =>
  Object.fromEntries(Object.entries(await bacaJson<Record<string, Bukti>>(DAFTAR, {})).filter(([, b]) => b.booking === booking).map(([pid, b]) => [pid, { nama: b.nama, tipe: b.tipe, ukuran: b.ukuran }]));

export async function bacaBukti(pid: string, booking: string) {
  const b = (await bacaJson<Record<string, Bukti>>(DAFTAR, {}))[pid];
  if (!b || b.booking !== booking) return null;
  try {
    return { ...b, isi: await fs.readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ await folder(), b.berkas)) };
  } catch {
    return null;
  }
}

export async function hapusBukti(pid: string) {
  let berkas = "";
  await ubahJson<Record<string, Bukti>>(DAFTAR, {}, (l) => {
    berkas = l[pid]?.berkas ?? "";
    const { [pid]: _, ...sisa } = l;
    return sisa;
  });
  if (berkas) await fs.rm(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ await folder(), berkas), { force: true });
}

/** Bukti semua pembayaran satu pesanan, saat pesanannya dihapus. */
export async function hapusBuktiPesanan(booking: string) {
  for (const pid of Object.keys(await buktiPesanan(booking))) await hapusBukti(pid);
}
