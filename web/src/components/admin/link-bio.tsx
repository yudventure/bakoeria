"use client";

import { MAKS_PILIHAN_BIO, MAKS_TOMBOL_BIO, urlBioSah, type PilihanBio, type TombolBio } from "@/lib/link-bio";
import { Bidang, Kartu, masukan } from "./ui";

/**
 * Tombol di halaman link bio (bakoeria.com/links). Tombol pertama tampil paling menonjol.
 * Disimpan bersama Pengaturan lain lewat tombol Simpan di atas halaman.
 */
export default function PengaturanLinkBio({ nilai, ubah, boleh, asal }: { nilai: TombolBio[]; ubah: (v: TombolBio[]) => void; boleh: boolean; asal: string }) {
  const set = (i: number, x: Partial<TombolBio>) => ubah(nilai.map((t, j) => (j === i ? { ...t, ...x } : t)));
  const geser = (i: number, n: number) => {
    const j = i + n;
    if (j < 0 || j >= nilai.length) return;
    const baru = [...nilai];
    [baru[i], baru[j]] = [baru[j], baru[i]];
    ubah(baru);
  };
  const setPilihan = (i: number, daftar: PilihanBio[]) => set(i, { pilihan: daftar });
  const kecil = "rounded-lg px-2 py-1 text-sm font-bold text-panel-utama underline disabled:opacity-40 disabled:no-underline";
  return (
    <Kartu
      judul="Link bio media sosial"
      ket="Tombol di halaman bakoeria.com/links, yang ditempel di bio Instagram, TikTok, dan Facebook. Tombol pertama tampil paling menonjol. Ikon dipilih otomatis dari alamatnya. Ikon WhatsApp, Instagram, TikTok, dan Facebook di bawah tombol diambil dari Website, Kontak. Simpan dengan tombol Simpan di atas."
      aksi={<a href={`${asal}/links`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-panel-utama underline">Buka halaman</a>}
    >
      <div className="grid gap-4">
        {nilai.map((t, i) => {
          const salah = t.url.trim() !== "" && !urlBioSah(t.url.trim());
          return (
            <div key={i} className="grid gap-3 rounded-2xl bg-panel-latar p-4 sm:grid-cols-2">
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <b className="text-sm">Tombol {i + 1}{i === 0 ? " (utama)" : ""}</b>
                <div className="flex flex-wrap items-center gap-1">
                  <label className="mr-2 flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-4" disabled={!boleh} checked={t.aktif} onChange={(e) => set(i, { aktif: e.target.checked })} /> Tampil</label>
                  <button type="button" className={kecil} disabled={!boleh || i === 0} onClick={() => geser(i, -1)}>Naik</button>
                  <button type="button" className={kecil} disabled={!boleh || i === nilai.length - 1} onClick={() => geser(i, 1)}>Turun</button>
                  <button type="button" className={`${kecil} text-panel-merah`} disabled={!boleh} onClick={() => ubah(nilai.filter((_, j) => j !== i))}>Hapus</button>
                </div>
              </div>
              <Bidang label="Judul tombol"><input className={masukan} disabled={!boleh} maxLength={60} value={t.judul} onChange={(e) => set(i, { judul: e.target.value })} /></Bidang>
              <Bidang label="Keterangan kecil"><input className={masukan} disabled={!boleh} maxLength={80} value={t.ket} onChange={(e) => set(i, { ket: e.target.value })} /></Bidang>
              <div className="sm:col-span-2">
                <Bidang
                  label="Tautan"
                  ket={salah ? <span className="font-bold text-panel-merah">Tautan belum benar. Pakai alamat lengkap yang diawali https://, atau jalur di website seperti /#pesan.</span> : "Alamat lengkap (https://…), atau jalur di website ini seperti /#pesan untuk formulir pesan."}
                >
                  <input className={`${masukan} font-mono text-sm`} disabled={!boleh} inputMode="url" placeholder="https://" value={t.url} onChange={(e) => set(i, { url: e.target.value })} />
                </Bidang>
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <b className="text-sm">Pilihan tarik-turun</b>
                <p className="text-sm text-panel-redup">Opsional. Bila diisi, tombol membuka daftar pilihan, misalnya satu baris per cottage di Airbnb. Tautan tombol di atas menjadi baris terakhir, See all cottages.</p>
                {(t.pilihan ?? []).map((q, k) => {
                  const salahQ = q.url.trim() !== "" && !urlBioSah(q.url.trim());
                  const ubahQ = (x: Partial<PilihanBio>) => setPilihan(i, (t.pilihan ?? []).map((y, m) => (m === k ? { ...y, ...x } : y)));
                  return (
                    <div key={k} className="grid gap-2 rounded-xl bg-white p-3 ring-1 ring-panel-garis sm:grid-cols-[1fr_1.4fr_auto] sm:items-center">
                      <input className={masukan} disabled={!boleh} maxLength={60} placeholder="Nama pilihan" aria-label={`Nama pilihan ${k + 1}`} value={q.judul} onChange={(e) => ubahQ({ judul: e.target.value })} />
                      <input className={`${masukan} font-mono text-sm ${salahQ ? "ring-2 ring-panel-merah" : ""}`} disabled={!boleh} inputMode="url" placeholder="https://" aria-label={`Tautan pilihan ${k + 1}`} value={q.url} onChange={(e) => ubahQ({ url: e.target.value })} />
                      <button type="button" className={`${kecil} text-panel-merah`} disabled={!boleh} onClick={() => setPilihan(i, (t.pilihan ?? []).filter((_, m) => m !== k))}>Hapus</button>
                    </div>
                  );
                })}
                {boleh && (t.pilihan ?? []).length < MAKS_PILIHAN_BIO && (
                  <button type="button" className="justify-self-start text-sm font-bold text-panel-utama underline" onClick={() => setPilihan(i, [...(t.pilihan ?? []), { judul: "", url: "https://" }])}>+ Tambah pilihan</button>
                )}
              </div>
            </div>
          );
        })}
        {boleh && nilai.length < MAKS_TOMBOL_BIO && (
          <button type="button" className="justify-self-start text-sm font-bold text-panel-utama underline" onClick={() => ubah([...nilai, { judul: "", ket: "", url: "https://", aktif: true }])}>+ Tambah tombol</button>
        )}
      </div>
    </Kartu>
  );
}
