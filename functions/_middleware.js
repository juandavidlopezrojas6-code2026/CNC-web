// Páginas reales del sitio: /<página> (ej. /morpheus8) sirven index.html con su propio
// título, descripción y canonical (el JS del navegador pinta la vista). Los datos salen de index.html
// (P, CAT y SEO), así que no hay que regenerar nada al editar la web. /sitemap.xml se arma aquí mismo.
const SUF = '', BASE = 'https://www.cncwellnessmedspa.com', FIN = ' en Greenacres, FL | C&C Wellness Med Spa';
const sl = n => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function paginas(html) {
  const g = re => JSON.parse(html.match(re)[1]);
  const P = g(/const P=(\[.*?\]);\n/s), CAT = g(/const CAT=(\{.*?\});\n/s), SEO = g(/const SEO=(\{.*?\});\n/s);
  const ruta = n => '/' + sl((SEO[n] || [n])[0]) + SUF, pg = {};
  pg['/acerca-de-nosotros' + SUF] = SEO['Acerca de nosotros'];
  pg['/tecnologia' + SUF] = SEO['Tecnología'];
  for (const c of P) {
    pg['/' + sl(c.t) + SUF] = SEO[c.t] || [c.t, CAT[c.t].d];
    for (const x of c.r) { const [t, d, extra] = SEO[x[0]] || [x[0], x[1]]; pg[ruta(x[0])] = [t, d, extra === 'noindex' ? extra : extra && ruta(extra)]; }
  }
  return pg;
}

let cache;
export async function onRequest({ request, next, env }) {
  const url = new URL(request.url), path = url.pathname.replace(/\/+$/, '');
  if (!path || path.includes('.') && path !== '/sitemap.xml') return next(); // inicio y archivos (img, css...) van directo
  if (!cache) { const html = await (await env.ASSETS.fetch(new URL('/', url))).text(); cache = { html, pg: paginas(html) }; }
  if (path === '/sitemap.xml') {
    const urls = ['/', ...Object.entries(cache.pg).filter(([, v]) => !v[2]).map(([k]) => k)];
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
  }
  const p = cache.pg[path];
  if (!p) return next();
  const [t, d, extra] = p, title = t + FIN, canon = BASE + (extra && extra !== 'noindex' ? extra : path);
  const set = (attr, v) => ({ element: e => e.setAttribute(attr, v) });
  return new HTMLRewriter()
    .on('title', { element: e => e.setInnerContent(title) })
    .on('meta[name="description"]', set('content', d))
    .on('meta[property="og:description"]', set('content', d))
    .on('meta[name="twitter:description"]', set('content', d))
    .on('meta[property="og:title"]', set('content', title))
    .on('meta[name="twitter:title"]', set('content', title))
    .on('meta[property="og:url"]', set('content', BASE + path))
    .on('link[rel="canonical"]', set('href', canon))
    .on('meta[name="robots"]', set('content', extra === 'noindex' ? 'noindex, follow' : 'index, follow, max-image-preview:large'))
    .transform(new Response(cache.html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
}
