import type { NextConfig } from "next";
import path from "node:path";
import siteRoutes from "./site/routes.json";

// URLs antiguas (web anterior) -> páginas nuevas. Redirecciones 301 permanentes.
const OLD_URLS: Record<string, string> = {
  "/servicios": "/tratamientos/",
  "/servicios/cbct-dental": "/cbct-escaner-intraoral-san-blas/",
  "/servicios/implantologia-dental": "/implantes-dentales-san-blas/",
  "/servicios/periodoncia": "/periodoncia-san-blas/",
  "/servicios/carillas-dentales": "/carillas-diseno-de-sonrisa-san-blas/",
  "/servicios/aseguradora": "/aseguradoras-dentales-san-blas/",
  "/servicios/financiaciones": "/financiacion-dental-san-blas/",
  "/servicios/odontopediatria": "/odontopediatria-dentista-infantil-san-blas/",
  "/servicios/bruxismo": "/bruxismo-ferula-descarga-san-blas/",
  "/servicios/estetica-facial": "/estetica-facial-san-blas/",
  "/servicios/endodoncia": "/endodoncia-san-blas/",
  "/servicios/protesis": "/protesis-dentales-san-blas/",
  "/servicios/ortodoncia-invisible": "/ortodoncia-invisible-san-blas/",
  "/servicios/blanqueamiento": "/blanqueamiento-dental-san-blas/",
  "/servicios/ortodoncia-fija": "/ortodoncia-fija-brackets-metalicos-san-blas/",
  "/servicios/aviso-legal": "/terminos/aviso-legal/",
  "/servicios/politica-privacidad": "/terminos/politica-privacidad/",
  "/servicios/politica-cookies": "/terminos/politica-cookies/",
  "/pacientes": "/primera-visita/",
  "/contacto": "/#contacto",
  "/seguros-y-financiacion": "/aseguradoras-dentales-san-blas/",
  "/aviso-legal": "/terminos/aviso-legal/",
  "/privacidad": "/terminos/politica-privacidad/",
  "/cookies": "/terminos/politica-cookies/",
  // Página retirada (dic 2026): seguía saliendo en Google bajo la portada
  "/informacion-editorial": "/urgencias-dentales/",
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Las páginas nuevas usan URLs con barra final (/tratamientos/).
  trailingSlash: true,
  outputFileTracingIncludes: { "/paginas/[slug]": ["./site/**/*"] },
  async rewrites() {
    return {
      beforeFiles: Object.entries(siteRoutes as Record<string, string>).map(([source, slug]) => ({
        source,
        destination: `/paginas/${slug}/`,
      })),
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      ...Object.entries(OLD_URLS).map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: "/servicios/:slug", destination: "/tratamientos/", permanent: true },
      // Las páginas solo se sirven en su URL pública
      { source: "/paginas/:slug", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // Keep Next/Turbopack scoped to the deployable landing app. This prevents
  // unrelated parent lockfiles from changing the workspace root during builds.
  outputFileTracingRoot: path.resolve(__dirname),
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
