/**
 * Tombol di halaman link bio (bakoeria.com/links) untuk media sosial. Diatur di
 * Dashboard, Pengaturan, Link bio. Tombol pertama tampil paling menonjol.
 */
export interface PilihanBio {
  judul: string;
  /** Keterangan kecil di kartu, misalnya jenis tempat tidur. */
  ket?: string;
  url: string;
  /** Foto kartu (alamat lengkap atau jalur seperti /foto/....webp). Bila ada foto, pilihan tampil sebagai karosel kartu. */
  foto?: string;
}

export interface TombolBio {
  judul: string;
  ket: string;
  /** Tujuan tombol. Bila ada `pilihan`, tombol membuka daftar tarik-turun dan tautan ini dipakai sebagai baris terakhir. */
  url: string;
  aktif: boolean;
  /** Daftar tarik-turun di bawah tombol, misalnya satu tautan per cottage di Airbnb. */
  pilihan?: PilihanBio[];
}

export const MAKS_TOMBOL_BIO = 6;
export const MAKS_PILIHAN_BIO = 8;

/** Foto kamar tidur dari galeri Menginap: cottage Double (queen bed) dan Single (dua single bed). */
const FOTO_QUEEN = "/foto/mwtaj2td-f081562c-640.webp";
const FOTO_TWIN = "/foto/mwtre1kw-55039922-640.webp";

/** Permintaan pemilik, Desember 2026: satu tombol Airbnb dengan pilihan keempat cottage, tampil sebagai karosel foto kamar. */
export const TOMBOL_AIRBNB: TombolBio = {
  judul: "Book on Airbnb",
  ket: "Choose your cottage",
  url: "https://www.airbnb.com/users/show/718043357",
  aktif: true,
  pilihan: [
    { judul: "Ironwood Dive Cottage", ket: "Queen bed, 2 guests", url: "https://www.airbnb.com/rooms/1834039298168300916?adults=2", foto: FOTO_QUEEN },
    { judul: "Beachside Ironwood Cottage", ket: "Queen bed, 2 guests", url: "https://www.airbnb.com/rooms/1834067939172056830?adults=2", foto: FOTO_QUEEN },
    { judul: "Ironwood Dive Cottage", ket: "Two single beds, 2 guests", url: "https://www.airbnb.com/rooms/1834078835034197167?adults=2", foto: FOTO_TWIN },
    { judul: "Beachside Ironwood Cottage", ket: "Two single beds, 2 guests", url: "https://www.airbnb.com/rooms/1834084749718420038?adults=2", foto: FOTO_TWIN },
  ],
};

/** Foto kartu bawaan menurut listing Airbnb, untuk pilihan yang tersimpan sebelum ada kolom foto. */
const BAWAAN_PILIHAN = new Map(TOMBOL_AIRBNB.pilihan!.map((p) => [p.url, p]));

/** Permintaan pemilik, November 2026: cukup pesan lewat website, Booking.com, atau DAMPIER. */
export const TOMBOL_BIO_BAWAAN: TombolBio[] = [
  { judul: "Book on our website", ket: "bakoeria.com, pay online", url: "/#pesan", aktif: true },
  { judul: "Book on Booking.com", ket: "Bakoeria Dive Resort on Booking.com", url: "https://www.booking.com/hotel/id/bakoeria-dive-resort.html", aktif: true },
  TOMBOL_AIRBNB,
  { judul: "Book with DAMPIER", ket: "Raja Ampat stays, trips and transfers", url: "https://thedampier.com/layanan/bakoeria-dive-resort-138", aktif: true },
];

/** Tautan yang diterima: alamat http(s) lengkap, atau jalur di bakoeria.com yang diawali "/". */
export const urlBioSah = (u: string) => /^https?:\/\/[^\s<>"]+$/i.test(u) || /^\/[^\s<>"]*$/.test(u);

/** Tombol layak tampil: punya tautan yang sah, atau setidaknya satu pilihan yang sah. */
export const tombolBioSah = (t: TombolBio) => urlBioSah(t.url) || (t.pilihan ?? []).some((p) => p.judul && urlBioSah(p.url));

export function rapikanTombolBio(v: unknown): TombolBio[] {
  if (!Array.isArray(v)) return TOMBOL_BIO_BAWAAN.map((x) => ({ ...x, pilihan: x.pilihan?.map((p) => ({ ...p })) }));
  const teks = (x: unknown, n: number) => (typeof x === "string" ? x.trim().slice(0, n) : "");
  return v
    .slice(0, MAKS_TOMBOL_BIO)
    .map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      const pilihan = (Array.isArray(o.pilihan) ? o.pilihan : [])
        .slice(0, MAKS_PILIHAN_BIO)
        .map((p) => {
          const q = (p ?? {}) as Record<string, unknown>;
          const url = teks(q.url, 500);
          const lama = BAWAAN_PILIHAN.get(url);
          /* Pilihan Airbnb yang tersimpan sebelum ada foto dan keterangan memakai isi bawaan. */
          const judul = typeof q.foto === "string" || !lama ? teks(q.judul, 60) : lama.judul;
          const ket = typeof q.ket === "string" ? teks(q.ket, 80) : lama?.ket ?? "";
          const foto = typeof q.foto === "string" ? teks(q.foto, 500) : lama?.foto ?? "";
          return { judul, ket, url, foto };
        })
        .filter((p) => p.judul || p.url);
      return { judul: teks(o.judul, 60), ket: teks(o.ket, 80), url: teks(o.url, 500), aktif: o.aktif !== false, ...(pilihan.length ? { pilihan } : {}) };
    })
    .filter((x) => x.judul || x.url || x.pilihan?.length);
}

/** Jenis ikon tombol, ditebak dari alamatnya. */
export function ikonTombolBio(url: string): "booking" | "airbnb" | "dampier" | "whatsapp" | "situs" | "tautan" {
  const u = url.toLowerCase();
  if (u.includes("booking.com")) return "booking";
  if (u.includes("airbnb.")) return "airbnb";
  if (u.includes("thedampier.com")) return "dampier";
  if (u.includes("wa.me") || u.includes("whatsapp")) return "whatsapp";
  if (u.startsWith("/") || u.includes("bakoeria.com")) return "situs";
  return "tautan";
}
