// Rastreo de Meta para toda la web (index.html y landings): Pixel + API de conversiones con el mismo event_id.
// Con ?test=1 (queda guardado; ?test=0 lo quita) no se manda nada a Meta, para que las pruebas no cuenten como leads.
(function () {
  var PIXEL = '1131419339928138', q = new URLSearchParams(location.search), DIAS90 = 7776000;
  function leer(k) { var m = document.cookie.match('(?:^|; )' + k + '=([^;]*)'); return m ? m[1] : ''; }
  function poner(k, v) { document.cookie = k + '=' + v + '; path=/; max-age=' + DIAS90 + '; SameSite=Lax' + (/(^|\.)cncwellnessmedspa\.com$/.test(location.hostname) ? '; domain=.cncwellnessmedspa.com' : ''); }
  window.cncTest = (function () { try { if (q.get('test') === '1') localStorage.setItem('cnc_is_test', '1'); if (q.get('test') === '0') localStorage.removeItem('cnc_is_test'); return q.get('demo') === '1' || localStorage.getItem('cnc_is_test') === '1'; } catch (e) { return q.get('test') === '1' || q.get('demo') === '1'; } })(); // ?demo=1 (encuesta) tampoco cuenta
  // Los robots (Googlebot, rastreadores, navegadores automáticos) eran la mayoría de las visitas que recibía Meta y bajaban la calidad.
  // [^u]bot: los celulares Cubot son personas.
  var sinMeta = window.cncTest || navigator.webdriver || /[^u]bot|crawl|spider|headless|lightpanda|googleother/i.test(navigator.userAgent);
  // Mismo visitante en analytics_events, landing_simulaciones y Meta (external_id).
  var visitante = null;
  try { visitante = localStorage.getItem('cnc_visitor_id'); if (!visitante) { visitante = crypto.randomUUID(); localStorage.setItem('cnc_visitor_id', visitante); } } catch (e) {}

  // El Pixel tarda en cargar y la primera visita salía al servidor sin estas cookies. Las creamos antes con el formato
  // oficial de Meta; el Pixel reutiliza la _fbp que encuentra. Un fbclid nuevo reemplaza al anterior.
  var fbp = leer('_fbp'), fbc = leer('_fbc'), fbclid = q.get('fbclid');
  if (!sinMeta) {
    if (!fbp) poner('_fbp', fbp = 'fb.1.' + Date.now() + '.' + Math.floor(1e9 + Math.random() * 9e9));
    if (/^[\w.-]+$/.test(fbclid || '') && fbc.split('.').slice(3).join('.') !== fbclid) poner('_fbc', fbc = 'fb.1.' + Date.now() + '.' + fbclid);
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    if (visitante) fbq('init', PIXEL, { external_id: visitante }); else fbq('init', PIXEL);
  }
  window.cncCapi = function (name, extra) {
    var id = (extra && extra.event_id) || Date.now() + '_' + Math.random().toString(36).slice(2, 11);
    if (sinMeta) return id;
    fbq('track', name, {}, { eventID: id });
    try { fetch('https://giuprrtfmblfcxlxpibk.supabase.co/functions/v1/meta-capi', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ event_name: name, event_id: id, url: location.href, fbp: leer('_fbp') || fbp, fbc: leer('_fbc') || fbc, external_id: visitante }, extra || {})) }); } catch (e) {}
    return id;
  };
})();
