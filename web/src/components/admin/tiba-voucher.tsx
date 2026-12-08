"use client";

import { useCallback, useEffect, useState } from "react";
import { hariIniWit, jumlahMalam, LABEL_STATUS, rupiah, sisaTagihan, tglPanjang } from "@/lib/booking";
import { bolehCatat, bolehLayar, lihatRupiah } from "@/lib/peran";
import { api } from "./api";
import { useData } from "./data";
import { WARNA_STATUS } from "./gaya";
import type { Pesanan } from "./tipe";
import { Galat, Memuat, Pil, Tombol, useToast } from "./ui";

/**
 * Kartu check-in dari QR e-voucher. QR berisi /kelola#tiba=<kode>.<token>;
 * staf memindainya dengan kamera ponsel, dashboard membuka kartu ini, dan satu
 * ketukan menandai tamu sudah tiba (Menginap).
 */
export default function TibaVoucher() {
  const { akun, ganti, bukaPesanan, keLayar } = useData();
  const toast = useToast();
  const [voucher, setVoucher] = useState<{ kode: string; t: string } | null>(null);
  const [p, setP] = useState<Pesanan | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [baruTiba, setBaruTiba] = useState(false);

  useEffect(() => {
    const cek = () => {
      const m = /^#tiba=([A-Z]{2}-[A-Z0-9]{3,12})\.([A-Za-z0-9_-]{10,40})$/.exec(window.location.hash);
      if (!m) return;
      history.replaceState(null, "", window.location.pathname + "#pesanan");
      setVoucher({ kode: m[1], t: m[2] });
      setP(null);
      setGalat("");
      setBaruTiba(false);
    };
    cek();
    window.addEventListener("hashchange", cek);
    return () => window.removeEventListener("hashchange", cek);
  }, []);

  useEffect(() => {
    if (!voucher) return;
    if (!bolehLayar(akun.peran, "pesanan")) {
      setGalat("Peran Anda tidak bisa membuka pesanan. Minta pemilik atau manajer memindai e-voucher ini.");
      return;
    }
    api<{ pesanan: Pesanan }>(`/api/pesanan/tiba?kode=${encodeURIComponent(voucher.kode)}&t=${encodeURIComponent(voucher.t)}`)
      .then((r) => setP(r.pesanan))
      .catch((e) => setGalat(e instanceof Error ? e.message : "E-voucher tidak bisa dibaca."));
  }, [voucher, akun.peran]);

  const tutup = useCallback(() => setVoucher(null), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && tutup();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [tutup]);

  async function tandai() {
    if (!voucher) return;
    setSibuk(true);
    try {
      const r = await api<{ pesanan: Pesanan; sudah?: boolean }>("/api/pesanan/tiba", { body: voucher });
      setP(r.pesanan);
      ganti(r.pesanan);
      setBaruTiba(!r.sudah);
      toast(r.sudah ? "Tamu ini sudah ditandai tiba sebelumnya" : `${r.pesanan.guest?.name ?? r.pesanan.code} sudah tiba`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }

  if (!voucher) return null;
  const hariIni = hariIniWit();
  const tagihan = p ? sisaTagihan(p.totalAmount, p.payments) : null;
  const rp = lihatRupiah(akun.peran);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-panel-utama/40 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
      <div role="dialog" aria-modal="true" aria-label="Check-in dari e-voucher" className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-angkat supports-[height:1svh]:max-h-[92svh] sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-panel-utama">Check-in e-voucher</p>
          <button onClick={tutup} aria-label="Tutup" className="-mr-2 -mt-2 grid size-9 place-items-center rounded-full text-xl text-panel-redup hover:bg-panel-lembut">×</button>
        </div>
        {galat ? (
          <div className="mt-4"><Galat pesan={galat} /></div>
        ) : !p ? (
          <div className="mt-4"><Memuat /></div>
        ) : (
          <>
            <div className="mt-2 flex items-center gap-2">
              <Pil nada={WARNA_STATUS[p.status].pil}>{LABEL_STATUS[p.status]}</Pil>
              <span className="angka text-xs font-bold text-panel-redup">{p.code}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold">{p.guest?.name ?? "Tanpa nama"}</h2>
            <p className="mt-1 text-sm text-panel-redup">{p.roomName} · {tglPanjang(p.checkIn)} sampai {tglPanjang(p.checkOut)} · {jumlahMalam(p.checkIn, p.checkOut)} malam</p>
            <p className="mt-1 text-sm text-panel-redup">{p.pax ?? "–"} dewasa{p.paxChild ? `, ${p.paxChild} anak 5+` : ""}{p.paxInfant ? `, ${p.paxInfant} balita` : ""}{p.dives ? `, ${p.dives} selam` : ""}</p>

            {rp && tagihan && tagihan.sisa != null && (
              <p className={`mt-4 rounded-2xl px-4 py-3 text-sm font-bold ${tagihan.sisa > 0 ? "bg-panel-kuning-lembut text-panel-kuning" : "bg-panel-hijau-lembut text-panel-hijau"}`}>
                {tagihan.sisa > 0 ? `Sisa tagihan ${rupiah(tagihan.sisa)}, tagih saat check-in.` : "Sudah lunas."}
              </p>
            )}
            {p.status === "CONFIRMED" && p.checkIn > hariIni && (
              <p className="mt-3 rounded-2xl bg-panel-kuning-lembut px-4 py-3 text-sm text-panel-kuning">Tanggal check-in {tglPanjang(p.checkIn)}, belum hari ini. Periksa lagi sebelum menandai tiba.</p>
            )}
            {p.status === "CONFIRMED" && p.checkOut <= hariIni && (
              <p className="mt-3 rounded-2xl bg-panel-merah-lembut px-4 py-3 text-sm text-panel-merah">Tanggal pesanan ini sudah lewat.</p>
            )}
            {p.status === "CHECKED_IN" && (
              <p className="mt-4 rounded-2xl bg-panel-hijau-lembut px-4 py-3 text-sm font-bold text-panel-hijau">{baruTiba ? "Tercatat sudah tiba. Selamat datang!" : "Tamu ini sudah ditandai tiba."}</p>
            )}
            {!["CONFIRMED", "CHECKED_IN"].includes(p.status) && (
              <p className="mt-4 rounded-2xl bg-panel-merah-lembut px-4 py-3 text-sm text-panel-merah">Pesanan ini berstatus {LABEL_STATUS[p.status]}, jadi tidak bisa ditandai tiba dari e-voucher.</p>
            )}

            <div className="mt-5 grid gap-2">
              {p.status === "CONFIRMED" && bolehCatat(akun.peran) && (
                <Tombol className="w-full py-3.5 text-base" disabled={sibuk} onClick={tandai}>{sibuk ? "Menyimpan…" : "Tandai sudah tiba"}</Tombol>
              )}
              <Tombol varian="garis" className="w-full" onClick={() => { tutup(); keLayar("pesanan"); bukaPesanan(p.id); }}>Buka pesanan</Tombol>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
