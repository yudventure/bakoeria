"use client";

import { useEffect, useMemo, useState } from "react";
import { BULAN_PANJANG, jumlahMalam, LABEL_CHANNEL, rupiah, tglPendek } from "@/lib/booking";
import { lihatRupiah } from "@/lib/peran";
import { bacaTeksTabel, bagiRata, cocokkan, MAKS_TEKS, type BarisReservasi, type Cocok, type PesananCocok } from "@/lib/reservasi-ota";
import { api } from "./api";
import { useData } from "./data";
import type { Pesanan } from "./tipe";
import { cx, Label, masukan, Modal, Pil, Tab, Tombol, useToast } from "./ui";

type Sumber = "gambar" | "teks" | "ketik";
const MAKS_GAMBAR = 8;

/** Pesanan tamu sungguhan yang bisa diberi data: bukan tutup kamar, bukan batal. */
const pesananTamu = (p: Pesanan) => p.status !== "BLOCKED" && p.status !== "CANCELLED" && p.channel !== "BLOCK";
export const tanpaNama = (p: Pesanan) => pesananTamu(p) && !p.guest?.name?.trim();

/**
 * Isi nama dan data tamu untuk pesanan OTA yang masuk lewat kalender iCal
 * (iCal hanya membawa tanggal). Tiga cara: screenshot daftar reservasi
 * (dibaca AI), teks yang disalin dari tabel Reservasi extranet (dibaca di
 * perangkat ini), atau ketik nama satu per satu. Hasil baca dicocokkan
 * dengan pesanan bertanggal sama dan diperiksa tim sebelum disimpan.
 */
export default function LembarIsiTamu({ buka, tutup, bulanAwal }: { buka: boolean; tutup: () => void; bulanAwal: string }) {
  const { akun, pesanan, muat } = useData();
  const toast = useToast();
  const rp = lihatRupiah(akun.peran);
  const [sumber, setSumber] = useState<Sumber>("gambar");
  const [gambar, setGambar] = useState<File[]>([]);
  const [pratinjau, setPratinjau] = useState<string[]>([]);
  const [teks, setTeks] = useState("");
  const [membaca, setMembaca] = useState(false);
  const [hasil, setHasil] = useState<Cocok[] | null>(null);
  const [pakai, setPakai] = useState<boolean[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [bulan, setBulan] = useState(bulanAwal);
  const [ketik, setKetik] = useState<Record<string, { nama: string; dewasa: string; negara: string }>>({});

  useEffect(() => { if (buka) setBulan(bulanAwal); }, [buka, bulanAwal]);
  useEffect(() => {
    const url = gambar.map((g) => URL.createObjectURL(g));
    setPratinjau(url);
    return () => url.forEach((u) => URL.revokeObjectURL(u));
  }, [gambar]);
  const tambahGambar = (fs: File[]) => setGambar((g) => [...g, ...fs.filter((x) => x.type.startsWith("image/"))].slice(0, MAKS_GAMBAR));
  useEffect(() => {
    if (!buka || sumber !== "gambar") return;
    const tempel = (e: ClipboardEvent) => {
      const fs = [...(e.clipboardData?.files ?? [])];
      if (fs.length) { e.preventDefault(); tambahGambar(fs); }
    };
    window.addEventListener("paste", tempel);
    return () => window.removeEventListener("paste", tempel);
  }, [buka, sumber]);

  const tamu = useMemo(() => pesanan.filter(pesananTamu), [pesanan]);
  const peta = useMemo(() => new Map(tamu.map((p) => [p.id, p])), [tamu]);
  const cocokDari = (baris: BarisReservasi[]) => {
    const calon: PesananCocok[] = tamu.map((p) => ({ id: p.id, code: p.code, roomName: p.roomName, checkIn: p.checkIn, checkOut: p.checkOut, channel: p.channel, nama: p.guest?.name ?? null, notes: p.notes }));
    const h = cocokkan(baris, calon);
    setHasil(h);
    setPakai(h.map((c) => !c.sudah && c.baris.status === "ok" && c.pesanan.length > 0 && c.pesanan.every((id) => !peta.get(id)?.guest?.name)));
  };

  async function baca() {
    setMembaca(true);
    try {
      if (sumber === "teks") {
        const lokal = bacaTeksTabel(teks);
        if (lokal) {
          cocokDari(lokal.baris);
          toast(`${lokal.baris.length} reservasi terbaca dari tabel${lokal.rusak ? `, ${lokal.rusak} baris tanpa tanggal dilewati` : ""}.`);
          return;
        }
      }
      const fd = new FormData();
      if (sumber === "gambar") gambar.forEach((g, i) => fd.append("gambar", g, g.name || `screenshot-${i + 1}.png`));
      else fd.append("teks", teks);
      const res = await fetch("/api/pesanan/baca-reservasi", { method: "POST", body: fd, cache: "no-store" });
      const r = (await res.json().catch(() => ({}))) as { baris?: BarisReservasi[]; galat?: string };
      if (!res.ok || !r.baris) throw new Error(r.galat ?? `Gagal membaca (${res.status}).`);
      cocokDari(r.baris);
      toast(`${r.baris.length} reservasi terbaca. Periksa pasangannya sebelum menyimpan.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setMembaca(false);
    }
  }

  const ubahTarget = (i: number, j: number, id: string) =>
    setHasil((h) => h && h.map((c, k) => (k !== i ? c : { ...c, pesanan: id ? Object.assign([...c.pesanan], { [j]: id }).filter(Boolean) : c.pesanan.filter((_, x) => x !== j) })));

  /** Satu PATCH per pesanan. Telepon dan email yang sudah ada tidak dihapus. */
  async function tulis(p: Pesanan, isi: { nama: string; negara?: string; dewasa?: number; anak?: number; harga?: number; komisi?: number; catatan?: string }) {
    const body: Record<string, unknown> = {
      guest: { id: p.guest?.id, name: isi.nama, phone: p.guest?.phone ?? null, email: p.guest?.email ?? null, origin: isi.negara || p.guest?.origin || null, diveCert: p.guest?.diveCert ?? null },
    };
    if (isi.dewasa) { body.pax = isi.dewasa + (isi.anak ?? 0); body.paxChild = isi.anak || null; }
    if (rp && isi.harga) body.totalAmount = isi.harga;
    if (rp && isi.komisi) body.otaCommissionEst = isi.komisi;
    if (isi.catatan && !(p.notes ?? "").includes(isi.catatan)) body.notes = [p.notes, isi.catatan].filter(Boolean).join("\n").slice(0, 2000);
    await api(`/api/pesanan/${p.id}`, { method: "PATCH", body });
  }

  async function simpanBacaan() {
    if (!hasil) return;
    setSibuk(true);
    let n = 0;
    const gagal: string[] = [];
    for (const [i, c] of hasil.entries()) {
      if (!pakai[i] || !c.pesanan.length) continue;
      const b = c.baris;
      const k = c.pesanan.length;
      for (const [j, id] of c.pesanan.entries()) {
        const p = peta.get(id);
        if (!p) continue;
        try {
          await tulis(p, {
            nama: b.nama || p.guest?.name || "",
            negara: b.negara,
            dewasa: bagiRata(b.dewasa, k, j),
            anak: bagiRata(b.anak, k, j),
            harga: b.rupiah ? bagiRata(b.harga, k, j) : undefined,
            komisi: b.rupiah ? bagiRata(b.komisi, k, j) : undefined,
            catatan: b.nomor ? `${LABEL_CHANNEL[p.channel as keyof typeof LABEL_CHANNEL] ?? "OTA"} ${b.nomor}` : undefined,
          });
          n++;
        } catch (e) {
          gagal.push(`${p.code}: ${e instanceof Error ? e.message : "gagal"}`);
        }
      }
    }
    await muat();
    setSibuk(false);
    if (gagal.length) toast(`${n} pesanan diisi, ${gagal.length} gagal. ${gagal[0]}`, "galat");
    else { toast(`${n} pesanan diisi data tamunya`); setHasil(null); setGambar([]); setTeks(""); tutup(); }
  }

  /* ---------- Ketik nama ---------- */
  const daftarKetik = useMemo(
    () => tamu.filter((p) => tanpaNama(p) && p.checkIn < bulanAkhir(bulan) && p.checkOut > `${bulan}-01`).sort((a, b) => a.checkIn.localeCompare(b.checkIn) || a.roomName.localeCompare(b.roomName)),
    [tamu, bulan],
  );
  const terisiKetik = daftarKetik.filter((p) => ketik[p.id]?.nama.trim());
  async function simpanKetik() {
    setSibuk(true);
    let n = 0;
    try {
      for (const p of terisiKetik) {
        const k = ketik[p.id];
        await tulis(p, { nama: k.nama.trim().slice(0, 120), negara: k.negara.trim() || undefined, dewasa: Math.max(0, Math.round(Number(k.dewasa))) || undefined });
        n++;
      }
      setKetik({});
      toast(`${n} nama tamu disimpan`);
    } catch (e) {
      toast(`${n} tersimpan, lalu gagal: ${e instanceof Error ? e.message : "Gagal"}`, "galat");
    } finally {
      await muat();
      setSibuk(false);
    }
  }
  const geser = (x: number) => {
    const d = new Date(`${bulan}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + x);
    setBulan(d.toISOString().slice(0, 7));
  };

  const jumlahPakai = hasil ? hasil.filter((c, i) => pakai[i] && c.pesanan.length).reduce((n, c) => n + c.pesanan.length, 0) : 0;

  return (
    <Modal
      judul="Isi data tamu dari OTA"
      buka={buka}
      tutup={tutup}
      lebar="max-w-3xl"
      kaki={
        sumber === "ketik" ? (
          <Tombol disabled={sibuk || !terisiKetik.length} onClick={simpanKetik}>{sibuk ? "Menyimpan…" : `Simpan ${terisiKetik.length || ""} nama`.replace("  ", " ")}</Tombol>
        ) : hasil ? (
          <>
            <Tombol varian="garis" onClick={() => setHasil(null)} disabled={sibuk}>Baca lagi</Tombol>
            <Tombol disabled={sibuk || !jumlahPakai} onClick={simpanBacaan}>{sibuk ? "Menyimpan…" : `Isi ${jumlahPakai} pesanan`}</Tombol>
          </>
        ) : (
          <Tombol disabled={membaca || (sumber === "gambar" ? !gambar.length : !teks.trim())} onClick={baca}>{membaca ? "Membaca…" : "Baca reservasi"}</Tombol>
        )
      }
    >
      <div className="grid gap-4">
        <p className="text-sm text-panel-redup">Kalender OTA hanya membawa tanggal. Nama, jumlah tamu, negara, dan harga diisi dari sini dan dicocokkan dengan pesanan bertanggal sama.</p>
        <Tab
          pilihan={[{ id: "gambar", label: "Screenshot" }, { id: "teks", label: "Tempel teks" }, { id: "ketik", label: "Ketik nama" }]}
          nilai={sumber}
          ubah={(v) => { setSumber(v); setHasil(null); }}
        />

        {sumber === "ketik" ? (
          <div className="grid gap-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => geser(-1)} className="grid size-8 place-items-center rounded-lg bg-white ring-1 ring-panel-garis" aria-label="Bulan sebelumnya">‹</button>
              <b className="min-w-36 text-center">{BULAN_PANJANG[Number(bulan.slice(5)) - 1]} {bulan.slice(0, 4)}</b>
              <button type="button" onClick={() => geser(1)} className="grid size-8 place-items-center rounded-lg bg-white ring-1 ring-panel-garis" aria-label="Bulan berikutnya">›</button>
              <span className="text-sm text-panel-redup">{daftarKetik.length} pesanan tanpa nama</span>
            </div>
            {daftarKetik.length === 0 ? (
              <p className="rounded-xl bg-panel-lembut px-4 py-3 text-sm">Semua pesanan di bulan ini sudah bernama.</p>
            ) : (
              <ul className="grid gap-2" data-ketik-nama>
                {daftarKetik.map((p) => {
                  const k = ketik[p.id] ?? { nama: "", dewasa: "", negara: "" };
                  const set = (x: Partial<typeof k>) => setKetik((s) => ({ ...s, [p.id]: { ...k, ...x } }));
                  return (
                    <li key={p.id} className="grid gap-2 rounded-xl bg-panel-latar p-3 sm:grid-cols-[11rem_minmax(0,1fr)_4.5rem_8rem] sm:items-center">
                      <span className="text-sm">
                        <b className="block">{p.roomName}</b>
                        <span className="angka text-xs text-panel-redup">{tglPendek(p.checkIn)} – {tglPendek(p.checkOut)} · {jumlahMalam(p.checkIn, p.checkOut)} malam · {LABEL_CHANNEL[p.channel]}</span>
                      </span>
                      <input className={masukan} placeholder="Nama tamu" value={k.nama} onChange={(e) => set({ nama: e.target.value })} aria-label={`Nama tamu ${p.roomName} ${p.checkIn}`} />
                      <input className={masukan} type="number" min={1} max={50} placeholder="Tamu" value={k.dewasa} onChange={(e) => set({ dewasa: e.target.value })} aria-label="Jumlah tamu" />
                      <input className={masukan} placeholder="Negara" value={k.negara} onChange={(e) => set({ negara: e.target.value })} aria-label="Negara" />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : !hasil ? (
          sumber === "gambar" ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); tambahGambar([...e.dataTransfer.files]); }}
              className="rounded-xl border-2 border-dashed border-panel-garis bg-panel-latar px-4 py-4 text-sm"
            >
              <p className="font-bold">Screenshot daftar reservasi</p>
              <p className="text-xs text-panel-redup">Dari menu Reservasi di extranet Booking.com, aplikasi Pulse, Airbnb, atau email pesanan. Satu screenshot boleh berisi banyak tamu. Pilih, seret ke sini, atau tempel dengan Ctrl+V. Paling banyak {MAKS_GAMBAR} gambar, tidak disimpan.</p>
              <input type="file" accept="image/*" multiple aria-label="Screenshot reservasi" className="mt-3 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:font-bold" onChange={(e) => { tambahGambar([...(e.target.files ?? [])]); e.target.value = ""; }} />
              {pratinjau.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {pratinjau.map((u, i) => (
                    <span key={u} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={u} alt={`Screenshot ${i + 1}`} className="h-20 w-20 rounded-lg object-cover ring-1 ring-panel-garis" />
                      <button type="button" aria-label={`Buang screenshot ${i + 1}`} onClick={() => setGambar((g) => g.filter((_, j) => j !== i))} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-panel-utama text-xs text-white">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-2">
              <textarea className={cx(masukan, "min-h-48 font-mono text-xs")} maxLength={MAKS_TEKS} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Blok tabel di menu Reservasi extranet Booking.com (dari judul kolom sampai baris terakhir), salin, lalu tempel di sini. Teks email pesanan juga bisa." aria-label="Teks reservasi" />
              <p className="text-xs text-panel-redup">Tabel yang disalin dibaca langsung di perangkat ini. Teks lain, misalnya email, dibaca AI.</p>
            </div>
          )
        ) : (
          <div className="grid gap-2" data-hasil-reservasi>
            <p className="text-sm"><b>{hasil.length} reservasi terbaca.</b> Yang dicentang akan mengisi pesanannya. Pasangan bisa diganti kalau kamarnya keliru.</p>
            {hasil.map((c, i) => {
              const b = c.baris;
              const lain = c.calon.filter((id) => !c.pesanan.includes(id));
              const timpa = c.pesanan.map((id) => peta.get(id)).filter((p) => p?.guest?.name && p.guest.name !== b.nama);
              return (
                <div key={i} className={cx("grid gap-2 rounded-xl p-3 ring-1", pakai[i] ? "bg-white ring-panel-utama/40" : "bg-panel-latar ring-panel-garis")}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 size-4 accent-panel-utama" checked={!!pakai[i]} disabled={!c.pesanan.length} onChange={() => setPakai((x) => x.map((v, k) => (k === i ? !v : v)))} aria-label={`Pakai reservasi ${b.nama ?? i + 1}`} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <b>{b.nama ?? "Tanpa nama"}</b>
                        {b.negara && <span className="text-sm text-panel-redup">{b.negara}</span>}
                        {b.status === "batal" && <Pil nada="merah">Batal di OTA</Pil>}
                        {b.status === "tidak-datang" && <Pil nada="kuning">Tidak datang</Pil>}
                        {c.sudah && <Pil nada="hijau">Sudah diisi</Pil>}
                      </p>
                      <p className="angka text-xs text-panel-redup">
                        {tglPendek(b.mulai)} – {tglPendek(b.selesai)} {b.selesai.slice(0, 4)} · {jumlahMalam(b.mulai, b.selesai)} malam
                        {b.unit ? ` · ${b.unit}` : ""}{b.kamar && b.kamar > 1 ? ` · ${b.kamar} kamar` : ""}
                        {b.dewasa ? ` · ${b.dewasa} dewasa` : ""}{b.anak ? ` ${b.anak} anak` : ""}
                        {rp && b.harga ? ` · ${b.rupiah ? rupiah(b.harga) : `${b.mataUang} ${b.harga}`}` : ""}
                        {b.nomor ? ` · #${b.nomor}` : ""}
                      </p>
                    </div>
                  </div>
                  {c.calon.length === 0 ? (
                    <p className="pl-7 text-xs font-bold text-panel-kuning">Tidak ada pesanan dengan tanggal yang sama di kalender. Sinkronkan OTA dulu, atau tanggalnya terbaca keliru.</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pl-7">
                      <Label className="!mb-0">Isi ke</Label>
                      {(c.pesanan.length ? c.pesanan : [""]).map((id, j) => (
                        <select key={j} className={cx(masukan, "w-auto py-1.5 text-sm")} value={id} onChange={(e) => ubahTarget(i, j, e.target.value)} aria-label="Pesanan tujuan">
                          <option value="">Lewati</option>
                          {[id, ...lain].filter(Boolean).map((x) => {
                            const p = peta.get(x)!;
                            return <option key={x} value={x}>{p.roomName} · {p.guest?.name ?? "belum bernama"} · {LABEL_CHANNEL[p.channel]}</option>;
                          })}
                        </select>
                      ))}
                    </div>
                  )}
                  {timpa.length > 0 && <p className="pl-7 text-xs text-panel-kuning">Menimpa nama {timpa.map((p) => p!.guest!.name).join(", ")}.</p>}
                  {!b.rupiah && b.harga && rp ? <p className="pl-7 text-xs text-panel-redup">Harga dalam {b.mataUang}, tidak diisi otomatis.</p> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

function bulanAkhir(bulan: string) {
  const d = new Date(`${bulan}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}
