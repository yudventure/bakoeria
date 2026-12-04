"use client";

import { useState } from "react";
import { KATEGORI_SOP, MAKS_SOP, type Sop } from "@/lib/sop";
import type { Jabatan } from "@/lib/struktur";
import { api } from "../api";
import { Bidang, cx, Kartu, masukan, Pil, Tombol, useToast } from "../ui";

const baris = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** Daftar SOP: saring per kategori atau SOP milik jabatan pegawai, baca langkahnya, dan (pemilik, manajer) ubah. */
export default function DaftarSop({ sop, setSop, jabatan, sayaId, bolehUbah }: { sop: Sop[]; setSop: (s: Sop[]) => void; jabatan: Jabatan[]; sayaId: Set<string>; bolehUbah: boolean }) {
  const toast = useToast();
  const [saring, setSaring] = useState<string>(sayaId.size ? "saya" : "semua");
  const [ubah, setUbah] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const nama = Object.fromEntries(jabatan.map((j) => [j.id, j.nama]));
  const milikSaya = (s: Sop) => s.pelaksana.some((p) => sayaId.has(p));
  const kategori = [...new Set([...KATEGORI_SOP, ...sop.map((s) => s.kategori).filter(Boolean)])].filter((k) => sop.some((s) => s.kategori === k));
  const tampil = sop.filter((s) => (saring === "semua" ? true : saring === "saya" ? milikSaya(s) : s.kategori === saring));

  async function simpan(baru: Sop[], pesan: string) {
    setSibuk(true);
    try {
      const r = await api<{ sop: Sop[] }>("/api/sop", { method: "PUT", body: { sop: baru } });
      setSop(r.sop);
      setUbah(null);
      toast(pesan);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menyimpan", "galat");
    } finally {
      setSibuk(false);
    }
  }
  function tambah() {
    const id = `sop-${Date.now().toString(36)}`;
    setSop([...sop, { id, judul: "SOP baru", kategori: saring !== "semua" && saring !== "saya" ? saring : KATEGORI_SOP[0], pelaksana: [], kapan: "", tujuan: "", langkah: [], catatan: [] }]);
    setSaring("semua");
    setUbah(id);
    requestAnimationFrame(() => document.getElementById(`sop-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const chip = (k: string, label: string, n: number) => (
    <button key={k} type="button" onClick={() => setSaring(k)} aria-pressed={saring === k}
      className={cx("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold transition", saring === k ? "bg-panel-utama text-white" : "bg-white text-panel-tinta ring-1 ring-panel-garis hover:ring-panel-utama/40")}>
      {label} <span className="opacity-70">{n}</span>
    </button>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap gap-2">
          {sayaId.size > 0 && chip("saya", "SOP saya", sop.filter(milikSaya).length)}
          {chip("semua", "Semua", sop.length)}
          {kategori.map((k) => chip(k, k, sop.filter((s) => s.kategori === k).length))}
        </div>
        {bolehUbah && sop.length < MAKS_SOP && <Tombol onClick={tambah} disabled={sibuk}>+ Tambah SOP</Tombol>}
      </div>
      {!tampil.length && <p className="rounded-2xl bg-white p-5 text-sm text-panel-redup ring-1 ring-panel-garis">Belum ada SOP di sini.</p>}
      {tampil.map((s) => ubah === s.id
        ? <FormSop key={s.id} s={s} jabatan={jabatan} sibuk={sibuk}
            batal={() => { setUbah(null); api<{ sop: Sop[] }>("/api/sop").then((r) => setSop(r.sop)).catch(() => {}); }}
            simpan={(b) => simpan(sop.map((x) => (x.id === s.id ? b : x)), "SOP disimpan")}
            hapus={() => { if (window.confirm(`Hapus SOP ${s.judul}?`)) simpan(sop.filter((x) => x.id !== s.id), "SOP dihapus"); }} />
        : (
          <details key={s.id} id={`sop-${s.id}`} className={cx("group scroll-mt-28 rounded-3xl bg-white shadow-panel ring-1", milikSaya(s) ? "ring-panel-utama/40" : "ring-panel-garis")}>
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[17px] font-bold">{s.judul}</span>
                  {s.kategori && <Pil>{s.kategori}</Pil>}
                  {milikSaya(s) && <Pil nada="biru">SOP Anda</Pil>}
                </span>
                <span className="mt-1 block text-sm text-panel-redup">{s.pelaksana.map((p) => nama[p]).filter(Boolean).join(", ") || "Pelaksana belum diisi"}</span>
              </span>
              <span className="text-sm font-bold text-panel-utama group-open:hidden">Lihat langkah</span>
              <span className="hidden text-sm font-bold text-panel-utama group-open:inline">Tutup</span>
            </summary>
            <div className="grid gap-4 px-5 pb-5 sm:px-6 sm:pb-6">
              {s.tujuan && <p className="text-[15px] leading-relaxed"><b>Tujuan</b> {s.tujuan}</p>}
              {s.kapan && <p className="text-sm text-panel-redup">Kapan <b className="text-panel-tinta">{s.kapan}</b></p>}
              {s.langkah.length > 0 && (
                <ol className="grid gap-2">
                  {s.langkah.map((l, i) => (
                    <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-panel-utama text-xs font-bold text-white">{i + 1}</span>
                      <span className="pt-0.5">{l}</span>
                    </li>
                  ))}
                </ol>
              )}
              {s.catatan.length > 0 && (
                <div className="rounded-2xl bg-panel-kuning-lembut px-4 py-3 text-sm text-panel-tinta">
                  {s.catatan.map((c, i) => <p key={i}>{c}</p>)}
                </div>
              )}
              {bolehUbah && <div><Tombol varian="garis" kecil onClick={() => setUbah(s.id)}>Ubah SOP</Tombol></div>}
            </div>
          </details>
        ))}
    </div>
  );
}

function FormSop({ s, jabatan, sibuk, simpan, batal, hapus }: { s: Sop; jabatan: Jabatan[]; sibuk: boolean; simpan: (s: Sop) => void; batal: () => void; hapus: () => void }) {
  const [f, setF] = useState({ ...s, langkahT: s.langkah.join("\n"), catatanT: s.catatan.join("\n") });
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x });
  const area = `${masukan} min-h-[110px]`;
  return (
    <Kartu className="ring-2 ring-panel-utama" judul={`Ubah ${s.judul}`} ket="Satu langkah per baris, berurutan.">
      <div id={`sop-${s.id}`} className="grid scroll-mt-28 gap-4 sm:grid-cols-2">
        <Bidang label="Judul SOP"><input className={masukan} maxLength={120} value={f.judul} onChange={(e) => set({ judul: e.target.value })} /></Bidang>
        <Bidang label="Kategori">
          <input className={masukan} list="kategori-sop" maxLength={60} value={f.kategori} onChange={(e) => set({ kategori: e.target.value })} />
          <datalist id="kategori-sop">{KATEGORI_SOP.map((k) => <option key={k} value={k} />)}</datalist>
        </Bidang>
        <Bidang label="Kapan dijalankan" className="sm:col-span-2"><input className={masukan} maxLength={200} value={f.kapan} onChange={(e) => set({ kapan: e.target.value })} /></Bidang>
        <Bidang label="Tujuan" className="sm:col-span-2"><input className={masukan} maxLength={400} value={f.tujuan} onChange={(e) => set({ tujuan: e.target.value })} /></Bidang>
        <Bidang label="Langkah"><textarea className={`${area} min-h-[180px]`} value={f.langkahT} onChange={(e) => set({ langkahT: e.target.value })} /></Bidang>
        <Bidang label="Catatan penting"><textarea className={`${area} min-h-[180px]`} value={f.catatanT} onChange={(e) => set({ catatanT: e.target.value })} /></Bidang>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-bold">Pelaksana</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {jabatan.map((j) => (
              <label key={j.id} className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" className="size-4" checked={f.pelaksana.includes(j.id)} onChange={(e) => set({ pelaksana: e.target.checked ? [...f.pelaksana, j.id] : f.pelaksana.filter((x) => x !== j.id) })} /> {j.nama}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Tombol onClick={() => simpan({ id: f.id, judul: f.judul, kategori: f.kategori, pelaksana: f.pelaksana, kapan: f.kapan, tujuan: f.tujuan, langkah: baris(f.langkahT), catatan: baris(f.catatanT) })} disabled={sibuk || !f.judul.trim()}>{sibuk ? "Menyimpan…" : "Simpan"}</Tombol>
        <Tombol varian="garis" onClick={batal} disabled={sibuk}>Batal</Tombol>
        <Tombol varian="hantu" className="text-panel-merah" onClick={hapus} disabled={sibuk}>Hapus SOP</Tombol>
      </div>
    </Kartu>
  );
}
