import Anthropic from "@anthropic-ai/sdk";
import { bolehCatat } from "@/lib/peran";
import { wajib } from "@/lib/server/akses";
import { aiSiap, bacaScreenshotOta, GalatBaca, MAKS_BYTE, MAKS_GAMBAR } from "@/lib/server/baca-ota";
import { gagal, ok } from "@/lib/server/rute";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Baca screenshot reservasi OTA (multipart, field `gambar`, 1–4 berkas) menjadi data tamu untuk formulir. */
export async function POST(req: Request) {
  const a = await wajib("pesanan");
  if (a instanceof Response) return a;
  if (!bolehCatat(a.peran)) return gagal("Peran Anda tidak bisa mengubah pesanan.", 403);
  if (!aiSiap()) return gagal("Pembaca screenshot belum aktif. Isi ANTHROPIC_API_KEY di variabel lingkungan Node.js di hPanel, lalu deploy ulang. Sementara itu isi detail tamu secara manual.", 503, { kode: "tanpa-ai" });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return gagal("Unggahan terputus. Coba lagi.");
  }
  const berkas = form.getAll("gambar").filter((f): f is File => typeof f !== "string" && f.size > 0);
  if (!berkas.length) return gagal("Pilih atau tempel screenshot reservasi dulu.");
  if (berkas.length > MAKS_GAMBAR) return gagal(`Paling banyak ${MAKS_GAMBAR} screenshot sekali baca.`);
  if (berkas.some((f) => f.size > MAKS_BYTE)) return gagal("Satu screenshot paling besar 5 MB.");
  try {
    const hasil = await bacaScreenshotOta(await Promise.all(berkas.map(async (f) => Buffer.from(await f.arrayBuffer()))));
    return ok({ hasil });
  } catch (e) {
    if (e instanceof GalatBaca) return gagal(e.message, 422);
    if (e instanceof Anthropic.AuthenticationError) return gagal("ANTHROPIC_API_KEY ditolak. Periksa kuncinya di variabel lingkungan hPanel.", 502);
    if (e instanceof Anthropic.RateLimitError) return gagal("Pembaca screenshot sedang sibuk. Coba lagi sebentar lagi.", 429);
    if (e instanceof Anthropic.APIError) {
      console.error("[baca-ota]", e.status, e.message);
      return gagal("Pembaca screenshot sedang bermasalah. Coba lagi, atau isi manual.", 502);
    }
    throw e;
  }
}
