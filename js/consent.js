/* Cookies e medição (LGPD).
   A medição (Meta Pixel, Utmify, GA4) liga já na primeira visita, para os anúncios
   receberem todas as visitas e compras. O aviso é uma faixa pequena só com "Ok, entendi";
   quem quiser recusar usa o link "Preferências de cookies" do rodapé, e deixa de ser medido. */
(function () {
  "use strict";

  var CONFIG = {
    ga4: (window.LOJA||{}).ga4||"",        // ex.: "G-XXXXXXXXXX"
    metaPixel: (window.LOJA||{}).metaPixel||"",  // ex.: "123456789012345"
    utmify: !!(window.LOJA||{}).utmify,             // script de UTMs da Utmify
    utmifyPixel: (window.LOJA||{}).utmifyPixel||"", // pixel criado na Utmify: ele já dispara o da Meta
    vercelAnalytics: false
  };

  var KEY = "site-consent-v1";
  var isLocal = /^(localhost|127\.|192\.168\.)/.test(location.hostname);

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function save(analytics) {
    var value = { analytics: !!analytics, date: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(value)); } catch (e) { /* navegação privada */ }
    return value;
  }

  function addScript(src, attrs) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    (attrs || []).forEach(function (a) { s.setAttribute(a, ""); });
    document.head.appendChild(s);
  }

  var loaded = false;
  function loadAnalytics() {
    if (loaded || isLocal) return;
    loaded = true;
    if (CONFIG.vercelAnalytics) addScript("/_vercel/insights/script.js");
    if (CONFIG.ga4) {
      addScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.ga4));
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", CONFIG.ga4, { anonymize_ip: true });
    }
    if (CONFIG.utmify) addScript("https://cdn.utmify.com.br/scripts/utms/latest.js", ["data-utmify-prevent-xcod-sck", "data-utmify-prevent-subids"]);
    if (CONFIG.utmifyPixel) {
      window.pixelId = CONFIG.utmifyPixel;
      addScript("https://cdn.utmify.com.br/scripts/pixel/pixel.js");
    }
    /* só um dos dois pixels, para a Meta não contar cada visita em dobro */
    if (CONFIG.metaPixel && !CONFIG.utmifyPixel) {
      /* código padrão do Meta Pixel */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", CONFIG.metaPixel);
      window.fbq("track", "PageView");
    }
  }

  /* ---------- Aviso ---------- */
  var banner;
  function build() {
    banner = document.createElement("section");
    banner.className = "consent";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", "Aviso de cookies");
    banner.innerHTML =
      '<p class="consent__text">Usamos cookies para o site funcionar e para medir visitas e anúncios. <a href="' + (window.BASE||'') + 'politica-de-cookies.html">Política de Cookies</a></p>' +
      '<div class="consent__actions">' +
      '<button type="button" class="btn" data-consent="accept">Ok, entendi</button>' +
      '<button type="button" class="btn btn--claro" data-consent="reject" hidden>Recusar medição</button>' +
      "</div>";
    banner.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]");
      if (!b) return;
      var accepted = b.getAttribute("data-consent") === "accept";
      save(accepted);
      if (accepted) loadAnalytics();
      else {
        /* para de enviar dados nesta página; nas próximas a medição nem carrega */
        if (window.fbq) window.fbq("consent", "revoke");
        if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied", ad_storage: "denied" });
      }
      hide();
    });
    document.body.appendChild(banner);
  }
  /* faixa pequena só com "Ok, entendi"; o "Recusar" aparece pelo link "Preferências de cookies" */
  function show(comRecusa) {
    if (!banner) build();
    banner.querySelector('[data-consent="reject"]').hidden = !comRecusa;
    requestAnimationFrame(function () { banner.classList.add("is-on"); });
  }
  function hide() { if (banner) banner.classList.remove("is-on"); }

  /* links "Preferências de cookies" reabrem o aviso */
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-cookie-settings]")) { e.preventDefault(); show(true); }
  });

  var choice = read();
  if (!choice || choice.analytics) loadAnalytics();
  if (!choice) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(show, 900); });
    else setTimeout(show, 900);
  }
})();
