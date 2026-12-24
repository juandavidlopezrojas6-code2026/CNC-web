// Landings A/B: registra vistas y clics en analytics_events (Supabase CNC) para la pestaña "Landing" del panel.
// La página define antes: window.LP = { slug: 'armonizacion-facial', variant: 'A' }.
// Meta Pixel de C&C (Juan, 22 dic). PageView y Lead salen abajo con el mismo event_id que Supabase (sirve para la API de conversiones).
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1131419339928138');
// API de conversiones (función meta-capi en Supabase): mismo event_id que el Pixel para que Meta no cuente doble.
function cncCapi(name, extra) {
  var id = (extra && extra.event_id) || Date.now() + '_' + Math.random().toString(36).slice(2, 11), ck = function (k) { var m = document.cookie.match('(?:^|; )' + k + '=([^;]*)'); return m ? m[1] : ''; };
  var fbc = ck('_fbc'), fbclid = new URLSearchParams(location.search).get('fbclid'); if (!fbc && fbclid) fbc = 'fb.1.' + Date.now() + '.' + fbclid;
  if (window.fbq) fbq('track', name, {}, { eventID: id });
  try { fetch('https://giuprrtfmblfcxlxpibk.supabase.co/functions/v1/meta-capi', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ event_name: name, event_id: id, url: location.href, fbp: ck('_fbp'), fbc: fbc }, extra || {})) }); } catch (e) {}
  return id;
}
(function () {
  var SB = 'https://giuprrtfmblfcxlxpibk.supabase.co/rest/v1/analytics_events';
  var KEY = 'sb_publishable_A8dUD2tNOsEra2ZndFeXGg_MIuH6siK';
  var LP = window.LP, q = new URLSearchParams(location.search);
  function id(store, k) { try { var v = store.getItem(k); if (!v) { v = crypto.randomUUID(); store.setItem(k, v); } return v; } catch (e) { return null; } }
  function isTest() { try { if (q.get('test') === '1') localStorage.setItem('cnc_is_test', '1'); if (q.get('test') === '0') localStorage.removeItem('cnc_is_test'); return localStorage.getItem('cnc_is_test') === '1'; } catch (e) { return false; } }
  try { localStorage.setItem('cnc_ab_' + LP.slug, LP.variant.toLowerCase()); } catch (e) {}
  var base = {
    landing_slug: LP.slug, variant: LP.variant, visitor_id: id(localStorage, 'cnc_visitor_id'), session_id: id(sessionStorage, 'cnc_session_id'), is_test: isTest(),
    page_url: location.pathname + location.search,
    ad_name: q.get('ad') || q.get('ad_name') || q.get('utm_content'), campaign_name: q.get('campaign') || q.get('campaign_name') || q.get('utm_campaign'),
    adset_name: q.get('adset') || q.get('adset_name') || q.get('utm_term'), utm_source: q.get('utm_source') || q.get('src'), fbclid: q.get('fbclid')
  };
  function guardar(datos) {
    var row = Object.assign({}, base, datos, { event_id: Date.now() + '_' + Math.random().toString(36).slice(2, 11) });
    try { fetch(SB, { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) }); } catch (e) {}
    return row;
  }
  function send(event_type, service_id, user) {
    var row = guardar({ event_type: event_type, service_id: service_id });
    // Meta (Juan, 22 dic): Lead = dejó sus datos en el formulario; Contact = clic a WhatsApp o agendar. En Supabase ambos siguen como 'lead'.
    cncCapi(event_type !== 'lead' ? 'PageView' : service_id === 'formulario' ? 'Lead' : 'Contact', Object.assign({ event_id: row.event_id }, user || {}));
  }
  var name = 'Landing ' + LP.slug.split('-').map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join(' ') + ' ' + LP.variant;
  send('page_view', name);
  window.LPpaso = guardar; // pasos de la encuesta: solo Supabase, nunca a Meta
  window.LPsend = send; // el cuestionario marca el lead al dejar sus datos
  // Cada clic en WhatsApp o en agendar cuenta como "lead" (lo que el panel usa para la conversión).
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-lead]'); if (a) send('lead', a.getAttribute('data-lead')); });
})();
