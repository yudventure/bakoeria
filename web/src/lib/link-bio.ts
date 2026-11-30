/**
 * Tombol di halaman link bio (bakoeria.com/links) untuk media sosial. Diatur di
 * Dashboard, Pengaturan, Link bio. Tombol pertama tampil paling menonjol.
 */
export interface TombolBio {
  judul: string;
  ket: string;
  url: string;
  aktif: boolean;
}

export const MAKS_TOMBOL_BIO = 6;

/** Permintaan pemilik, November 2026: cukup pesan lewat website, Booking.com, atau DAMPIER. */
export const TOMBOL_BIO_BAWAAN: TombolBio[] = [
  { judul: "Book on our website", ket: "bakoeria.com, pay online", url: "/#pesan", aktif: true },
  { judul: "Book on Booking.com", ket: "Bakoeria Dive Resort on Booking.com", url: "https://www.booking.com/hotel/id/bakoeria-dive-resort.html", aktif: true },
  { judul: "Book with DAMPIER", ket: "Raja Ampat stays, trips and transfers", url: "https://thedampier.com/layanan/bakoeria-dive-resort-138", aktif: true },
];

/** Tautan yang diterima: alamat http(s) lengkap, atau jalur di bakoeria.com yang diawali "/". */
export const urlBioSah = (u: string) => /^https?:\/\/[^\s<>"]+$/i.test(u) || /^\/[^\s<>"]*$/.test(u);

export function rapikanTombolBio(v: unknown): TombolBio[] {
  if (!Array.isArray(v)) return TOMBOL_BIO_BAWAAN.map((x) => ({ ...x }));
  const teks = (x: unknown, n: number) => (typeof x === "string" ? x.trim().slice(0, n) : "");
  return v
    .slice(0, MAKS_TOMBOL_BIO)
    .map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return { judul: teks(o.judul, 60), ket: teks(o.ket, 80), url: teks(o.url, 500), aktif: o.aktif !== false };
    })
    .filter((x) => x.judul || x.url);
}

/** Jenis ikon tombol, ditebak dari alamatnya. */
export function ikonTombolBio(url: string): "booking" | "dampier" | "whatsapp" | "situs" | "tautan" {
  const u = url.toLowerCase();
  if (u.includes("booking.com")) return "booking";
  if (u.includes("thedampier.com")) return "dampier";
  if (u.includes("wa.me") || u.includes("whatsapp")) return "whatsapp";
  if (u.startsWith("/") || u.includes("bakoeria.com")) return "situs";
  return "tautan";
}
