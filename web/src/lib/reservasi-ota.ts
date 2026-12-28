/**
 * Daftar reservasi OTA (Booking.com dan lainnya) menjadi data tamu untuk
 * pesanan yang masuk lewat kalender iCal. iCal hanya membawa tanggal, jadi
 * nama, jumlah tamu, negara, harga, dan komisi diambil dari daftar Reservasi
 * di extranet: ditempel sebagai teks (dibaca di perangkat ini, tanpa AI) atau
 * dari screenshot (dibaca AI di server). Hasilnya dicocokkan dengan pesanan
 * menurut tanggal check-in dan check-out, lalu tim memeriksa sebelum menyimpan.
 */
export interface BarisReservasi {
  nomor?: string;
  mulai: string;
  selesai: string;
  nama?: string;
  negara?: string;
  dewasa?: number;
  anak?: number;
  /** Jumlah kamar dalam satu reservasi. */
  kamar?: number;
  /** Tipe kamar di OTA, mis. "Double Room". */
  unit?: string;
  harga?: number;
  komisi?: number;
  /** Harga dalam rupiah, atau mata uangnya tidak disebut. Selain rupiah, harga tidak diisi otomatis. */
  rupiah: boolean;
  mataUang?: string;
  status: "ok" | "batal" | "tidak-datang";
  catatan?: string;
}

type Kunci = "nomor" | "nama" | "pemesan" | "mulai" | "selesai" | "status" | "kamar" | "orang" | "dewasa" | "anak" | "harga" | "komisi" | "komisiPersen" | "negara" | "unit" | "catatan" | "mataUang";

/** Judul kolom yang dikenali, sesudah dinormalkan (huruf kecil, tanpa tanda baca, % jadi "persen"). */
const ALIAS: Record<Kunci, string[]> = {
  nomor: ["book number", "booking number", "reservation number", "reservation id", "booking id", "confirmation number", "nomor pemesanan", "no pemesanan", "nomor reservasi", "nomor booking", "kode booking", "id pemesanan"],
  nama: ["guest name s", "guest names", "guest name", "guest", "nama tamu", "nama tamu tamu", "tamu"],
  pemesan: ["booked by", "booker name", "booker", "dipesan oleh", "nama pemesan", "pemesan"],
  mulai: ["check in", "checkin", "arrival", "arrival date", "check in date", "tanggal check in", "kedatangan", "tanggal kedatangan", "tanggal datang"],
  selesai: ["check out", "checkout", "departure", "departure date", "check out date", "tanggal check out", "keberangkatan", "tanggal keberangkatan", "tanggal pulang"],
  status: ["status", "booking status", "reservation status", "status pemesanan", "status reservasi"],
  kamar: ["rooms", "number of rooms", "kamar", "jumlah kamar", "units"],
  orang: ["people", "persons", "guests", "number of guests", "orang", "jumlah orang", "jumlah tamu"],
  dewasa: ["adults", "dewasa"],
  anak: ["children", "anak", "anak anak"],
  harga: ["price", "total price", "total", "amount", "total amount", "harga", "total harga", "harga total"],
  komisi: ["commission amount", "commission", "jumlah komisi", "komisi", "nilai komisi"],
  komisiPersen: ["commission persen", "commission percentage", "komisi persen", "persentase komisi"],
  negara: ["booker country", "guest country", "country", "country of residence", "negara pemesan", "negara", "negara asal", "kebangsaan", "nationality"],
  unit: ["unit type", "room type", "room name", "tipe unit", "tipe kamar", "jenis kamar", "nama kamar"],
  catatan: ["remarks", "special requests", "notes", "catatan", "permintaan khusus", "keterangan"],
  mataUang: ["currency", "mata uang"],
};

const normal = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/%/g, " persen ").replace(/[^a-z0-9]+/g, " ").trim();

function petaKolom(judul: string[]): Partial<Record<Kunci, number>> {
  const peta: Partial<Record<Kunci, number>> = {};
  judul.forEach((j, i) => {
    const n = normal(j);
    for (const k of Object.keys(ALIAS) as Kunci[]) if (peta[k] === undefined && ALIAS[k].includes(n)) { peta[k] = i; break; }
  });
  return peta;
}

const BULAN: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, agt: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
const iso = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : undefined;
};

/** Tanggal dari teks ekspor: ISO, 9/10/2026, "9 Oct 2026", "Oct 9, 2026", "Sen, 12 Mar 2027". */
export function bacaTanggal(v: string): string | undefined {
  const s = v.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
  // Hari dulu seperti di extranet berbahasa Indonesia dan Eropa, kecuali angka keduanya tidak mungkin bulan.
  if (m) return +m[2] > 12 ? iso(+m[3], +m[1], +m[2]) : iso(+m[3], +m[2], +m[1]);
  m = /(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i.exec(s);
  if (m && BULAN[m[2].toLowerCase()]) return iso(+m[3], BULAN[m[2].toLowerCase()], +m[1]);
  m = /([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(s);
  if (m && BULAN[m[1].toLowerCase()]) return iso(+m[3], BULAN[m[1].toLowerCase()], +m[2]);
  return undefined;
}

/** Jumlah uang dan mata uangnya: "4,800,000 IDR", "IDR 4.800.000", "Rp 4.800.000,00", "€ 285.50". */
export function bacaUang(v: string): { n?: number; mataUang?: string } {
  const s = v.trim();
  if (!s) return {};
  const kode = /\b([A-Z]{3})\b/.exec(s)?.[1] ?? (/\bRp\b|^Rp/i.test(s) ? "IDR" : /€/.test(s) ? "EUR" : /\$/.test(s) ? "USD" : undefined);
  let angka = s.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(angka)) return { mataUang: kode };
  const titik = angka.lastIndexOf("."), koma = angka.lastIndexOf(",");
  if (titik >= 0 && koma >= 0) {
    const desimal = titik > koma ? "." : ",";
    angka = angka.replace(desimal === "." ? /,/g : /\./g, "").replace(",", ".");
  } else if (titik >= 0 || koma >= 0) {
    const c = titik >= 0 ? "." : ",", bagian = angka.split(c);
    angka = bagian.length > 2 || bagian[bagian.length - 1].length === 3 ? bagian.join("") : bagian.join(".");
  }
  const n = Number(angka);
  return Number.isFinite(n) ? { n: Math.round(Math.abs(n)), mataUang: kode } : { mataUang: kode };
}

const bulat = (v: string | undefined) => { const n = Math.round(Number((v ?? "").replace(/[^\d.]/g, ""))); return Number.isFinite(n) && n > 0 ? n : undefined; };

export interface HasilBacaReservasi { baris: BarisReservasi[]; rusak: number; galat?: string }
export const MAKS_BARIS = 300;
export const MAKS_TEKS = 30_000;

/** Tabel (baris berkolom) dari daftar Reservasi menjadi baris yang siap dicocokkan. */
export function bacaTabel(tabel: string[][]): HasilBacaReservasi {
  let kepala = -1, peta: Partial<Record<Kunci, number>> = {};
  for (let i = 0; i < Math.min(15, tabel.length); i++) {
    const p = petaKolom(tabel[i]);
    if (p.mulai !== undefined && p.selesai !== undefined) { kepala = i; peta = p; break; }
  }
  if (kepala < 0) return { baris: [], rusak: 0, galat: "Kolom check-in dan check-out tidak ditemukan." };
  const ambil = (r: string[], k: Kunci) => (peta[k] === undefined ? "" : (r[peta[k]!] ?? "").trim());
  const baris: BarisReservasi[] = [];
  const nomorTerbaca = new Set<string>();
  let rusak = 0;
  for (const r of tabel.slice(kepala + 1)) {
    if (!r.some(Boolean)) continue;
    const nomor = ambil(r, "nomor").replace(/\.0$/, "");
    if (nomor && nomorTerbaca.has(nomor)) continue;
    const mulai = bacaTanggal(ambil(r, "mulai")), selesai = bacaTanggal(ambil(r, "selesai"));
    if (!mulai || !selesai || selesai <= mulai) { rusak++; continue; }
    const st = normal(ambil(r, "status"));
    const harga = bacaUang(ambil(r, "harga")), komisi = bacaUang(ambil(r, "komisi"));
    const mataUang = ambil(r, "mataUang").toUpperCase().match(/[A-Z]{3}/)?.[0] ?? harga.mataUang ?? komisi.mataUang;
    const persen = Number(ambil(r, "komisiPersen").replace(/[^\d.,]/g, "").replace(",", "."));
    const nilaiKomisi = komisi.n ?? (harga.n && Number.isFinite(persen) && persen > 0 ? Math.round((harga.n * persen) / 100) : undefined);
    const dewasa = bulat(ambil(r, "dewasa")) ?? bulat(ambil(r, "orang"));
    const nama = ambil(r, "nama") || ambil(r, "pemesan");
    baris.push(rapikan({
      nomor, mulai, selesai, nama, negara: ambil(r, "negara"), dewasa, anak: bulat(ambil(r, "anak")), kamar: bulat(ambil(r, "kamar")), unit: ambil(r, "unit"),
      harga: harga.n, komisi: nilaiKomisi, mataUang, catatan: ambil(r, "catatan"),
      status: /cancel|batal/.test(st) ? "batal" : /no show|tidak datang/.test(st) ? "tidak-datang" : "ok",
    })!);
    if (nomor) nomorTerbaca.add(nomor);
    if (baris.length >= MAKS_BARIS) break;
  }
  return baris.length ? { baris, rusak } : { baris, rusak, galat: "Tidak ada reservasi yang tanggalnya terbaca." };
}

/** Teks yang disalin dari tabel Reservasi extranet (kolom dipisah tab). Null kalau bukan tabel. */
export function bacaTeksTabel(teks: string): HasilBacaReservasi | null {
  const baris = teks.split(/\r?\n/).filter((b) => b.trim());
  if (baris.length < 2 || !baris.slice(0, 15).some((b) => b.split("\t").length >= 3)) return null;
  const h = bacaTabel(baris.map((b) => b.split("\t").map((x) => x.trim())));
  return h.galat ? null : h;
}

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, maks) : "");
const angka = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

/** Membersihkan satu baris dari pembaca mana pun (tabel, AI). Null kalau tanggalnya tidak sah. */
export function rapikan(o: Record<string, unknown>): BarisReservasi | null {
  const mulai = teks(o.mulai, 10), selesai = teks(o.selesai, 10);
  if (!TANGGAL.test(mulai) || !TANGGAL.test(selesai) || selesai <= mulai) return null;
  const mataUang = teks(o.mataUang, 3).toUpperCase() || undefined;
  const status = o.status === "batal" || o.status === "tidak-datang" ? o.status : "ok";
  const b: BarisReservasi = { mulai, selesai, status, rupiah: !mataUang || mataUang === "IDR" };
  const isi = <K extends keyof BarisReservasi>(k: K, v: BarisReservasi[K] | "" | undefined) => { if (v !== undefined && v !== "") b[k] = v as BarisReservasi[K]; };
  isi("nomor", teks(o.nomor, 40));
  isi("nama", teks(o.nama, 120));
  isi("negara", teks(o.negara, 60));
  isi("dewasa", angka(o.dewasa) && Math.min(50, angka(o.dewasa)!));
  isi("anak", angka(o.anak) && Math.min(50, angka(o.anak)!));
  isi("kamar", angka(o.kamar) && Math.min(10, angka(o.kamar)!));
  isi("unit", teks(o.unit, 80));
  isi("harga", angka(o.harga));
  isi("komisi", angka(o.komisi));
  isi("mataUang", mataUang);
  isi("catatan", teks(o.catatan, 300));
  return b;
}

/** Pesanan yang bisa menerima data tamu: tanggal, kamar, dan apakah sudah bernama. */
export interface PesananCocok { id: string; code: string; roomName: string; checkIn: string; checkOut: string; channel: string; nama: string | null; notes: string | null }

export interface Cocok {
  baris: BarisReservasi;
  /** Pesanan yang menerima data reservasi ini, satu per kamar. Kosong kalau tidak ada yang cocok. */
  pesanan: string[];
  /** Pesanan lain bertanggal sama, untuk dipilih tim kalau tebakannya salah. */
  calon: string[];
  sudah: boolean;
}

const kata = (s: string) => new Set(normal(s).split(" ").filter((w) => w.length > 2 && !["room", "kamar", "with", "the", "and"].includes(w)));
const miripUnit = (unit: string | undefined, kamar: string) => {
  if (!unit) return 0;
  const a = kata(unit), b = kata(kamar);
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n;
};

/**
 * Tiap reservasi dicocokkan dengan pesanan bertanggal sama persis. Pesanan
 * tanpa nama dan dari OTA lebih dulu, lalu yang tipe kamarnya mirip. Satu
 * pesanan hanya untuk satu reservasi. Reservasi yang nomornya sudah tertulis
 * di catatan pesanan dianggap sudah diisi.
 */
export function cocokkan(baris: BarisReservasi[], pesanan: PesananCocok[]): Cocok[] {
  const terpakai = new Set<string>();
  const hasil: Cocok[] = baris.map((b) => ({ baris: b, pesanan: [], calon: [], sudah: false }));
  // Reservasi yang nomornya sudah tercatat diikat lebih dulu ke pesanannya.
  for (const h of hasil) {
    if (!h.baris.nomor) continue;
    const ada = pesanan.filter((p) => p.notes?.includes(h.baris.nomor!) && !terpakai.has(p.id));
    if (ada.length) { h.sudah = true; h.pesanan = ada.map((p) => p.id); ada.forEach((p) => terpakai.add(p.id)); }
  }
  for (const h of hasil) {
    const b = h.baris;
    const sama = pesanan.filter((p) => p.checkIn === b.mulai && p.checkOut === b.selesai);
    h.calon = sama.map((p) => p.id);
    if (h.sudah || b.status !== "ok") continue;
    const urut = sama
      .filter((p) => !terpakai.has(p.id))
      .sort((x, y) => Number(!!x.nama) - Number(!!y.nama) || Number(x.channel === "WEBSITE") - Number(y.channel === "WEBSITE") || miripUnit(b.unit, y.roomName) - miripUnit(b.unit, x.roomName) || x.roomName.localeCompare(y.roomName));
    const ambil = urut.slice(0, Math.max(1, b.kamar ?? 1));
    h.pesanan = ambil.map((p) => p.id);
    ambil.forEach((p) => terpakai.add(p.id));
  }
  return hasil;
}

/** Bagian satu kamar dari angka reservasi beberapa kamar; sisanya di kamar pertama. */
export const bagiRata = (x: number | undefined, n: number, i: number) => (x === undefined ? undefined : Math.floor(x / n) + (i === 0 ? x % n : 0) || undefined);
