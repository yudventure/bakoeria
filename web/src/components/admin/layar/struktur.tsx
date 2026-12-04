"use client";

import { useEffect, useMemo, useState } from "react";
import { LABEL_PERAN, PERAN, type Peran } from "@/lib/peran";
import { jabatanAkun, LABEL_JENIS, MAKS_JABATAN, type Jabatan, type JenisJabatan } from "@/lib/struktur";
import type { Sop } from "@/lib/sop";
import { api } from "../api";
import DaftarSop from "./sop";
import { useData } from "../data";
import { Bidang, cx, Galat, Kartu, masukan, Memuat, Pil, Tombol, useToast } from "../ui";

const NADA_JENIS: Record<JenisJabatan, "hijau" | "kuning" | "emas"> = { tetap: "hijau", paruh: "kuning", mitra: "emas" };
const baris = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/**
 * Struktur organisasi dan job description. Semua pegawai bisa membuka menu ini untuk
 * melihat posisinya, atasannya, dan tugasnya. Jabatan yang perannya sama dengan akun
 * yang masuk ditandai "Posisi Anda". Pemilik dan manajer bisa mengubah isinya.
 */
export default function Struktur() {
  const { akun } = useData();
  const toast = useToast();
  const [data, setData] = useState<Jabatan[] | null>(null);
  const [bolehUbah, setBolehUbah] = useState(false);
  const [galat, setGalat] = useState("");
  const [ubah, setUbah] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [sop, setSop] = useState<Sop[]>([]);
  const [tab, setTab] = useState<"struktur" | "sop">("struktur");

  useEffect(() => {
    api<{ struktur: Jabatan[]; bolehUbah: boolean }>("/api/struktur").then((r) => { setData(r.struktur); setBolehUbah(r.bolehUbah); }).catch((e) => setGalat(e.message));
    api<{ sop: Sop[] }>("/api/sop").then((r) => setSop(r.sop)).catch(() => {});
  }, []);

  const nama = useMemo(() => Object.fromEntries((data ?? []).map((j) => [j.id, j.nama])), [data]);
  if (galat) return <Galat pesan={galat} />;
  if (!data) return <Memuat />;

  const milikku = jabatanAkun(data, akun.email, akun.peran);
  const sayaId = new Set(milikku.map((j) => j.id));
  const anak = (id: string) => data.filter((j) => j.atasan === id);
  const puncak = data.filter((j) => !j.atasan);
  const tetap = data.filter((j) => j.jenis === "tetap" && !j.peran.includes("pemilik")).reduce((n, j) => n + j.orang, 0);

  async function simpan(baru: Jabatan[], pesan: string) {
    setSibuk(true);
    try {
      const r = await api<{ struktur: Jabatan[] }>("/api/struktur", { method: "PUT", body: { struktur: baru } });
      setData(r.struktur);
      setUbah(null);
      toast(pesan);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menyimpan", "galat");
    } finally {
      setSibuk(false);
    }
  }
  function tambah() {
    const id = `jabatan-${Date.now().toString(36)}`;
    const j: Jabatan = { id, nama: "Jabatan baru", bagian: "", atasan: data!.find((x) => x.id === "manajer")?.id ?? "", orang: 1, jenis: "tetap", peran: ["staf"], akun: [], jam: "", ringkasan: "", harian: [], mingguan: [], tanggungJawab: [], ukuran: [] };
    setData([...data!, j]);
    setUbah(id);
    requestAnimationFrame(() => document.getElementById(`jab-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const lihat = (id: string) => { const el = document.getElementById(`jab-${id}`) as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } };

  const Pohon = ({ id, dalam }: { id: string; dalam: number }) => {
    const j = data.find((x) => x.id === id)!;
    const sub = anak(id).filter((x) => x.jenis === "tetap");
    const saya = sayaId.has(j.id);
    return (
      <li className="min-w-0">
        <a href={`#jab-${j.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`jab-${j.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
          className={cx("block rounded-2xl px-4 py-3 ring-1 transition hover:ring-panel-utama/50", saya ? "bg-panel-utama text-white ring-panel-utama" : j.jenis === "mitra" ? "border border-dashed border-panel-garis bg-panel-latar ring-transparent" : "bg-white ring-panel-garis")}>
          <span className="block text-[15px] font-bold">{j.nama}{saya && <span className="ml-2 text-xs font-bold opacity-90">Posisi Anda</span>}</span>
          <span className={cx("block text-sm", saya ? "text-white/80" : "text-panel-redup")}>{j.jenis === "mitra" ? LABEL_JENIS.mitra : `${j.orang} orang`}{j.bagian ? ` · ${j.bagian}` : ""}</span>
        </a>
        {sub.length > 0 && dalam < 6 && (
          <ul className="mt-3 grid gap-3 border-l-2 border-panel-garis pl-4">
            {sub.map((s) => <Pohon key={s.id} id={s.id} dalam={dalam + 1} />)}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Struktur & SOP</h1>
          <p className="mt-1 text-sm text-panel-redup">Posisi, atasan langsung, job description, dan SOP setiap pegawai Bakoeria. {tetap} karyawan tetap, {sop.length} SOP.</p>
        </div>
        {tab === "struktur" && bolehUbah && data.length < MAKS_JABATAN && <Tombol onClick={tambah} disabled={sibuk}>+ Tambah jabatan</Tombol>}
      </div>

      <div role="tablist" aria-label="Isi halaman" className="flex w-fit gap-1 rounded-full bg-white p-1 ring-1 ring-panel-garis">
        {([["struktur", "Struktur & job description"], ["sop", "SOP"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx("rounded-full px-4 py-2 text-sm font-bold transition", tab === k ? "bg-panel-utama text-white" : "text-panel-tinta hover:bg-panel-lembut")}>{l}</button>
        ))}
      </div>

      <Kartu judul="Posisi Anda" ket={milikku.length ? "Jabatan Anda di Bakoeria. Klik untuk membaca job description." : "Akun Anda belum terhubung ke jabatan mana pun. Minta Manajer Resort mencantumkan email akun Anda di job description jabatan Anda."}>
        {milikku.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {milikku.map((j) => (
              <a key={j.id} href={`#jab-${j.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`jab-${j.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                className="rounded-full bg-panel-utama px-4 py-2 text-sm font-bold text-white hover:bg-panel-utama-2">{j.nama}{j.atasan ? `, melapor ke ${nama[j.atasan]}` : ""}</a>
            ))}
          </div>
        )}
        {milikku.length > 0 && sop.some((s) => s.pelaksana.some((p) => sayaId.has(p))) && (
          <div className="mt-4">
            <p className="text-sm font-bold">SOP yang Anda jalankan</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sop.filter((s) => s.pelaksana.some((p) => sayaId.has(p))).map((s) => (
                <button key={s.id} type="button" onClick={() => { setTab("sop"); requestAnimationFrame(() => { const el = document.getElementById(`sop-${s.id}`) as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } }); }}
                  className="rounded-full bg-panel-lembut px-3.5 py-1.5 text-sm font-bold text-panel-tinta hover:bg-panel-garis">{s.judul}</button>
              ))}
            </div>
          </div>
        )}
      </Kartu>

      {tab === "sop" ? <DaftarSop sop={sop} setSop={setSop} jabatan={data} sayaId={sayaId} bolehUbah={bolehUbah} /> : <>
      <Kartu judul="Bagan organisasi" ket="Garis dari atas ke bawah menunjukkan siapa membawahi siapa.">
        <div className="hidden md:block"><BaganKlasik data={data} sayaId={sayaId} /></div>
        <ul className="grid gap-3 md:hidden">{puncak.filter((j) => j.jenis === "tetap").map((j) => <Pohon key={j.id} id={j.id} dalam={0} />)}</ul>
        {data.some((j) => j.jenis !== "tetap") && (
          <div className="mt-6 rounded-2xl border border-dashed border-panel-garis bg-panel-latar p-4">
            <p className="text-sm font-bold">Mitra luar dan paruh waktu</p>
            <p className="text-sm text-panel-redup">Bukan karyawan tetap. Dikoordinasikan oleh {nama[data.find((j) => j.jenis !== "tetap")?.atasan ?? ""] ?? "Manajer Resort"}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.filter((j) => j.jenis !== "tetap").map((j) => (
                <a key={j.id} href={`#jab-${j.id}`} onClick={(e) => { e.preventDefault(); lihat(j.id); }} className="rounded-xl bg-white px-3.5 py-2 text-sm ring-1 ring-panel-garis hover:ring-panel-utama/50"><b>{j.nama}</b> <span className="text-panel-redup">· {LABEL_JENIS[j.jenis]}</span></a>
              ))}
            </div>
          </div>
        )}
      </Kartu>

      <div className="grid gap-4">
        <h2 className="text-lg font-bold">Job description</h2>
        {data.map((j) => ubah === j.id
          ? <FormJabatan key={j.id} j={j} semua={data} sibuk={sibuk}
              batal={() => { setUbah(null); api<{ struktur: Jabatan[] }>("/api/struktur").then((r) => setData(r.struktur)).catch(() => {}); }}
              simpan={(b) => simpan(data.map((x) => (x.id === j.id ? b : x)), "Job description disimpan")}
              hapus={() => { if (window.confirm(`Hapus jabatan ${j.nama}? Bawahannya akan pindah ke puncak bagan.`)) simpan(data.filter((x) => x.id !== j.id), "Jabatan dihapus"); }} />
          : <KartuJabatan key={j.id} j={j} atasan={nama[j.atasan] ?? ""} bawahan={anak(j.id).map((x) => x.nama)} saya={sayaId.has(j.id)} ubah={bolehUbah ? () => setUbah(j.id) : undefined} />)}
      </div>
      </>}
    </div>
  );
}

function Daftar({ judul, isi }: { judul: string; isi: string[] }) {
  if (!isi.length) return null;
  return (
    <div className="min-w-0">
      <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-panel-utama-2">{judul}</h4>
      <ul className="mt-2 grid gap-1.5 text-[14.5px] leading-relaxed">
        {isi.map((x, i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-panel-utama-2" />{x}</li>)}
      </ul>
    </div>
  );
}

function KartuJabatan({ j, atasan, bawahan, saya, ubah }: { j: Jabatan; atasan: string; bawahan: string[]; saya: boolean; ubah?: () => void }) {
  return (
    <details id={`jab-${j.id}`} open={saya} className={cx("group scroll-mt-28 rounded-3xl bg-white shadow-panel ring-1", saya ? "ring-2 ring-panel-utama" : "ring-panel-garis")}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[17px] font-bold">{j.nama}</span>
            <Pil nada={NADA_JENIS[j.jenis]}>{LABEL_JENIS[j.jenis]}</Pil>
            {saya && <Pil nada="biru">Posisi Anda</Pil>}
          </span>
          <span className="mt-1 block text-sm text-panel-redup">{[j.bagian, j.jenis !== "mitra" ? `${j.orang} orang` : "", atasan ? `melapor ke ${atasan}` : ""].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="text-sm font-bold text-panel-utama group-open:hidden">Lihat tugas</span>
        <span className="hidden text-sm font-bold text-panel-utama group-open:inline">Tutup</span>
      </summary>
      <div className="grid gap-5 px-5 pb-5 sm:px-6 sm:pb-6">
        {j.ringkasan && <p className="text-[15px] leading-relaxed">{j.ringkasan}</p>}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-panel-redup">
          {j.jam && <span>Jam kerja <b className="text-panel-tinta">{j.jam}</b></span>}
          {bawahan.length > 0 && <span>Membawahi <b className="text-panel-tinta">{bawahan.join(", ")}</b></span>}
          {j.peran.length > 0 && <span>Akun dashboard <b className="text-panel-tinta">{j.peran.map((p) => LABEL_PERAN[p]).join(", ")}</b></span>}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Daftar judul="Tugas harian" isi={j.harian} />
          <Daftar judul="Tugas mingguan" isi={j.mingguan} />
          <Daftar judul="Tanggung jawab" isi={j.tanggungJawab} />
          <Daftar judul="Ukuran keberhasilan" isi={j.ukuran} />
        </div>
        {ubah && <div><Tombol varian="garis" kecil onClick={ubah}>Ubah job description</Tombol></div>}
      </div>
    </details>
  );
}

function FormJabatan({ j, semua, sibuk, simpan, batal, hapus }: { j: Jabatan; semua: Jabatan[]; sibuk: boolean; simpan: (j: Jabatan) => void; batal: () => void; hapus: () => void }) {
  const [f, setF] = useState({ ...j, akunT: j.akun.join("\n"), harianT: j.harian.join("\n"), mingguanT: j.mingguan.join("\n"), tjT: j.tanggungJawab.join("\n"), ukuranT: j.ukuran.join("\n") });
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x });
  const kirim = () => simpan({ id: f.id, nama: f.nama, bagian: f.bagian, atasan: f.atasan, orang: f.orang, jenis: f.jenis, peran: f.peran, akun: baris(f.akunT), jam: f.jam, ringkasan: f.ringkasan, harian: baris(f.harianT), mingguan: baris(f.mingguanT), tanggungJawab: baris(f.tjT), ukuran: baris(f.ukuranT) });
  const area = `${masukan} min-h-[110px]`;
  return (
    <Kartu className="scroll-mt-28 ring-2 ring-panel-utama" judul={`Ubah ${j.nama}`} ket="Satu tugas per baris.">
      <div id={`jab-${j.id}`} className="grid gap-4 sm:grid-cols-2">
        <Bidang label="Nama jabatan"><input className={masukan} maxLength={80} value={f.nama} onChange={(e) => set({ nama: e.target.value })} /></Bidang>
        <Bidang label="Bagian"><input className={masukan} maxLength={60} value={f.bagian} onChange={(e) => set({ bagian: e.target.value })} /></Bidang>
        <Bidang label="Atasan langsung">
          <select className={masukan} value={f.atasan} onChange={(e) => set({ atasan: e.target.value })}>
            <option value="">Tidak ada (puncak bagan)</option>
            {semua.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select>
        </Bidang>
        <div className="grid grid-cols-2 gap-4">
          <Bidang label="Jumlah orang"><input className={masukan} type="number" min={0} max={50} value={f.orang} onChange={(e) => set({ orang: Number(e.target.value) })} /></Bidang>
          <Bidang label="Status">
            <select className={masukan} value={f.jenis} onChange={(e) => set({ jenis: e.target.value as JenisJabatan })}>
              {(Object.keys(LABEL_JENIS) as JenisJabatan[]).map((k) => <option key={k} value={k}>{LABEL_JENIS[k]}</option>)}
            </select>
          </Bidang>
        </div>
        <Bidang label="Jam kerja" className="sm:col-span-2"><input className={masukan} maxLength={120} value={f.jam} onChange={(e) => set({ jam: e.target.value })} /></Bidang>
        <Bidang label="Ringkasan peran" className="sm:col-span-2"><textarea className={area} maxLength={500} value={f.ringkasan} onChange={(e) => set({ ringkasan: e.target.value })} /></Bidang>
        <Bidang label="Tugas harian"><textarea className={area} value={f.harianT} onChange={(e) => set({ harianT: e.target.value })} /></Bidang>
        <Bidang label="Tugas mingguan"><textarea className={area} value={f.mingguanT} onChange={(e) => set({ mingguanT: e.target.value })} /></Bidang>
        <Bidang label="Tanggung jawab"><textarea className={area} value={f.tjT} onChange={(e) => set({ tjT: e.target.value })} /></Bidang>
        <Bidang label="Ukuran keberhasilan"><textarea className={area} value={f.ukuranT} onChange={(e) => set({ ukuranT: e.target.value })} /></Bidang>
        <Bidang label="Email akun pegawai di jabatan ini" ket="Satu email per baris, sama dengan email masuk dashboard. Pegawai ini melihat jabatan ini sebagai Posisi Anda." className="sm:col-span-2"><textarea className={`${masukan} min-h-[80px] font-mono text-sm`} value={f.akunT} onChange={(e) => set({ akunT: e.target.value })} placeholder="nama@email.com" /></Bidang>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-bold">Peran akun dashboard untuk jabatan ini</legend>
          <p className="mt-1 text-sm text-panel-redup">Untuk acuan saat membuat akun di Pengguna & peran. Bila email belum dicantumkan, akun dengan peran ini (kecuali Staf) melihat jabatan ini sebagai Posisi Anda.</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {PERAN.filter((p) => p !== "developer").map((p: Peran) => (
              <label key={p} className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" className="size-4" checked={f.peran.includes(p)} onChange={(e) => set({ peran: e.target.checked ? [...f.peran, p] : f.peran.filter((x) => x !== p) })} /> {LABEL_PERAN[p]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Tombol onClick={kirim} disabled={sibuk || !f.nama.trim()}>{sibuk ? "Menyimpan…" : "Simpan"}</Tombol>
        <Tombol varian="garis" onClick={batal} disabled={sibuk}>Batal</Tombol>
        <Tombol varian="hantu" className="text-panel-merah" onClick={hapus} disabled={sibuk}>Hapus jabatan</Tombol>
      </div>
    </Kartu>
  );
}

/** Garis bagan klasik: garis turun dari atasan, garis mendatar ke semua bawahan, lalu garis turun ke tiap kotak. */
const GAYA_BAGAN = `
.bagan ul{display:flex;justify-content:center;position:relative;padding-top:28px;margin:0}
.bagan>ul{padding-top:0}
.bagan li{list-style:none;position:relative;padding:28px 8px 0;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center}
.bagan li::before,.bagan li::after{content:"";position:absolute;top:0;right:50%;width:50%;height:28px;border-top:2px solid #c9d2db}
.bagan li::after{right:auto;left:50%;border-left:2px solid #c9d2db}
.bagan li:only-child{padding-top:0}
.bagan li:only-child::before,.bagan li:only-child::after{display:none}
.bagan li:first-child::before,.bagan li:last-child::after{border:0 none}
.bagan li:last-child::before{border-right:2px solid #c9d2db;border-radius:0 10px 0 0}
.bagan li:first-child::after{border-radius:10px 0 0 0}
.bagan ul ul::before{content:"";position:absolute;top:0;left:50%;height:28px;border-left:2px solid #c9d2db}
.bagan>ul>li>ul>li>ul{flex-wrap:nowrap}
`;

function BaganKlasik({ data, sayaId }: { data: Jabatan[]; sayaId: Set<string> }) {
  const tetap = data.filter((j) => j.jenis === "tetap");
  const anak = (id: string) => tetap.filter((j) => j.atasan === id);
  const lihat = (id: string) => { const el = document.getElementById(`jab-${id}`) as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } };
  const Simpul = ({ j, dalam }: { j: Jabatan; dalam: number }) => {
    const sub = dalam < 6 ? anak(j.id) : [];
    const saya = sayaId.has(j.id);
    const atas = dalam < 2;
    return (
      <li>
        <button type="button" onClick={() => lihat(j.id)}
          className={cx("relative z-[1] w-full max-w-[220px] rounded-2xl px-3 py-3 text-center ring-1 transition hover:ring-2 hover:ring-panel-utama/60",
            saya ? "bg-panel-utama text-white ring-panel-utama" : atas ? "bg-panel-utama/10 ring-panel-utama/30" : "bg-white ring-panel-garis")}>
          <span className="block text-[14px] font-bold leading-snug">{j.nama}</span>
          <span className={cx("mt-0.5 block text-xs", saya ? "text-white/80" : "text-panel-redup")}>{j.orang} orang{saya ? " · Posisi Anda" : ""}</span>
        </button>
        {sub.length > 0 && <ul>{sub.map((x) => <Simpul key={x.id} j={x} dalam={dalam + 1} />)}</ul>}
      </li>
    );
  };
  const akar = tetap.filter((j) => !j.atasan || !tetap.some((x) => x.id === j.atasan));
  return (
    <div className="overflow-x-auto px-1 pb-2 pt-1">
      <style>{GAYA_BAGAN}</style>
      <div className="bagan min-w-[880px]"><ul>{akar.map((j) => <Simpul key={j.id} j={j} dalam={0} />)}</ul></div>
    </div>
  );
}
