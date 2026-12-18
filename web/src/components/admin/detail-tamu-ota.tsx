"use client";

import { useEffect, useState } from "react";
import { LABEL_CHANNEL, rupiah, tglPanjang } from "@/lib/booking";
import { rapikanTransport, type Transport } from "@/lib/transport";
import { api } from "./api";
import { KolomRupiah } from "./kolom-rupiah";
import type { Pesanan } from "./tipe";
import { Bidang, cx, masukan, Tombol, useToast } from "./ui";

interface Hasil {
  ota: string | null; nomorReservasi: string | null; nama: string | null; telepon: string | null; email: string | null; negara: string | null;
  checkIn: string | null; checkOut: string | null; kamar: string | null; dewasa: number | null; anak: number | null; balita: number | null;
  total: number | null; komisi: number | null; mataUang: string | null; permintaan: string | null; jamTiba: string | null; transport: string | null; catatan: string | null;
}
type Form = { nama: string; telepon: string; email: string; negara: string; dewasa: string; anak: string; balita: string; total: string; komisi: string; catatan: string; jemput: boolean; jamJemput: string; titik: string; ketJemput: string };

const MAKS = 4;

/**
 * Detail tamu untuk pesanan OTA. Screenshot reservasi (Booking.com, Airbnb,
 * Agoda, email konfirmasi) dibaca AI lalu mengisi formulir ini, tim memeriksa,
 * baru disimpan. Bisa juga diisi manual tanpa screenshot.
 */
export default function DetailTamuOta({ p, rp, segarkan, tutup }: { p: Pesanan; rp: boolean; segarkan: (p: Pesanan) => void; tutup: () => void }) {
  const toast = useToast();
  const [gambar, setGambar] = useState<File[]>([]);
  const [pratinjau, setPratinjau] = useState<string[]>([]);
  const [membaca, setMembaca] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [f, setF] = useState<Form>(() => ({
    nama: p.guest?.name ?? "", telepon: p.guest?.phone ?? "", email: p.guest?.email ?? "", negara: p.guest?.origin ?? "",
    dewasa: p.pax ? String(Math.max(1, p.pax - (p.paxChild ?? 0) - (p.paxInfant ?? 0))) : "", anak: p.paxChild ? String(p.paxChild) : "", balita: p.paxInfant ? String(p.paxInfant) : "",
    total: p.totalAmount ? String(p.totalAmount) : "", komisi: p.otaCommissionEst ? String(p.otaCommissionEst) : "", catatan: "",
    jemput: false, jamJemput: "", titik: "Pelabuhan Waisai", ketJemput: "",
  }));

  useEffect(() => {
    const url = gambar.map((g) => URL.createObjectURL(g));
    setPratinjau(url);
    return () => url.forEach((u) => URL.revokeObjectURL(u));
  }, [gambar]);

  const tambahGambar = (fs: File[]) => setGambar((g) => [...g, ...fs.filter((x) => x.type.startsWith("image/"))].slice(0, MAKS));
  /* Screenshot bisa langsung ditempel (Ctrl+V atau Cmd+V) selama panel ini terbuka. */
  useEffect(() => {
    const tempel = (e: ClipboardEvent) => {
      const fs = [...(e.clipboardData?.files ?? [])];
      if (fs.length) { e.preventDefault(); tambahGambar(fs); }
    };
    window.addEventListener("paste", tempel);
    return () => window.removeEventListener("paste", tempel);
  }, []);

  async function baca() {
    setMembaca(true);
    try {
      const fd = new FormData();
      gambar.forEach((g, i) => fd.append("gambar", g, g.name || `screenshot-${i + 1}.png`));
      const res = await fetch(`/api/pesanan/${p.id}/baca-ota`, { method: "POST", body: fd, cache: "no-store" });
      const r = (await res.json().catch(() => ({}))) as { hasil?: Hasil; galat?: string };
      if (!res.ok || !r.hasil) throw new Error(r.galat ?? `Gagal membaca (${res.status}).`);
      const h = r.hasil;
      setHasil(h);
      const rupiahSaja = !h.mataUang || h.mataUang === "IDR";
      const catatan = [h.nomorReservasi && `${h.ota ?? LABEL_CHANNEL[p.channel]} ${h.nomorReservasi}`, h.permintaan && `Permintaan tamu ${h.permintaan}`, h.catatan].filter(Boolean).join("\n");
      setF((x) => ({
        ...x,
        nama: h.nama ?? x.nama, telepon: h.telepon ?? x.telepon, email: h.email ?? x.email, negara: h.negara ?? x.negara,
        dewasa: h.dewasa != null ? String(h.dewasa) : x.dewasa, anak: h.anak != null ? String(h.anak) : x.anak, balita: h.balita != null ? String(h.balita) : x.balita,
        total: rupiahSaja && h.total != null ? String(Math.round(h.total)) : x.total, komisi: rupiahSaja && h.komisi != null ? String(Math.round(h.komisi)) : x.komisi,
        catatan: catatan || x.catatan,
        jemput: Boolean(h.jamTiba || h.transport) && !p.transport.some((t) => t.arah === "jemput"), jamJemput: h.jamTiba ?? x.jamJemput, ketJemput: h.transport ?? x.ketJemput,
      }));
      toast("Screenshot terbaca. Periksa isinya sebelum menyimpan.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setMembaca(false);
    }
  }

  async function simpan() {
    setSibuk(true);
    try {
      const n = (v: string) => (v.trim() === "" ? 0 : Math.max(0, Math.round(Number(v)) || 0));
      const dewasa = Math.max(1, n(f.dewasa));
      const body: Record<string, unknown> = {
        guest: { id: p.guest?.id, name: f.nama.trim(), phone: f.telepon.trim() || null, email: f.email.trim() || null, origin: f.negara.trim() || null, diveCert: p.guest?.diveCert ?? null },
        pax: dewasa + n(f.anak) + n(f.balita), paxChild: n(f.anak) || null, paxInfant: n(f.balita) || null,
      };
      if (rp) {
        body.totalAmount = f.total ? Number(f.total) : null;
        body.otaCommissionEst = f.komisi ? Number(f.komisi) : null;
      }
      /* Catatan baru ditambahkan di bawah catatan lama, baris yang sudah ada tidak diulang. */
      const lama = p.notes ?? "";
      const tambah = f.catatan.split("\n").map((x) => x.trim()).filter((x) => x && !lama.includes(x));
      if (tambah.length) body.notes = [lama, ...tambah].filter(Boolean).join("\n").slice(0, 2000);
      let r = await api<{ pesanan: Pesanan }>(`/api/pesanan/${p.id}`, { method: "PATCH", body });
      if (f.jemput && f.titik.trim()) {
        const t: Transport[] = rapikanTransport([{ arah: "jemput", tanggal: p.checkIn, jam: f.jamJemput || null, titik: f.titik, perahu: null, orang: dewasa + n(f.anak) + n(f.balita), catatan: f.ketJemput || null, selesai: false }]);
        r = await api<{ pesanan: Pesanan }>(`/api/pesanan/${p.id}/transport`, { method: "PUT", body: { transport: [...p.transport, ...t] } });
      }
      segarkan(r.pesanan);
      toast("Detail tamu disimpan");
      tutup();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }

  const beda = hasil ? [hasil.checkIn && hasil.checkIn !== p.checkIn && `check-in ${tglPanjang(hasil.checkIn)}`, hasil.checkOut && hasil.checkOut !== p.checkOut && `check-out ${tglPanjang(hasil.checkOut)}`].filter(Boolean) : [];
  const asing = hasil?.mataUang && hasil.mataUang !== "IDR" && (hasil.total != null || hasil.komisi != null);

  return (
    <div className="grid gap-3 rounded-2xl p-4 ring-1 ring-panel-garis">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); tambahGambar([...e.dataTransfer.files]); }}
        className="rounded-xl border-2 border-dashed border-panel-garis bg-panel-latar px-3 py-3 text-sm"
      >
        <p className="font-bold">Screenshot reservasi</p>
        <p className="text-xs text-panel-redup">Dari Booking.com, Airbnb, Agoda, atau email konfirmasi. Pilih, seret ke sini, atau tempel dengan Ctrl+V. Paling banyak {MAKS} gambar. Gambar tidak disimpan.</p>
        <input type="file" accept="image/*" multiple aria-label="Screenshot reservasi" className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:font-bold" onChange={(e) => { tambahGambar([...(e.target.files ?? [])]); e.target.value = ""; }} />
        {pratinjau.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {pratinjau.map((u, i) => (
              <span key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt={`Screenshot ${i + 1}`} className="h-16 w-16 rounded-lg object-cover ring-1 ring-panel-garis" />
                <button type="button" aria-label={`Buang screenshot ${i + 1}`} onClick={() => setGambar((g) => g.filter((_, j) => j !== i))} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-panel-utama text-xs text-white">×</button>
              </span>
            ))}
          </div>
        )}
        <Tombol kecil className="mt-3" disabled={!gambar.length || membaca} onClick={baca}>{membaca ? "Membaca…" : "Baca screenshot"}</Tombol>
      </div>

      {beda.length > 0 && <p className="rounded-xl bg-panel-kuning-lembut px-3 py-2 text-xs font-bold text-panel-kuning">Screenshot menyebut {beda.join(" dan ")}, berbeda dengan pesanan ini. Pastikan screenshotnya untuk tamu yang benar.</p>}
      {asing && <p className="rounded-xl bg-panel-kuning-lembut px-3 py-2 text-xs text-panel-kuning">Harga di screenshot dalam {hasil!.mataUang}{hasil!.total != null ? `, total ${hasil!.total}` : ""}{hasil!.komisi != null ? `, komisi ${hasil!.komisi}` : ""}. Isi rupiahnya sendiri.</p>}

      <Bidang label="Nama tamu"><input className={masukan} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Bidang>
      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Telepon"><input className={masukan} value={f.telepon} onChange={(e) => setF({ ...f, telepon: e.target.value })} /></Bidang>
        <Bidang label="Negara"><input className={masukan} value={f.negara} onChange={(e) => setF({ ...f, negara: e.target.value })} /></Bidang>
      </div>
      <Bidang label="Email"><input className={masukan} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Bidang>
      <div className="grid grid-cols-3 gap-3">
        <Bidang label="Dewasa"><input className={masukan} type="number" min={1} max={50} value={f.dewasa} onChange={(e) => setF({ ...f, dewasa: e.target.value })} /></Bidang>
        <Bidang label="Anak 5+"><input className={masukan} type="number" min={0} max={50} value={f.anak} onChange={(e) => setF({ ...f, anak: e.target.value })} /></Bidang>
        <Bidang label="Balita"><input className={masukan} type="number" min={0} max={50} value={f.balita} onChange={(e) => setF({ ...f, balita: e.target.value })} /></Bidang>
      </div>
      {rp && (
        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Total (Rp)"><KolomRupiah nilai={f.total} ubah={(v) => setF({ ...f, total: v })} /></Bidang>
          <Bidang label="Komisi OTA (Rp)"><KolomRupiah nilai={f.komisi} ubah={(v) => setF({ ...f, komisi: v })} /></Bidang>
        </div>
      )}
      <Bidang label="Tambahan catatan" ket="Ditambahkan di bawah catatan pesanan.">
        <textarea className={cx(masukan, "min-h-20")} value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} placeholder="Nomor reservasi OTA, permintaan khusus" />
      </Bidang>
      {!p.transport.some((t) => t.arah === "jemput") && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-panel-utama" checked={f.jemput} onChange={(e) => setF({ ...f, jemput: e.target.checked })} />
          <span>Tamu perlu dijemput ke resort pada {tglPanjang(p.checkIn)}</span>
        </label>
      )}
      {f.jemput && (
        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Jam"><input className={masukan} type="time" value={f.jamJemput} onChange={(e) => setF({ ...f, jamJemput: e.target.value })} /></Bidang>
          <Bidang label="Dijemput di"><input className={masukan} list="titik-transport-ota" value={f.titik} onChange={(e) => setF({ ...f, titik: e.target.value })} /></Bidang>
          <datalist id="titik-transport-ota"><option value="Pelabuhan Waisai" /><option value="Pelabuhan Sorong" /><option value="Bandara Marinda Waisai" /></datalist>
          <div className="col-span-2"><Bidang label="Keterangan jemput"><input className={masukan} value={f.ketJemput} onChange={(e) => setF({ ...f, ketJemput: e.target.value })} /></Bidang></div>
        </div>
      )}
      {rp && f.total && <p className="text-xs text-panel-redup">Total tersimpan {rupiah(Number(f.total))}.</p>}
      <div className="flex justify-end gap-2">
        <Tombol kecil varian="garis" onClick={tutup}>Batal</Tombol>
        <Tombol kecil disabled={sibuk || !f.nama.trim()} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan detail tamu"}</Tombol>
      </div>
    </div>
  );
}
