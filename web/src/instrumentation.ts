/**
 * Penjaga latar: menarik kalender OTA (Booking.com, Airbnb, DAMPIER) tiap 10
 * menit tanpa menunggu dashboard dibuka. Hostinger bisa mematikan proses yang
 * diam, jadi kalender keluar (/api/ical) juga membangunkan sinkron setiap
 * kali dibaca OTA. Lihat sinkronOtomatis di lib/server/sinkron.ts.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const g = globalThis as { __penjagaSinkron?: boolean };
  if (g.__penjagaSinkron) return;
  g.__penjagaSinkron = true;
  const { sinkronOtomatis } = await import("@/lib/server/sinkron");
  const jalan = () => void sinkronOtomatis().catch(() => {});
  setTimeout(jalan, 60 * 1000).unref?.();
  setInterval(jalan, 10 * 60 * 1000).unref?.();
}
