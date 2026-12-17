import type { MetadataRoute } from "next";
import siteRoutes from "@/site/routes.json";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.terranovaclinicadental.es";

export default function sitemap(): MetadataRoute.Sitemap {
  // Páginas nuevas (landing/site/routes.json): la portada primero
  // Las páginas legales llevan noindex: no se envían a Google
  const pages = Object.entries(siteRoutes as Record<string, string>)
    .filter(([, slug]) => !slug.startsWith("terminos-"))
    .map(([path]) => path)
    .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)))
    .map(path => ({ url: new URL(path, siteUrl).toString() }));

  return pages;
}
