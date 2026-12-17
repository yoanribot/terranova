import type { MetadataRoute } from "next";
import siteRoutes from "@/site/routes.json";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.terranovaclinicadental.es";

export default function sitemap(): MetadataRoute.Sitemap {
  // Páginas nuevas (landing/site/routes.json): la portada primero
  const pages = Object.keys(siteRoutes)
    .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)))
    .map(path => ({ url: new URL(path, siteUrl).toString() }));

  return [
    ...pages,
    { url: new URL("/informacion-editorial/", siteUrl).toString() },
  ];
}
