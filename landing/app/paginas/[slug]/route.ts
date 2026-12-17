import { readFile } from "node:fs/promises";
import path from "node:path";
import routes from "@/site/routes.json";

// Páginas de la web nueva (HTML ya terminado en landing/site/).
// Se generan en el build; next.config.ts reescribe cada URL pública a /paginas/<slug>.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(routes as Record<string, string>).map(slug => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const file = path.join(process.cwd(), "site", `${slug}.html`);
  const gaId = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS?.trim() || "";
  const html = (await readFile(file, "utf8")).replace("__GA_ID__", /^G-[A-Z0-9]+$/.test(gaId) ? gaId : "");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
