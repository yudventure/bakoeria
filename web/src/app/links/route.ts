import { halamanLinkBio } from "@/lib/server/link-bio";

export const dynamic = "force-dynamic";

/** Halaman link bio untuk media sosial. Tombolnya diatur di Dashboard, Pengaturan, Link bio. */
export async function GET() {
  return new Response(await halamanLinkBio(), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
