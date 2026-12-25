/* Botón «Volver al portfolio» para las demos y casos que viven fuera del escritorio.
   Mismo estilo que .btn del portfolio (Platinum: borde negro, gris, sombra dura).
   Se carga con <script src="…/volver-portfolio.js" defer></script>. Si la página va dentro de un iframe, no se muestra.
   Quien llega desde la landing (/studio/) ve «Volver a Mery Villena» y vuelve a sus Trabajos. El origen se recuerda en las páginas interiores de la demo. */
(function () {
  try { if (window.top !== window.self) return; } catch (e) { return; }
  if (document.getElementById("volver-portfolio")) return;
  var ref = ""; try { ref = document.referrer || ""; } catch (e) {}
  var de = ""; try { de = new URLSearchParams(location.search).get("from") || ""; } catch (e) {}
  var en = de === "en" || /\/en(\/|$)/.test(ref.replace(/^https?:\/\/[^/]+/, "")) || document.documentElement.lang === "en" || /-en\.html$/.test(location.pathname);
  var home = (/(^|\.)meryvillena\.com$|^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "" : "https://meryvillena.com") + (en ? "/en/" : "/");
  var mismoSitio = false; try { var o = ref ? new URL(ref) : null; mismoSitio = !!o && (o.origin === location.origin || /^(www\.)?meryvillena\.com$/.test(o.hostname)); } catch (e) {}
  // La carpeta de la demo (sin /en): si la página anterior es de la misma carpeta, es una página interior y manda el origen guardado.
  var carpeta = function (r) { return r.replace(/^\/en(?=\/)/, "").split("/")[1] || ""; };
  var rutaRef = mismoSitio ? new URL(ref).pathname : "", interior = mismoSitio && !!carpeta(location.pathname) && carpeta(rutaRef) === carpeta(location.pathname);
  var clave = "volver-origen:" + carpeta(location.pathname), studio = /^\/studio(\/|$)/.test(rutaRef);
  try { if (interior) studio = sessionStorage.getItem(clave) === "studio"; else sessionStorage.setItem(clave, studio ? "studio" : "portfolio"); } catch (e) {}
  var a = document.createElement("a");
  a.id = "volver-portfolio";
  a.href = studio ? home.replace(/\/en\/$/, "/") + "studio/#trabajos" : home + "#volver"; // si no se puede volver atrás, la portada recupera las ventanas que había abiertas
  a.textContent = studio ? "← Volver a Mery Villena" : en ? "← Back to portfolio" : "← Volver al portfolio";
  a.setAttribute("data-volver", "");
  a.addEventListener("click", function (e) {
    if (mismoSitio && !interior && !studio && history.length > 1) { e.preventDefault(); history.back(); }
  });
  var cv = (document.querySelector('script[src*="volver-portfolio"]') || {}).getAttribute && document.querySelector('script[src*="volver-portfolio"]').getAttribute("data-estilo") === "cv";
  var s = document.createElement("style");
  // Estilo por defecto: botón Platinum del portfolio. data-estilo="cv": el de la página del CV (DM Mono, papel y tinta, verde ácido al pasar).
  var base = "#volver-portfolio{position:fixed;left:12px;bottom:12px;z-index:2147483000;box-sizing:border-box;text-decoration:none;cursor:pointer;text-transform:none;";
  s.textContent = (cv
    ? base + "font:500 12px/1.2 'DM Mono',ui-monospace,Menlo,monospace;letter-spacing:.06em;padding:8px 14px;border:1px solid var(--ink,#111210);background:var(--paper,#f4f3ef);color:var(--ink,#111210)}" +
      "#volver-portfolio:hover{background:var(--acid,#d8ff44);color:#111210}"
    : base + "font:bold 12px/1.2 Geneva,'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:0;padding:6px 12px;border:1px solid #000;background:#ddd;color:#111;box-shadow:2px 2px 0 rgba(0,0,0,.3)}" +
      "#volver-portfolio:hover{background:#cfcfcf}#volver-portfolio:active{background:#bbb;box-shadow:none;transform:translate(2px,2px)}") +
    "#volver-portfolio:focus-visible{outline:2px solid #2b5fd6;outline-offset:2px}@media print{#volver-portfolio{display:none}}";
  var poner = function () { document.head.appendChild(s); document.body.appendChild(a); };
  if (document.body) poner(); else document.addEventListener("DOMContentLoaded", poner);
})();
