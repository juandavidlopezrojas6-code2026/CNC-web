// Cuestionario de 7 preguntas + simulación IA antes/después (landing /simulacion-landing).
// La instrucción a la IA NO se arma aquí: la función simulacion-landing de Supabase la arma con las respuestas
// y los % de mejora realistas. ?demo=1 muestra el final sin llamar a la IA (para revisar el diseño).
(function () {
  var FN = 'https://giuprrtfmblfcxlxpibk.supabase.co/functions/v1/simulacion-landing';
  var KEY = 'sb_publishable_A8dUD2tNOsEra2ZndFeXGg_MIuH6siK';
  var WA = '15615178169';
  var V = (window.LP && window.LP.variant) || 'A', q = new URLSearchParams(location.search), DEMO = q.get('demo') === '1';
  var el = document.getElementById('quiz');
  // Registro en pantalla solo en modo prueba (?test=1): en el celular no hay consola para ver qué falla.
  var DBG = (function () { try { return localStorage.getItem('cnc_is_test') === '1'; } catch (e) { return false; } })(), dbg = null;
  function lg(m) {
    if (!DBG) return;
    if (!dbg) { dbg = document.createElement('pre'); dbg.id = 'dbg'; document.body.appendChild(dbg); lg(navigator.userAgent); }
    dbg.textContent += new Date().toTimeString().slice(0, 8) + ' ' + m + '\n';
  }
  if (DBG) {
    addEventListener('error', function (e) { lg('ERROR ' + e.message + ' @' + (e.lineno || '')); });
    addEventListener('unhandledrejection', function (e) { lg('PROMESA ' + (e.reason && e.reason.message || e.reason)); });
    ['touchstart', 'click', 'change'].forEach(function (t) {
      document.addEventListener(t, function (e) {
        var x = e.target; if (!x.closest || !x.closest('.fotos')) return;
        var f = x.files && x.files[0];
        lg(t + ' en ' + x.tagName.toLowerCase() + (x.getAttribute('data-foto') ? '[' + x.getAttribute('data-foto') + ']' : '') + (t === 'change' ? ' archivos=' + (x.files ? x.files.length : 'null') + (f ? ' ' + f.name + ' ' + f.type + ' ' + Math.round(f.size / 1024) + 'KB' : '') : ''));
      }, true);
    });
  }
  var R = {}, path = [], i = 0, fotos = {}, sim = null, simErr = null, enviado = false, vista = 'frente';
  var estado = {};
  // Íconos de línea (rostro de mujer) como guía de cada foto.
  var PERFIL = '<svg viewBox="0 0 80 100" class="ico" aria-hidden="true"><path d="M44 16c10 0 17 8 17 19l6 11-5 2c1 2 1 4-1 5 1 2 0 4-2 5 1 3-1 6-6 6l-2 3c-2 3-6 4-9 3l1 13"/><path d="M44 16c-17-1-28 12-26 30 2 14-4 26-8 38M28 24c-4 10-2 22 4 30 3 4 4 8 3 12l-3 12"/><path d="M37 41c-3 0-4 7 0 8M51 32c3-2 6-2 8 0M53 37h4M56 58c2 0 3-1 4-2"/></svg>';
  var ICONO = {
    frente: '<svg viewBox="0 0 80 100" class="ico" aria-hidden="true"><path d="M40 12c-16 0-24 12-24 28 0 18 10 34 24 34s24-16 24-34c0-16-8-28-24-28z"/><path d="M16 38c-6 14-6 34-2 50M64 38c6 14 6 34 2 50M18 30c8-2 16-8 22-16 6 8 14 14 22 16"/><path d="M28 40c3-2 6-2 9 0M43 40c3-2 6-2 9 0M31 45h3M46 45h3M40 46v10l-3 2M33 63c4 3 10 3 14 0"/></svg>',
    izquierdo: PERFIL.replace('class="ico"', 'class="ico" style="transform:scaleX(-1)"'),
    derecho: PERFIL
  };
  var LADOS = [['frente', 'De frente'], ['izquierdo', 'Lado izquierdo'], ['derecho', 'Lado derecho']];

  var FILTRO = {
    A: { t: '¿Qué es eso que siempre te has querido regalar?', o: [['Una piel sin manchas ni cicatrices', 'piel'], ['Labios con más volumen', 'labios'], ['Un rostro más armónico (nariz, mentón, papada…)', 'armonizacion'], ['Verme más joven, sin líneas tan marcadas', 'rejuvenecimiento']] },
    B: { t: '¿Qué es lo que más te molesta al mirarte al espejo?', o: [['Mis manchas o cicatrices de acné', 'piel'], ['Mis labios delgados', 'labios'], ['Alguna zona de mi rostro (nariz, mentón, papada…)', 'armonizacion'], ['Mis líneas de expresión son muy marcadas', 'rejuvenecimiento']] }
  }[V];
  var TIEMPO = { k: 'tiempo', p: '¿Hace cuánto las tienes?', o: ['Menos de 1 año', 'De 1 a 5 años', 'Más de 5 años'] };
  var CAM = {
    piel: { n: 'Piel (manchas o cicatrices)', hecho: '¿Alguna vez te has hecho un tratamiento para manchas o cicatrices?', hint: 'Por ejemplo IPL, láser, Morpheus8 o peeling.', sabes: '¿Sabes qué es Morpheus8 o el IPL (luz pulsada)?',
      q3: { t: '¿Qué te gustaría mejorar?', k: 'tipo', o: ['Manchas', 'Cicatrices de acné', 'Las dos'] },
      q4: { t: 'Cuéntanos un poco más', g: [{ k: 'como', p: '¿Cómo son?', o: ['Superficiales, apenas se notan', 'Se notan a simple vista', 'Profundas o grandes'] }, TIEMPO] },
      esc: '¿Qué tan insegura te hacen sentir?' },
    labios: { n: 'Labios', hecho: '¿Alguna vez te has hecho relleno de labios?', sabes: '¿Sabes qué es el relleno de labios con ácido hialurónico?',
      q3: { t: '¿Qué te gustaría lograr?', k: 'meta', multi: 1, hint: 'Puedes elegir varias', o: ['Más volumen', 'Definir el contorno', 'Que los dos lados se vean parejos', 'Hidratarlos sin cambiar mucho el tamaño'] },
      q4: { t: '¿Cómo describirías tus labios hoy?', k: 'hoy', o: ['Muy delgados', 'Medianos', 'Me gustan, solo quiero un poco más'] },
      esc: '¿Qué tan insegura te hacen sentir tus labios?' },
    armonizacion: { n: 'Armonización facial', hecho: '¿Alguna vez te has hecho armonización facial o rellenos?', sabes: '¿Sabes qué es la armonización facial?',
      q3: { t: '¿Qué zonas te gustaría armonizar?', k: 'zonas', multi: 1, hint: 'Puedes elegir varias', o: ['Nariz', 'Pómulos', 'Cejas', 'Labios', 'Quijada', 'Mentón', 'Papada', 'Ojeras'] },
      q4: { texto: 'cambio' },
      esc: '¿Qué tan insegura te hace sentir?' },
    rejuvenecimiento: { n: 'Rejuvenecimiento (líneas de expresión)', hecho: '¿Alguna vez te has puesto Botox?', sabes: '¿Sabes qué es el Botox y cómo suaviza las líneas?',
      q3: { t: '¿Dónde te molestan más las líneas?', k: 'zonas', multi: 1, hint: 'Puedes elegir varias', o: ['Frente', 'Entrecejo', 'Patas de gallo', 'Alrededor de la boca', 'Cuello'] },
      q4: { t: 'Cuéntanos un poco más', g: [{ k: 'como', p: '¿Cómo son tus líneas?', o: ['Solo se ven cuando hago gestos', 'Se ven un poco sin hacer gestos', 'Son profundas aun sin hacer gestos'] }, TIEMPO] },
      esc: '¿Qué tan insegura te hacen sentir?' }
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function arr(v) { return Array.isArray(v) ? v : v ? [v] : []; }
  function c() { return CAM[R.camino]; }

  // Pasos: hero, 1 filtro, 2 ¿alguna vez? (+ ¿sabes qué es? si dice no), 3, 4, 5 escala, 6 foto y datos, 7 cuándo, final.
  function pasos() {
    var p = ['hero', 'filtro'];
    if (R.camino) { p.push('hecho'); if (R.hecho === 'No') p.push('sabes'); p.push('q3', 'q4', 'escala', 'foto', 'cuando', 'final'); }
    return p;
  }
  var NUM = { filtro: 1, hecho: 2, sabes: 2, q3: 3, q4: 4, escala: 5, foto: 6, cuando: 7 };

  function ir(d) { path = pasos(); i = Math.max(0, Math.min(path.length - 1, i + d)); guardar(); pintar(); scrollTo(0, 0); }

  function opciones(k, o, multi) {
    var val = arr(R[k]);
    return '<div class="opts">' + o.map(function (x) {
      var label = Array.isArray(x) ? x[0] : x, v = Array.isArray(x) ? x[1] : x;
      return '<button type="button" class="opt' + (val.indexOf(v) > -1 ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(v) + '"' + (multi ? ' data-multi="1"' : '') + '>' + (multi ? '<span class="ck"></span>' : '') + esc(label) + '</button>';
    }).join('') + '</div>';
  }
  function cabeza(n) {
    return '<div class="prog"><button class="back" data-back>‹ Atrás</button><i><b style="width:' + (n / 7 * 100) + '%"></b></i>' + n + ' de 7</div>';
  }
  function zonaTexto() { var z = arr(R.zonas); return z.length === 1 ? 'tu ' + z[0].toLowerCase() : 'esas zonas'; }

  function pintar() {
    path = pasos();
    var s = path[i], h = '', n = NUM[s], listo = true;
    if (s === 'hero') {
      h = '<div class="hero-q"><span class="badge">Simulación con IA, gratis</span><h1>Responde 7 preguntas y mira cómo se vería tu cambio</h1><p class="sub">Toma menos de 2 minutos. Al final subes 3 fotos y la IA te muestra una simulación realista.</p><div class="arch" style="max-width:230px;margin:0 auto 18px"><img src="/img/fam-rostro.webp" alt=""></div><button class="btn wa go" data-next>Empezar</button><p class="note">Valoración $20, abonable a tu tratamiento</p></div>';
    } else if (s === 'filtro') {
      h = '<h1>' + FILTRO.t + '</h1>' + opciones('camino', FILTRO.o);
    } else if (s === 'hecho') {
      h = '<h2>' + c().hecho + '</h2>' + (c().hint ? '<p class="hint" style="margin-top:0">' + c().hint + '</p>' : '') + opciones('hecho', ['Sí', 'No']);
    } else if (s === 'sabes') {
      h = '<h2>' + c().sabes + '</h2>' + opciones('sabes', ['Sí', 'Más o menos', 'No, quiero saber']);
    } else if (s === 'q3') {
      var a = c().q3; h = '<h2>' + a.t + '</h2>' + (a.hint ? '<p class="hint" style="margin-top:0">' + a.hint + '</p>' : '') + opciones(a.k, a.o, a.multi);
      listo = arr(R[a.k]).length > 0;
    } else if (s === 'q4') {
      var b = c().q4;
      if (b.texto) {
        h = '<h2>¿Qué te gustaría cambiar de ' + esc(zonaTexto()) + '?</h2><p class="hint" style="margin-top:0">Con tus palabras, corto. Ej.: "la punta de la nariz un poco más arriba".</p><textarea maxlength="200" data-txt="cambio" placeholder="Escribe aquí">' + esc(R.cambio || '') + '</textarea>';
        listo = (R.cambio || '').trim().length > 2;
      } else if (b.g) {
        h = '<h2>' + b.t + '</h2>' + b.g.map(function (g) { return '<div class="grp"><p>' + g.p + '</p>' + opciones(g.k, g.o) + '</div>'; }).join('');
        listo = b.g.every(function (g) { return R[g.k]; });
      } else { h = '<h2>' + b.t + '</h2>' + opciones(b.k, b.o); listo = !!R[b.k]; }
    } else if (s === 'escala') {
      h = '<h2>' + c().esc + '</h2><p class="hint" style="margin-top:0">Del 1 al 5</p><div class="scale opts">' + [1, 2, 3, 4, 5].map(function (x) { return '<button type="button" class="opt' + (R.escala === x ? ' on' : '') + '" data-k="escala" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div><div class="scale-l"><span>Casi nada</span><span>Muchísimo</span></div>';
    } else if (s === 'foto') {
      h = '<h2>Sube 3 fotos y mira tu simulación</h2><p class="hint" style="margin-top:0">Con buena luz, sin filtros ni maquillaje fuerte. Tus fotos son privadas: solo las ve el equipo de C&amp;C.</p><div class="fotos">' +
        LADOS.map(function (l) {
          var f = fotos[l[0]], er = estado[l[0]] && estado[l[0]].length > 12;
          // Input nativo y visible, sin label ni trucos: es lo que abre la galería en cualquier celular.
          return '<div class="foto">' + (f ? '<img src="' + f + '" alt="' + l[1] + '">' : ICONO[l[0]]) + '<strong>' + l[1] + '</strong>' +
            (estado[l[0]] ? '<small' + (er ? ' class="err"' : '') + '>' + esc(estado[l[0]]) + '</small>' : f ? '<small>✓ Lista</small>' : '') +
            '<input type="file" accept="image/*" class="fi" aria-label="Subir foto ' + l[1] + '" data-foto="' + l[0] + '"></div>';
        }).join('') + '</div>' +
        '<input class="in" data-txt="nombre" placeholder="Tu nombre" autocomplete="name" value="' + esc(R.nombre || '') + '">' +
        '<input class="in" data-txt="telefono" placeholder="Tu teléfono (WhatsApp)" inputmode="tel" autocomplete="tel" value="' + esc(R.telefono || '') + '">' +
        '<input class="in" data-txt="correo" placeholder="Tu correo" type="email" autocomplete="email" value="' + esc(R.correo || '') + '">' +
        '<label class="perm"><input type="checkbox" data-chk="permiso"' + (R.permiso ? ' checked' : '') + '> Autorizo a C&amp;C a usar mis fotos solo para hacer esta simulación y revisarla en mi valoración. No se publica.</label>' +
        '<label class="perm"><input type="checkbox" data-chk="contacto"' + (R.contacto ? ' checked' : '') + '> Acepto que C&amp;C me escriba por WhatsApp, mensaje o correo sobre mi valoración.</label>';
      listo = !!(fotos.frente && fotos.izquierdo && fotos.derecho && (R.nombre || '').trim().length > 1 && (R.telefono || '').replace(/\D/g, '').length >= 10 && /\S+@\S+\.\S+/.test(R.correo || '') && R.permiso && R.contacto);
    } else if (s === 'cuando') {
      h = '<p class="eyebrow" style="text-align:center">' + (sim || simErr ? '¡Tu simulación está lista!' : 'Estamos preparando tu simulación…') + '</p>' + (sim || simErr ? '' : '<div class="spin"></div>') +
        '<h2>Mientras tanto, ¿cuándo te gustaría empezar?</h2>' + opciones('cuando', ['Lo antes posible', 'Este mes', 'En 1 a 3 meses', 'Solo estoy explorando']);
    } else if (s === 'final') {
      h = final();
    }
    if (n) h = cabeza(n) + '<div class="q">' + h + '</div>';
    if (n && s !== 'filtro' && s !== 'hecho' && s !== 'sabes') {
      var sig = s === 'foto' ? 'Ver mi simulación' : s === 'cuando' ? ((sim || simErr) ? 'Ver mi resultado' : 'Esperando tu simulación…') : 'Siguiente';
      var dis = s === 'cuando' ? !(R.cuando && (sim || simErr)) : s === 'escala' ? !R.escala : !listo;
      h += '<button class="btn wa go" data-next' + (dis ? ' disabled' : '') + '>' + sig + '</button>';
    }
    el.innerHTML = h;
    if (s === 'final') slider();
  }

  function sugeridos() {
    var t = [], z = arr(R.zonas), tipo = R.tipo;
    if (R.camino === 'piel') {
      if (tipo !== 'Cicatrices de acné') t.push('IPL Photofacial (Lumecca) para aclarar manchas');
      if (tipo !== 'Manchas') t.push('Morpheus8 para suavizar cicatrices de acné');
    } else if (R.camino === 'labios') t.push('Relleno de labios con ácido hialurónico');
    else if (R.camino === 'armonizacion') {
      var m = { Nariz: 'Rinomodelación con ácido hialurónico', Pómulos: 'Relleno de pómulos', Cejas: 'Botox para elevar las cejas', Labios: 'Relleno de labios', Quijada: 'Relleno para definir la quijada', Mentón: 'Relleno de mentón', Papada: 'Morpheus8 o Forma para la papada', Ojeras: 'Relleno de ojeras' };
      z.forEach(function (x) { if (m[x]) t.push(m[x]); });
    } else {
      t.push('Botox o Xeomin para suavizar las líneas');
      if (R.como && R.como.indexOf('profundas') > -1) t.push('Morpheus8 o Sculptra para mejorar la firmeza');
    }
    return t;
  }

  function resumen() {
    var p = ['Hice la simulación con IA en la web.', 'Soy ' + (R.nombre || '').trim() + '.', 'Me interesa: ' + c().n + '.'];
    if (R.tipo) p.push('Quiero mejorar: ' + R.tipo + '.');
    if (R.zonas) p.push('Zonas: ' + arr(R.zonas).join(', ') + '.');
    if (R.meta) p.push('Busco: ' + arr(R.meta).join(', ') + '.');
    if (R.cambio) p.push('Me gustaría: ' + R.cambio.trim() + '.');
    if (R.como) p.push('Son: ' + R.como + (R.tiempo ? ', desde hace ' + R.tiempo.toLowerCase() : '') + '.');
    p.push('Quiero agendar mi valoración de $20.');
    return 'Hola C&C 🤍 ' + p.join(' ');
  }

  // Tiempos según datos oficiales y estudios (ver función simulacion-landing). Siempre aproximados.
  function tiempos() {
    var t = [], tipo = R.tipo, z = arr(R.zonas);
    if (R.camino === 'piel') {
      if (tipo !== 'Cicatrices de acné') t.push(['Manchas (IPL Lumecca)', 'Cambio aproximado en 6 a 12 semanas, con unas 3 sesiones cada 3 a 4 semanas.']);
      if (tipo !== 'Manchas') t.push(['Cicatrices (Morpheus8)', 'Cambio aproximado 1 a 3 meses después de la última sesión, con 2 a 6 sesiones, una al mes.']);
    } else if (R.camino === 'rejuvenecimiento') {
      t.push(['Líneas (Botox o Xeomin)', 'Cambio aproximado en 2 semanas, con 1 sesión. Dura de 3 a 4 meses.']);
    } else {
      if (R.camino === 'labios' || z.some(function (x) { return x !== 'Cejas' && x !== 'Papada'; })) t.push(['Ácido hialurónico', 'Se nota desde el primer día; el resultado final, en unas 2 semanas, con 1 sesión.']);
      if (z.indexOf('Cejas') > -1) t.push(['Cejas (Botox)', 'Cambio aproximado en 2 semanas, con 1 sesión.']);
      if (z.indexOf('Papada') > -1) t.push(['Papada (Morpheus8 o Forma)', 'Cambio aproximado en 3 meses, con varias sesiones según tu valoración.']);
    }
    return '<ul class="trat" style="margin-top:12px">' + t.map(function (x) { return '<li><strong style="font-weight:500">' + x[0] + ':</strong> ' + x[1] + '</li>'; }).join('') + '</ul>';
  }

  function final() {
    var t = sugeridos(), wa = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(resumen());
    var tabs = sim ? '<div class="tabs">' + LADOS.filter(function (l) { return sim[l[0]]; }).map(function (l) { return '<button type="button" class="opt' + (vista === l[0] ? ' on' : '') + '" data-vista="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' : '';
    var img = sim ? tabs + '<div class="ba" id="ba"><img src="' + sim[vista] + '" alt="Simulación con IA"><div class="top"><img src="' + fotos[vista] + '" alt="Tu foto"></div><div class="line"></div><span class="tag" style="left:10px">Antes</span><span class="tag" style="right:10px">Simulación IA</span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y simulación"></div><p class="hint" style="text-align:center;margin-top:6px">Desliza para comparar</p>' + tiempos()
      : '<div class="aviso" style="background:var(--teals);color:#1f3d3e">' + esc(simErr || 'No pudimos hacer la simulación ahora.') + ' Andrea te la muestra en tu valoración.</div>';
    return '<div class="q"><p class="eyebrow" style="text-align:center">' + esc((R.nombre || '').trim().split(' ')[0]) + ', así se vería tu cambio</p>' + img +
      '<div class="aviso"><strong>Simulación con IA, no es un resultado real.</strong> Tu resultado depende de tu piel, tu cuerpo y lo que se defina en tu valoración.</div>' +
      '<h2 style="margin-top:18px">Tratamientos sugeridos</h2><ul class="trat">' + t.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint" style="margin:0 0 14px">Sujeto a valoración: Andrea confirma si eres buena candidata antes de hacer nada.</p>' +
      '<a class="btn wa" data-lead="whatsapp" href="' + wa + '" target="_blank" rel="noopener">Agenda tu valoración por $20, abonables a tu tratamiento</a></div>';
  }

  function slider() {
    var b = document.getElementById('ba'); if (!b) return;
    var r = b.querySelector('input'), top = b.querySelector('.top'), line = b.querySelector('.line'), im = top.querySelector('img');
    function set() { var w = b.clientWidth; top.style.width = r.value + '%'; line.style.left = r.value + '%'; im.style.width = w + 'px'; }
    r.addEventListener('input', set); addEventListener('resize', set); b.querySelector('img').onload = set; set();
  }

  // Reduce la foto a máx. 1024 px en JPEG. Prueba createImageBitmap (lee más formatos en Android) y si no, <img>.
  // El estado queda escrito en la tarjeta: en el celular no se ven errores de consola.
  function leerFoto(file, lado) {
    lg('leer ' + lado);
    estado[lado] = 'Cargando…'; pintar();
    function dibujar(src, w, h) {
      var k = Math.min(1, 1024 / Math.max(w, h)), cv = document.createElement('canvas');
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
      fotos[lado] = cv.toDataURL('image/jpeg', 0.85); lg('lista ' + lado + ' ' + w + 'x' + h); delete estado[lado]; guardar(); pintar();
    }
    function fallo(e) { lg('no se pudo leer ' + lado + ' ' + (e && e.message || '')); estado[lado] = 'No pudimos leer esta foto. Prueba con otra (JPG o PNG) o una captura de pantalla.'; pintar(); }
    function conImg() {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { try { dibujar(img, img.naturalWidth, img.naturalHeight); } catch (e) { fallo(); } URL.revokeObjectURL(u); };
      img.onerror = fallo; img.src = u;
    }
    if (window.createImageBitmap) createImageBitmap(file).then(function (bm) { try { dibujar(bm, bm.width, bm.height); } catch (e) { lg('bitmap dibujar ' + e.message); conImg(); } }, function (e) { lg('bitmap no ' + (e && e.message)); conImg(); });
    else conImg();
  }

  // Si Android recarga la página al volver del selector de fotos, se retoma donde iba.
  function guardar() { try { sessionStorage.setItem('cnc_quiz', JSON.stringify({ R: R, i: i, fotos: fotos })); } catch (e) {} }
  try { var g = JSON.parse(sessionStorage.getItem('cnc_quiz') || 'null'); if (g && g.R && !DEMO) { R = g.R; fotos = g.fotos || {}; path = pasos(); i = Math.min(g.i, Math.max(0, path.indexOf('foto'))); } } catch (e) {}

  function simular() {
    if (enviado) return; enviado = true;
    try { sessionStorage.removeItem('cnc_quiz'); } catch (e) {}
    if (window.LPsend) window.LPsend('lead', 'formulario');
    if (DEMO) { setTimeout(function () { sim = fotos; if (path[i] === 'cuando') pintar(); }, 1500); return; }
    var datos = {}; Object.keys(R).forEach(function (k) { if (['nombre', 'telefono', 'correo'].indexOf(k) < 0) datos[k] = R[k]; });
    fetch(FN, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: R.nombre.trim(), telefono: R.telefono.trim(), correo: R.correo.trim(), variante: V, respuestas: datos, fotos: fotos, visitante: (function () { try { return localStorage.getItem('cnc_visitor_id'); } catch (e) { return null; } })() }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok && j.imagenes && j.imagenes.frente) sim = j.imagenes; else simErr = j.error || null; if (!simErr && !sim) simErr = 'No pudimos hacer la simulación ahora.'; })
      .catch(function () { simErr = 'No pudimos hacer la simulación ahora.'; })
      .then(function () { if (path[i] === 'cuando') pintar(); });
  }

  el.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-back')) return ir(-1);
    if (t.hasAttribute('data-vista')) { vista = t.getAttribute('data-vista'); return pintar(); }
    if (t.hasAttribute('data-next')) { if (path[i] === 'foto') simular(); return ir(1); }
    var k = t.getAttribute('data-k'); if (!k) return;
    var v = k === 'escala' ? +t.getAttribute('data-v') : t.getAttribute('data-v');
    if (t.hasAttribute('data-multi')) { var a = arr(R[k]).slice(), j = a.indexOf(v); if (j > -1) a.splice(j, 1); else a.push(v); R[k] = a; return pintar(); }
    if (k === 'camino' && R.camino !== v) R = { camino: v, nombre: R.nombre, telefono: R.telefono, correo: R.correo };
    R[k] = v;
    if (k === 'hecho' && v === 'Sí') delete R.sabes;
    if (k === 'cuando' || k === 'escala' || path[i] === 'q4') return pintar(); // q4 puede tener 2 grupos: espera a "Siguiente"
    ir(1);
  });
  el.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-txt'); if (!k) return;
    R[k] = e.target.value; guardar();
    var go = el.querySelector('[data-next]'), s = path[i];
    if (go && (s === 'q4' || s === 'foto')) { var pos = e.target.selectionStart; pintar(); var n = el.querySelector('[data-txt="' + k + '"]'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} }
  });
  el.addEventListener('change', function (e) {
    if (e.target.hasAttribute('data-foto') && e.target.files[0]) return leerFoto(e.target.files[0], e.target.getAttribute('data-foto'));
    var k = e.target.getAttribute('data-chk'); if (k) { R[k] = e.target.checked; pintar(); }
  });
  pintar();
})();
