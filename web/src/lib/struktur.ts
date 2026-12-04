import { PERAN, type Peran } from "./peran";

/**
 * Struktur organisasi dan job description, menu "Struktur & tugas" di dashboard.
 * Semua peran bisa membacanya supaya setiap pegawai tahu posisinya, atasannya,
 * dan tugasnya. Pemilik, developer, dan manajer bisa mengubahnya. Disimpan di
 * struktur.json di folder data; bawaan di bawah ini dipakai sampai pertama diubah.
 */
export type JenisJabatan = "tetap" | "paruh" | "mitra";
export const LABEL_JENIS: Record<JenisJabatan, string> = { tetap: "Karyawan tetap", paruh: "Paruh waktu", mitra: "Mitra luar" };

export interface Jabatan {
  id: string;
  nama: string;
  bagian: string;
  /** id jabatan atasan langsung, kosong untuk puncak struktur. */
  atasan: string;
  orang: number;
  jenis: JenisJabatan;
  /** Peran akun dashboard yang memegang jabatan ini. */
  peran: Peran[];
  /** Email akun dashboard pegawai yang memegang jabatan ini (untuk menandai "Posisi Anda"). */
  akun: string[];
  jam: string;
  ringkasan: string;
  harian: string[];
  mingguan: string[];
  tanggungJawab: string[];
  ukuran: string[];
}

export const MAKS_JABATAN = 30;

export const STRUKTUR_BAWAAN: Omit<Jabatan, "akun">[] = [
  {
    id: "pemilik", nama: "Pemilik", bagian: "Pimpinan", atasan: "", orang: 1, jenis: "tetap", peran: ["pemilik"],
    jam: "Sesuai kebutuhan",
    ringkasan: "Menentukan arah usaha, menyetujui anggaran, dan menilai kinerja Manajer Resort.",
    harian: ["Memantau ringkasan pesanan dan kas di dashboard"],
    mingguan: ["Membaca laporan mingguan Manajer Resort", "Menyetujui belanja di atas batas yang disepakati"],
    tanggungJawab: ["Modal, aset, dan perizinan usaha", "Harga kamar dan kebijakan pembayaran", "Mengangkat dan memberhentikan Manajer Resort"],
    ukuran: ["Okupansi dan pendapatan sesuai target tahunan"],
  },
  {
    id: "manajer", nama: "Manajer Resort", bagian: "Manajemen", atasan: "pemilik", orang: 1, jenis: "tetap", peran: ["manajer"],
    jam: "6 hari kerja, siap dihubungi saat ada tamu",
    ringkasan: "Memimpin operasional harian dan memastikan setiap tamu dilayani sesuai standar Bakoeria.",
    harian: [
      "Briefing pagi dengan semua bagian, membahas tamu tiba, pulang, dan jadwal perahu",
      "Mengonfirmasi pesanan baru di dashboard dan membalas tamu yang belum dibalas",
      "Memeriksa kebersihan cottage sebelum tamu masuk",
      "Menyetujui belanja harian dan pemakaian bahan bakar",
    ],
    mingguan: [
      "Menyusun jadwal kerja dan libur tim",
      "Mengirim laporan mingguan ke pemilik (okupansi, pendapatan, keluhan, kebutuhan)",
      "Mengecek stok gudang bersama Admin Keuangan",
      "Mengatur jadwal diving bersama Zanclus Dive Center",
    ],
    tanggungJawab: ["Kepuasan tamu dan ulasan", "Disiplin dan keselamatan kerja tim", "Koordinasi semua mitra luar"],
    ukuran: ["Ulasan tamu rata-rata 4,5 ke atas", "Pesanan baru dibalas dalam 2 jam", "Laporan mingguan terkirim setiap Senin"],
  },
  {
    id: "front-office", nama: "Front Office & Reservasi", bagian: "Front Office", atasan: "manajer", orang: 1, jenis: "tetap", peran: ["resepsionis"],
    jam: "07.00 sampai 16.00, 6 hari kerja",
    ringkasan: "Wajah pertama Bakoeria bagi tamu, dari pertanyaan pertama sampai check-out.",
    harian: [
      "Memeriksa pesanan dari website, Booking.com, dan DAMPIER di dashboard",
      "Membalas WhatsApp dan email tamu",
      "Menyambut tamu, check-in, menjelaskan fasilitas dan jadwal makan",
      "Check-out, memastikan semua tagihan lunas dan dicatat",
      "Mengabari tim perahu dan dapur tentang tamu tiba dan pulang",
    ],
    mingguan: ["Mencocokkan kalender dashboard dengan Booking.com", "Mengirim tautan ulasan Google ke tamu yang sudah pulang"],
    tanggungJawab: ["Data tamu dan pesanan benar dan lengkap", "Pembayaran tercatat di dashboard"],
    ukuran: ["Tidak ada pesanan ganda", "Semua tamu pulang diminta ulasan"],
  },
  {
    id: "housekeeping", nama: "Housekeeping & Laundry", bagian: "Housekeeping", atasan: "manajer", orang: 2, jenis: "tetap", peran: ["staf"],
    jam: "07.00 sampai 15.00, bergiliran libur",
    ringkasan: "Menjaga cottage, linen, dan area umum selalu bersih dan siap dipakai.",
    harian: [
      "Membersihkan cottage yang terisi setiap pagi, mengganti handuk bila diminta",
      "Menyiapkan cottage untuk tamu tiba, memakai daftar periksa kamar",
      "Mencuci dan menjemur linen serta handuk",
      "Membersihkan area umum, jalan setapak, dan pantai depan resort",
      "Mencatat barang yang dipakai (sabun, tisu, air minum) di menu Stok gudang",
    ],
    mingguan: ["Pembersihan menyeluruh cottage kosong", "Melaporkan kerusakan ke bagian Teknik"],
    tanggungJawab: ["Kebersihan dan kerapian kamar", "Barang tamu yang tertinggal disimpan dan dilaporkan"],
    ukuran: ["Cottage siap sebelum pukul 14.00 di hari tamu tiba", "Tidak ada keluhan kebersihan"],
  },
  {
    id: "juru-masak", nama: "Juru Masak", bagian: "Dapur & Layanan", atasan: "manajer", orang: 1, jenis: "tetap", peran: ["staf"],
    jam: "06.00 sampai 14.00 dan 17.00 sampai 20.00",
    ringkasan: "Menyiapkan makanan tamu dan staf yang bersih, enak, dan tepat waktu.",
    harian: [
      "Menyiapkan sarapan, makan siang, dan makan malam sesuai jumlah tamu",
      "Menyiapkan lunch box untuk tamu yang ikut trip atau diving",
      "Menanyakan alergi dan pantangan makanan lewat Front Office",
      "Menjaga kebersihan dapur dan penyimpanan bahan",
    ],
    mingguan: ["Menyusun menu mingguan", "Mengajukan daftar belanja bahan ke Admin Keuangan"],
    tanggungJawab: ["Keamanan pangan dan kebersihan dapur", "Pemakaian bahan hemat dan tercatat"],
    ukuran: ["Makanan siap sesuai jadwal", "Tidak ada keluhan makanan"],
  },
  {
    id: "asisten-dapur", nama: "Asisten Dapur & Pramusaji", bagian: "Dapur & Layanan", atasan: "juru-masak", orang: 1, jenis: "tetap", peran: ["staf"],
    jam: "06.00 sampai 14.00 dan 17.00 sampai 20.00",
    ringkasan: "Membantu juru masak dan menyajikan makanan dengan ramah.",
    harian: ["Menyiapkan bahan masakan", "Menata meja dan menyajikan makanan", "Mencuci peralatan makan dan masak", "Menyiapkan kopi, teh, dan air minum tamu"],
    mingguan: ["Membersihkan kulkas dan rak bahan"],
    tanggungJawab: ["Area makan bersih dan rapi"],
    ukuran: ["Meja siap sebelum jam makan"],
  },
  {
    id: "motoris", nama: "Motoris (Kapten Perahu)", bagian: "Perahu & Transport", atasan: "manajer", orang: 1, jenis: "tetap", peran: ["staf"],
    jam: "Sesuai jadwal transfer dan trip",
    ringkasan: "Membawa tamu dengan selamat antara Waisai, Sorong, resort, dan lokasi trip.",
    harian: [
      "Memeriksa mesin, bahan bakar, dan perlengkapan keselamatan sebelum berangkat",
      "Menjemput dan mengantar tamu sesuai jadwal dari Front Office",
      "Membawa tamu trip pulau dan snorkeling",
      "Mencatat pemakaian bahan bakar",
    ],
    mingguan: ["Perawatan mesin dan lambung perahu", "Mengecek cuaca dan kondisi laut untuk jadwal minggu depan"],
    tanggungJawab: ["Keselamatan penumpang di laut", "Perahu dan mesin terawat"],
    ukuran: ["Tidak ada keterlambatan jemput", "Pelampung tersedia untuk setiap penumpang"],
  },
  {
    id: "abk", nama: "ABK Perahu", bagian: "Perahu & Transport", atasan: "motoris", orang: 1, jenis: "tetap", peran: ["staf"],
    jam: "Sesuai jadwal transfer dan trip",
    ringkasan: "Membantu motoris dan menjaga penumpang selama di perahu.",
    harian: ["Mengikat dan melepas tali perahu", "Membantu tamu naik turun dan membawa barang", "Membagikan pelampung dan menjelaskan aturan keselamatan", "Membersihkan perahu setelah dipakai"],
    mingguan: ["Membantu perawatan mesin bersama motoris"],
    tanggungJawab: ["Barang tamu aman selama perjalanan"],
    ukuran: ["Perahu bersih setiap selesai dipakai"],
  },
  {
    id: "teknik", nama: "Teknik & Taman", bagian: "Teknik", atasan: "manajer", orang: 1, jenis: "tetap", peran: ["staf"],
    jam: "07.00 sampai 16.00, siaga bila listrik atau air bermasalah",
    ringkasan: "Menjaga listrik, air, dan bangunan tetap berfungsi, serta taman tetap rapi.",
    harian: ["Menyalakan dan memeriksa genset", "Memastikan air bersih mengalir ke semua cottage", "Memperbaiki kerusakan yang dilaporkan", "Merawat taman dan membuang sampah"],
    mingguan: ["Servis ringan genset dan pompa", "Memeriksa atap, lantai, dan tangga cottage"],
    tanggungJawab: ["Listrik dan air tersedia saat ada tamu", "Peralatan kerja tersimpan rapi"],
    ukuran: ["Kerusakan kecil selesai dalam 24 jam"],
  },
  {
    id: "admin", nama: "Admin, Keuangan & Gudang", bagian: "Administrasi", atasan: "manajer", orang: 1, jenis: "tetap", peran: ["keuangan"],
    jam: "08.00 sampai 16.00, 6 hari kerja",
    ringkasan: "Mengelola uang, gaji, dan stok supaya tercatat rapi dan bisa dipertanggungjawabkan.",
    harian: ["Mencatat pemasukan dan pengeluaran di menu Keuangan", "Mencocokkan transfer tamu dengan pesanan", "Mencatat barang masuk dan keluar di Stok gudang"],
    mingguan: ["Belanja rutin sesuai daftar yang disetujui manajer", "Rekap kas mingguan untuk laporan manajer"],
    tanggungJawab: ["Kas kecil dan bukti belanja", "Penggajian setiap bulan", "Data untuk konsultan pajak"],
    ukuran: ["Kas cocok dengan catatan", "Gaji dibayar tepat waktu"],
  },
  {
    id: "zanclus", nama: "Zanclus Dive Center", bagian: "Mitra diving", atasan: "manajer", orang: 0, jenis: "mitra", peran: ["dive"],
    jam: "Sesuai jadwal selam",
    ringkasan: "Menyediakan paket diving, divemaster, dan kapal selam untuk tamu Bakoeria.",
    harian: ["Melihat jadwal tamu yang ikut diving di dashboard", "Menyiapkan divemaster dan kapal sesuai jadwal"],
    mingguan: ["Mengonfirmasi jadwal diving minggu depan dengan Manajer Resort"],
    tanggungJawab: ["Keselamatan selam dan sertifikasi pemandu"],
    ukuran: ["Satu pemandu untuk paling banyak enam penyelam"],
  },
  {
    id: "konsultan", nama: "Konsultan Pembukuan & Pajak", bagian: "Mitra keuangan", atasan: "manajer", orang: 0, jenis: "mitra", peran: [],
    jam: "Bulanan",
    ringkasan: "Menyusun laporan keuangan dan mengurus pajak perusahaan.",
    harian: [],
    mingguan: [],
    tanggungJawab: ["Laporan keuangan bulanan", "Pelaporan pajak setelah NPWP terbit"],
    ukuran: ["Laporan selesai sebelum tanggal 10 bulan berikutnya"],
  },
  {
    id: "pemasaran", nama: "Pemasaran Digital", bagian: "Mitra pemasaran", atasan: "manajer", orang: 1, jenis: "paruh", peran: ["pr"],
    jam: "Paruh waktu, bisa jarak jauh",
    ringkasan: "Membuat Bakoeria dikenal calon tamu lewat media sosial, Google, dan website.",
    harian: ["Membalas komentar dan pesan di Instagram dan TikTok"],
    mingguan: ["Mengunggah konten foto atau video", "Memperbarui postingan Google Business dan isi website"],
    tanggungJawab: ["Konsistensi merek Bakoeria di semua kanal"],
    ukuran: ["Minimal 3 unggahan setiap minggu"],
  },
];

const teks = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const daftar = (v: unknown) => (Array.isArray(v) ? v.map((x) => teks(x, 300)).filter(Boolean).slice(0, 20) : []);

export function rapikanStruktur(v: unknown): Jabatan[] {
  if (!Array.isArray(v)) return STRUKTUR_BAWAAN.map((x) => ({ ...x, akun: [] }));
  const hasil = v.slice(0, MAKS_JABATAN).map((x, i) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const id = teks(o.id, 40).replace(/[^a-z0-9-]/gi, "").toLowerCase() || `jabatan-${i + 1}`;
    const jenis = (["tetap", "paruh", "mitra"] as const).includes(o.jenis as JenisJabatan) ? (o.jenis as JenisJabatan) : "tetap";
    return {
      id,
      nama: teks(o.nama, 80) || "Jabatan baru",
      bagian: teks(o.bagian, 60),
      atasan: teks(o.atasan, 40),
      orang: Math.max(0, Math.min(50, Math.round(Number(o.orang) || 0))),
      jenis,
      peran: Array.isArray(o.peran) ? o.peran.filter((p): p is Peran => PERAN.includes(p as Peran)) : [],
      akun: Array.isArray(o.akun) ? [...new Set(o.akun.map((x) => teks(x, 120).toLowerCase()).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)))].slice(0, 20) : [],
      jam: teks(o.jam, 120),
      ringkasan: teks(o.ringkasan, 500),
      harian: daftar(o.harian),
      mingguan: daftar(o.mingguan),
      tanggungJawab: daftar(o.tanggungJawab),
      ukuran: daftar(o.ukuran),
    };
  });
  /* id kembar dibuat unik; atasan yang tidak ada atau menunjuk diri sendiri dikosongkan. */
  const dipakai = new Set<string>();
  for (const j of hasil) { let id = j.id, n = 2; while (dipakai.has(id)) id = `${j.id}-${n++}`; j.id = id; dipakai.add(id); }
  for (const j of hasil) if (j.atasan === j.id || !dipakai.has(j.atasan)) j.atasan = "";
  return hasil;
}

/**
 * Jabatan yang dipegang akun: yang mencantumkan emailnya. Bila belum ada yang
 * mencantumkan, jabatan dengan peran akunnya, kecuali peran Staf yang dipakai
 * banyak jabatan sekaligus.
 */
export function jabatanAkun(struktur: Jabatan[], email: string, peran: Peran): Jabatan[] {
  const e = email.trim().toLowerCase();
  const lewatEmail = struktur.filter((j) => j.akun.includes(e));
  if (lewatEmail.length) return lewatEmail;
  if (peran === "staf" || peran === "developer") return [];
  return struktur.filter((j) => j.peran.includes(peran));
}
