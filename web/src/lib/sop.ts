/**
 * SOP (standar prosedur operasional) Bakoeria, di menu "Struktur & SOP". Tiap SOP
 * menyebut jabatan pelaksananya (id dari lib/struktur.ts), jadi pegawai melihat
 * SOP miliknya di "Posisi Anda". Disimpan di sop.json; bawaan dipakai sampai diubah.
 */
export interface Sop {
  id: string;
  judul: string;
  kategori: string;
  /** id jabatan pelaksana. */
  pelaksana: string[];
  kapan: string;
  tujuan: string;
  langkah: string[];
  catatan: string[];
}

export const MAKS_SOP = 60;
export const KATEGORI_SOP = ["Reservasi & tamu", "Kamar", "Dapur", "Perahu & diving", "Teknik", "Keuangan & gudang", "Darurat"];

export const SOP_BAWAAN: Sop[] = [
  {
    id: "pesanan-baru", judul: "Pesanan baru masuk", kategori: "Reservasi & tamu", pelaksana: ["front-office", "manajer"],
    kapan: "Setiap ada pesanan dari website, Booking.com, atau DAMPIER",
    tujuan: "Setiap pesanan dibalas cepat dan tidak ada kamar terjual dua kali.",
    langkah: [
      "Buka menu Pesanan di dashboard dan baca pesanan baru (tanggal, cottage, jumlah tamu, permintaan khusus)",
      "Cek kalender, pastikan cottage benar kosong di tanggal itu",
      "Balas tamu lewat WhatsApp atau email paling lambat 2 jam, pakai bahasa tamu",
      "Tanyakan jam tiba, rencana transfer dari Waisai atau Sorong, dan minat diving",
      "Klik Konfirmasi setelah tamu setuju, supaya tahanan tidak batal sendiri",
      "Kabari manajer bila tanggalnya di luar jadwal buka atau ada permintaan yang tidak biasa",
    ],
    catatan: ["Pesanan Booking.com tersinkron otomatis. Jika ragu, klik Sinkronkan OTA di Kalender"],
  },
  {
    id: "pembayaran", judul: "Menerima pembayaran tamu", kategori: "Keuangan & gudang", pelaksana: ["admin", "front-office"],
    kapan: "Saat tamu membayar online, transfer, atau tunai",
    tujuan: "Setiap uang masuk tercatat di pesanan yang benar.",
    langkah: [
      "Pembayaran online lewat website tercatat otomatis. Cek statusnya di pesanan",
      "Untuk transfer bank, minta bukti transfer dan cocokkan nama, jumlah, dan tanggal di mutasi rekening",
      "Buka pesanannya, klik Catat pembayaran, isi jumlah dan cara bayar",
      "Untuk tunai, hitung di depan tamu, catat di pesanan, simpan uang di kas dan serahkan ke Admin hari itu juga",
      "Pastikan invoice terkirim ke email tamu",
    ],
    catatan: ["Jangan menandai lunas sebelum uang benar-benar masuk rekening"],
  },
  {
    id: "jemput-tamu", judul: "Jemput tamu di Waisai atau Sorong", kategori: "Perahu & diving", pelaksana: ["motoris", "abk", "front-office"],
    kapan: "Hari kedatangan tamu yang memesan transfer",
    tujuan: "Tamu dijemput tepat waktu dan selamat sampai resort.",
    langkah: [
      "H-1, Front Office mengirim jadwal tiba, nama, jumlah tamu, dan barang ke motoris",
      "Pagi hari, motoris memeriksa cuaca, mesin, bahan bakar, dan pelampung untuk semua penumpang",
      "Tiba di pelabuhan 30 menit sebelum kapal tamu sandar, bawa papan nama Bakoeria",
      "ABK membantu barang dan membagikan pelampung, jelaskan aturan keselamatan singkat",
      "Kabari Front Office saat berangkat dan saat tiba di resort",
    ],
    catatan: ["Bila cuaca tidak aman, jangan berangkat. Kabari manajer dan tamu, tunggu sampai laut aman"],
  },
  {
    id: "check-in", judul: "Check-in tamu", kategori: "Reservasi & tamu", pelaksana: ["front-office"],
    kapan: "Saat tamu tiba di resort",
    tujuan: "Tamu disambut hangat dan paham semua yang perlu diketahui.",
    langkah: [
      "Sambut tamu dengan minuman selamat datang",
      "Cocokkan nama dan pesanan, minta paspor atau KTP untuk dicatat",
      "Pastikan pembayaran sudah lunas atau catat sisa tagihan",
      "Antar ke cottage, jelaskan listrik, air, jam makan, dan cara menghubungi staf",
      "Tanyakan alergi makanan dan rencana diving atau trip, teruskan ke dapur dan Manajer",
      "Klik Tamu tiba di pesanan tamu di dashboard",
    ],
    catatan: ["Ingatkan retribusi wisata Raja Ampat bila tamu belum membayar"],
  },
  {
    id: "siapkan-cottage", judul: "Menyiapkan cottage sebelum tamu tiba", kategori: "Kamar", pelaksana: ["housekeeping"],
    kapan: "Hari kedatangan tamu, selesai sebelum pukul 14.00",
    tujuan: "Cottage bersih, lengkap, dan siap dipakai.",
    langkah: [
      "Ganti seprai, sarung bantal, dan handuk dengan yang bersih",
      "Sapu dan pel lantai, bersihkan teras dan tangga",
      "Bersihkan kamar mandi, cek air mengalir dan kloset berfungsi",
      "Isi sabun, tisu, dan air minum",
      "Nyalakan lampu dan kipas atau AC, pastikan berfungsi",
      "Laporkan kerusakan ke bagian Teknik dan catat barang yang dipakai di Stok gudang",
      "Kabari Front Office bahwa cottage siap",
    ],
    catatan: [],
  },
  {
    id: "bersih-harian", judul: "Membersihkan cottage yang terisi", kategori: "Kamar", pelaksana: ["housekeeping"],
    kapan: "Setiap pagi saat tamu keluar cottage",
    tujuan: "Cottage tetap rapi tanpa mengganggu privasi tamu.",
    langkah: [
      "Ketuk pintu dan sebut \"Housekeeping\". Jangan masuk bila ada tanda jangan diganggu",
      "Rapikan tempat tidur, buang sampah, ganti handuk bila diminta",
      "Bersihkan kamar mandi dan isi ulang perlengkapan",
      "Jangan memindahkan barang pribadi tamu",
    ],
    catatan: ["Barang tamu yang tertinggal disimpan dan dilaporkan ke Front Office"],
  },
  {
    id: "makan", judul: "Menyiapkan makanan tamu", kategori: "Dapur", pelaksana: ["juru-masak", "asisten-dapur"],
    kapan: "Setiap jam makan dan sebelum trip",
    tujuan: "Makanan aman, enak, dan tepat waktu.",
    langkah: [
      "Cek jumlah tamu dan daftar alergi dari Front Office setiap pagi",
      "Cuci tangan dan pakai celemek sebelum memasak",
      "Pisahkan talenan dan pisau untuk bahan mentah dan matang",
      "Sajikan sesuai jadwal makan yang sudah diumumkan ke tamu",
      "Siapkan lunch box paling lambat 30 menit sebelum perahu trip atau diving berangkat",
      "Simpan sisa bahan di wadah tertutup dan beri tanggal",
    ],
    catatan: ["Makanan untuk tamu alergi dimasak dan disajikan terpisah"],
  },
  {
    id: "keselamatan-perahu", judul: "Keselamatan perahu dan trip", kategori: "Perahu & diving", pelaksana: ["motoris", "abk"],
    kapan: "Setiap perjalanan perahu",
    tujuan: "Tidak ada kecelakaan di laut.",
    langkah: [
      "Periksa mesin, bahan bakar cadangan, pelampung, dan kotak P3K sebelum berangkat",
      "Pastikan jumlah penumpang tidak melebihi muatan perahu",
      "Setiap penumpang memakai pelampung selama perjalanan",
      "Bawa ponsel terisi baterai dan beri tahu Front Office tujuan serta jam kembali",
      "Batalkan atau tunda bila angin dan ombak tidak aman",
    ],
    catatan: [],
  },
  {
    id: "jadwal-diving", judul: "Mengatur jadwal diving", kategori: "Perahu & diving", pelaksana: ["manajer", "front-office", "zanclus"],
    kapan: "Saat tamu memesan diving",
    tujuan: "Tamu diving sesuai paket, sertifikat, dan kondisi laut.",
    langkah: [
      "Catat jumlah penyelam, sertifikat, paket, dan tanggal yang diinginkan",
      "Kirim ke Zanclus Dive Center paling lambat H-1",
      "Konfirmasi jam berangkat, titik selam, dan kebutuhan alat ke tamu",
      "Siapkan lunch box bersama dapur",
      "Setelah selesai, catat paket dan pembayaran diving di pesanan tamu",
    ],
    catatan: ["Keputusan aman atau tidak menyelam ada di divemaster Zanclus"],
  },
  {
    id: "check-out", judul: "Check-out tamu", kategori: "Reservasi & tamu", pelaksana: ["front-office"],
    kapan: "Hari kepulangan tamu",
    tujuan: "Tamu pulang tanpa tagihan tertinggal dan meninggalkan kesan baik.",
    langkah: [
      "Cek semua tagihan (kamar, makan tambahan, diving, trip, transfer) di pesanan",
      "Terima pelunasan dan catat di dashboard",
      "Periksa cottage bersama housekeeping, cari barang tertinggal atau kerusakan",
      "Koordinasikan jadwal antar ke Waisai atau Sorong dengan motoris",
      "Ucapkan terima kasih dan minta tamu memberi ulasan di Google",
      "Klik Tamu pulang di pesanan tamu di dashboard",
    ],
    catatan: [],
  },
  {
    id: "keluhan", judul: "Menangani keluhan tamu", kategori: "Reservasi & tamu", pelaksana: ["front-office", "manajer"],
    kapan: "Saat tamu menyampaikan keluhan",
    tujuan: "Keluhan selesai di tempat sebelum menjadi ulasan buruk.",
    langkah: [
      "Dengarkan sampai selesai tanpa memotong",
      "Minta maaf dan ulangi masalahnya untuk memastikan paham",
      "Selesaikan saat itu juga bila bisa, atau sebutkan kapan akan selesai",
      "Laporkan ke manajer untuk keluhan yang menyangkut uang, keselamatan, atau tidak bisa diselesaikan",
      "Datangi tamu lagi untuk memastikan masalah sudah beres",
    ],
    catatan: ["Catat keluhan dan penyelesaiannya di laporan mingguan manajer"],
  },
  {
    id: "listrik-air", judul: "Listrik dan air", kategori: "Teknik", pelaksana: ["teknik"],
    kapan: "Setiap hari dan saat ada gangguan",
    tujuan: "Listrik dan air tersedia setiap saat ada tamu.",
    langkah: [
      "Pagi hari, cek bahan bakar dan oli genset serta tekanan air",
      "Nyalakan genset sesuai jadwal yang ditetapkan manajer",
      "Catat pemakaian bahan bakar setiap hari",
      "Bila listrik atau air mati, kabari Front Office dan manajer, lalu perbaiki",
      "Servis ringan genset dan pompa setiap minggu",
    ],
    catatan: [],
  },
  {
    id: "stok-belanja", judul: "Stok gudang dan belanja", kategori: "Keuangan & gudang", pelaksana: ["admin", "manajer"],
    kapan: "Setiap hari untuk pencatatan, setiap minggu untuk belanja",
    tujuan: "Barang tidak pernah habis saat dibutuhkan dan belanja tercatat.",
    langkah: [
      "Catat setiap barang masuk dan keluar di menu Stok gudang",
      "Setiap minggu, cek barang yang di bawah stok minimum",
      "Susun daftar belanja dan minta persetujuan manajer",
      "Belanja, simpan nota, lalu catat pengeluaran di menu Keuangan",
    ],
    catatan: ["Belanja di atas batas yang disepakati perlu persetujuan pemilik"],
  },
  {
    id: "kas-harian", judul: "Kas harian dan tutup buku", kategori: "Keuangan & gudang", pelaksana: ["admin"],
    kapan: "Setiap sore",
    tujuan: "Uang tunai selalu cocok dengan catatan.",
    langkah: [
      "Hitung uang tunai di kas",
      "Cocokkan dengan pemasukan dan pengeluaran hari itu di menu Keuangan",
      "Catat selisih bila ada dan laporkan ke manajer",
      "Simpan kas dan nota di tempat terkunci",
    ],
    catatan: [],
  },
  {
    id: "darurat", judul: "Keadaan darurat", kategori: "Darurat", pelaksana: ["manajer", "front-office", "motoris", "teknik"],
    kapan: "Cedera, sakit, kecelakaan selam, kebakaran, atau cuaca buruk",
    tujuan: "Korban segera ditolong dan semua orang aman.",
    langkah: [
      "Amankan diri dan tamu lebih dulu, jauhkan dari bahaya",
      "Berikan pertolongan pertama dengan kotak P3K",
      "Kabari manajer segera",
      "Untuk kecelakaan selam, ikuti instruksi divemaster Zanclus",
      "Bila perlu dibawa ke fasilitas kesehatan, siapkan perahu dan antar ke Waisai",
      "Hubungi keluarga atau kontak darurat tamu",
      "Catat kejadian, waktu, dan tindakan yang diambil",
    ],
    catatan: ["Tempel nomor darurat (puskesmas, rumah sakit, polisi, pemilik, Zanclus) di meja Front Office"],
  },
  {
    id: "ulasan", judul: "Tindak lanjut setelah tamu pulang", kategori: "Reservasi & tamu", pelaksana: ["front-office"],
    kapan: "1 sampai 2 hari setelah check-out",
    tujuan: "Lebih banyak ulasan baik dan tamu kembali lagi.",
    langkah: [
      "Kirim ucapan terima kasih lewat WhatsApp atau email",
      "Sertakan tautan ulasan Google",
      "Balas setiap ulasan yang masuk, baik maupun buruk",
    ],
    catatan: [],
  },
];

const teks = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const daftar = (v: unknown) => (Array.isArray(v) ? v.map((x) => teks(x, 400)).filter(Boolean).slice(0, 30) : []);

export function rapikanSop(v: unknown): Sop[] {
  if (!Array.isArray(v)) return SOP_BAWAAN.map((x) => ({ ...x }));
  const hasil = v.slice(0, MAKS_SOP).map((x, i) => {
    const o = (x ?? {}) as Record<string, unknown>;
    return {
      id: teks(o.id, 40).replace(/[^a-z0-9-]/gi, "").toLowerCase() || `sop-${i + 1}`,
      judul: teks(o.judul, 120) || "SOP baru",
      kategori: teks(o.kategori, 60),
      pelaksana: Array.isArray(o.pelaksana) ? [...new Set(o.pelaksana.map((p) => teks(p, 40)).filter(Boolean))].slice(0, 15) : [],
      kapan: teks(o.kapan, 200),
      tujuan: teks(o.tujuan, 400),
      langkah: daftar(o.langkah),
      catatan: daftar(o.catatan),
    };
  });
  const dipakai = new Set<string>();
  for (const s of hasil) { let id = s.id, n = 2; while (dipakai.has(id)) id = `${s.id}-${n++}`; s.id = id; dipakai.add(id); }
  return hasil;
}
