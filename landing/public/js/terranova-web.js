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
    + ".flegal .tn-ck-open{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer}.flegal .tn-ck-open:hover{color:#fff}";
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
    var p = read();
    if (p) apply(p); else openBanner(false);
    initForm();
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
