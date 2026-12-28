import Anthropic from "@anthropic-ai/sdk";
import { hariIniWit } from "@/lib/booking";
import { bolehCatat } from "@/lib/peran";
import { MAKS_TEKS, rapikan } from "@/lib/reservasi-ota";
import { wajib } from "@/lib/server/akses";
import { aiSiap, bacaDaftarReservasi, GalatBaca, MAKS_BYTE, MAKS_GAMBAR_DAFTAR } from "@/lib/server/baca-ota";
import { gagal, ok } from "@/lib/server/rute";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Daftar reservasi OTA dari screenshot (field `gambar`, sampai 8) atau teks
 * (field `teks`) menjadi baris reservasi. Tidak menulis apa pun: pencocokan
 * dan penyimpanan dilakukan di panel setelah tim memeriksa.
 */
export async function POST(req: Request) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah pesanan.", 403);
  if (!aiSiap()) return gagal("Pembaca screenshot belum aktif. Isi ANTHROPIC_API_KEY di variabel lingkungan Node.js di hPanel, lalu deploy ulang. Sementara itu pakai Tempel teks dari tabel Reservasi, atau Ketik nama.", 503, { kode: "tanpa-ai" });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return gagal("Unggahan terputus. Coba lagi.");
  }
  const berkas = form.getAll("gambar").filter((f): f is File => typeof f !== "string" && f.size > 0);
  const teks = typeof form.get("teks") === "string" ? (form.get("teks") as string).trim().slice(0, MAKS_TEKS) : "";
  if (!berkas.length && !teks) return gagal("Pilih screenshot atau tempel teks reservasi dulu.");
  if (berkas.length > MAKS_GAMBAR_DAFTAR) return gagal(`Paling banyak ${MAKS_GAMBAR_DAFTAR} screenshot sekali baca.`);
  if (berkas.some((f) => f.size > MAKS_BYTE)) return gagal("Satu screenshot paling besar 5 MB.");
  try {
    const mentah = await bacaDaftarReservasi(await Promise.all(berkas.map(async (f) => Buffer.from(await f.arrayBuffer()))), teks || null, hariIniWit());
    const baris = mentah.map(rapikan).filter((b) => b !== null);
    if (!baris.length) return gagal("Tidak ada reservasi bertanggal yang terbaca. Pastikan tanggal check-in dan check-out terlihat.", 422);
    return ok({ baris, dilewati: mentah.length - baris.length });
  } catch (e) {
    if (e instanceof GalatBaca) return gagal(e.message, 422);
    if (e instanceof Anthropic.AuthenticationError) return gagal("ANTHROPIC_API_KEY ditolak. Periksa kuncinya di variabel lingkungan hPanel.", 502);
    if (e instanceof Anthropic.RateLimitError) return gagal("Pembaca sedang sibuk. Coba lagi sebentar lagi.", 429);
    if (e instanceof Anthropic.APIError) {
      console.error("[baca-reservasi]", e.status, e.message);
      return gagal("Pembaca screenshot sedang bermasalah. Coba lagi, atau pakai Tempel teks.", 502);
    }
    throw e;
  }
}
