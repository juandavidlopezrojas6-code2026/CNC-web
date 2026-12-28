// Landings A/B: registra vistas y clics en analytics_events (Supabase CNC) para la pestaña "Landing" del panel.
// La página define antes: window.LP = { slug: 'armonizacion-facial', variant: 'A' }.
// Pixel y API de conversiones: lp/rastreo.js, que la página carga antes que este archivo.
(function () {
  var SB = 'https://giuprrtfmblfcxlxpibk.supabase.co/rest/v1/analytics_events';
  var KEY = 'sb_publishable_A8dUD2tNOsEra2ZndFeXGg_MIuH6siK';
  var LP = window.LP, q = new URLSearchParams(location.search);
  function id(store, k) { try { var v = store.getItem(k); if (!v) { v = crypto.randomUUID(); store.setItem(k, v); } return v; } catch (e) { return null; } }
  try { localStorage.setItem('cnc_ab_' + LP.slug, LP.variant.toLowerCase()); } catch (e) {}
  var base = {
    landing_slug: LP.slug, variant: LP.variant, visitor_id: id(localStorage, 'cnc_visitor_id'), session_id: id(sessionStorage, 'cnc_session_id'), is_test: window.cncTest,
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
