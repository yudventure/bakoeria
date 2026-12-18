"use client";

import { useState } from "react";
import PilihTanggal from "@/components/tanggal";
import { tglPanjang } from "@/lib/booking";
import { LABEL_ARAH, MAKS_TRANSPORT, ringkasTransport, TITIK_UMUM, type ArahTransport, type Transport } from "@/lib/transport";
import { api } from "./api";
import type { Pesanan } from "./tipe";
import { Bidang, cx, Label, masukan, Tombol, useToast } from "./ui";

type Draf = Omit<Transport, "orang"> & { orang: string };
const baru = (p: Pesanan, arah: ArahTransport): Draf => ({
  id: Math.random().toString(36).slice(2, 10), arah, tanggal: arah === "jemput" ? p.checkIn : p.checkOut, jam: null,
  titik: "Pelabuhan Waisai", perahu: null, orang: p.pax ? String(p.pax) : "", catatan: null, selesai: false,
});

/** Catatan antar jemput perahu tamu ke dan dari resort, di laci pesanan. */
export default function AntarJemput({ p, bolehUbah, segarkan }: { p: Pesanan; bolehUbah: boolean; segarkan: (p: Pesanan) => void }) {
  const toast = useToast();
  const [draf, setDraf] = useState<Draf | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const daftar = [...p.transport].sort((a, b) => `${a.tanggal}${a.jam ?? "99"}`.localeCompare(`${b.tanggal}${b.jam ?? "99"}`));

  async function simpan(baruDaftar: Transport[], kabar: string) {
    setSibuk(true);
    try {
      const r = await api<{ pesanan: Pesanan }>(`/api/pesanan/${p.id}/transport`, { method: "PUT", body: { transport: baruDaftar } });
      segarkan(r.pesanan);
      setDraf(null);
      toast(kabar);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }
  const simpanDraf = () => {
    if (!draf) return;
    const t: Transport = { ...draf, orang: draf.orang ? Number(draf.orang) : null, titik: draf.titik.trim() };
    const ada = p.transport.some((x) => x.id === t.id);
    simpan(ada ? p.transport.map((x) => (x.id === t.id ? t : x)) : [...p.transport, t], "Antar jemput disimpan");
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <Label>Antar jemput ke resort</Label>
        {bolehUbah && !draf && p.transport.length < MAKS_TRANSPORT && (
          <span className="flex gap-3 text-sm font-bold text-panel-utama">
            <button type="button" className="underline" onClick={() => setDraf(baru(p, "jemput"))}>+ Jemput</button>
            <button type="button" className="underline" onClick={() => setDraf(baru(p, "antar"))}>+ Antar</button>
          </span>
        )}
      </div>
      {daftar.length === 0 && !draf && <p className="mt-1 text-sm text-panel-redup">Tidak ada catatan antar jemput. Tamu mengatur sendiri, atau belum dicatat.</p>}
      {daftar.length > 0 && (
        <ul className="mt-2 grid gap-1.5">
          {daftar.map((t) => (
            <li key={t.id} className={cx("rounded-xl px-3 py-2 text-sm", t.selesai ? "bg-panel-hijau-lembut" : "bg-panel-latar")}>
              <span className="flex items-start justify-between gap-2">
                <span className="min-w-0">
                  <b>{tglPanjang(t.tanggal)}</b> <span className="text-panel-redup">· {ringkasTransport(t)}</span>
                  {t.catatan && <span className="block text-xs text-panel-redup">{t.catatan}</span>}
                </span>
                {t.selesai && <span className="shrink-0 text-xs font-bold text-panel-hijau">Selesai</span>}
              </span>
              {bolehUbah && (
                <span className="mt-1 flex gap-3 text-xs font-bold">
                  <button type="button" className="text-panel-utama underline" disabled={sibuk} onClick={() => simpan(p.transport.map((x) => (x.id === t.id ? { ...x, selesai: !x.selesai } : x)), t.selesai ? "Ditandai belum" : "Ditandai selesai")}>{t.selesai ? "Belum selesai" : "Tandai selesai"}</button>
                  <button type="button" className="text-panel-utama underline" onClick={() => setDraf({ ...t, orang: t.orang ? String(t.orang) : "" })}>Ubah</button>
                  <button type="button" className="text-panel-merah underline" disabled={sibuk} onClick={() => window.confirm(`Hapus ${LABEL_ARAH[t.arah].toLowerCase()} ${tglPanjang(t.tanggal)}?`) && simpan(p.transport.filter((x) => x.id !== t.id), "Antar jemput dihapus")}>Hapus</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {draf && (
        <div className="mt-3 grid gap-3 rounded-2xl p-4 ring-1 ring-panel-garis">
          <div className="grid grid-cols-2 gap-3">
            <Bidang label="Arah">
              <select className={masukan} value={draf.arah} onChange={(e) => setDraf({ ...draf, arah: e.target.value as ArahTransport })}>
                <option value="jemput">Jemput, ke resort</option>
                <option value="antar">Antar, dari resort</option>
              </select>
            </Bidang>
            <Bidang label="Tanggal"><PilihTanggal value={draf.tanggal} onChange={(v) => setDraf({ ...draf, tanggal: v })} /></Bidang>
            <Bidang label="Jam" ket="Kosongkan bila belum tahu."><input className={masukan} type="time" value={draf.jam ?? ""} onChange={(e) => setDraf({ ...draf, jam: e.target.value || null })} /></Bidang>
            <Bidang label="Jumlah orang"><input className={masukan} type="number" inputMode="numeric" min={1} max={99} value={draf.orang} onChange={(e) => setDraf({ ...draf, orang: e.target.value })} /></Bidang>
          </div>
          <Bidang label={draf.arah === "jemput" ? "Dijemput di" : "Diantar ke"}>
            <input className={masukan} list="titik-transport" value={draf.titik} onChange={(e) => setDraf({ ...draf, titik: e.target.value })} placeholder="Pelabuhan Waisai" />
          </Bidang>
          <datalist id="titik-transport">{TITIK_UMUM.map((t) => <option key={t} value={t} />)}</datalist>
          <Bidang label="Perahu"><input className={masukan} value={draf.perahu ?? ""} onChange={(e) => setDraf({ ...draf, perahu: e.target.value || null })} placeholder="Longboat, speedboat" /></Bidang>
          <Bidang label="Catatan"><input className={masukan} value={draf.catatan ?? ""} onChange={(e) => setDraf({ ...draf, catatan: e.target.value || null })} placeholder="Nomor feri, barang bawaan, nomor kontak di pelabuhan" /></Bidang>
          <div className="flex justify-end gap-2">
            <Tombol kecil varian="garis" onClick={() => setDraf(null)}>Batal</Tombol>
            <Tombol kecil disabled={sibuk || !draf.titik.trim()} onClick={simpanDraf}>Simpan</Tombol>
          </div>
        </div>
      )}
    </div>
  );
}
