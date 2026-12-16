import type { MetadataRoute } from "next";
import { getLegalPages } from "@/lib/content";
import siteRoutes from "@/site/routes.json";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.terranovaclinicadental.es";

export default function sitemap(): MetadataRoute.Sitemap {
  // Páginas nuevas (landing/site/routes.json): la portada primero
  const pages = Object.keys(siteRoutes)
    .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)))
    .map(path => ({ url: new URL(path, siteUrl).toString() }));

  const legalPages = getLegalPages().map(({ slug }) => ({
    url: new URL(`/terminos/${slug}/`, siteUrl).toString(),
  }));

  return [
    ...pages,
    ...["/informacion-editorial/", "/terminos/"].map(path => ({ url: new URL(path, siteUrl).toString() })),
    ...legalPages,
  ];
}
