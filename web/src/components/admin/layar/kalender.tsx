"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { catatanPada, MAKS_TEKS_CATATAN, type CatatanKalender } from "@/lib/catatan-kalender";
import { adalahTutup, BULAN_PANJANG, CHANNEL, hariIniWit, jumlahMalam, LABEL_CHANNEL, LABEL_STATUS, malam, MENEMPATI, rupiah, tambahHari, tglPendek, type Channel } from "@/lib/booking";
import { bolehCatat, bolehLayar, lihatRupiah } from "@/lib/peran";
import { api } from "../api";
import { useData } from "../data";
import { WARNA_CHANNEL, WARNA_STATUS } from "../gaya";
import KalenderKegiatan, { TAB_DIVING, TAB_KEGIATAN } from "../kalender-kegiatan";
import { LembarBukaTutup, TutupMalam } from "../kalender-tutup";
import LembarIsiTamu, { tanpaNama } from "../lembar-isi-tamu";
import { ringkasTransport, type Transport } from "@/lib/transport";
import type { Pesanan } from "../tipe";
import { cx, Galat, Kartu, Kosong, Label, masukan, Memuat, Pil, Tombol, useToast } from "../ui";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const PER_HARI = 4;
const TAMPIL = (p: Pesanan) => !["CANCELLED", "NO_SHOW"].includes(p.status);

/** Menu Kalender punya tiga submenu: cottage dengan catatan, snorkeling dan kayak, dan diving. */
export default function Kalender() {
  const { subKalender } = useData();
  if (subKalender === "kegiatan") return <KalenderSub key="kegiatan" tabs={TAB_KEGIATAN} judul="Snorkeling & kayak" ket="Snorkeling trip, kayak, alat snorkeling, dan paddle board per sesi. Snorkeling trip memakai kursi perahu selam yang sama dengan diving." />;
  if (subKalender === "diving") return <KalenderSub key="diving" tabs={TAB_DIVING} judul="Diving" ket="Jadwal selam per sesi pagi, siang, dan sore, dengan kursi perahu selam." />;
  return <KalenderCottage />;
}

function KalenderSub({ tabs, judul, ket }: { tabs: typeof TAB_KEGIATAN; judul: string; ket: string }) {
  const hari = hariIniWit();
  const [bulan, setBulan] = useState(hari.slice(0, 7));
  const [pilih, setPilih] = useState(hari);
  const geser = (n: number) => {
    const d = new Date(bulan + "-01T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setBulan(d.toISOString().slice(0, 7));
  };
  const pilihTanggal = (t: string) => { setPilih(t); if (!t.startsWith(bulan)) setBulan(t.slice(0, 7)); };
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => geser(-1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan sebelumnya">‹</button>
          <button type="button" onClick={() => geser(1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan berikutnya">›</button>
        </div>
        <p className="text-[22px] font-bold">{BULAN_PANJANG[Number(bulan.slice(5)) - 1]} {bulan.slice(0, 4)}</p>
        {bulan !== hari.slice(0, 7) && <Tombol kecil varian="hantu" onClick={() => { setBulan(hari.slice(0, 7)); setPilih(hari); }}>Kembali ke hari ini</Tombol>}
      </div>
      <KalenderKegiatan bulan={bulan} pilih={pilih} setPilih={pilihTanggal} tabs={tabs} judul={judul} ket={ket} />
    </div>
  );
}

function KalenderCottage() {
  const { akun, kamar, pesanan, memuat, galat, tanpaDb, muat, bukaPesanan, bukaForm } = useData();
  const toast = useToast();
  const hari = hariIniWit();
  const [bulan, setBulan] = useState(hari.slice(0, 7));
  const [saring, setSaring] = useState<Channel[]>([]);
  const [pilih, setPilih] = useState(hari);
  const [sinkron, setSinkron] = useState(false);
  const rp = lihatRupiah(akun.peran);
  const catat = bolehCatat(akun.peran);
  const [catatan, setCatatan] = useState<CatatanKalender[]>([]);
  const muatCatatan = useCallback(() => { api<{ catatan: CatatanKalender[] }>("/api/kalender/catatan").then((r) => setCatatan(r.catatan)).catch(() => {}); }, []);
  useEffect(muatCatatan, [muatCatatan]);

  const awal = bulan + "-01";
  const akhir = tambahHari(awal.slice(0, 8) + "28", 4).slice(0, 8) + "01";
  const hariBulan = malam(awal, akhir);
  const geser = (n: number) => {
    const d = new Date(awal + "T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setBulan(d.toISOString().slice(0, 7));
  };

  const terlihat = useMemo(() => pesanan.filter((p) => TAMPIL(p) && (saring.length === 0 || saring.includes(p.channel))), [pesanan, saring]);

  const stat = useMemo(() => {
    const aktif = kamar.filter((k) => k.isActive).length;
    const isi = pesanan.filter((p) => MENEMPATI.includes(p.status) && p.status !== "BLOCKED" && p.checkIn < akhir && p.checkOut > awal);
    let malamTerjual = 0;
    let pendapatan = 0;
    for (const p of isi) {
      const m = malam(p.checkIn, p.checkOut);
      const di = m.filter((t) => t >= awal && t < akhir).length;
      malamTerjual += di;
      if (p.totalAmount) pendapatan += (p.totalAmount * di) / m.length;
    }
    const tujuh = tambahHari(hari, 7);
    const sah = pesanan.filter((p) => !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status));
    const piutang = sah
      .filter((p) => ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"].includes(p.status) && p.totalAmount && p.checkIn <= hari)
      .reduce((n, p) => n + Math.max(0, (p.totalAmount ?? 0) - p.payments.reduce((m, x) => m + (x.kind === "REFUND" ? -x.amount : x.amount), 0)), 0);
    return {
      okupansi: aktif ? malamTerjual / (aktif * hariBulan.length) : 0,
      malamTerjual,
      pendapatan,
      baru: sah.filter((p) => p.createdAt.slice(0, 10) > tambahHari(hari, -7)).length,
      tiba: sah.filter((p) => p.checkIn >= hari && p.checkIn < tujuh).length,
      piutang,
    };
  }, [kamar, pesanan, awal, akhir, hariBulan.length, hari]);

  /* Selalu 6 baris x 7 hari, mulai Minggu, supaya tinggi kisi tidak berubah antarbulan. */
  const sel = useMemo(() => {
    const mulaiDow = new Date(awal + "T00:00:00Z").getUTCDay();
    const pertama = tambahHari(awal, -mulaiDow);
    const urutKamar = new Map(kamar.map((k, i) => [k.id, i]));
    const aktif = kamar.filter((k) => k.isActive).length;
    return Array.from({ length: 42 }, (_, i) => {
      const t = tambahHari(pertama, i);
      const di = terlihat
        .filter((p) => p.checkIn <= t && t < p.checkOut)
        .sort((a, b) => (urutKamar.get(a.roomId) ?? 0) - (urutKamar.get(b.roomId) ?? 0) || a.id.localeCompare(b.id));
      const isi = new Set(di.filter((p) => MENEMPATI.includes(p.status) && p.status !== "BLOCKED").map((p) => p.roomId)).size;
      return { t, diBulan: t.startsWith(bulan), di, tamu: di.filter((p) => p.status !== "BLOCKED"), tutup: di.filter((p) => p.status === "BLOCKED"), isi, kapasitas: aktif, bentrok: di.some((p) => p.status === "CONFLICT") };
    });
  }, [awal, bulan, kamar, terlihat]);

  const bentrok = useMemo(() => pesanan.filter((p) => p.status === "CONFLICT" && p.checkOut > hari).sort((a, b) => a.checkIn.localeCompare(b.checkIn)), [pesanan, hari]);
  /**
   * Kamar ditutup yang belum lewat, malam-malam bersambung per kamar dan sumber
   * digabung, supaya blokir Airbnb harian tidak menjadi puluhan baris.
   */
  const tutupDekat = useMemo(() => {
    const daftar = pesanan.filter((p) => adalahTutup(p) && p.status !== "CANCELLED" && p.checkOut > hari).sort((a, b) => a.roomName.localeCompare(b.roomName) || a.checkIn.localeCompare(b.checkIn));
    const grup: { kunci: string; roomName: string; sumber: string; dari: string; sampai: string; ids: string[]; catatan: string | null }[] = [];
    for (const p of daftar) {
      const sumber = p.source === "ICAL" ? LABEL_CHANNEL[p.channel] : "Tutup manual";
      const akhir = grup[grup.length - 1];
      if (akhir && akhir.roomName === p.roomName && akhir.sumber === sumber && p.checkIn <= akhir.sampai) {
        if (p.checkOut > akhir.sampai) akhir.sampai = p.checkOut;
        akhir.ids.push(p.id);
      } else grup.push({ kunci: p.id, roomName: p.roomName, sumber, dari: p.checkIn, sampai: p.checkOut, ids: [p.id], catatan: p.source === "ICAL" ? null : p.notes });
    }
    const gabung = new Map<string, (typeof grup)[number] & { kamar: string[] }>();
    for (const g of grup) {
      const k = [g.dari, g.sampai, g.sumber, g.catatan ?? ""].join("|");
      const ada = gabung.get(k);
      if (ada) { ada.kamar.push(g.roomName); ada.ids.push(...g.ids); }
      else gabung.set(k, { ...g, kamar: [g.roomName] });
    }
    return [...gabung.values()].sort((a, b) => a.dari.localeCompare(b.dari) || a.roomName.localeCompare(b.roomName));
  }, [pesanan, hari]);
  const [semuaTutup, setSemuaTutup] = useState(false);
  const [lembarTutup, setLembarTutup] = useState(false);
  const [isiTamu, setIsiTamu] = useState(false);

  /** Semua tamu yang menginap di bulan yang dilihat, urut tanggal datang, untuk daftar di bawah kalender. */
  const tamuBulan = useMemo(
    () => terlihat.filter((p) => p.status !== "BLOCKED" && p.checkIn < akhir && p.checkOut > awal).sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.roomName.localeCompare(b.roomName)),
    [terlihat, awal, akhir],
  );
  const tanpaNamaBulan = tamuBulan.filter(tanpaNama).length;

  /** Antar jemput 7 hari ke depan, ditambah tanggal yang sedang dipilih. */
  const antarJemput = useMemo(() => {
    const akhir = tambahHari(hari, 8);
    return pesanan
      .filter((p) => !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status))
      .flatMap((p) => p.transport.filter((t) => (t.tanggal >= hari && t.tanggal < akhir) || t.tanggal === pilih).map((t) => ({ p, t })))
      .sort((a, b) => `${a.t.tanggal}${a.t.jam ?? "99"}`.localeCompare(`${b.t.tanggal}${b.t.jam ?? "99"}`));
  }, [pesanan, hari, pilih]);

  const tibaDekat = useMemo(
    () => pesanan.filter((p) => !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status) && p.checkIn >= hari && p.checkIn < tambahHari(hari, 8)).sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.roomName.localeCompare(b.roomName)),
    [pesanan, hari],
  );

  const aktivitas = useMemo(() => {
    const aktif = pesanan.filter((p) => MENEMPATI.includes(p.status) || p.status === "TENTATIVE" || p.status === "CONFLICT").filter((p) => p.status !== "BLOCKED");
    return {
      tiba: aktif.filter((p) => p.checkIn === pilih),
      pulang: aktif.filter((p) => p.checkOut === pilih),
      menginap: aktif.filter((p) => p.checkIn < pilih && pilih < p.checkOut),
      kosong: kamar.filter((k) => k.isActive && !pesanan.some((p) => p.roomId === k.id && MENEMPATI.includes(p.status) && p.checkIn <= pilih && pilih < p.checkOut)),
    };
  }, [pesanan, kamar, pilih]);

  async function sinkronkan() {
    setSinkron(true);
    try {
      const r = await api<{ hasil: { ok?: boolean; createdCount?: number; updatedCount?: number; cancelledCount?: number; galat?: string }[] }>("/api/sinkron/jalankan", { body: { semua: true } });
      const gagal = r.hasil.filter((x) => !x.ok).length;
      const baru = r.hasil.reduce((n, x) => n + (x.createdCount ?? 0), 0);
      toast(r.hasil.length === 0 ? "Belum ada sambungan OTA." : `Sinkron selesai: ${baru} pesanan baru${gagal ? `, ${gagal} sambungan gagal` : ""}.`, gagal ? "galat" : "biasa");
      await muat();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSinkron(false);
    }
  }

  if (memuat) return <Memuat />;
  if (tanpaDb) return <Galat pesan={`${galat} Buka Ringkasan atau Pengaturan untuk melihat diagnosis database.`} />;
  if (galat) return <Galat pesan={galat} ulang={muat} />;

  const judulBulan = `${BULAN_PANJANG[Number(bulan.slice(5)) - 1]} ${bulan.slice(0, 4)}`;
  const Stat = ({ label, nilai }: { label: string; nilai: string }) => (
    <div>
      <p className="text-[11px] text-panel-redup">{label}</p>
      <p className="angka text-[19px] font-bold leading-tight">{nilai}</p>
    </div>
  );

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {bulan !== hari.slice(0, 7) && <Tombol kecil varian="hantu" onClick={() => { setBulan(hari.slice(0, 7)); setPilih(hari); }}>Kembali ke hari ini</Tombol>}
        {bolehLayar(akun.peran, "sinkron") && <Tombol varian="garis" disabled={sinkron} onClick={sinkronkan}>{sinkron ? "Menyinkronkan…" : "Sinkronkan OTA"}</Tombol>}
        {catat && <Tombol varian="garis" onClick={() => setIsiTamu(true)}>Isi data tamu{tanpaNamaBulan ? ` · ${tanpaNamaBulan}` : ""}</Tombol>}
        {catat && <Tombol varian="garis" onClick={() => setLembarTutup(true)}>Buka atau tutup kamar</Tombol>}
        {catat && <Tombol onClick={() => bukaForm({ checkIn: pilih >= hari ? pilih : hari })}>+ Pesanan</Tombol>}
      </div>

      {bentrok.length > 0 && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border-2 border-panel-merah bg-panel-merah px-4 py-3.5 text-white shadow-[0_6px_18px_-6px_rgba(176,56,38,.55)] sm:flex-row sm:items-center">
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-panel-merah">!</span>
          <p className="flex-1 text-[14.5px] font-bold leading-snug">
            {bentrok.length} pesanan bentrok. Terdekat: {bentrok[0].roomName} terjual dua kali pada {tglPendek(bentrok[0].checkIn)} sampai {tglPendek(bentrok[0].checkOut)}.
          </p>
          <button type="button" onClick={() => bukaPesanan(bentrok[0].id)} className="shrink-0 rounded-xl bg-white px-4 py-2 text-[13px] font-bold text-panel-merah hover:bg-red-50">Tinjau</button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            <button type="button" onClick={() => geser(-1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan sebelumnya">‹</button>
            <button type="button" onClick={() => geser(1)} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-panel-garis hover:bg-panel-lembut" aria-label="Bulan berikutnya">›</button>
          </div>
          <h1 className="text-[22px] font-bold">{judulBulan}</h1>
        </div>
        <div className="grid w-full grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-panel-garis sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:gap-6 sm:bg-transparent sm:p-0 sm:ring-0">
          <Stat label="Okupansi bulan ini" nilai={`${Math.round(stat.okupansi * 100)}%`} />
          <Stat label="Malam terjual" nilai={`${stat.malamTerjual} malam`} />
          {rp && <Stat label="Pendapatan" nilai={rupiah(stat.pendapatan)} />}
          <Stat label="Pesanan baru 7 hari" nilai={String(stat.baru)} />
          <Stat label="Tiba 7 hari" nilai={String(stat.tiba)} />
          {rp && <Stat label="Piutang berjalan" nilai={rupiah(stat.piutang)} />}
        </div>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Saring sumber">
        {CHANNEL.filter((c) => pesanan.some((p) => p.channel === c)).map((c) => {
          const on = saring.includes(c);
          return (
            <button key={c} type="button" onClick={() => setSaring(on ? saring.filter((x) => x !== c) : [...saring, c])} aria-pressed={on} className={cx("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ring-1 transition", on ? "bg-panel-utama text-white ring-panel-utama" : "bg-white text-panel-tinta ring-panel-garis hover:bg-panel-lembut")}>
              <i className="size-2.5 rounded-full" style={{ background: WARNA_CHANNEL[c] }} />
              {LABEL_CHANNEL[c]}
            </button>
          );
        })}
        {saring.length > 0 && <button type="button" onClick={() => setSaring([])} className="px-2 text-sm font-bold text-panel-redup underline">Semua sumber</button>}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem] 2xl:grid-cols-[minmax(0,1fr)_21rem]">
        {kamar.length === 0 ? (
          <Kartu><Kosong judul="Belum ada kamar" isi="Tambahkan cottage di menu Kamar & tarif dulu." /></Kartu>
        ) : (
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[20px] bg-white ring-1 ring-panel-garis">
              <div className="grid grid-cols-7 bg-panel-latar">
                {HARI.map((h) => <div key={h} className="px-1 py-2 text-center text-[10px] font-bold uppercase tracking-[.08em] text-panel-redup sm:px-3 sm:py-2.5 sm:text-left sm:text-[11px]">{h}</div>)}
              </div>

              {/* Ponsel: peta kepadatan, ketuk tanggal untuk melihat namanya. */}
              <div className="grid grid-cols-7 sm:hidden">
                {sel.map((c) => (
                  <button
                    key={c.t}
                    type="button"
                    onClick={() => setPilih(c.t)}
                    aria-pressed={pilih === c.t}
                    aria-label={`${c.t}, ${c.isi} dari ${c.kapasitas} kamar terisi`}
                    className={cx("flex flex-col items-center gap-1 border-b border-r border-panel-garis/70 px-1 py-2", !c.diBulan && "bg-panel-latar/70", c.bentrok && "bg-panel-merah-lembut", pilih === c.t && "outline outline-2 -outline-offset-2 outline-emas-tua")}
                  >
                    <span className={cx("grid h-6 min-w-6 place-items-center rounded-full text-[13px] font-bold", c.t === hari ? "bg-panel-utama text-white" : c.diBulan ? "text-panel-tinta" : "text-panel-redup")}>{Number(c.t.slice(8))}</span>
                    <Meter c={c} />
                    {catatanPada(catatan, c.t).length > 0 && <i className="size-1.5 rounded-full bg-emas-tua" aria-label="Ada catatan" />}
                    <span className={cx("angka text-[10px]", c.bentrok ? "text-panel-merah" : "text-panel-redup")}>{!c.diBulan || !c.kapasitas ? " " : c.tutup.length >= c.kapasitas ? "Tutup" : `${c.isi}/${c.kapasitas}`}</span>
                  </button>
                ))}
              </div>

              {/* Layar lebar: tiap tanggal memuat kartu tamu yang menginap malam itu. */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-7">
                  {sel.map((c) => (
                    <div key={c.t} className={cx("relative min-h-[126px] min-w-0 border-b border-r border-panel-garis/70 px-1 py-2 2xl:px-2", !c.diBulan && "bg-panel-latar/70 opacity-60", c.bentrok && "bg-panel-merah-lembut", c.t === hari && "bg-panel-emas-lembut/50", pilih === c.t && "outline outline-2 -outline-offset-2 outline-emas-tua")}>
                      <button type="button" onClick={() => setPilih(c.t)} aria-pressed={pilih === c.t} title="Lihat semua pesanan pada tanggal ini" className="flex w-full items-center justify-between rounded-lg px-1 py-0.5 text-left hover:bg-panel-lembut">
                        <span className={cx("grid h-[26px] min-w-[26px] place-items-center rounded-full text-[13px]", c.t === hari ? "bg-panel-utama font-bold text-white" : "font-medium")}>{Number(c.t.slice(8))}</span>
                        {c.diBulan && c.kapasitas > 0 && <span className={cx("angka text-[10.5px]", c.isi >= c.kapasitas ? "font-bold text-panel-merah" : "text-panel-redup")}>{c.isi}/{c.kapasitas}</span>}
                      </button>
                      <div className="mt-1.5 flex flex-col gap-1">
                        {catatanPada(catatan, c.t).slice(0, 2).map((x) => (
                          <button key={x.id} type="button" onClick={() => setPilih(c.t)} title={x.teks} data-catatan-sel className={cx("truncate rounded-[7px] px-1.5 py-0.5 text-left text-[10.5px] font-semibold", x.penting ? "bg-panel-merah-lembut text-panel-merah" : "bg-panel-emas-lembut text-emas-tua")}>
                            ✎ {x.teks}
                          </button>
                        ))}
                        {c.tamu.slice(0, PER_HARI).map((p) => {
                          const n = jumlahMalam(p.checkIn, p.checkOut);
                          const ke = jumlahMalam(p.checkIn, c.t) + 1;
                          const w = warnaChip(p);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => bukaPesanan(p.id)}
                              title={`${p.status === "BLOCKED" ? p.notes || "Ditutup" : p.guest?.name ?? p.code} · ${p.roomName} · ${LABEL_STATUS[p.status]} · ${p.checkIn} → ${p.checkOut}${n > 1 ? ` · malam ke-${ke} dari ${n}` : ""}`}
                              className={cx("flex w-full min-w-0 flex-col overflow-hidden rounded-[7px] px-1.5 py-1 text-left transition hover:brightness-95", w.kelas)}
                              style={w.gaya}
                            >
                              <span className="flex w-full min-w-0 items-center gap-1.5">
                                <i className="h-3 w-[3px] shrink-0 rounded-sm" style={{ background: w.titik }} />
                                <span className={cx("min-w-0 flex-1 truncate text-[11.5px] font-semibold", tanpaNama(p) && "italic opacity-80")}>{p.status === "BLOCKED" ? "Ditutup" : tanpaNama(p) ? "Tanpa nama" : namaChip(p.guest!.name)}</span>
                                {p.transport.some((t) => t.tanggal === c.t) && <span className="shrink-0 text-[9.5px] font-bold text-panel-utama" title="Ada antar jemput perahu hari ini">{p.transport.find((t) => t.tanggal === c.t)!.arah === "jemput" ? "Jemput" : "Antar"}</span>}
                              </span>
                              <span className="truncate pl-2 text-[9.5px] opacity-75">{p.roomName.replace(/^Cottage\s+/i, "")}{p.pax ? ` · ${p.pax}` : ""}{n > 1 ? ` · ${ke}/${n}` : ""}</span>
                            </button>
                          );
                        })}
                        {c.tutup.length > 0 && (
                          <button type="button" onClick={() => setPilih(c.t)} data-tutup-sel title={c.tutup.map((p) => p.roomName).join(", ")} className="flex w-full min-w-0 items-center gap-1.5 truncate rounded-[7px] bg-[repeating-linear-gradient(135deg,#e6e3db_0_5px,#f4f3ef_5px_10px)] px-1.5 py-1 text-left text-[10.5px] font-semibold text-panel-redup">
                            <span className="truncate">{c.kapasitas > 0 && c.tutup.length >= c.kapasitas ? "Semua ditutup" : c.tutup.length === 1 ? `Ditutup ${c.tutup[0].roomName.replace(/^Cottage\s+/i, "")}` : `Ditutup ${c.tutup.length} kamar`}</span>
                          </button>
                        )}
                        {c.tamu.length > PER_HARI && (
                          <button type="button" onClick={() => setPilih(c.t)} className="self-start rounded px-1 text-[11px] text-panel-redup underline decoration-dotted underline-offset-2 hover:text-panel-utama">+{c.tamu.length - PER_HARI} lagi</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <Pengingat hari={hari} pesanan={pesanan} catatan={catatan} antarJemput={antarJemput} tibaDekat={tibaDekat} onBuka={bukaPesanan} onTanggal={(t) => { setPilih(t); if (!t.startsWith(bulan)) setBulan(t.slice(0, 7)); }} onIsi={catat ? () => setIsiTamu(true) : undefined} />
            <TamuBulan judul={judulBulan} daftar={tamuBulan} tanpaNama={tanpaNamaBulan} bisaIsi={catat} onIsi={() => setIsiTamu(true)} onBuka={bukaPesanan} hari={hari} />
            {tutupDekat.length > 0 && (
              <div className="mt-4 rounded-2xl bg-panel-lembut px-4 py-3.5" aria-label="Kamar ditutup">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
                  <span className="inline-block h-3 w-5 rounded bg-[repeating-linear-gradient(135deg,#d6d2c8_0_5px,#f4f3ef_5px_10px)]" aria-hidden />
                  Kamar ditutup · {tutupDekat.length}
                  <span className="text-xs font-normal text-panel-redup">Bukan pesanan. Kamar tertutup di website dan OTA lain.</span>
                </p>
                <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1 sm:grid-cols-2">
                  {(semuaTutup ? tutupDekat : tutupDekat.slice(0, 6)).map((g, i, tampil) => (
                    <li key={g.kunci} className={tampil.length % 2 === 1 && i === tampil.length - 1 ? "sm:col-span-2" : ""}>
                      <button type="button" onClick={() => bukaPesanan(g.ids[0])} className="flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-panel-latar">
                        <span className="min-w-0">
                          <b className="block truncate">{g.kamar.length > 1 ? `${g.kamar.length} kamar` : g.roomName}</b>
                          {g.kamar.length > 1 && <span className="block truncate text-xs">{g.kamar.map((x) => x.replace(/^Cottage\s+/i, "")).join(", ")}</span>}
                          <span className="block truncate text-xs text-panel-redup">{tglPendek(g.dari)} sampai {tglPendek(g.sampai)} {g.sampai.slice(0, 4)} · {jumlahMalam(g.dari, g.sampai)} malam{g.catatan ? ` · ${g.catatan}` : ""}</span>
                        </span>
                        <span className="shrink-0 rounded-full bg-panel-lembut px-2 py-0.5 text-[11px] font-bold text-panel-redup">{g.sumber}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {tutupDekat.length > 6 && (
                  <button type="button" onClick={() => setSemuaTutup(!semuaTutup)} className="mt-2 text-xs font-bold text-panel-utama underline">{semuaTutup ? "Tampilkan lebih sedikit" : `Lihat ${tutupDekat.length - 6} lainnya`}</button>
                )}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 px-1 text-xs text-panel-redup">
              <span className="sm:hidden">Ketuk tanggal untuk melihat siapa yang menginap dan kamar mana yang kosong.</span>
              {(["CONFIRMED", "TENTATIVE", "CHECKED_IN", "CHECKED_OUT", "CONFLICT", "BLOCKED"] as const).map((st) => {
                const w = warnaChip({ status: st, channel: "WEBSITE" } as Pesanan);
                return <span key={st} className="hidden items-center gap-1.5 sm:flex"><i className={cx("block h-3 w-5 rounded", w.kelas)} style={w.gaya} />{LABEL_STATUS[st]}</span>;
              })}
            </div>
          </div>
        )}

        <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4">
          <Kartu judul={pilih === hari ? "Hari ini" : tglPendek(pilih)} ket={`${aktivitas.kosong.length} kamar kosong malam itu`}>
            {aktivitas.tiba.length + aktivitas.pulang.length + aktivitas.menginap.length === 0 && <p className="mb-4 text-sm text-panel-redup">Tidak ada tamu tiba, pulang, atau menginap.</p>}
            {[
              ["Tiba", aktivitas.tiba],
              ["Pulang", aktivitas.pulang],
              ["Menginap", aktivitas.menginap],
            ].filter(([, d]) => (d as Pesanan[]).length > 0).map(([judul, d]) => (
              <div key={judul as string} className="mb-4 last:mb-0">
                <Label>{judul as string} · {(d as Pesanan[]).length}</Label>
                {(d as Pesanan[]).length === 0 ? (
                  <p className="mt-1 text-sm text-panel-redup">Tidak ada.</p>
                ) : (
                  <ul className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1">
                    {(d as Pesanan[]).map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => bukaPesanan(p.id)} className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-panel-latar">
                          <span className="block min-w-0 flex-1 truncate"><b>{p.guest?.name ?? p.code}</b> <span className="text-panel-redup">· {p.roomName}</span></span>
                          {p.status !== "CONFIRMED" && <Pil nada={WARNA_STATUS[p.status].pil} className="shrink-0">{LABEL_STATUS[p.status]}</Pil>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <CatatanHari tanggal={pilih} daftar={catatanPada(catatan, pilih)} bolehUbah={catat} segarkan={muatCatatan} />
            <TutupMalam tanggal={pilih} bolehUbah={catat} />
            {aktivitas.kosong.length > 0 && (
              <div className="mt-4 border-t border-panel-garis pt-4">
                <Label>Kosong</Label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {aktivitas.kosong.map((k) => (
                    <button key={k.id} type="button" disabled={!catat} onClick={() => bukaForm({ roomId: k.id, checkIn: pilih, checkOut: tambahHari(pilih, 2) })} className="rounded-full bg-panel-hijau-lembut px-3 py-1 text-xs font-bold text-panel-hijau hover:brightness-95">
                      {k.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Kartu>

        </aside>
      </div>

      {isiTamu && <LembarIsiTamu buka={isiTamu} tutup={() => setIsiTamu(false)} bulanAwal={bulan} />}
      {lembarTutup && <LembarBukaTutup buka={lembarTutup} tutup={() => setLembarTutup(false)} awal={pilih >= hari ? pilih : hari} />}
    </div>
  );
}

/** Kepadatan satu hari sebagai batang, untuk ponsel. */
function Meter({ c }: { c: { diBulan: boolean; isi: number; kapasitas: number; bentrok: boolean } }) {
  if (!c.diBulan || !c.kapasitas) return <div className="h-[5px]" />;
  const r = Math.min(1, c.isi / c.kapasitas);
  return (
    <div className="h-[5px] w-full overflow-hidden rounded-full bg-panel-garis" role="img" aria-label={`${c.isi} dari ${c.kapasitas} kamar terisi`}>
      <div className="h-full rounded-full" style={{ width: `${r > 0 ? Math.max(r * 100, 14) : 0}%`, background: c.bentrok ? "#B03826" : c.isi >= c.kapasitas ? "#B5893B" : "#2F7A4F" }} />
    </div>
  );
}

/** Warna kartu tamu: warna sumber (Booking.com, WhatsApp, …), ditimpa status yang perlu menonjol. */
function warnaChip(p: Pesanan): { kelas: string; gaya?: React.CSSProperties; titik: string } {
  const w = WARNA_CHANNEL[p.channel];
  switch (p.status) {
    case "CONFLICT":
      return { kelas: "text-[#B04A3A]", gaya: { background: "#FBE3DA" }, titik: "#DC2626" };
    case "BLOCKED":
      return { kelas: "bg-[repeating-linear-gradient(135deg,#e5e2da_0_6px,#f4f3ef_6px_12px)] text-panel-redup", titik: "#9CA3AF" };
    case "TENTATIVE":
      return { kelas: "border border-dashed border-panel-kuning/60 bg-panel-kuning-lembut text-panel-kuning", titik: w };
    case "CHECKED_OUT":
      return { kelas: "text-panel-redup", gaya: { background: "#EEECE6" }, titik: w };
    case "CHECKED_IN":
      return { kelas: "text-panel-tinta ring-1 ring-inset ring-panel-hijau/40", gaya: { background: `${w}24` }, titik: w };
    default:
      return { kelas: "text-panel-tinta", gaya: { background: `${w}1F` }, titik: w };
  }
}

/** Nama di kartu kalender: dua kata pertama, tanpa tanda demo. */
const namaChip = (n: string) => n.replace(/\s*\(demo\)$/, "").split(/\s+/).slice(0, 2).join(" ");

/**
 * Daftar tamu yang menginap di bulan itu, di bawah kalender: nama, kamar,
 * tanggal, jumlah tamu, negara, dan sumbernya. Pesanan OTA yang belum bernama
 * ditandai dan bisa diisi sekaligus.
 */
function TamuBulan({ judul, daftar, tanpaNama: kosong, bisaIsi, onIsi, onBuka, hari }: { judul: string; daftar: Pesanan[]; tanpaNama: number; bisaIsi: boolean; onIsi: () => void; onBuka: (id: string) => void; hari: string }) {
  const [semua, setSemua] = useState(false);
  const AWAL = 12;
  const tampil = semua ? daftar : daftar.slice(0, AWAL);
  return (
    <section className="mt-4 rounded-2xl bg-white px-4 py-4 ring-1 ring-panel-garis" aria-label="Tamu bulan ini" data-tamu-bulan>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-[17px] font-bold">Tamu {judul}</h2>
        <span className="angka text-xs text-panel-redup">{daftar.length} pesanan · {daftar.reduce((n, p) => n + (p.pax ?? 0), 0)} tamu</span>
        {kosong > 0 && bisaIsi && (
          <button type="button" onClick={onIsi} className="ml-auto rounded-full bg-panel-kuning-lembut px-3 py-1 text-xs font-bold text-panel-kuning hover:brightness-95">{kosong} belum bernama, isi dari screenshot</button>
        )}
      </div>
      {daftar.length === 0 ? (
        <p className="mt-2 text-sm text-panel-redup">Belum ada tamu di bulan ini.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
          {tampil.map((p, i) => {
            const k = tanpaNama(p);
            const sendiri = tampil.length % 2 === 1 && i === tampil.length - 1;
            return (
              <li key={p.id} className={sendiri ? "sm:col-span-2" : ""}>
                <button type="button" onClick={() => onBuka(p.id)} className={cx("flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ring-1 transition hover:bg-panel-latar", k ? "bg-panel-kuning-lembut/40 ring-panel-kuning/30" : "bg-white ring-panel-garis")}>
                  <span className="grid w-11 shrink-0 place-items-center rounded-lg bg-panel-lembut py-1 text-center leading-tight">
                    <b className="angka text-[15px]">{Number(p.checkIn.slice(8))}</b>
                    <span className="text-[10px] uppercase text-panel-redup">{BULAN_PANJANG[Number(p.checkIn.slice(5, 7)) - 1].slice(0, 3)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-2">
                      <b className={cx("truncate", k && "text-panel-kuning")}>{k ? "Belum ada nama" : p.guest!.name}</b>
                      {p.checkIn <= hari && hari < p.checkOut && <Pil nada="hijau" className="shrink-0">Menginap</Pil>}
                      {p.status === "TENTATIVE" && <Pil nada="kuning" className="shrink-0">{LABEL_STATUS[p.status]}</Pil>}
                      {p.status === "CONFLICT" && <Pil nada="merah" className="shrink-0">{LABEL_STATUS[p.status]}</Pil>}
                    </span>
                    <span className="angka block text-xs text-panel-redup">
                      {p.roomName} · {tglPendek(p.checkIn)} – {tglPendek(p.checkOut)} · {jumlahMalam(p.checkIn, p.checkOut)} malam{p.pax ? ` · ${p.pax} tamu` : ""}{p.guest?.origin ? ` · ${p.guest.origin}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-bold" style={{ color: WARNA_CHANNEL[p.channel] }}>{LABEL_CHANNEL[p.channel]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {daftar.length > AWAL && (
        <button type="button" onClick={() => setSemua(!semua)} className="mt-2 text-xs font-bold text-panel-utama underline">{semua ? "Tampilkan lebih sedikit" : `Lihat ${daftar.length - AWAL} tamu lainnya`}</button>
      )}
    </section>
  );
}

/** Catatan pada tanggal terpilih: dibaca semua, ditulis yang bisa mencatat pesanan. */
function CatatanHari({ tanggal, daftar, bolehUbah, segarkan }: { tanggal: string; daftar: CatatanKalender[]; bolehUbah: boolean; segarkan: () => void }) {
  const toast = useToast();
  const [teks, setTeks] = useState("");
  const [hari, setHari] = useState("1");
  const [penting, setPenting] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  async function tambah() {
    setSibuk(true);
    try {
      const n = Math.min(60, Math.max(1, Math.round(Number(hari)) || 1));
      await api("/api/kalender/catatan", { body: { tanggal, sampai: tambahHari(tanggal, n - 1), teks, penting } });
      setTeks(""); setHari("1"); setPenting(false);
      segarkan();
      toast("Catatan disimpan");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }
  async function hapus(c: CatatanKalender) {
    if (!window.confirm(`Hapus catatan "${c.teks}"?`)) return;
    try {
      await api(`/api/kalender/catatan?id=${c.id}`, { method: "DELETE" });
      segarkan();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    }
  }
  return (
    <div className="mb-4 rounded-2xl bg-panel-emas-lembut/40 p-3" data-catatan-hari>
      <Label>Catatan · {daftar.length}</Label>
      {daftar.length > 0 && (
        <ul className="mt-1.5 grid grid-cols-[minmax(0,1fr)] gap-1.5">
          {daftar.map((c) => (
            <li key={c.id} className="rounded-xl bg-white px-3 py-2 text-sm">
              <span className={cx("block", c.penting && "font-bold text-panel-merah")}>{c.teks}</span>
              <span className="flex flex-wrap items-center gap-x-3 text-[11px] text-panel-redup">
                {c.sampai !== c.tanggal && <span>{tglPendek(c.tanggal)} sampai {tglPendek(c.sampai)}</span>}
                {c.oleh && <span>oleh {c.oleh}</span>}
                {bolehUbah && <button type="button" onClick={() => hapus(c)} className="font-bold text-panel-merah underline">Hapus</button>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {bolehUbah && (
        <div className="mt-2 grid gap-2">
          <input className={cx(masukan, "py-2 text-sm")} maxLength={MAKS_TEKS_CATATAN} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Misalnya servis genset, belanja ke Waisai" aria-label="Catatan baru" onKeyDown={(e) => { if (e.key === "Enter" && teks.trim() && !sibuk) void tambah(); }} />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5">Selama <input className={cx(masukan, "w-14 px-2 py-1 text-xs")} type="number" min={1} max={60} value={hari} onChange={(e) => setHari(e.target.value)} aria-label="Jumlah hari" /> hari</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" className="size-3.5 accent-panel-utama" checked={penting} onChange={(e) => setPenting(e.target.checked)} />Penting</label>
            <Tombol kecil className="ml-auto" disabled={sibuk || !teks.trim()} onClick={tambah}>{sibuk ? "Menyimpan…" : "Tambah catatan"}</Tombol>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Pengingat di bawah kalender cottage, seperti di kalender DAMPIER: yang
 * perlu ditindak (bentrok, tahanan, belum bernama), tamu tiba dan pulang 7
 * hari ke depan, antar jemput perahu, dan catatan 14 hari ke depan.
 */
function Pengingat({ hari, pesanan, catatan, antarJemput, tibaDekat, onBuka, onTanggal, onIsi }: {
  hari: string; pesanan: Pesanan[]; catatan: CatatanKalender[]; antarJemput: { p: Pesanan; t: Transport }[]; tibaDekat: Pesanan[];
  onBuka: (id: string) => void; onTanggal: (t: string) => void; onIsi?: () => void;
}) {
  const kapan = (t: string) => (t === hari ? "Hari ini" : t === tambahHari(hari, 1) ? "Besok" : tglPendek(t));
  const tujuh = tambahHari(hari, 8);
  const sah = pesanan.filter((p) => !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status));
  const pulang = sah.filter((p) => p.checkOut >= hari && p.checkOut < tujuh).sort((a, b) => a.checkOut.localeCompare(b.checkOut));
  const bentrok = sah.filter((p) => p.status === "CONFLICT" && p.checkOut > hari);
  const tahanan = sah.filter((p) => p.status === "TENTATIVE" && p.checkOut > hari).sort((a, b) => (a.holdExpiresAt ?? a.checkIn).localeCompare(b.holdExpiresAt ?? b.checkIn));
  const kosongNama = sah.filter((p) => tanpaNama(p) && p.checkIn >= hari && p.checkIn < tambahHari(hari, 31));
  const catatanDekat = catatan.filter((c) => c.sampai >= hari && c.tanggal < tambahHari(hari, 15));
  const tugas = bentrok.length + tahanan.length + kosongNama.length;

  const Kotak = ({ judul, n, ket, children, nada }: { judul: string; n: number; ket: string; children: React.ReactNode; nada?: "kuning" }) => (
    <div className={cx("rounded-2xl p-3.5", nada === "kuning" ? "bg-panel-kuning-lembut/50" : "bg-panel-latar")}>
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold"><span className="whitespace-nowrap">{judul}</span> <span className="angka rounded-full bg-white px-2 text-xs">{n}</span><span className="text-xs font-normal text-panel-redup">{ket}</span></p>
      <div className="mt-2">{n === 0 ? <p className="text-sm text-panel-redup">Tidak ada.</p> : children}</div>
    </div>
  );
  const Baris = ({ p, kiri, kanan }: { p: Pesanan; kiri: string; kanan?: string }) => (
    <li>
      <button type="button" onClick={() => onBuka(p.id)} className="flex w-full items-baseline gap-2 rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-panel-lembut">
        <span className="angka w-16 shrink-0 text-xs font-bold text-panel-utama">{kiri}</span>
        <span className="min-w-0 flex-1 truncate"><b>{tanpaNama(p) ? "Belum ada nama" : p.guest!.name}</b> <span className="text-panel-redup">· {p.roomName}{p.pax ? ` · ${p.pax} tamu` : ""}</span></span>
        {kanan && <span className="shrink-0 text-xs text-panel-redup">{kanan}</span>}
      </button>
    </li>
  );
  const kotak = [
    tugas > 0 && (
      <Kotak key="tugas" judul="Perlu ditindak" n={tugas} ket="bentrok, tahanan, dan nama tamu" nada="kuning">
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
          {bentrok.map((p) => <Baris key={p.id} p={p} kiri="Bentrok" kanan={`${tglPendek(p.checkIn)} – ${tglPendek(p.checkOut)}`} />)}
          {tahanan.map((p) => <Baris key={p.id} p={p} kiri="Tahanan" kanan={p.holdExpiresAt ? `habis ${tglPendek(p.holdExpiresAt.slice(0, 10))} ${p.holdExpiresAt.slice(11, 16)}` : tglPendek(p.checkIn)} />)}
          {kosongNama.length > 0 && (
            <li>
              <button type="button" onClick={onIsi} disabled={!onIsi} className="w-full rounded-xl bg-white px-3 py-2 text-left text-sm font-bold text-panel-kuning hover:bg-panel-lembut">{kosongNama.length} pesanan OTA 30 hari ke depan belum bernama{onIsi ? ", isi dari screenshot" : ""}</button>
            </li>
          )}
        </ul>
      </Kotak>
    ),
    <Kotak key="tiba" judul="Tiba" n={tibaDekat.length} ket="7 hari ke depan">
      <ul className="grid max-h-72 grid-cols-[minmax(0,1fr)] gap-1.5 overflow-y-auto">{tibaDekat.map((p) => <Baris key={p.id} p={p} kiri={kapan(p.checkIn)} kanan={p.transport.some((t) => t.arah === "jemput") ? "dijemput" : LABEL_CHANNEL[p.channel]} />)}</ul>
    </Kotak>,
    <Kotak key="pulang" judul="Pulang" n={pulang.length} ket="7 hari ke depan">
      <ul className="grid max-h-72 grid-cols-[minmax(0,1fr)] gap-1.5 overflow-y-auto">{pulang.map((p) => <Baris key={p.id} p={p} kiri={kapan(p.checkOut)} kanan={p.transport.some((t) => t.arah === "antar") ? "diantar" : undefined} />)}</ul>
    </Kotak>,
    <Kotak key="antar" judul="Antar jemput" n={antarJemput.filter((x) => !x.t.selesai).length} ket="perahu ke dan dari resort">
      <ul className="grid max-h-72 grid-cols-[minmax(0,1fr)] gap-1.5 overflow-y-auto">
        {antarJemput.map(({ p, t }) => (
          <li key={`${p.id}-${t.id}`}>
            <button type="button" onClick={() => onBuka(p.id)} className={cx("w-full rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-panel-lembut", t.selesai && "opacity-60")}>
              <span className="flex items-baseline gap-2">
                <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", t.arah === "jemput" ? "bg-panel-utama text-white" : "bg-panel-emas-lembut text-emas-tua")}>{t.arah === "jemput" ? "Jemput" : "Antar"}</span>
                <b className="min-w-0 flex-1 truncate">{p.guest?.name ?? p.code}</b>
                <span className="angka shrink-0 text-xs font-bold">{kapan(t.tanggal)}{t.jam ? ` ${t.jam}` : ""}</span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-panel-redup">{ringkasTransport(t).replace(/^(Jemput|Antar)( \d\d:\d\d)? · /, "")} · {p.roomName}{t.selesai ? " · selesai" : ""}</span>
            </button>
          </li>
        ))}
      </ul>
    </Kotak>,
    <Kotak key="catatan" judul="Catatan" n={catatanDekat.length} ket="14 hari ke depan">
      <ul className="grid max-h-72 grid-cols-[minmax(0,1fr)] gap-1.5 overflow-y-auto">
        {catatanDekat.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onTanggal(c.tanggal < hari ? hari : c.tanggal)} className="flex w-full items-baseline gap-2 rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-panel-lembut">
              <span className="angka w-16 shrink-0 text-xs font-bold text-emas-tua">{c.tanggal <= hari ? "Hari ini" : kapan(c.tanggal)}</span>
              <span className={cx("min-w-0 flex-1", c.penting && "font-bold text-panel-merah")}>{c.teks}{c.sampai !== c.tanggal ? <span className="font-normal text-panel-redup"> · sampai {tglPendek(c.sampai)}</span> : null}</span>
            </button>
          </li>
        ))}
      </ul>
    </Kotak>,
  ].filter(Boolean);
  return (
    <section className="mt-4 rounded-2xl bg-white px-4 py-4 ring-1 ring-panel-garis" aria-label="Pengingat" data-pengingat>
      <h2 className="text-[17px] font-bold">Pengingat</h2>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
        {kotak.map((k, i) => <div key={i} className={kotak.length % 2 === 1 && i === kotak.length - 1 ? "md:col-span-2" : ""}>{k}</div>)}
      </div>
    </section>
  );
}
