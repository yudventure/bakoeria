"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { BULAN_PANJANG, hariIniWit, jumlahMalam, LABEL_CHANNEL, LABEL_STATUS, malam, rupiah, sisaTagihan, STATUS, tglPendek, type Status } from "@/lib/booking";
import { bolehCatat, lihatRupiah } from "@/lib/peran";
import { api } from "../api";
import { useData } from "../data";
import { WARNA_STATUS } from "../gaya";
import LembarIsiTamu, { tanpaNama } from "../lembar-isi-tamu";
import type { Pesanan } from "../tipe";
import { Galat, Kartu, Kosong, masukan, Memuat, Pil, Tombol, useToast } from "../ui";

export function unduhCsv(nama: string, baris: (string | number | null)[][]) {
  const isi = baris.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DaftarPesanan({ cariAwal }: { cariAwal: string }) {
  const { akun, bukaPesanan, bukaForm, pesanan: semua, muat } = useData();
  const toast = useToast();
  const bolehHapus = ["developer", "pemilik", "manajer"].includes(akun.peran);
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [sibuk, setSibuk] = useState(false);
  const [ulang, setUlang] = useState(0);
  const [q, setQ] = useState(cariAwal);
  const [status, setStatus] = useState<Status | "">("");
  const [hasil, setHasil] = useState<Pesanan[] | null>(null);
  const [galat, setGalat] = useState("");
  const rp = lihatRupiah(akun.peran);
  /** Bulan yang dilihat (YYYY-MM), atau kosong untuk semua bulan. Pencarian selalu di semua bulan. */
  const [bulan, setBulan] = useState(hariIniWit().slice(0, 7));
  const [isiTamu, setIsiTamu] = useState(false);
  const perBulan = bulan !== "" && !q.trim();

  useEffect(() => setQ(cariAwal), [cariAwal]);
  useEffect(() => {
    const t = setTimeout(() => {
      const u = new URLSearchParams();
      if (q.trim()) u.set("q", q.trim());
      if (status) u.set("status", status);
      if (perBulan) { u.set("dari", `${bulan}-01`); u.set("sampai", bulanBerikut(bulan)); }
      api<{ pesanan: Pesanan[] }>(`/api/pesanan?${u}`)
        .then((r) => {
          setHasil(r.pesanan);
          setGalat("");
        })
        .catch((e) => setGalat(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, status, semua, ulang, bulan, perBulan]);
  // Pilihan hanya untuk baris yang sedang tampil.
  useEffect(() => {
    if (!hasil) return;
    const ada = new Set(hasil.map((p) => p.id));
    setPilih((s) => (s.size && [...s].some((id) => !ada.has(id)) ? new Set([...s].filter((id) => ada.has(id))) : s));
  }, [hasil]);

  const ubahPilih = (id: string) =>
    setPilih((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  /**
   * Dikelompokkan per bulan check-in. Satu bulan: urut tanggal datang, dengan
   * ringkasan malam terjual di bulan itu. Semua bulan: bulan terbaru di atas.
   */
  const kelompok = useMemo(() => {
    if (!hasil) return [];
    const urut = perBulan ? [...hasil].sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.roomName.localeCompare(b.roomName)) : hasil;
    const g = new Map<string, Pesanan[]>();
    for (const p of urut) {
      const k = perBulan ? bulan : p.checkIn.slice(0, 7);
      g.set(k, [...(g.get(k) ?? []), p]);
    }
    return [...g.entries()].map(([k, daftar]) => {
      const sah = daftar.filter((p) => !["CANCELLED", "NO_SHOW"].includes(p.status));
      const awal = `${k}-01`, akhir = bulanBerikut(k);
      return {
        k, daftar,
        malam: sah.reduce((n, p) => n + malam(p.checkIn, p.checkOut).filter((t) => t >= awal && t < akhir).length, 0),
        tamu: sah.reduce((n, p) => n + (p.pax ?? 0), 0),
        tanpaNama: sah.filter(tanpaNama).length,
        nilai: sah.reduce((n, p) => n + (p.totalAmount ?? 0), 0),
      };
    });
  }, [hasil, perBulan, bulan]);
  const jumlahTanpaNama = (hasil ?? []).filter(tanpaNama).length;
  const geser = (n: number) => {
    const d = new Date(`${bulan || hariIniWit().slice(0, 7)}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + n);
    setBulan(d.toISOString().slice(0, 7));
  };

  const semuaDipilih = !!hasil?.length && hasil.every((p) => pilih.has(p.id));
  // Hasil sinkron kalender yang batal: tanpa nama tamu, sudah tidak ada di kalender OTA.
  const sinkronBatal = (hasil ?? []).filter((p) => p.source === "ICAL" && p.status === "CANCELLED");

  async function hapusTerpilih() {
    const n = pilih.size;
    if (!n) return;
    const dibayar = (hasil ?? []).filter((p) => pilih.has(p.id) && p.payments.length).length;
    const pesan = `Hapus ${n} pesanan untuk selamanya?${dibayar ? `\n\n${dibayar} di antaranya punya catatan pembayaran, dan catatan itu ikut terhapus.` : ""}\n\nUntuk pembatalan biasa, pakai status Batal.`;
    if (!window.confirm(pesan)) return;
    setSibuk(true);
    try {
      const r = await api<{ dihapus: number; dilewati: string[] }>("/api/pesanan/hapus", { body: { ids: [...pilih] } });
      setPilih(new Set());
      setUlang((x) => x + 1);
      await muat();
      toast(r.dilewati.length ? `${r.dihapus} pesanan dihapus. ${r.dilewati.length} dilewati karena masih ada di kalender OTA.` : `${r.dihapus} pesanan dihapus`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }

  function ekspor() {
    if (!hasil) return;
    unduhCsv(`pesanan-bakoeria-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Kode", "Tamu", "Telepon", "Email", "Kamar", "Check-in", "Check-out", "Malam", "Tamu", "Selam", "Sumber", "Status", ...(rp ? ["Total", "Dibayar", "Sisa", "Komisi"] : []), "Catatan"],
      ...hasil.map((p) => {
        const t = sisaTagihan(p.totalAmount, p.payments);
        return [p.code, p.guest?.name ?? "", p.guest?.phone ?? "", p.guest?.email ?? "", p.roomName, p.checkIn, p.checkOut, jumlahMalam(p.checkIn, p.checkOut), p.pax, p.dives, LABEL_CHANNEL[p.channel], LABEL_STATUS[p.status], ...(rp ? [p.totalAmount, t.dibayar, t.sisa, p.otaCommissionEst] : []), p.notes ?? ""];
      }),
    ]);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Pesanan</h1>
        <div className="flex flex-wrap gap-2">
          {bolehCatat(akun.peran) && <Tombol varian="garis" onClick={() => setIsiTamu(true)}>Isi data tamu{jumlahTanpaNama ? ` · ${jumlahTanpaNama} tanpa nama` : ""}</Tombol>}
          <Tombol varian="garis" onClick={ekspor} disabled={!hasil?.length}>Unduh CSV</Tombol>
          {bolehCatat(akun.peran) && <Tombol onClick={() => bukaForm(null)}>+ Pesanan</Tombol>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2" aria-label="Pilih bulan">
        <button type="button" onClick={() => geser(-1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan sebelumnya">‹</button>
        <button type="button" onClick={() => geser(1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan berikutnya">›</button>
        <h2 className="min-w-40 text-[20px] font-bold">{bulan ? namaBulan(bulan) : "Semua bulan"}</h2>
        {bulan !== hariIniWit().slice(0, 7) && <Tombol kecil varian="hantu" onClick={() => setBulan(hariIniWit().slice(0, 7))}>Bulan ini</Tombol>}
        {bulan && <Tombol kecil varian="hantu" onClick={() => setBulan("")}>Semua bulan</Tombol>}
        {q.trim() && bulan && <span className="text-xs text-panel-redup">Pencarian mencakup semua bulan.</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <input className={masukan} placeholder="Cari nama tamu, telepon, kode, atau catatan" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pesanan" />
        <select className={masukan} value={status} onChange={(e) => setStatus(e.target.value as Status | "")} aria-label="Saring status">
          <option value="">Semua status</option>
          {STATUS.filter((s) => s !== "BLOCKED").map((s) => <option key={s} value={s}>{LABEL_STATUS[s]}</option>)}
        </select>
      </div>
      {bolehHapus && hasil && hasil.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {pilih.size > 0 ? (
            <>
              <span className="font-bold">{pilih.size} dipilih</span>
              <Tombol kecil varian="bahaya" onClick={hapusTerpilih} disabled={sibuk}>{sibuk ? "Menghapus…" : `Hapus ${pilih.size} pesanan`}</Tombol>
              <Tombol kecil varian="hantu" onClick={() => setPilih(new Set())} disabled={sibuk}>Batal pilih</Tombol>
            </>
          ) : (
            <span className="text-panel-redup">Centang pesanan uji coba atau hasil sinkron yang keliru untuk dihapus sekaligus.</span>
          )}
          {sinkronBatal.length > 0 && (
            <Tombol kecil varian="garis" onClick={() => setPilih(new Set(sinkronBatal.map((p) => p.id)))} disabled={sibuk}>
              Pilih {sinkronBatal.length} sinkron yang batal
            </Tombol>
          )}
        </div>
      )}
      {galat ? (
        <Galat pesan={galat} />
      ) : !hasil ? (
        <Memuat />
      ) : hasil.length === 0 ? (
        <Kosong judul={perBulan && !status ? `Belum ada pesanan di ${namaBulan(bulan)}` : "Tidak ada pesanan yang cocok"} isi={perBulan ? "Geser ke bulan lain, atau pilih Semua bulan." : "Ubah kata pencarian atau saringan status."} />
      ) : (
        <Kartu className="p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-panel-garis text-left text-[11px] font-bold uppercase tracking-[0.12em] text-panel-redup">
                  {bolehHapus && (
                    <th className="w-10 pl-5 py-3">
                      <input type="checkbox" className="size-4 accent-panel-utama" checked={semuaDipilih} onChange={() => setPilih(semuaDipilih ? new Set() : new Set(hasil.map((p) => p.id)))} aria-label="Pilih semua pesanan yang tampil" />
                    </th>
                  )}
                  <th className="px-5 py-3">Tamu</th>
                  <th className="px-3 py-3">Kamar</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Sumber</th>
                  <th className="px-3 py-3">Status</th>
                  {rp && <th className="px-5 py-3 text-right">Total / sisa</th>}
                </tr>
              </thead>
              <tbody>
                {kelompok.map((g) => (
                  <Fragment key={g.k}>
                    <tr className="bg-panel-latar">
                      <td colSpan={(bolehHapus ? 1 : 0) + 5 + (rp ? 1 : 0)} className="px-5 py-2.5">
                        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                          <b className="text-[15px]">{namaBulan(g.k)}</b>
                          <span className="angka text-xs text-panel-redup">{g.daftar.length} pesanan · {g.malam} malam terjual · {g.tamu} tamu{rp && g.nilai ? ` · ${rupiah(g.nilai)}` : ""}</span>
                          {g.tanpaNama > 0 && <button type="button" onClick={() => setIsiTamu(true)} className="text-xs font-bold text-panel-kuning underline">{g.tanpaNama} belum bernama, isi sekarang</button>}
                        </span>
                      </td>
                    </tr>
                {g.daftar.map((p) => {
                  const t = sisaTagihan(p.totalAmount, p.payments);
                  return (
                    <tr key={p.id} onClick={() => bukaPesanan(p.id)} className={`cursor-pointer border-b border-panel-garis/70 last:border-0 hover:bg-panel-latar ${pilih.has(p.id) ? "bg-panel-lembut" : ""}`}>
                      {bolehHapus && (
                        <td className="w-10 pl-5 py-3" onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" className="size-4 accent-panel-utama" checked={pilih.has(p.id)} onChange={() => ubahPilih(p.id)} aria-label={`Pilih ${p.code}`} />
                        </td>
                      )}
                      <td className="px-5 py-3">
                        {tanpaNama(p) ? (
                          <button className="text-left font-bold text-panel-kuning hover:underline" onClick={() => bukaPesanan(p.id)}>Belum ada nama</button>
                        ) : (
                          <button className="text-left font-bold hover:underline" onClick={() => bukaPesanan(p.id)}>{p.guest?.name ?? "Tanpa nama"}</button>
                        )}
                        <span className="angka block text-xs text-panel-redup">{p.code}{p.pax ? ` · ${p.pax} tamu` : ""}{p.guest?.origin ? ` · ${p.guest.origin}` : ""}</span>
                      </td>
                      <td className="px-3 py-3">{p.roomName}</td>
                      <td className="angka px-3 py-3 whitespace-nowrap">{tglPendek(p.checkIn)} – {tglPendek(p.checkOut)} {p.checkOut.slice(0, 4)}<span className="block text-xs text-panel-redup">{jumlahMalam(p.checkIn, p.checkOut)} malam</span></td>
                      <td className="px-3 py-3">{LABEL_CHANNEL[p.channel]}</td>
                      <td className="px-3 py-3"><Pil nada={WARNA_STATUS[p.status].pil}>{LABEL_STATUS[p.status]}</Pil></td>
                      {rp && (
                        <td className="angka px-5 py-3 text-right whitespace-nowrap">
                          {rupiah(p.totalAmount)}
                          {t.sisa != null && t.sisa > 0 && <span className="block text-xs font-bold text-panel-kuning">sisa {rupiah(t.sisa)}</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Kartu>
      )}
      <p className="text-xs text-panel-redup">{perBulan ? "Pesanan yang menginap di bulan ini, urut tanggal datang." : "Menampilkan sampai 200 pesanan terbaru yang cocok."} Kamar yang ditutup tidak masuk daftar ini, lihat di Kalender.</p>
      <LembarIsiTamu buka={isiTamu} tutup={() => { setIsiTamu(false); setUlang((x) => x + 1); }} bulanAwal={bulan || hariIniWit().slice(0, 7)} />
    </div>
  );
}

function bulanBerikut(bulan: string) {
  const d = new Date(`${bulan}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}
const namaBulan = (b: string) => `${BULAN_PANJANG[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
