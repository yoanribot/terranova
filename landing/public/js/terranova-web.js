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
    var donde = a.closest(".tnwa-barra") ? "barra_movil" : a.closest("#tnwa") ? "ventana_whatsapp" : (a.closest("header") ? "cabecera" : (a.closest("footer") ? "pie" : "contenido"));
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
    addWhatsApp();
    var p = read();
    if (p) apply(p); else openBanner(false);
    initForm();
  }

  /* ---------- WhatsApp: ventana (ordenador) y barra fija (móvil) ----------
     Se oculta mientras está abierto el aviso de cookies.
     Los días de cierre se cambian en CIERRES; el horario, en HORARIO. */
  var CSS_WA = [
    '#tnwa{position:fixed;right:20px;bottom:20px;z-index:45;font-family:Manrope,system-ui,"Segoe UI",sans-serif;color:#10282b}',
    '#tnwa *{box-sizing:border-box}',
    '#tnwa svg{flex:none}',
    'body:has(.tn-ck) #tnwa{visibility:hidden}',
    '#tnwa [hidden]{display:none!important}',
    '#tnwa button,#tnwa a{font-family:inherit;cursor:pointer}',
    '#tnwa :focus-visible{outline:3px solid #7fe3dc;outline-offset:2px}',
    '.tnwa-btn{display:flex;align-items:center;justify-content:center;width:60px;height:60px;margin-left:auto;border:0;border-radius:50%;background:#25D366;color:#fff;box-shadow:0 6px 20px rgba(14,47,50,.35)}',
    '.tnwa-btn:hover{background:#1ebe5a}',
    '.tnwa-panel{width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 120px);overflow:auto;margin-bottom:14px;background:#fff;border-radius:18px;box-shadow:0 14px 44px rgba(14,47,50,.3)}',
    '.tnwa-cab{display:flex;align-items:center;gap:12px;padding:16px;background:#0e2f32;color:#fff}',
    '.tnwa-cab svg{flex:none}',
    '.tnwa-cab strong{display:block;font-size:16px}',
    '.tnwa-est{font-size:13px;color:#d5e8e8}',
    '.tnwa-x{margin-left:auto;flex:none;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#fff;font-size:26px;line-height:1}',
    '.tnwa-x:hover{background:rgba(255,255,255,.14)}',
    '.tnwa-cuerpo{padding:18px 16px 16px;background:#eef4f4}',
    '.tnwa-msg{margin:0 0 14px;padding:13px 15px;background:#fff;border-radius:4px 14px 14px 14px;font-size:16px;line-height:1.5}',
    '.tnwa-ops{display:grid;gap:8px}',
    '.tnwa-ops a,.tnwa-ops button{display:block;width:100%;padding:12px 15px;border:1.5px solid #14797e;border-radius:12px;background:#fff;color:#0f6266;font-size:15px;font-weight:700;line-height:1.3;text-align:left;text-decoration:none}',
    '.tnwa-ops a:hover,.tnwa-ops button:hover{background:#dff0f0}',
    '.tnwa-ops .tnwa-pral{background:#14797e;color:#fff}',
    '.tnwa-ops .tnwa-pral:hover{background:#0f6266}',
    '.tnwa-nota{margin:14px 0 0;font-size:12.5px;line-height:1.45;color:#46605f}',
    '.tnwa-nota a{color:#0f6266}',
    '.tnwa-barra{display:none}',
    '@media(max-width:600px){',
    '#tnwa{left:0;right:0;bottom:0}',
    '.tnwa-btn{display:none}',
    '.tnwa-panel{margin:0 auto 10px;max-height:calc(100vh - 110px)}',
    '.tnwa-barra{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;border-radius:18px 18px 0 0;box-shadow:0 -4px 20px rgba(14,47,50,.22)}',
    '.tnwa-barra a,.tnwa-barra button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;padding:4px;border:0;border-radius:12px;background:#dff0f0;color:#0f6266;font-size:12.5px;font-weight:700;text-decoration:none;flex:0 0 76px}',
    '.tnwa-barra .tnwa-bcita{flex:1;gap:1px;background:#14797e;color:#fff;font-size:16px}',
    '.tnwa-bcita{text-align:center}',
    '.tnwa-bcita small{font-size:12px;font-weight:500}',
    '@media(max-width:350px){.tnwa-bcita small{display:none}}',
    'footer{padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}',
    'body:has(.burger[aria-expanded=true]) #tnwa{display:none}',
    '}',
    '@media print{#tnwa{display:none}}'
  ].join('');
  var HTML_WA = [
    '  <div class="tnwa-panel" id="tnwa-panel" role="dialog" aria-label="Escríbenos por WhatsApp" hidden>',
    '    <div class="tnwa-cab">',
    '      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.4A8.6 8.6 0 1 1 8 19.3z"/><path d="M8.5 10.5h7M8.5 13.5h4.5" stroke-linecap="round"/></svg>',
    '      <div><strong>Terranova Clínica Dental</strong><span class="tnwa-est"></span></div>',
    '      <button class="tnwa-x" type="button" aria-label="Cerrar">×</button>',
    '    </div>',
    '    <div class="tnwa-cuerpo">',
    '      <div data-paso="inicio">',
    '        <p class="tnwa-msg">¡Hola! 👋 ¿En qué podemos ayudarte? Tu primera visita es gratuita.</p>',
    '        <div class="tnwa-ops">',
    '          <a class="tnwa-pral" data-texto="Hola, me gustaría pedir cita para una primera visita.">Pedir cita</a>',
    '          <a data-texto="Hola, tengo una duda sobre un tratamiento.">Tengo una duda</a>',
    '          <button type="button" data-ir="urgencia">Es una urgencia</button>',
    '        </div>',
    '      </div>',
    '      <div data-paso="urgencia" hidden>',
    '        <p class="tnwa-msg" id="tnwa-urg"></p>',
    '        <div class="tnwa-ops">',
    '          <a class="tnwa-pral" href="tel:+34913201221">Llamar al 913 201 221</a>',
    '          <a data-texto="Hola, tengo una urgencia dental.">Escribir por WhatsApp</a>',
    '          <button type="button" data-ir="inicio">Volver</button>',
    '        </div>',
    '      </div>',
    '      <p class="tnwa-nota">Se abrirá WhatsApp con el mensaje escrito. No envíes radiografías ni datos médicos. <a href="/terminos/politica-privacidad/" target="_blank" rel="noopener">Privacidad</a></p>',
    '    </div>',
    '  </div>',
    '  <button class="tnwa-btn" type="button" aria-label="Escríbenos por WhatsApp" aria-expanded="false" aria-controls="tnwa-panel">',
    '    <svg width="31" height="31" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.2-.2.3-.8 1-.9 1.100-.2.2-.3.2-.6.1-.3-.1-1.300-.5-2.400-1.500-.9-.8-1.500-1.800-1.700-2.100-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5C10 9 9.400 7.500 9.200 6.900c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.500s1.100 2.900 1.200 3.100c.1.2 2.100 3.200 5.100 4.500.7.3 1.300.5 1.700.6.7.2 1.400.2 1.900.1.6-.1 1.800-.7 2-1.400.2-.7.2-1.300.2-1.400-.1-.2-.3-.3-.7-.4zM12 21.800c-1.800 0-3.500-.5-5-1.400l-.4-.2-3.700 1 1-3.600-.2-.4A9.800 9.800 0 1 1 12 21.800zM20.400 3.500A11.800 11.800 0 0 0 1.800 17.700L.1 23.900l6.300-1.700a11.800 11.800 0 0 0 14-18.700z"/></svg>',
    '  </button>',
    '  <div class="tnwa-barra" role="group" aria-label="Contacto rápido">',
    '    <a href="tel:+34913201221"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.900v3a2 2 0 0 1-2.200 2 19.800 19.800 0 0 1-8.600-3.100 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z"/></svg>Llamar</a>',
    '    <button class="tnwa-bwa" type="button" aria-expanded="false" aria-controls="tnwa-panel"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.2-.2.3-.8 1-.9 1.100-.2.2-.3.2-.6.1-.3-.1-1.300-.5-2.400-1.500-.9-.8-1.500-1.800-1.700-2.100-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5C10 9 9.400 7.500 9.200 6.900c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.500s1.100 2.900 1.200 3.100c.1.2 2.100 3.200 5.100 4.500.7.3 1.300.5 1.700.6.7.2 1.400.2 1.900.1.6-.1 1.800-.7 2-1.400.2-.7.2-1.300.2-1.400-.1-.2-.3-.3-.7-.4zM12 21.800c-1.800 0-3.500-.5-5-1.400l-.4-.2-3.700 1 1-3.600-.2-.4A9.800 9.800 0 1 1 12 21.800zM20.400 3.500A11.800 11.800 0 0 0 1.800 17.700L.1 23.900l6.300-1.700a11.800 11.800 0 0 0 14-18.700z"/></svg>WhatsApp</button>',
    '    <a class="tnwa-bcita" href="#contacto">Pide tu cita<small>Primera visita gratuita</small></a>',
    '  </div>'
  ].join('');
  function addWhatsApp() {
    if (document.getElementById("tnwa")) return;
    var st = document.createElement("style"); st.textContent = CSS_WA; document.head.appendChild(st);
    /* --- Datos que se pueden cambiar --- */
    var TELEFONO='34659376232', ESPERA=8000;
    var HORARIO={1:[[600,840],[960,1200]],2:[[600,840],[960,1200]],3:[[600,840],[960,1200]],4:[[600,840],[960,1200]],5:[[600,840],[960,1200]],6:[[600,840]]}; // minutos: 600 = 10:00
    var CIERRES=[ // primer día, último día, cuándo se vuelve
      ['2026-12-24','2026-12-27','el lunes 28 de diciembre'],
      ['2026-12-31','2027-01-06','el día 7 de enero']
    ];
    /* ----------------------------------- */
    var r=document.createElement('div');r.id='tnwa';r.innerHTML=HTML_WA;document.body.appendChild(r);
    var q=function(s){return r.querySelector(s)};
    var panel=q('#tnwa-panel'),btn=q('.tnwa-btn'),barraWa=q('.tnwa-bwa'),movil=matchMedia('(max-width:600px)'),reloj;
    function visto(v){try{if(v)sessionStorage.setItem('tnwa','1');return sessionStorage.getItem('tnwa')}catch(e){return null}}
    function ahora(){
      var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
      return {f:p.year+'-'+p.month+'-'+p.day,m:+p.hour*60+ +p.minute};
    }
    function cierre(){var f=ahora().f;return CIERRES.filter(function(c){return f>=c[0]&&f<=c[1]})[0]}
    function abierto(){
      var h=ahora();
      return !cierre()&&(HORARIO[new Date(h.f+'T12:00:00Z').getUTCDay()]||[]).some(function(t){return h.m>=t[0]&&h.m<t[1]});
    }
    function estado(a){
      var c=cierre();
      var tel=q('a[href^="tel:"]');tel.hidden=!a;tel.nextElementSibling.classList.toggle('tnwa-pral',!a); // cerrado: no se ofrece llamar
      q('.tnwa-est').textContent=a?'Abierto ahora':c?'Cerrado por Navidad. Volvemos '+c[2]:'Cerrado. Te respondemos en cuanto abramos';
      q('#tnwa-urg').textContent=a?'Si tienes dolor, un golpe o un diente roto, lo más rápido es llamarnos.':(c?'Cerrado por Navidad. Volvemos '+c[2]+'. Déjanos un mensaje y te respondemos a la vuelta.':'Ahora la clínica está cerrada. Déjanos un mensaje y te respondemos en cuanto abramos.')+' Si tienes dificultad para respirar o un sangrado que no para, llama al 112.';
    }
    function paso(n){r.querySelectorAll('[data-paso]').forEach(function(d){d.hidden=d.dataset.paso!==n})}
    function abrir(foco){clearTimeout(reloj);estado(abierto());paso('inicio');panel.hidden=false;marca('true');if(foco)q('.tnwa-x').focus()}
    function cerrar(){clearTimeout(reloj);visto(true);panel.hidden=true;marca('false')}
    function marca(v){btn.setAttribute('aria-expanded',v);barraWa.setAttribute('aria-expanded',v)}
    function volver(){(movil.matches?barraWa:btn).focus()}
    function cookies(){return !!document.querySelector('.tn-ck')}
    function programar(){clearTimeout(reloj);reloj=setTimeout(function(){
      // No salir encima del aviso de cookies: se espera a que el paciente responda
      if(cookies())return programar();
      if(!movil.matches)abrir(false); // en el móvil está la barra: no se abre sola
    },ESPERA)}
    r.querySelectorAll('[data-texto]').forEach(function(a){a.href='https://wa.me/'+TELEFONO+'?text='+encodeURIComponent(a.dataset.texto);a.target='_blank';a.rel='noopener';a.addEventListener('click',cerrar)});
    r.querySelectorAll('[data-ir]').forEach(function(b){b.addEventListener('click',function(){paso(b.dataset.ir);q('[data-paso="'+b.dataset.ir+'"] .tnwa-pral:not([hidden])').focus()})});
    [btn,barraWa].forEach(function(b){b.addEventListener('click',function(){panel.hidden?abrir(true):cerrar()})});
    if(!document.getElementById('contacto'))q('.tnwa-bcita').href='/#contacto'; // páginas sin formulario: al de la portada
    q('.tnwa-bcita').addEventListener('click',cerrar);
    q('.tnwa-x').addEventListener('click',function(){cerrar();volver()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){cerrar();volver()}});
    if(!visto())programar();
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
