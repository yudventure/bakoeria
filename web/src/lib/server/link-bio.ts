import "server-only";
import { tglBahasa } from "@/lib/kamus";
import { nomorWa, tautanInstagram, tautanResort } from "@/lib/konten";
import { ikonTombolBio, tombolBioSah, urlBioSah } from "@/lib/link-bio";
import { esc } from "./email-kerangka";
import { bacaKonten, bacaPengaturan } from "./simpanan";
import { TEMPLAT_LINK_BIO } from "./link-bio-templat";

const PANAH = '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>';
const IKON = {
  situs: '<img src="/links/logo-bakoeria.png" alt="" width="40" height="40">',
  booking: '<img src="/links/logo-booking.png" alt="" width="40" height="40">',
  airbnb: '<img src="/links/logo-airbnb.png" alt="" width="40" height="40">',
  dampier: '<img src="/links/logo-dampier.png" alt="" width="40" height="40">',
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.2.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.6-.3z"/></svg>',
  tautan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2.1 1.9 3.6 4 3.9v3.2a7.4 7.4 0 0 1-4-1.3v6.3a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v3.3a2.6 2.6 0 1 0 1.8 2.4V3z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-2.8 0-4 2-4 4.3V8H8v3.5h2V22h4V11.5h2.7l.5-3.5z"/></svg>',
  peta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
};
/** Tombol yang ikonnya logo asli (Bakoeria, Booking.com, DAMPIER), bukan gambar garis. */
const LOGO = new Set(["situs", "booking", "airbnb", "dampier"]);
const KELAS = { situs: "", booking: " bk", airbnb: " ab", dampier: " dp", whatsapp: " wa", tautan: "" } as const;
const TURUN = '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';

/**
 * Halaman link bio (bakoeria.com/links): tombol dari Pengaturan, ikon media sosial dari
 * kontak situs, dan hitung mundur ke tanggal mulai menerima tamu.
 */
export async function halamanLinkBio(): Promise<string> {
  const [set, k] = await Promise.all([bacaPengaturan(), bacaKonten("en")]);
  const tombol = set.linkBio.filter((x) => x.aktif && x.judul && tombolBioSah(x));
  const sasaran = (u: string) => (u.startsWith("/") ? "" : ' target="_blank" rel="noopener"');
  const isiTombol = tombol
    .map((x, i) => {
      const pilihan = (x.pilihan ?? []).filter((p) => p.judul && urlBioSah(p.url));
      const jenis = ikonTombolBio(x.url || pilihan[0]?.url || "");
      const kelas = `btn${i === 0 ? " main" : KELAS[jenis]}`;
      const isi = `<i class="ic${LOGO.has(jenis) ? " logo" : ""}">${IKON[jenis]}</i><span>${esc(x.judul)}${x.ket ? `<small>${esc(x.ket)}</small>` : ""}</span>`;
      if (!pilihan.length) return `      <a class="${kelas} r" href="${esc(x.url)}"${sasaran(x.url)}>${isi}${PANAH}</a>`;
      /* Daftar tarik-turun tanpa skrip: <details>. Tautan tombol sendiri menjadi baris terakhir (misalnya semua cottage). */
      const semua = urlBioSah(x.url) ? `<a class="all" href="${esc(x.url)}"${sasaran(x.url)}>See all cottages${PANAH}</a>` : "";
      /* Dengan foto: karosel kartu yang digeser mendatar. Tanpa foto: daftar baris biasa. */
      if (pilihan.some((p) => p.foto && urlBioSah(p.foto))) {
        const kartu = pilihan.map((p) => {
          const foto = p.foto && urlBioSah(p.foto) ? `<img src="${esc(p.foto)}" alt="${esc(p.judul)}" loading="lazy" decoding="async">` : "";
          return `<a class="card" href="${esc(p.url)}"${sasaran(p.url)}><span class="ph">${foto}</span><span class="tx"><b>${esc(p.judul)}</b>${p.ket ? `<small>${esc(p.ket)}</small>` : ""}<em>View and book${PANAH}</em></span></a>`;
        });
        const titik = pilihan.length > 1 ? `<div class="dots" aria-hidden="true">${pilihan.map((_, k) => `<i${k === 0 ? ' class="on"' : ""}></i>`).join("")}</div>` : "";
        return `      <details class="drop r"><summary class="${kelas}">${isi}${TURUN}</summary><div class="menu carousel"><div class="track">${kartu.join("")}</div>${titik}${semua}</div></details>`;
      }
      const baris = pilihan.map((p) => `<a href="${esc(p.url)}"${sasaran(p.url)}>${esc(p.judul)}${p.ket ? `<small>${esc(p.ket)}</small>` : ""}${PANAH}</a>`);
      return `      <details class="drop r"><summary class="${kelas}">${isi}${TURUN}</summary><div class="menu">${baris.join("")}${semua}</div></details>`;
    })
    .join("\n");

  const kontak = k.kontak;
  const wa = nomorWa(kontak.whatsapp);
  const sosial = [
    wa.length >= 8 ? [`https://wa.me/${wa}?text=${encodeURIComponent("Hello Bakoeria Dive Resort, I'd like to ask about a stay.")}`, "WhatsApp", IKON.whatsapp] : null,
    kontak.instagram ? [tautanInstagram(kontak.instagram), "Instagram", IKON.instagram] : null,
    kontak.tiktok ? [kontak.tiktok, "TikTok", IKON.tiktok] : null,
    kontak.facebook ? [kontak.facebook, "Facebook", IKON.facebook] : null,
    [tautanResort(k), "Google Maps", IKON.peta],
  ]
    .filter((x): x is string[] => !!x)
    .map(([href, label, ikon]) => `      <a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${label}">${ikon}</a>`)
    .join("\n");

  /* Hitung mundur: tengah malam WIT (UTC+9) tanggal buka. Tanpa tanggal buka berarti sudah buka. */
  const buka = set.bukaMulai;
  const ms = buka ? Date.parse(`${buka}T00:00:00+09:00`) : 0;
  const sisa = ms ? Math.ceil((ms - Date.now()) / 864e5) : 0;
  const teks = buka ? tglBahasa(buka, "en") : "";
  const kalimat = sisa > 0 ? `Opening for guests ${teks}.` : "Now welcoming guests.";

  return TEMPLAT_LINK_BIO.split("{{TOMBOL}}").join(isiTombol)
    .split("{{SOSIAL}}").join(sosial)
    .split("{{BUKA_KALIMAT}}").join(esc(kalimat))
    .split("{{BUKA_MS}}").join(String(ms))
    .split("{{BUKA_TEKS}}").join(teks)
    .split("{{HARI}}").join(sisa > 0 ? String(sisa) : "Open")
    .split("{{BADGE}}").join(sisa > 1 ? `days until we open on ${teks}` : sisa === 1 ? `day until we open on ${teks}` : "Now welcoming guests");
}
