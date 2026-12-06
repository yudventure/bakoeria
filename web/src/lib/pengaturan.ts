import type { Channel } from "@/lib/booking";
import { KOMISI_BAWAAN } from "@/lib/booking";
import { IKLAN_KOSONG, rapikanIklan, type Iklan } from "@/lib/iklan";
import { rapikanTombolBio, TOMBOL_AIRBNB, TOMBOL_BIO_BAWAAN, type TombolBio } from "@/lib/link-bio";

export interface Pengaturan {
  namaResort: string;
  /** Jam berlakunya tahanan dari website sebelum batal otomatis. */
  jamTahanan: number;
  /** Tidak dipakai lagi (pemilik, November 2026: tanpa uang muka, tamu bayar penuh). Disimpan untuk data lama. */
  persenDp: number;
  komisi: Partial<Record<Channel, number>>;
  /** Email penerima pemberitahuan pesanan dari website. */
  emailNotifikasi: string;
  /** Situs publik menerima pemesanan langsung. */
  terimaPesananWeb: boolean;
  /** Tanggal resort mulai menerima tamu (YYYY-MM-DD). Check-in sebelum tanggal ini tidak bisa dipesan dari website. Kosong berarti sudah buka. */
  bukaMulai: string;
  /**
   * Dua tingkat harga kamar (seperti DAMPIER): Standar tidak bisa refund tapi tanggal bisa
   * diganti sekali; Fleksibel lebih mahal `persen`% dan bisa batal dengan uang kembali 100%.
   * Keduanya sampai `batasHari` hari sebelum check-in.
   */
  tarifFleksibel: { aktif: boolean; persen: number; batasHari: number };
  /** Google Search Console, Meta Pixel, dan Google Ads (lihat lib/iklan.ts). */
  iklan: Iklan;
  /** Tombol di halaman link bio bakoeria.com/links (lib/link-bio.ts). */
  linkBio: TombolBio[];
  /** Versi isi link bio. Di bawah 2 berarti tombol Airbnb belum pernah ditambahkan ke daftar yang tersimpan. */
  linkBioVersi: number;
}

export const PENGATURAN_BAWAAN: Pengaturan = {
  namaResort: "Bakoeria Dive Resort",
  jamTahanan: 24,
  persenDp: 30,
  komisi: KOMISI_BAWAAN,
  emailNotifikasi: "",
  terimaPesananWeb: true,
  bukaMulai: "2027-01-01",
  tarifFleksibel: { aktif: true, persen: 20, batasHari: 7 },
  iklan: IKLAN_KOSONG,
  linkBio: TOMBOL_BIO_BAWAAN,
  linkBioVersi: 2,
};

/** Menambahkan tombol Airbnb sekali ke link bio yang tersimpan sebelum ada tombol itu (Desember 2026), setelah Booking.com. */
function tambahAirbnb(daftar: TombolBio[]): TombolBio[] {
  if (daftar.some((t) => /airbnb\./i.test(t.url))) return daftar;
  const i = daftar.findIndex((t) => /booking\.com/i.test(t.url));
  const baru = [...daftar];
  baru.splice(i >= 0 ? i + 1 : baru.length, 0, { ...TOMBOL_AIRBNB, pilihan: TOMBOL_AIRBNB.pilihan?.map((p) => ({ ...p })) });
  return baru.slice(0, 6);
}

export function rapikanPengaturan(o: Partial<Pengaturan> | null | undefined): Pengaturan {
  const b = PENGATURAN_BAWAAN;
  const k = (o ?? {}) as Record<string, unknown>;
  const n = (v: unknown, d: number, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
  const komisi: Partial<Record<Channel, number>> = { ...b.komisi };
  if (k.komisi && typeof k.komisi === "object") for (const [c, v] of Object.entries(k.komisi)) komisi[c as Channel] = n(v, 0, 0, 0.5);
  return {
    namaResort: typeof k.namaResort === "string" && k.namaResort.trim() ? k.namaResort.trim().slice(0, 80) : b.namaResort,
    jamTahanan: n(k.jamTahanan, b.jamTahanan, 1, 168),
    persenDp: n(k.persenDp, b.persenDp, 0, 100),
    komisi,
    emailNotifikasi: typeof k.emailNotifikasi === "string" ? k.emailNotifikasi.trim().slice(0, 120) : b.emailNotifikasi,
    terimaPesananWeb: typeof k.terimaPesananWeb === "boolean" ? k.terimaPesananWeb : b.terimaPesananWeb,
    bukaMulai: typeof k.bukaMulai === "string" ? (/^\d{4}-\d{2}-\d{2}$/.test(k.bukaMulai.trim()) ? k.bukaMulai.trim() : "") : b.bukaMulai,
    iklan: rapikanIklan(k.iklan),
    linkBio: (() => {
      const daftar = rapikanTombolBio(k.linkBio);
      return Array.isArray(k.linkBio) && n(k.linkBioVersi, 1, 1, 99) < 2 ? tambahAirbnb(daftar) : daftar;
    })(),
    linkBioVersi: 2,
    tarifFleksibel: (() => {
      const t = (k.tarifFleksibel && typeof k.tarifFleksibel === "object" ? k.tarifFleksibel : {}) as Record<string, unknown>;
      return { aktif: typeof t.aktif === "boolean" ? t.aktif : b.tarifFleksibel.aktif, persen: n(t.persen, b.tarifFleksibel.persen, 1, 100), batasHari: Math.round(n(t.batasHari, b.tarifFleksibel.batasHari, 1, 60)) };
    })(),
  };
}
