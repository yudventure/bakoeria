/**
 * Mitra pemesanan di bawah kalender Plan your stay: DAMPIER, Booking.com,
 * dan Airbnb. Permintaan pemilik, Desember 2026: tiap tombol langsung ke
 * pemesanannya, untuk DAMPIER formulir pesan di halaman listing, bukan
 * beranda thedampier.com. Tanggal, jumlah tamu, dan jenis cottage yang
 * sudah dipilih tamu ikut terbawa.
 */
export interface PilihanTamu { masuk: string; keluar: string; dewasa: number; anak: number; balita: number; cottage: string; bahasa: "en" | "id" }

const DAMPIER_LISTING = "bakoeria-dive-resort-138";
const BOOKING_HOTEL = "https://www.booking.com/hotel/id/bakoeria-dive-resort.html";
const AIRBNB_PROFIL = "https://www.airbnb.com/users/show/718043357";
/** Listing Airbnb untuk tiap jenis cottage: Double ke queen bed, Single ke dua single bed. */
const AIRBNB_KAMAR: Record<string, string> = {
  double: "https://www.airbnb.com/rooms/1834039298168300916",
  single: "https://www.airbnb.com/rooms/1834078835034197167",
};

const adaTanggal = (p: PilihanTamu) => /^\d{4}-\d{2}-\d{2}$/.test(p.masuk) && /^\d{4}-\d{2}-\d{2}$/.test(p.keluar) && p.keluar > p.masuk;

/** Halaman listing Bakoeria di DAMPIER, langsung di formulir pesan (#pesan-listing), dengan tanda asal Situs mitra. */
export function tautanDampier(p: PilihanTamu): string {
  const q = new URLSearchParams({ utm_source: "bakoeria.com", utm_medium: "situs-mitra", utm_content: "138" });
  if (adaTanggal(p)) { q.set("tiba", p.masuk); q.set("pulang", p.keluar); }
  q.set("dewasa", String(p.dewasa));
  if (p.anak) q.set("anak", String(p.anak));
  if (p.balita) q.set("bayi", String(p.balita));
  return `https://thedampier.com${p.bahasa === "id" ? "/id" : ""}/layanan/${DAMPIER_LISTING}?${q}#pesan-listing`;
}

export function tautanBooking(p: PilihanTamu): string {
  const q = new URLSearchParams({ group_adults: String(p.dewasa), no_rooms: "1", lang: p.bahasa === "id" ? "id" : "en-gb" });
  if (adaTanggal(p)) { q.set("checkin", p.masuk); q.set("checkout", p.keluar); }
  return `${BOOKING_HOTEL}?${q}`;
}

export function tautanAirbnb(p: PilihanTamu): string {
  const jenis = /single/i.test(p.cottage) ? "single" : /double/i.test(p.cottage) ? "double" : "";
  if (!jenis) return AIRBNB_PROFIL;
  const q = new URLSearchParams({ adults: String(p.dewasa) });
  if (p.anak) q.set("children", String(p.anak));
  if (p.balita) q.set("infants", String(p.balita));
  if (adaTanggal(p)) { q.set("check_in", p.masuk); q.set("check_out", p.keluar); }
  return `${AIRBNB_KAMAR[jenis]}?${q}`;
}
