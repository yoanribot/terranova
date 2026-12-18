/* Páginas nuevas de Terranova: preferencias de cookies, Google Analytics,
   mapa diferido y envío del formulario a /api/contact.
   Usa el mismo registro de consentimiento que el resto de la web
   (lib/consent.mjs → "terranova.consent.v1"), así la elección se comparte. */
(function () {
  "use strict";
  var KEY = "terranova.consent.v1", VERSION = 1, LIFETIME = 180 * 24 * 60 * 60 * 1000;
  var me = document.currentScript;
  var GA_ID = (me && me.getAttribute("data-ga")) || "";

  function read() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || "null"), now = Date.now();
      if (!r || r.version !== VERSION || !(r.updatedAt <= now) || !(r.expiresAt > now)
        || r.expiresAt !== r.updatedAt + LIFETIME || !r.preferences) return null;
      var p = r.preferences;
      if (typeof p.analytics !== "boolean" || typeof p.maps !== "boolean" || typeof p.advertising !== "boolean") return null;
      return p;
    } catch (e) { return null; }
  }
  function save(prefs) {
    var now = Date.now();
    var rec = { version: VERSION, updatedAt: now, expiresAt: now + LIFETIME, preferences: {
      analytics: prefs.analytics === true, maps: prefs.maps === true, advertising: false } };
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* almacenamiento bloqueado */ }
    return rec.preferences;
  }

  /* ---------- Google Analytics (solo con permiso) ---------- */
  var gaLoaded = false;
  function loadGA() {
    if (gaLoaded || !/^G-[A-Z0-9]+$/.test(GA_ID)) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { cookie_expires: 180 * 24 * 60 * 60, cookie_update: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  /* ---------- Medir contactos en Analytics (solo si el visitante aceptó las cookies de análisis) ---------- */
  function track(name, params) {
    if (gaLoaded && typeof window.gtag === "function") window.gtag("event", name, params || {});
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var donde = a.classList.contains("tn-wa") ? "boton_flotante" : (a.closest("header") ? "cabecera" : (a.closest("footer") ? "pie" : "contenido"));
    if (/^tel:/i.test(href)) track("clic_telefono", { ubicacion: donde });
    else if (/(wa\.me|api\.whatsapp\.com|whatsapp\.com\/send)/i.test(href)) track("clic_whatsapp", { ubicacion: donde });
  }, true);

  /* ---------- Mapa de Google (solo con permiso) ---------- */
  function loadMaps() {
    document.querySelectorAll(".mapa-diferido").forEach(function (box) {
      var f = document.createElement("iframe");
      f.src = box.getAttribute("data-src");
      f.title = box.getAttribute("data-title") || "Mapa";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      box.replaceWith(f);
    });
  }

  function apply(p) {
    if (p && p.analytics) loadGA();
    if (p && p.maps) loadMaps();
  }

  /* ---------- Aviso de cookies ---------- */
  var css = ".tn-ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:100;max-width:560px;margin-left:auto;background:#0E2F31;color:#E6F0EF;border-radius:16px;padding:18px 20px;box-shadow:0 18px 40px rgba(0,0,0,.25);font:14px/1.55 Manrope,system-ui,sans-serif}"
    + ".tn-ck p{margin:0 0 12px}.tn-ck a{color:#7FD1CF;text-decoration:underline}"
    + ".tn-ck .b{display:flex;flex-wrap:wrap;gap:8px}.tn-ck button{font:inherit;font-weight:600;border-radius:999px;padding:9px 16px;cursor:pointer;border:1.5px solid #7FD1CF;background:transparent;color:#fff}"
    + ".tn-ck button.p{background:#14858A;border-color:#14858A}.tn-ck label{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;cursor:pointer}"
    + ".tn-ck input{margin-top:4px;accent-color:#14858A}.tn-ck small{display:block;color:#9FB8B7}"
    + ".mapa-diferido{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:290px;background:#EEF4F4;color:#3E5E60;text-align:center;padding:20px;font-size:14px}"
    + ".mapa-diferido button{font:inherit;font-weight:600;border:0;border-radius:999px;background:#14858A;color:#fff;padding:10px 18px;cursor:pointer}"
    + ".tn-form-msg{margin-top:12px;font-size:14px;border-radius:10px;padding:10px 12px}.tn-form-msg.ok{background:#E7F4F4;color:#0F6E73}.tn-form-msg.err{background:#FDECEC;color:#9B2C2C}"
    + ".flegal .tn-ck-open{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer}.flegal .tn-ck-open:hover{color:#fff}"
    /* Botón flotante de WhatsApp (el mismo de la web anterior); se oculta mientras está abierto el aviso de cookies */
    + ".tn-wa{position:fixed;right:1.25rem;bottom:1.25rem;z-index:45;display:flex;align-items:center;justify-content:center;gap:.6rem;background:#285d3d;color:#fff;min-height:52px;padding:.75rem 1.1rem;border:2px solid #f7f5ef;border-radius:99px;box-shadow:0 4px 18px #19372d26;font:600 .75rem/1 Manrope,system-ui,sans-serif;text-decoration:none}"
    + ".tn-wa svg{width:22px;height:22px;flex:none}.tn-wa:hover{background:#1c4a2e;color:#fff}body:has(.tn-ck) .tn-wa{visibility:hidden}"
    + "@media(max-width:600px){.tn-wa{width:50px;height:50px;padding:0;right:.9rem;bottom:.9rem}.tn-wa span{display:none}}@media print{.tn-wa{display:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var banner = null;
  function openBanner(detail) {
    if (banner) banner.remove();
    var cur = read() || { analytics: false, maps: false };
    banner = document.createElement("div");
    banner.className = "tn-ck"; banner.setAttribute("role", "dialog"); banner.setAttribute("aria-label", "Preferencias de cookies");
    banner.innerHTML = detail
      ? '<p><b>Preferencias de cookies</b></p>'
        + '<label><input type="checkbox" id="tn-ck-a"' + (cur.analytics ? " checked" : "") + '><span>Análisis (Google Analytics)<small>Nos ayuda a saber qué páginas se visitan. Datos agregados.</small></span></label>'
        + '<label><input type="checkbox" id="tn-ck-m"' + (cur.maps ? " checked" : "") + '><span>Mapa (Google Maps)<small>Muestra el mapa de la clínica; Google puede usar cookies.</small></span></label>'
        + '<div class="b"><button type="button" class="p" data-a="save">Guardar</button><button type="button" data-a="all">Aceptar todo</button></div>'
      : '<p>Usamos cookies técnicas necesarias y, solo si las aceptas, cookies de análisis (Google Analytics) y de Google Maps. <a href="/terminos/politica-cookies/">Más información</a>.</p>'
        + '<div class="b"><button type="button" class="p" data-a="all">Aceptar</button><button type="button" data-a="none">Rechazar</button><button type="button" data-a="cfg">Configurar</button></div>';
    banner.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (!a) return;
      if (a === "cfg") return openBanner(true);
      var p = a === "all" ? { analytics: true, maps: true }
        : a === "none" ? { analytics: false, maps: false }
        : { analytics: document.getElementById("tn-ck-a").checked, maps: document.getElementById("tn-ck-m").checked };
      var had = read();
      p = save(p);
      banner.remove(); banner = null;
      // Retirar un permiso ya dado: recargar para no dejar scripts cargados.
      if (had && ((had.analytics && !p.analytics) || (had.maps && !p.maps))) { location.reload(); return; }
      apply(p);
    });
    document.body.appendChild(banner);
  }

  function init() {
    // Mapa: botón para cargarlo en el momento
    document.querySelectorAll(".mapa-diferido button").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = read() || { analytics: false, maps: false };
        p.maps = true; apply(save(p));
      });
    });
    document.querySelectorAll("[data-ck-open]").forEach(function (b) { b.addEventListener("click", function () { openBanner(true); }); });
    // Enlace para cambiar la elección, en el pie
    var nav = document.querySelector(".flegal nav");
    if (nav) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "tn-ck-open"; b.textContent = "Configurar cookies";
      b.addEventListener("click", function () { openBanner(true); });
      nav.appendChild(b);
    }
    addWhatsApp();
    var p = read();
    if (p) apply(p); else openBanner(false);
    initForm();
  }

  /* ---------- Botón flotante de WhatsApp ---------- */
  function addWhatsApp() {
    if (document.querySelector(".tn-wa")) return;
    var a = document.createElement("a");
    a.className = "tn-wa"; a.href = "https://wa.me/34659376232";
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Contactar con Terranova por WhatsApp, se abre en otra pestaña");
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2s.2-1.1.1-1.2-.2-.2-.4-.3z"/></svg><span>WhatsApp</span>';
    document.body.appendChild(a);
  }

  /* ---------- Formulario de contacto ---------- */
  function initForm() {
    var form = document.getElementById("formulario");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector("button[type=submit]");
      var old = form.querySelector(".tn-form-msg"); if (old) old.remove();
      var msg = document.createElement("div"); msg.className = "tn-form-msg"; msg.setAttribute("role", "status");
      var data = {
        name: form.nombre.value.trim(),
        phone: form.telefono.value.trim(),
        email: form.email.value.trim(),
        message: form.mensaje.value.trim(),
        website: form.website ? form.website.value : ""
      };
      btn.disabled = true; var label = btn.textContent; btn.textContent = "Enviando…";
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) {
            track("formulario_contacto");
            msg.className += " ok"; msg.textContent = "¡Gracias! Hemos recibido tu mensaje y te responderemos lo antes posible.";
            form.reset();
          } else {
            msg.className += " err"; msg.textContent = "No se ha podido enviar. Revisa los datos o llámanos al 913 201 221.";
          }
        })
        .catch(function () { msg.className += " err"; msg.textContent = "No se ha podido enviar. Llámanos al 913 201 221 o escríbenos por WhatsApp."; })
        .then(function () { btn.disabled = false; btn.textContent = label; form.appendChild(msg); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
