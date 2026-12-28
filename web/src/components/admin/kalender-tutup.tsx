"use client";

import { useMemo, useState } from "react";
import PilihTanggal from "@/components/tanggal";
import { adalahTutup, jumlahMalam, LABEL_CHANNEL, malam, MENEMPATI, tambahHari, tglPanjang, tglPendek } from "@/lib/booking";
import { api } from "./api";
import { useData } from "./data";
import type { Pesanan } from "./tipe";
import { Bidang, cx, Label, masukan, Modal, Tombol, useToast } from "./ui";

interface Jawab { berubah: number; sudah: number; terisi: number; ota: number }
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

/** Keadaan satu kamar pada satu malam, dari data kalender. */
function keadaan(pesanan: Pesanan[], roomId: string, t: string) {
  const di = pesanan.filter((p) => p.roomId === roomId && MENEMPATI.includes(p.status) && p.checkIn <= t && t < p.checkOut);
  const manual = di.find((p) => adalahTutup(p) && p.source !== "ICAL");
  if (manual) return { jenis: "manual" as const, p: manual };
  const ota = di.find((p) => adalahTutup(p));
  if (ota) return { jenis: "ota" as const, p: ota };
  const tamu = di[0];
  if (tamu) return { jenis: "tamu" as const, p: tamu };
  return { jenis: "buka" as const, p: null };
}

function kabar(r: Jawab, aksi: "tutup" | "buka") {
  const lewat = [r.terisi ? `${r.terisi} terisi tamu` : "", r.ota ? `${r.ota} ditutup kalender OTA` : ""].filter(Boolean).join(", ");
  const inti = r.berubah ? `${r.berubah} malam ${aksi === "tutup" ? "ditutup" : "dibuka"}` : aksi === "tutup" ? "Sudah tertutup semua" : "Sudah terbuka semua";
  return `${inti}${lewat ? `. Dilewati ${lewat}.` : "."}`;
}

/**
 * Buka atau tutup tiap kamar pada tanggal yang dipilih di kalender, satu
 * ketukan per kamar, seperti kalender Booking.com.
 */
export function TutupMalam({ tanggal, bolehUbah }: { tanggal: string; bolehUbah: boolean }) {
  const { kamar, pesanan, muat, bukaPesanan } = useData();
  const toast = useToast();
  const [sibuk, setSibuk] = useState<string | null>(null);
  const aktif = kamar.filter((k) => k.isActive);
  const daftar = aktif.map((k) => ({ k, s: keadaan(pesanan, k.id, tanggal) }));

  async function atur(ids: string[], aksi: "tutup" | "buka", kunci: string) {
    setSibuk(kunci);
    try {
      const r = await api<Jawab>("/api/kalender/tutup", { body: { kamar: ids, dari: tanggal, sampai: tanggal, aksi } });
      await muat();
      toast(kabar(r, aksi));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(null);
    }
  }

  const bisaTutup = daftar.filter((x) => x.s.jenis === "buka").map((x) => x.k.id);
  const bisaBuka = daftar.filter((x) => x.s.jenis === "manual").map((x) => x.k.id);

  return (
    <div data-tutup-malam className="mt-4 rounded-2xl bg-panel-latar p-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <Label>Buka atau tutup malam {tglPendek(tanggal)}</Label>
      </div>
      <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1.5">
        {daftar.map(({ k, s }) => (
          <li key={k.id} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm">
            <span className="min-w-0 flex-1">
              <b className="block truncate">{k.name}</b>
              <span className={cx("line-clamp-2 break-words text-xs", s.jenis === "buka" ? "text-panel-hijau" : "text-panel-redup")}>
                {s.jenis === "buka" ? "Terbuka untuk dijual" : s.jenis === "manual" ? `Ditutup${s.p?.notes ? `, ${s.p.notes}` : ""}` : s.jenis === "ota" ? `Ditutup di ${LABEL_CHANNEL[s.p!.channel]}` : `Terisi ${s.p!.guest?.name ?? s.p!.code}`}
              </span>
            </span>
            {s.jenis === "buka" && bolehUbah && (
              <Tombol kecil varian="garis" disabled={!!sibuk} onClick={() => atur([k.id], "tutup", k.id)}>{sibuk === k.id ? "…" : "Tutup"}</Tombol>
            )}
            {s.jenis === "manual" && bolehUbah && (
              <Tombol kecil disabled={!!sibuk} onClick={() => atur([k.id], "buka", k.id)}>{sibuk === k.id ? "…" : "Buka"}</Tombol>
            )}
            {(s.jenis === "tamu" || s.jenis === "ota") && (
              <button type="button" className="shrink-0 text-xs font-bold text-panel-utama underline" onClick={() => bukaPesanan(s.p!.id)}>Lihat</button>
            )}
          </li>
        ))}
      </ul>
      {bolehUbah && (bisaTutup.length > 1 || bisaBuka.length > 1) && (
        <div className="mt-2 flex flex-wrap gap-2 px-1">
          {bisaTutup.length > 1 && <Tombol kecil varian="hantu" disabled={!!sibuk} onClick={() => atur(bisaTutup, "tutup", "semua")}>Tutup semua yang terbuka</Tombol>}
          {bisaBuka.length > 1 && <Tombol kecil varian="hantu" disabled={!!sibuk} onClick={() => atur(bisaBuka, "buka", "semua")}>Buka semua yang ditutup</Tombol>}
        </div>
      )}
    </div>
  );
}

/** Buka atau tutup banyak kamar dan tanggal sekaligus, dengan pilihan hari dalam minggu. */
export function LembarBukaTutup({ buka, tutup, awal }: { buka: boolean; tutup: () => void; awal: string }) {
  const { kamar, pesanan, muat } = useData();
  const toast = useToast();
  const aktif = kamar.filter((k) => k.isActive);
  const [pilihKamar, setPilihKamar] = useState<string[]>(() => aktif.map((k) => k.id));
  const [dari, setDari] = useState(awal);
  const [sampai, setSampai] = useState(awal);
  const [hari, setHari] = useState<number[]>([]);
  const [aksi, setAksi] = useState<"tutup" | "buka">("tutup");
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const malamDipilih = useMemo(() => {
    if (!dari || !sampai || sampai < dari) return [];
    const semua = malam(dari, tambahHari(sampai, 1));
    return hari.length ? semua.filter((m) => hari.includes(new Date(m + "T00:00:00Z").getUTCDay())) : semua;
  }, [dari, sampai, hari]);

  /** Perkiraan dari data kalender yang sudah dimuat, supaya tim tahu akibatnya sebelum menyimpan. */
  const perkiraan = useMemo(() => {
    let ubah = 0, sudah = 0, lewat = 0;
    for (const id of pilihKamar) for (const m of malamDipilih) {
      const s = keadaan(pesanan, id, m).jenis;
      if (aksi === "tutup") s === "buka" ? ubah++ : s === "manual" ? sudah++ : lewat++;
      else s === "manual" ? ubah++ : s === "ota" ? lewat++ : sudah++;
    }
    return { ubah, sudah, lewat };
  }, [pilihKamar, malamDipilih, pesanan, aksi]);

  async function simpan() {
    setSibuk(true);
    try {
      const r = await api<Jawab>("/api/kalender/tutup", { body: { kamar: pilihKamar, dari, sampai, hari, aksi, alasan } });
      await muat();
      toast(kabar(r, aksi));
      tutup();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }

  const semuaKamar = pilihKamar.length === aktif.length;
  return (
    <Modal
      judul="Buka atau tutup kamar"
      buka={buka}
      tutup={tutup}
      lebar="max-w-lg"
      kaki={<><Tombol varian="garis" onClick={tutup}>Batal</Tombol><Tombol varian={aksi === "tutup" ? "bahaya" : "utama"} disabled={sibuk || !pilihKamar.length || !malamDipilih.length} onClick={simpan}>{sibuk ? "Menyimpan…" : aksi === "tutup" ? "Tutup kamar" : "Buka kamar"}</Tombol></>}
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Aksi">
          {(["tutup", "buka"] as const).map((x) => (
            <button key={x} type="button" role="radio" aria-checked={aksi === x} onClick={() => setAksi(x)} className={cx("rounded-2xl px-4 py-3 text-left text-sm ring-1 transition", aksi === x ? "bg-panel-utama text-white ring-panel-utama" : "bg-white ring-panel-garis hover:bg-panel-lembut")}>
              <b className="block">{x === "tutup" ? "Tutup kamar" : "Buka kamar"}</b>
              <span className={cx("text-xs", aksi === x ? "text-white/80" : "text-panel-redup")}>{x === "tutup" ? "Tidak dijual di website dan OTA" : "Dijual lagi di website dan OTA"}</span>
            </button>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label>Kamar</Label>
            <button type="button" className="text-xs font-bold text-panel-utama underline" onClick={() => setPilihKamar(semuaKamar ? [] : aktif.map((k) => k.id))}>{semuaKamar ? "Lepas semua" : "Pilih semua"}</button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {aktif.map((k) => (
              <label key={k.id} className="flex items-center gap-2 rounded-xl bg-panel-latar px-3 py-2 text-sm">
                <input type="checkbox" className="size-4 accent-panel-utama" checked={pilihKamar.includes(k.id)} onChange={(e) => setPilihKamar(e.target.checked ? [...pilihKamar, k.id] : pilihKamar.filter((x) => x !== k.id))} />
                {k.name}
              </label>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Dari malam"><PilihTanggal value={dari} onChange={(v) => { setDari(v); if (sampai < v) setSampai(v); }} /></Bidang>
          <Bidang label="Sampai malam" ket="Malam terakhir ikut."><PilihTanggal value={sampai} onChange={setSampai} /></Bidang>
        </div>
        <div>
          <Label>Hari</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {HARI.map((h, i) => {
              const on = hari.includes(i);
              return <button key={h} type="button" aria-pressed={on} onClick={() => setHari(on ? hari.filter((x) => x !== i) : [...hari, i])} className={cx("rounded-full px-3 py-1.5 text-xs font-bold ring-1", on ? "bg-panel-utama text-white ring-panel-utama" : "bg-white ring-panel-garis")}>{h}</button>;
            })}
          </div>
          <p className="mt-1 text-xs text-panel-redup">{hari.length ? "Hanya hari yang dipilih." : "Semua hari. Pilih hari tertentu, misalnya hanya Sabtu dan Minggu."}</p>
        </div>
        {aksi === "tutup" && <Bidang label="Alasan"><input className={masukan} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Misalnya perbaikan atap" /></Bidang>}
        <p className="rounded-2xl bg-panel-latar px-4 py-3 text-sm">
          {malamDipilih.length ? <>{pilihKamar.length} kamar × {malamDipilih.length} malam ({tglPanjang(malamDipilih[0])} sampai {tglPanjang(malamDipilih[malamDipilih.length - 1])}{jumlahMalam(dari, tambahHari(sampai, 1)) !== malamDipilih.length ? ", hari terpilih saja" : ""}). </> : "Tidak ada malam yang dipilih. "}
          <b>{perkiraan.ubah} malam akan {aksi === "tutup" ? "ditutup" : "dibuka"}</b>
          {perkiraan.sudah ? `, ${perkiraan.sudah} sudah ${aksi === "tutup" ? "tertutup" : "terbuka"}` : ""}
          {perkiraan.lewat ? `, ${perkiraan.lewat} dilewati karena ${aksi === "tutup" ? "terisi tamu atau ditutup OTA" : "ditutup kalender OTA"}` : ""}.
        </p>
      </div>
    </Modal>
  );
}
