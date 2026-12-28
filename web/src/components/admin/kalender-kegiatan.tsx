"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PilihTanggal from "@/components/tanggal";
import { hariIniWit, tambahHari, tglPanjang, tglPendek } from "@/lib/booking";
import { JENIS, LABEL_JENIS, LABEL_SESI, LABEL_TIPE, pemakaian, SATUAN, SESI, sisa, WARNA_JENIS, type JenisKegiatan, type Reservasi, type Sesi, type TipeSelam } from "@/lib/kegiatan";
import { bolehReservasi, bolehUbahStruktur } from "@/lib/peran";
import { api } from "./api";
import { useData } from "./data";
import { Bidang, cx, Kartu, Label, masukan, Modal, Tombol, useToast } from "./ui";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
type Form = { id?: string; kind: JenisKegiatan; activity: TipeSelam; date: string; session: Sesi; qty: string; bookingId: string; guestName: string; notes: string };
const LAIN = "__lain";

/** Satu tab kalender: satu jenis kegiatan, dan untuk perahu selam bisa dibatasi diving atau snorkeling trip. */
export interface TabKegiatan { id: string; label: string; kind: JenisKegiatan; activity?: TipeSelam }
export const TAB_KEGIATAN: TabKegiatan[] = [
  { id: "snorkeling", label: "Snorkeling trip", kind: "selam", activity: "snorkeling" },
  { id: "kayak", label: "Kayak", kind: "kayak" },
  { id: "snorkel", label: "Alat snorkeling", kind: "snorkel" },
  { id: "sup", label: "Paddle board", kind: "sup" },
];
export const TAB_DIVING: TabKegiatan[] = [{ id: "diving", label: "Diving", kind: "selam", activity: "diving" }];
const cocokTab = (t: TabKegiatan, r: Reservasi) => r.kind === t.kind && (!t.activity || (r.activity ?? "diving") === t.activity);

/**
 * Sub kalender di bawah kalender kamar: reservasi diving dan snorkeling, kayak,
 * alat snorkeling, dan paddle board per hari dan per sesi, dengan kapasitas
 * tiap jenis supaya alat dan kursi perahu tidak dipesan dobel.
 */
export default function KalenderKegiatan({ bulan, pilih, setPilih, tabs, judul, ket }: { bulan: string; pilih: string; setPilih: (t: string) => void; tabs: TabKegiatan[]; judul: string; ket: string }) {
  const { akun, pesanan } = useData();
  const toast = useToast();
  const hari = hariIniWit();
  const [tabId, setTabId] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const jenis = tab.kind;
  const [data, setData] = useState<Reservasi[]>([]);
  const [kap, setKap] = useState<Record<JenisKegiatan, number> | null>(null);
  const [galat, setGalat] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [aturKap, setAturKap] = useState<Record<JenisKegiatan, string> | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const tulis = bolehReservasi(akun.peran);

  const awal = bulan + "-01";
  const pertama = tambahHari(awal, -new Date(awal + "T00:00:00Z").getUTCDay());
  const dari = pertama < pilih ? pertama : pilih;
  const sampai = tambahHari(pertama, 42) > pilih ? tambahHari(pertama, 42) : tambahHari(pilih, 1);

  const muat = useCallback(() => {
    api<{ reservasi: Reservasi[]; kapasitas: Record<JenisKegiatan, number> }>(`/api/kegiatan?dari=${dari}&sampai=${sampai}`)
      .then((r) => {
        setData(r.reservasi);
        setKap(r.kapasitas);
        setGalat("");
      })
      .catch((e) => setGalat(e instanceof Error ? e.message : "Reservasi tidak bisa dimuat."));
  }, [dari, sampai]);
  useEffect(muat, [muat]);

  const sel = useMemo(
    () => Array.from({ length: 42 }, (_, i) => {
      const t = tambahHari(pertama, i);
      return { t, diBulan: t.startsWith(bulan), di: data.filter((r) => cocokTab(tab, r) && r.date === t), puncak: pemakaian(data, jenis, t).puncak };
    }),
    [pertama, bulan, data, jenis, tab],
  );

  /** Tamu yang menginap pada tanggal itu (termasuk hari tiba dan hari pulang). */
  const tamuHari = (t: string) =>
    pesanan.filter((p) => p.guest && !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status) && p.checkIn <= t && t <= p.checkOut).sort((a, b) => a.roomName.localeCompare(b.roomName));

  const nama = (r: Reservasi) => r.bookingName ?? r.guestName ?? "Tamu";
  const kapJenis = kap?.[jenis] ?? 0;
  const diPilih = data.filter((r) => r.date === pilih);

  function baru(kind: JenisKegiatan = jenis, date = pilih) {
    const t = tamuHari(date);
    setForm({ kind, activity: tab.activity ?? "diving", date, session: kind === "selam" ? "pagi" : "hari", qty: "1", bookingId: t[0]?.id ?? LAIN, guestName: "", notes: "" });
  }
  function ubah(r: Reservasi) {
    setForm({ id: r.id, kind: r.kind, activity: r.activity ?? "diving", date: r.date, session: r.session, qty: String(r.qty), bookingId: r.bookingId ?? LAIN, guestName: r.guestName ?? "", notes: r.notes ?? "" });
  }

  async function simpan() {
    if (!form) return;
    setSibuk(true);
    try {
      const body = { kind: form.kind, activity: form.activity, date: form.date, session: form.session, qty: Number(form.qty), bookingId: form.bookingId === LAIN ? null : form.bookingId, guestName: form.bookingId === LAIN ? form.guestName : null, notes: form.notes };
      await api(form.id ? `/api/kegiatan/${form.id}` : "/api/kegiatan", { method: form.id ? "PATCH" : "POST", body });
      toast(form.id ? "Reservasi diubah" : "Reservasi tercatat");
      const tujuan = tabs.find((t) => t.kind === form.kind && (!t.activity || t.activity === form.activity));
      if (tujuan) setTabId(tujuan.id);
      setPilih(form.date);
      setForm(null);
      muat();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    } finally {
      setSibuk(false);
    }
  }

  async function hapus(r: Reservasi) {
    if (!window.confirm(`Hapus reservasi ${LABEL_JENIS[r.kind].toLowerCase()} untuk ${nama(r)}?`)) return;
    try {
      await api(`/api/kegiatan/${r.id}`, { method: "DELETE" });
      toast("Reservasi dihapus");
      muat();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    }
  }

  async function simpanKap() {
    if (!aturKap) return;
    try {
      const r = await api<{ kapasitas: Record<JenisKegiatan, number> }>("/api/kegiatan", { method: "PUT", body: Object.fromEntries(JENIS.map((j) => [j, Number(aturKap[j])])) });
      setKap(r.kapasitas);
      setAturKap(null);
      toast("Kapasitas disimpan");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal", "galat");
    }
  }

  const sisaForm = form && kap ? sisa(data, form.kind, form.date, form.session, kap[form.kind], form.id) : null;
  const tamuForm = form ? tamuHari(form.date) : [];

  return (
    <section aria-labelledby="judul-kegiatan" className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="judul-kegiatan" className="text-[19px] font-bold">{judul}</h2>
          <p className="text-sm text-panel-redup">{ket}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {bolehUbahStruktur(akun.peran) && kap && <Tombol kecil varian="hantu" onClick={() => setAturKap(Object.fromEntries(JENIS.map((j) => [j, String(kap[j])])) as Record<JenisKegiatan, string>)}>Atur kapasitas</Tombol>}
          {tulis && <Tombol kecil onClick={() => baru()}>+ Reservasi</Tombol>}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto overflow-y-hidden pb-1" role="tablist" aria-label="Jenis kegiatan">
        {tabs.length > 1 && tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab.id === t.id} onClick={() => setTabId(t.id)} className={cx("flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition", tab.id === t.id ? "bg-panel-utama text-white ring-panel-utama" : "bg-white text-panel-tinta ring-panel-garis hover:bg-panel-lembut")}>
            <i className="size-2.5 rounded-full" style={{ background: WARNA_JENIS[t.kind] }} />
            {t.label}
            <span className={cx("angka rounded-full px-1.5 text-[11px]", tab.id === t.id ? "bg-white/20" : "bg-panel-lembut text-panel-redup")}>{data.filter((r) => cocokTab(t, r) && r.date.startsWith(bulan)).length}</span>
          </button>
        ))}
      </div>

      {galat && <p className="rounded-2xl bg-panel-merah-lembut px-4 py-3 text-sm text-panel-merah">{galat}</p>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 overflow-hidden rounded-[20px] bg-white ring-1 ring-panel-garis">
          <div className="grid grid-cols-7 bg-panel-latar">
            {HARI.map((h) => <div key={h} className="px-1 py-2 text-center text-[10px] font-bold uppercase tracking-[.08em] text-panel-redup sm:px-3 sm:text-left sm:text-[11px]">{h}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {sel.map((c) => {
              const r = kapJenis ? Math.min(1, c.puncak / kapJenis) : 0;
              const penuh = kapJenis > 0 && c.puncak >= kapJenis;
              return (
                <button
                  key={c.t}
                  type="button"
                  onClick={() => setPilih(c.t)}
                  aria-pressed={pilih === c.t}
                  aria-label={`${tglPanjang(c.t)}, ${tab.label} ${c.puncak} dari ${kapJenis} ${SATUAN[jenis]}`}
                  className={cx("flex min-h-[64px] flex-col items-stretch gap-1 border-b border-r border-panel-garis/70 px-1 py-1.5 text-left sm:min-h-[96px] sm:px-2", !c.diBulan && "bg-panel-latar/70 opacity-60", c.t === hari && "bg-panel-emas-lembut/50", pilih === c.t && "outline outline-2 -outline-offset-2 outline-emas-tua")}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className={cx("grid h-6 min-w-6 place-items-center rounded-full text-[12.5px]", c.t === hari ? "bg-panel-utama font-bold text-white" : "font-medium")}>{Number(c.t.slice(8))}</span>
                    {c.diBulan && c.puncak > 0 && <span className={cx("angka text-[10px]", penuh ? "font-bold text-panel-merah" : "text-panel-redup")}>{c.puncak}/{kapJenis}</span>}
                  </span>
                  {c.diBulan && (
                    <span className="h-[5px] w-full overflow-hidden rounded-full bg-panel-garis" aria-hidden>
                      <span className="block h-full rounded-full" style={{ width: `${r > 0 ? Math.max(r * 100, 12) : 0}%`, background: penuh ? "#B03826" : WARNA_JENIS[jenis] }} />
                    </span>
                  )}
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {c.di.slice(0, 2).map((x) => (
                      <span key={x.id} className="truncate rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: `${WARNA_JENIS[jenis]}1F` }}>
                        {nama(x).split(" ")[0]} · {x.qty} · {LABEL_SESI[x.session]}
                      </span>
                    ))}
                    {c.di.length > 2 && <span className="px-1 text-[10px] text-panel-redup">+{c.di.length - 2} lagi</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <Kartu judul={pilih === hari ? "Hari ini" : tglPendek(pilih)} ket={tglPanjang(pilih)} aksi={tulis ? <Tombol kecil varian="garis" onClick={() => baru(jenis, pilih)}>+ Reservasi</Tombol> : undefined}>
          <div className="grid grid-cols-2 gap-2">
            {tabs.map((t) => {
              const j = t.kind;
              const k = kap?.[j] ?? 0;
              const p = pemakaian(data, j, pilih);
              return (
                <button key={t.id} type="button" onClick={() => setTabId(t.id)} className={cx("rounded-2xl px-3 py-2 text-left ring-1", tab.id === t.id ? "ring-panel-utama" : "ring-transparent", "bg-panel-latar", tabs.length % 2 === 1 && t === tabs[tabs.length - 1] && "col-span-2")}>
                  <span className="flex items-center gap-1.5 text-[11px] text-panel-redup"><i className="size-2 rounded-full" style={{ background: WARNA_JENIS[j] }} />{t.label}{t.kind === "selam" ? " · perahu selam" : ""}</span>
                  <b className={cx("angka text-sm", k > 0 && p.puncak >= k && "text-panel-merah")}>{Math.max(0, k - p.puncak)} dari {k} sisa</b>
                </button>
              );
            })}
          </div>
          <div className="mt-4">
            <Label>{tab.label}</Label>
            {diPilih.filter((r) => cocokTab(tab, r)).length === 0 ? (
              <p className="mt-1 text-sm text-panel-redup">Belum ada reservasi.</p>
            ) : (
              <ul className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1.5">
                {diPilih.filter((r) => cocokTab(tab, r)).map((r) => (
                  <li key={r.id} className="rounded-xl bg-panel-latar px-3 py-2 text-sm">
                    <span className="flex items-center justify-between gap-2">
                      <b className="min-w-0 truncate">{nama(r)}</b>
                      <span className="angka shrink-0 text-xs font-bold">{r.qty} {SATUAN[r.kind]}</span>
                    </span>
                    <span className="block text-xs text-panel-redup">
                      {LABEL_SESI[r.session]}{r.kind === "selam" && r.activity ? ` · ${LABEL_TIPE[r.activity]}` : ""}{r.roomName ? ` · ${r.roomName}` : ""}{r.notes ? ` · ${r.notes}` : ""}
                    </span>
                    {tulis && (
                      <span className="mt-1 flex gap-3 text-xs font-bold">
                        <button type="button" className="text-panel-utama underline" onClick={() => ubah(r)}>Ubah</button>
                        <button type="button" className="text-panel-merah underline" onClick={() => hapus(r)}>Hapus</button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Kartu>
      </div>

      <PengingatKegiatan data={data.filter((r) => tabs.some((t) => cocokTab(t, r)))} tabs={tabs} hari={hari} nama={nama} onPilih={(t) => setPilih(t)} diving={tabs.some((t) => t.activity === "diving")} />

      <Modal
        judul={form?.id ? "Ubah reservasi" : `Reservasi ${tab.label.toLowerCase()}`}
        buka={!!form}
        tutup={() => setForm(null)}
        lebar="max-w-lg"
        kaki={<><Tombol varian="garis" onClick={() => setForm(null)}>Batal</Tombol><Tombol disabled={sibuk || !form?.qty || (form?.bookingId === LAIN && !form.guestName.trim())} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan"}</Tombol></>}
      >
        {form && (
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Bidang label="Jenis">
                <select className={masukan} value={form.kind} onChange={(e) => { const kind = e.target.value as JenisKegiatan; setForm({ ...form, kind, session: kind === "selam" && form.session === "hari" ? "pagi" : form.session }); }}>
                  {JENIS.filter((j) => tabs.some((t) => t.kind === j) || j === form.kind).map((j) => <option key={j} value={j}>{LABEL_JENIS[j]}</option>)}
                </select>
              </Bidang>
              {form.kind === "selam" && !tabs.every((t) => t.kind !== "selam" || t.activity === form.activity) ? (
                <Bidang label="Kegiatan">
                  <select className={masukan} value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value as TipeSelam })}>
                    {(Object.keys(LABEL_TIPE) as TipeSelam[]).map((t) => <option key={t} value={t}>{LABEL_TIPE[t]}</option>)}
                  </select>
                </Bidang>
              ) : <div />}
              <Bidang label="Tanggal"><PilihTanggal value={form.date} onChange={(v) => { const t = tamuHari(v); setForm({ ...form, date: v, bookingId: t.some((p) => p.id === form.bookingId) ? form.bookingId : t[0]?.id ?? LAIN }); }} /></Bidang>
              <Bidang label="Sesi">
                <select className={masukan} value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value as Sesi })}>
                  {SESI.map((s) => <option key={s} value={s}>{LABEL_SESI[s]}</option>)}
                </select>
              </Bidang>
            </div>
            <Bidang label={`Jumlah ${SATUAN[form.kind]}`} ket={sisaForm == null ? undefined : sisaForm > 0 ? `Tersisa ${sisaForm} ${SATUAN[form.kind]} pada sesi ini.` : "Sesi ini sudah penuh."}>
              <input className={masukan} type="number" inputMode="numeric" min={1} max={99} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
            </Bidang>
            <Bidang label="Tamu" ket={tamuForm.length ? "Tamu yang menginap pada tanggal itu." : "Tidak ada tamu menginap pada tanggal itu."}>
              <select className={masukan} value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
                {tamuForm.map((p) => <option key={p.id} value={p.id}>{p.guest?.name} · {p.roomName}</option>)}
                <option value={LAIN}>Tamu lain atau tamu harian</option>
              </select>
            </Bidang>
            {form.bookingId === LAIN && (
              <Bidang label="Nama tamu"><input className={masukan} value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} placeholder="Nama tamu" /></Bidang>
            )}
            <Bidang label="Catatan"><input className={masukan} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={form.kind === "selam" ? "Titik selam, ukuran alat, sertifikat" : "Ukuran, nomor alat"} /></Bidang>
          </div>
        )}
      </Modal>

      <Modal judul="Kapasitas per sesi" buka={!!aturKap} tutup={() => setAturKap(null)} lebar="max-w-md" kaki={<><Tombol varian="garis" onClick={() => setAturKap(null)}>Batal</Tombol><Tombol onClick={simpanKap}>Simpan</Tombol></>}>
        {aturKap && (
          <div className="grid gap-4">
            <p className="text-sm text-panel-redup">Berapa yang bisa dipakai sekaligus dalam satu sesi. Reservasi Seharian memakai kapasitas di pagi, siang, dan sore.</p>
            {JENIS.map((j) => (
              <Bidang key={j} label={`${LABEL_JENIS[j]} (${SATUAN[j]})`}>
                <input className={masukan} type="number" inputMode="numeric" min={0} max={200} value={aturKap[j]} onChange={(e) => setAturKap({ ...aturKap, [j]: e.target.value })} />
              </Bidang>
            ))}
          </div>
        )}
      </Modal>
    </section>
  );
}

/**
 * Pengingat di bawah kalender kegiatan: reservasi 7 hari ke depan per
 * tanggal dan sesi. Di kalender diving juga tamu menginap yang memesan
 * diving tapi belum dijadwalkan.
 */
function PengingatKegiatan({ data, tabs, hari, nama, onPilih, diving }: { data: Reservasi[]; tabs: TabKegiatan[]; hari: string; nama: (r: Reservasi) => string; onPilih: (t: string) => void; diving: boolean }) {
  const { pesanan, bukaPesanan } = useData();
  const akhir = tambahHari(hari, 7);
  const dekat = data.filter((r) => r.date >= hari && r.date < akhir).sort((a, b) => a.date.localeCompare(b.date) || SESI.indexOf(a.session) - SESI.indexOf(b.session));
  const perTanggal = new Map<string, Reservasi[]>();
  for (const r of dekat) perTanggal.set(r.date, [...(perTanggal.get(r.date) ?? []), r]);
  const terjadwal = new Set(data.filter((r) => r.bookingId).map((r) => r.bookingId));
  const belum = diving
    ? pesanan.filter((p) => (p.dives ?? 0) > 0 && !["CANCELLED", "NO_SHOW", "BLOCKED"].includes(p.status) && p.checkOut > hari && p.checkIn < tambahHari(hari, 14) && !terjadwal.has(p.id)).sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    : [];
  const label = (r: Reservasi) => tabs.find((t) => cocokTab(t, r))?.label ?? LABEL_JENIS[r.kind];
  return (
    <section className="rounded-2xl bg-white px-4 py-4 ring-1 ring-panel-garis" aria-label="Pengingat" data-pengingat-kegiatan>
      <h3 className="text-[17px] font-bold">Pengingat</h3>
      <p className="text-xs text-panel-redup">Reservasi 7 hari ke depan{diving ? ", dan tamu yang memesan diving tapi belum dijadwalkan" : ""}.</p>
      {belum.length > 0 && (
        <div className="mt-3 rounded-xl bg-panel-kuning-lembut px-3 py-2.5">
          <p className="text-sm font-bold text-panel-kuning">{belum.length} tamu memesan diving, belum ada jadwal selam</p>
          <ul className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1 sm:grid-cols-2">
            {belum.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => bukaPesanan(p.id)} className="w-full truncate rounded-lg bg-white/70 px-2.5 py-1.5 text-left text-sm hover:bg-white">
                  <b>{p.guest?.name ?? p.code}</b> <span className="text-panel-redup">· {p.dives} penyelam · {tglPendek(p.checkIn)} – {tglPendek(p.checkOut)} · {p.roomName}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {perTanggal.size === 0 ? (
        <p className="mt-3 text-sm text-panel-redup">Belum ada reservasi dalam 7 hari ke depan.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
          {[...perTanggal.entries()].map(([t, daftar], i, semua) => (
            <li key={t} className={cx("rounded-xl bg-panel-latar px-3 py-2.5", semua.length % 2 === 1 && i === semua.length - 1 && "sm:col-span-2")}>
              <button type="button" onClick={() => onPilih(t)} className="text-sm font-bold hover:underline">{t === hari ? "Hari ini" : t === tambahHari(hari, 1) ? "Besok" : tglPanjang(t)}</button>
              <ul className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-0.5">
                {daftar.map((r) => (
                  <li key={r.id} className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate"><b>{nama(r)}</b> <span className="text-panel-redup">· {label(r)} · {LABEL_SESI[r.session]}{r.roomName ? ` · ${r.roomName}` : ""}</span></span>
                    <span className="angka shrink-0 text-xs font-bold">{r.qty} {SATUAN[r.kind]}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
