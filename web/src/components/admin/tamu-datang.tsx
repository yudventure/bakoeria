"use client";

import { useEffect, useMemo, useState } from "react";
import { BULAN_PANJANG, jumlahMalam, LABEL_CHANNEL, LABEL_STATUS, rupiah, sisaTagihan, tglPendek, type Channel } from "@/lib/booking";
import { bolehCatat, lihatRupiah } from "@/lib/peran";
import { catatanTim, kelompokRombongan, simpanCatatanTim, type Rombongan } from "@/lib/rombongan";
import { ringkasTransport } from "@/lib/transport";
import AntarJemput from "./antar-jemput";
import { api } from "./api";
import { useData } from "./data";
import { WARNA_CHANNEL, WARNA_STATUS } from "./gaya";
import { tanpaNama } from "./lembar-isi-tamu";
import type { Pesanan } from "./tipe";
import { Bidang, cx, masukan, Modal, Pil, Tombol, useToast } from "./ui";

type R = Rombongan<Pesanan>;
const namaBulan = (b: string) => `${BULAN_PANJANG[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
const bulanPendek = (b: string) => `${tglPendek(b + "-01").slice(2)} ${b.slice(0, 4)}`;
/** "9–18 Feb", atau "27 Feb–3 Mar" kalau melewati bulan. */
const rentang = (a: string, b: string) => (a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))}–${tglPendek(b)}` : `${tglPendek(a)}–${tglPendek(b)}`);
const kamarPendek = (n: string) => n.replace(/^Cottage\s+/i, "");
const jumlahTamu = (d: R[]) => d.reduce((n, r) => n + r.tamu, 0);

/**
 * Tamu yang akan datang di bawah kalender cottage, seperti di kalender mitra
 * DAMPIER: per bulan datang dengan jumlah pesanan, orang, dan malam kamar,
 * bisa dicari, dan rombongan beberapa kamar menjadi satu kartu dengan rincian
 * kamar yang bisa dibuka.
 */
export default function TamuDatang({ pesanan, bulan, hari, onIsi }: { pesanan: Pesanan[]; bulan: string; hari: string; onIsi?: () => void }) {
  const { akun, ganti } = useData();
  const rp = lihatRupiah(akun.peran);
  const catat = bolehCatat(akun.peran);
  const [q, setQ] = useState("");
  const [pilih, setPilih] = useState("");
  const [buka, setBuka] = useState<Set<string>>(new Set());
  const [ubah, setUbah] = useState<string | null>(null);

  /* Yang belum pulang. Kalau kalender digeser ke bulan lalu, tamu bulan itu ikut supaya tetap bisa dilihat. */
  const semua = useMemo(() => kelompokRombongan(pesanan.filter((p) => p.status !== "BLOCKED" && (p.checkOut > hari || (bulan < hari.slice(0, 7) && p.checkIn.startsWith(bulan))))), [pesanan, hari, bulan]);
  const perBulan = useMemo(() => {
    const m = new Map<string, R[]>();
    for (const r of semua) m.set(r.checkIn.slice(0, 7), [...(m.get(r.checkIn.slice(0, 7)) ?? []), r]);
    return m;
  }, [semua]);
  const datang = semua.filter((r) => r.checkOut > hari);

  /* Menggeser kalender ikut memilih bulannya. Bulan berjalan atau bulan tanpa tamu kembali ke Semua. */
  useEffect(() => { setPilih(bulan === hari.slice(0, 7) ? "" : bulan); }, [bulan, hari]);
  const aktif = perBulan.has(pilih) ? pilih : "";

  const kata = q.trim().toLowerCase();
  const tampil = kata
    ? semua.filter((r) => [r.nama ?? "", LABEL_CHANNEL[r.channel as Channel], ...r.kamar.flatMap((p) => [p.code, p.roomName, p.guest?.phone ?? "", p.guest?.origin ?? "", p.notes ?? ""])].join(" ").toLowerCase().includes(kata))
    : aktif ? perBulan.get(aktif)! : datang;
  const grup = new Map<string, R[]>();
  for (const r of tampil) grup.set(r.checkIn.slice(0, 7), [...(grup.get(r.checkIn.slice(0, 7)) ?? []), r]);
  const kosongNama = datang.filter((r) => tanpaNama(r.kamar[0])).length;
  const diubah = ubah ? pesanan.find((p) => p.id === ubah) ?? null : null;
  const terakhir = datang[datang.length - 1];

  const ringkas = (d: R[]) => {
    const malamKamar = d.reduce((n, r) => n + jumlahMalam(r.checkIn, r.checkOut) * r.kamar.length, 0);
    const kurang = d.filter((r) => r.tamuKurang).length;
    return { utama: `${d.length} pesanan · ${jumlahTamu(d)} tamu · ${malamKamar} malam kamar`, kurang };
  };

  return (
    <section className="rounded-[24px] bg-white px-4 py-5 ring-1 ring-panel-garis sm:px-6" aria-labelledby="judul-tamu-datang" data-tamu-datang>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="judul-tamu-datang" className="text-[19px] font-bold">Tamu yang akan datang</h2>
          <p className="mt-0.5 text-sm text-panel-redup">{datang.length ? `${datang.length} pesanan, ${jumlahTamu(datang)} tamu. Yang terakhir datang ${tglPendek(terakhir.checkIn)} ${terakhir.checkIn.slice(0, 4)}.` : "Belum ada tamu yang akan datang."}</p>
        </div>
        {kosongNama > 0 && onIsi && <button type="button" onClick={onIsi} className="rounded-full bg-panel-kuning-lembut px-3.5 py-1.5 text-xs font-bold text-panel-kuning hover:brightness-95">{kosongNama} belum bernama, isi dari screenshot</button>}
      </div>

      {semua.length > 0 && (
        <>
          <input className={cx(masukan, "mt-3")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, kode, atau kamar" aria-label="Cari tamu yang akan datang" />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pilih bulan datang">
            {[["", "Semua", datang.length] as const, ...[...perBulan.entries()].map(([b, d]) => [b, bulanPendek(b), d.length] as const)].map(([b, label, n]) => {
              const on = !kata && aktif === b;
              return (
                <button key={b || "semua"} type="button" aria-pressed={on} data-bulan-tamu={b || "semua"} onClick={() => { setPilih(b); setQ(""); }} className={cx("rounded-full px-3.5 py-1.5 text-sm font-bold transition", on ? "bg-panel-utama text-white" : "bg-panel-lembut text-panel-tinta hover:brightness-95")}>
                  {label} <span className="angka opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {kata && tampil.length === 0 && <p className="mt-5 text-sm text-panel-redup">Tidak ada tamu yang cocok dengan pencarian itu.</p>}

      {[...grup.entries()].map(([b, d]) => {
        const s = ringkas(d);
        return (
          <div key={b} className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <h3 className="text-[17px] font-bold">{namaBulan(b)}</h3>
              <p className="angka text-sm text-panel-redup">{s.utama}{s.kurang ? <span className="text-panel-kuning"> · {s.kurang} belum diisi jumlah tamunya</span> : null}</p>
            </div>
            <ul className={cx("mt-2.5 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2", d.some((r) => buka.has(r.kunci)) && "items-start")}>
              {d.map((r, i) => (
                <li key={r.kunci} className={cx("min-w-0", d.length % 2 === 1 && i === d.length - 1 && "md:col-span-2")}>
                  <KartuTamu r={r} rp={rp} hari={hari} catat={catat} terbuka={buka.has(r.kunci)} onToggle={() => setBuka((x) => { const n = new Set(x); if (n.has(r.kunci)) n.delete(r.kunci); else n.add(r.kunci); return n; })} onUbah={() => setUbah(r.kunci)} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {diubah && <LembarCatatan key={diubah.id} p={diubah} r={semua.find((x) => x.kamar.some((k) => k.id === diubah.id))} segarkan={ganti} tutup={() => setUbah(null)} />}
    </section>
  );
}

function KartuTamu({ r, rp, hari, catat, terbuka, onToggle, onUbah }: { r: R; rp: boolean; hari: string; catat: boolean; terbuka: boolean; onToggle: () => void; onUbah: () => void }) {
  const { bukaPesanan } = useData();
  const satu = r.kamar.length === 1;
  const p = r.kamar[0];
  const warna = WARNA_CHANNEL[r.channel as Channel];
  const n = jumlahMalam(r.checkIn, r.checkOut);
  const catatan = [...new Set(r.kamar.flatMap((k) => catatanTim(k.notes).split("\n")).filter(Boolean))];
  const jemput = r.kamar.flatMap((k) => k.transport);
  const status = [...new Set(r.kamar.map((k) => k.status))].filter((s) => s !== "CONFIRMED" && s !== "CHECKED_IN");
  const menginap = r.checkIn <= hari && hari < r.checkOut;
  const tamu = r.tamu ? `${r.tamu} tamu` : "";
  const idRinci = `rincian-${r.kunci}`;

  const kepala = (
    <>
      <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: warna }} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <b className="angka text-[16px]">{rentang(r.checkIn, r.checkOut)}</b>
          {menginap && <Pil nada="hijau">Menginap</Pil>}
          {status.map((s) => <Pil key={s} nada={WARNA_STATUS[s].pil}>{LABEL_STATUS[s]}</Pil>)}
        </span>
        <span className="angka mt-0.5 block text-sm text-panel-redup">
          {[`${n} malam`, satu ? p.roomName : `${r.kamar.length} kamar`, tamu, satu && rp && p.totalAmount ? rupiah(p.totalAmount) : ""].filter(Boolean).map((x) => x.replace(/ /g, "\u00a0")).join(" · ")}
        </span>
        <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: `${warna}26`, color: `color-mix(in srgb, ${warna} 65%, #0C2036)` }}>{LABEL_CHANNEL[r.channel as Channel]}</span>
          <b className={cx("min-w-0 break-words text-[15px]", !r.nama && "text-panel-kuning")}>{r.nama ?? "Belum ada nama"}</b>
          {p.guest?.origin && <span className="text-sm text-panel-redup">{p.guest.origin}</span>}
        </span>
      </span>
    </>
  );

  return (
    <div className="flex h-full flex-col rounded-2xl bg-panel-latar p-4" data-kartu-tamu={r.kamar.length}>
      {satu ? (
        <button type="button" onClick={() => bukaPesanan(p.id)} className="group flex w-full items-start gap-3 text-left" aria-label={`Buka pesanan ${r.nama ?? p.code}`}>
          {kepala}
          <span aria-hidden className="self-center text-lg text-panel-redup transition group-hover:translate-x-0.5">›</span>
        </button>
      ) : (
        <>
          <div className="flex items-start gap-3">
            {kepala}
            {rp && r.total > 0 && <span className="shrink-0 text-right"><b className="angka block text-[15px]">{rupiah(r.total)}</b><span className="text-xs text-panel-redup">total {r.kamar.length} kamar</span></span>}
          </div>
          <button type="button" onClick={onToggle} aria-expanded={terbuka} aria-controls={idRinci} className="ml-6 mt-3 flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 text-left text-sm ring-1 ring-panel-garis hover:ring-panel-utama/40" data-rincian-kamar>
            <span className="min-w-0"><b>{terbuka ? "Tutup rincian" : `Rincian ${r.kamar.length} kamar`}</b>{!terbuka && <span className="block truncate text-xs text-panel-redup">{r.kamar.map((k) => kamarPendek(k.roomName)).join(", ")}</span>}</span>
            <svg viewBox="0 0 20 20" className={cx("size-4 shrink-0 transition", terbuka && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 7.5l5 5 5-5" /></svg>
          </button>
          {terbuka && (
            <ul id={idRinci} className="ml-6 mt-2 grid grid-cols-[minmax(0,1fr)] gap-1.5">
              {r.kamar.map((k) => {
                const sisa = sisaTagihan(k.totalAmount, k.payments).sisa;
                return (
                  <li key={k.id}>
                    <button type="button" onClick={() => bukaPesanan(k.id)} className="flex w-full items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-left text-sm hover:bg-panel-lembut">
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">{k.roomName}</b>
                        <span className="angka block text-xs text-panel-redup">{[k.pax ? `${k.pax} tamu` : "jumlah tamu belum diisi", k.dives ? `${k.dives} penyelam` : "", k.status !== "CONFIRMED" ? LABEL_STATUS[k.status] : "", k.code].filter(Boolean).join(" · ")}</span>
                      </span>
                      {rp && k.totalAmount ? <span className="angka shrink-0 text-right"><b>{rupiah(k.totalAmount)}</b>{sisa != null && sisa > 0 && sisa < k.totalAmount && <span className="block text-xs text-panel-kuning">sisa {rupiah(sisa)}</span>}</span> : null}
                      <span aria-hidden className="text-lg text-panel-redup">›</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {(jemput.length > 0 || catatan.length > 0) && (
        <div className="ml-6 mt-3 grid gap-1 text-sm">
          {jemput.map((t) => <p key={t.id} className={cx(t.selesai && "text-panel-redup line-through")}><b className="angka">{tglPendek(t.tanggal)}</b> {ringkasTransport(t)}</p>)}
          {catatan.map((c) => <p key={c} className="line-clamp-3 break-words">{c}</p>)}
        </div>
      )}
      {catat && (
        <div className="ml-6 mt-auto pt-3">
          <button type="button" onClick={onUbah} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-panel-utama ring-1 ring-panel-garis hover:ring-panel-utama/40" data-ubah-catatan>{jemput.length || catatan.length ? "Ubah" : "Tambah"} penjemputan atau catatan</button>
        </div>
      )}
    </div>
  );
}

/** Penjemputan dan catatan satu pesanan. Untuk rombongan disimpan di kamar pertamanya. */
function LembarCatatan({ p, r, segarkan, tutup }: { p: Pesanan; r?: R; segarkan: (p: Pesanan) => void; tutup: () => void }) {
  const toast = useToast();
  const [teks, setTeks] = useState(catatanTim(p.notes));
  const [sibuk, setSibuk] = useState(false);
  const berubah = teks.trim() !== catatanTim(p.notes);
  const banyak = (r?.kamar.length ?? 1) > 1;
  async function simpan() {
    setSibuk(true);
    try {
      const x = await api<{ pesanan: Pesanan }>(`/api/pesanan/${p.id}`, { method: "PATCH", body: { notes: simpanCatatanTim(p.notes, teks) } });
      segarkan(x.pesanan);
      toast("Catatan disimpan");
      tutup();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }
  return (
    <Modal judul="Penjemputan dan catatan" buka tutup={tutup} lebar="max-w-lg" kaki={<><Tombol varian="garis" onClick={tutup}>Tutup</Tombol><Tombol disabled={sibuk || !berubah} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan catatan"}</Tombol></>}>
      <div className="grid gap-5">
        <p className="text-sm"><b>{p.guest?.name ?? p.code}</b> <span className="text-panel-redup">· {rentang(p.checkIn, p.checkOut)} · {banyak ? `${r!.kamar.length} kamar, dicatat di ${p.roomName}` : p.roomName}</span></p>
        <AntarJemput p={banyak && r!.tamu ? { ...p, pax: r!.tamu } : p} bolehUbah segarkan={segarkan} />
        <Bidang label="Catatan" ket="Jam tiba, permintaan tamu, atau hal lain yang perlu diingat tim.">
          <textarea className={cx(masukan, "min-h-28")} maxLength={1500} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Misalnya tiba pukul 14.00, alergi seafood" />
        </Bidang>
      </div>
    </Modal>
  );
}
