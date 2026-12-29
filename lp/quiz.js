// Cuestionario de 6 preguntas + simulación IA antes/después (landing /simulacion-landing).
// La instrucción a la IA NO se arma aquí: la función simulacion-landing de Supabase la arma con las respuestas
// y los % de mejora realistas. ?demo=1 muestra el final sin llamar a la IA (para revisar el diseño).
(function () {
  var FN = 'https://giuprrtfmblfcxlxpibk.supabase.co/functions/v1/simulacion-landing';
  var KEY = 'sb_publishable_A8dUD2tNOsEra2ZndFeXGg_MIuH6siK';
  var WA = '15616152777';
  var V = (window.LP && window.LP.variant) || 'A', q = new URLSearchParams(location.search), DEMO = q.get('demo') === '1';
  var el = document.getElementById('quiz');
  var R = {}, path = [], i = 0, fotos = {}, sim = null, simId = null, puedeSim = true, datosP = null, simErr = null, enviado = false, vista = 'frente', modal = false;
  var estado = {};
  // Ilustración de línea (rostro de mujer) como guía de cada foto.
  var ICONO = {};
  ['frente', 'izquierdo', 'derecho', 'labios-frente', 'labios-lado'].forEach(function (k) { ICONO[k] = '<img class="guia" src="/img/guia-' + k + '.webp" alt="" aria-hidden="true">'; });
  // Labios (Juan, 20 dic): solo 2 fotos, de frente y de lado, con guías de labios.
  // Labios y armonización (Juan, 20 dic 20:00): solo 2 fotos, de frente y de lado.
  // Juan 22 dic: todos los caminos piden solo 2 fotos (frente y lado).
  function lados() { return [['frente', 'De frente'], ['lado', 'De lado']]; }
  function aspecto() { return R.camino === 'labios' ? 5 / 4 : 3 / 4; }
  function icono(k) { return ICONO[R.camino === 'labios' ? 'labios-' + k : k === 'lado' ? 'izquierdo' : k]; }

  var FILTRO = {
    A: { t: '¿Qué es eso que siempre te has querido regalar?', o: [['Una piel más uniforme y luminosa', 'piel'], ['Labios con más volumen', 'labios'], ['Un rostro más armónico (nariz, mentón, papada…)', 'armonizacion'], ['Un rostro más fresco y descansado', 'rejuvenecimiento']] },
    B: { t: '¿Qué te gustaría realzar de tu rostro?', o: [['Unificar el tono y suavizar cicatrices', 'piel'], ['Dar más volumen a mis labios', 'labios'], ['Armonizar una zona (nariz, mentón, papada…)', 'armonizacion'], ['Suavizar mis líneas de expresión', 'rejuvenecimiento']] }
  }[V];
  var TIEMPO = { k: 'tiempo', p: '¿Hace cuánto las tienes?', o: ['Menos de 1 año', 'De 1 a 5 años', 'Más de 5 años'] };
  var CAM = {
    piel: { n: 'Piel (manchas o cicatrices)', hecho: '¿Alguna vez te has hecho un tratamiento para manchas o cicatrices?', hint: 'Por ejemplo IPL, láser, Morpheus8 o peeling.', sabes: '¿Sabes qué es Morpheus8 o el IPL (luz pulsada)?',
      q3: { t: '¿Qué te gustaría mejorar?', k: 'tipo', o: ['Manchas', 'Cicatrices de acné', 'Las dos'] },
      q4: { t: 'Cuéntanos un poco más', g: [{ k: 'como', p: '¿Cómo son?', o: ['Superficiales, apenas se notan', 'Se notan a simple vista', 'Profundas o grandes'] }, TIEMPO] },
      esc: '¿Qué tan importante es para ti este cambio?' },
    labios: { n: 'Labios', hecho: '¿Alguna vez te has hecho relleno de labios?', sabes: '¿Sabes qué es el relleno de labios con ácido hialurónico?',
      q3: { t: '¿Qué te gustaría lograr?', k: 'meta', multi: 1, hint: 'Puedes elegir varias', o: ['Más volumen', 'Definir el contorno', 'Que los dos lados se vean parejos', 'Hidratarlos sin cambiar mucho el tamaño'] },
      q4: { t: '¿Cómo describirías tus labios hoy?', k: 'hoy', o: ['Delgados', 'Medianos', 'Me gustan, solo quiero un poco más'] },
      esc: '¿Qué tan importante es para ti este cambio?' },
    armonizacion: { n: 'Armonización facial', hecho: '¿Alguna vez te has hecho armonización facial o rellenos?', sabes: '¿Sabes qué es la armonización facial?',
      q3: { t: '¿Qué zonas te gustaría armonizar?', k: 'zonas', multi: 1, hint: 'Puedes elegir varias', o: ['Nariz', 'Pómulos', 'Cejas', 'Labios', 'Quijada', 'Mentón', 'Papada', 'Ojeras'] },
      q4: { texto: 'cambio' },
      esc: '¿Qué tan importante es para ti este cambio?' },
    rejuvenecimiento: { n: 'Rejuvenecimiento (líneas de expresión)', hecho: '¿Alguna vez te has puesto Botox?', sabes: '¿Sabes qué es el Botox y cómo suaviza las líneas?',
      q3: { t: '¿En qué zonas te gustaría suavizar las líneas?', k: 'zonas', multi: 1, hint: 'Puedes elegir varias', o: ['Frente', 'Entrecejo', 'Patas de gallo', 'Alrededor de la boca', 'Cuello'] },
      q4: { t: 'Cuéntanos un poco más', g: [{ k: 'como', p: '¿Cómo son tus líneas?', o: ['Solo se ven cuando hago gestos', 'Se ven un poco sin hacer gestos', 'Son profundas aun sin hacer gestos'] }, TIEMPO] },
      esc: '¿Qué tan importante es para ti este cambio?' }
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function arr(v) { return Array.isArray(v) ? v : v ? [v] : []; }
  function c() { return CAM[R.camino]; }

  // Pasos: hero, 1 filtro, 2 ¿alguna vez?, 3, 4, 5 escala (+ pop-up de datos), 6 fotos, cargando, final.
  function pasos() {
    var p = ['hero', 'filtro'];
    // Juan (28 dic): casi todos se iban en las fotos; ahora van al final, después de dejar los datos (el lead ya quedó).
    if (R.camino) p.push('hecho', 'q3', 'q4', 'escala', 'foto', 'cargando', 'final');
    return p;
  }
  var NUM = { filtro: 1, hecho: 2, q3: 3, q4: 4, escala: 5, foto: 6 };

  // Pestaña "Landing" del panel: a qué paso llega cada persona y qué responde (sin nombre, contacto, fotos ni texto libre).
  var PASO = { filtro: FILTRO.t, hecho: '¿Se ha hecho antes este tratamiento?', foto: 'Subir las 2 fotos', q3: '¿Qué le gustaría lograr?', q4: 'Detalles de su caso', escala: '¿Qué tan importante es este cambio?' }, vistos = {};
  function medir(tipo, d) { if (!DEMO && window.LPpaso) window.LPpaso(Object.assign({ event_type: tipo, servicio: R.camino ? c().n : null }, d)); }
  function medirPaso() { var s = path[i]; if (vistos[s]) return; vistos[s] = 1; if (NUM[s]) medir('quiz_step', { paso: NUM[s], pregunta: PASO[s] }); else if (s === 'final') medir('quiz_result'); }
  function medirRespuesta() {
    var s = path[i], k = !R.camino ? [] : s === 'filtro' ? ['camino'] : s === 'q3' ? [c().q3.k] : s === 'q4' ? (c().q4.g ? c().q4.g.map(function (g) { return g.k; }) : c().q4.k ? [c().q4.k] : []) : s === 'hecho' || s === 'escala' ? [s] : [];
    k.forEach(function (x) { arr(R[x]).forEach(function (v) { medir('quiz_answer', { paso: NUM[s], pregunta: PASO[s], respuesta: x === 'camino' ? c().n : String(v) }); }); });
  }

  function ir(d) { if (d > 0) medirRespuesta(); path = pasos(); i = Math.max(0, Math.min(path.length - 1, i + d)); medirPaso(); guardar(); pintar(); scrollTo(0, 0); }

  function opciones(k, o, multi) {
    var val = arr(R[k]);
    return '<div class="opts">' + o.map(function (x) {
      var label = Array.isArray(x) ? x[0] : x, v = Array.isArray(x) ? x[1] : x;
      return '<button type="button" class="opt' + (val.indexOf(v) > -1 ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(v) + '"' + (multi ? ' data-multi="1"' : '') + '>' + (multi ? '<span class="ck"></span>' : '') + esc(label) + '</button>';
    }).join('') + '</div>';
  }
  // Juan (20 dic 18:37): la barra avanza mucho al principio y poco al final, para que se queden.
  function cabeza(n) {
    return '<div class="prog"><button class="back" data-back>‹ Atrás</button><i><b style="width:' + [0, 30, 52, 68, 80, 90, 96][n] + '%"></b></i>' + n + ' de 6</div>';
  }
  function zonaTexto() { var z = arr(R.zonas); return z.length === 1 ? 'tu ' + z[0].toLowerCase() : 'esas zonas'; }

  function pintar() { el.innerHTML = vista_html(); if (path[i] === 'final') slider(); }
  function vista_html() {
    path = pasos();
    var s = path[i], h = '', n = NUM[s], listo = true, m = '';
    if (s === 'hero') {
      h = '<div class="hero-q"><span class="badge">Simulación con IA, gratis</span><h1>Responde y mira cómo se vería tu cambio</h1><p class="sub">En menos de 2 minutos, una simulación realista con IA.</p><div class="arch"><img src="/img/fam-rostro.webp" alt=""></div><button class="btn wa go" data-next>Empezar</button></div>';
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
    } else if (s === 'foto' && !puedeSim) {
      h = '<h2>' + esc((R.nombre || '').trim().split(' ')[0]) + ', ya recibimos tus datos</h2><div class="aviso" style="background:var(--teals);color:#1f3d3e">Ya generaste tus 2 simulaciones con este correo o celular. Andrea te muestra tu caso en tu valoración.</div>';
      listo = false;
    } else if (s === 'foto') {
      h = '<h2>Sube ' + lados().length + ' fotos para tu simulación</h2><p class="hint" style="margin-top:0">' + (R.camino === 'labios' ? 'Fotos de cerca de tus labios, sin labial. ' : '') + 'Con buena luz, sin filtros ni maquillaje fuerte. Tus fotos son privadas: solo las ve el equipo de C&amp;C.</p><div class="fotos' + (lados().length === 2 ? ' dos' : '') + '">' +
        lados().map(function (l) {
          var f = fotos[l[0]], er = estado[l[0]] && estado[l[0]].length > 12;
          return '<div class="foto">' + (f ? '<img src="' + f + '" alt="' + l[1] + '">' : icono(l[0])) + '<strong>' + l[1] + '</strong>' +
            (estado[l[0]] ? '<small' + (er ? ' class="err"' : '') + '>' + esc(estado[l[0]]) + '</small>' : f ? '<small>✓ Lista</small>' : '') +
            '<label class="subir">' + (f ? 'Cambiar' : 'Subir foto') + '<input type="file" accept="image/*" class="fi" aria-label="Subir foto ' + l[1] + '" data-foto="' + l[0] + '"></label></div>';
        }).join('') + '</div>';
      listo = lados().every(function (l) { return fotos[l[0]]; });
    } else if (s === 'cargando') {
      h = '<div class="cargando"><img class="ojo" src="/img/simbolo-teal.webp" alt=""><p class="eyebrow">Creando tu simulación con IA</p><h2>Estamos preparando tu antes y después…</h2><p class="hint">Toma menos de un minuto. No cierres esta página.</p></div>';
    } else if (s === 'final') {
      h = final();
    }
    // Juan (28 dic): apenas deja sus datos puede agendar sin hacer la simulación; el botón del final se queda.
    var agendar = s !== 'foto' ? '' : '<div class="aviso" style="margin-top:16px">¿Prefieres hablar directo con Andrea?<a class="btn wa" style="margin-top:10px" data-lead="whatsapp" href="' + waLink() + '" target="_blank" rel="noopener">Agendar mi cita</a></div>';
    if (modal && s === 'escala') {
      var ok = (R.nombre || '').trim().length > 1 && (R.telefono || '').replace(/\D/g, '').length >= 10 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((R.correo || '').replace(/\s/g, '')) && R.permiso && R.contacto;
      m = '<div class="modal" data-cerrar><div class="caja" role="dialog" aria-modal="true"><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button>' +
        '<p class="eyebrow" style="text-align:center">Casi listo</p><h2>Déjanos tus datos para preparar tu simulación</h2><p class="hint" style="margin:0 0 10px;text-align:center">Después subes 2 fotos y ves tu resultado.</p>' +
        '<input class="in" data-txt="nombre" placeholder="Tu nombre" autocomplete="name" value="' + esc(R.nombre || '') + '">' +
        '<input class="in" data-txt="telefono" placeholder="Tu teléfono (WhatsApp)" inputmode="tel" autocomplete="tel" value="' + esc(R.telefono || '') + '">' +
        '<input class="in" data-txt="correo" placeholder="Tu correo" type="email" autocomplete="email" value="' + esc(R.correo || '') + '">' +
        '<label class="perm"><input type="checkbox" data-chk="permiso"' + (R.permiso ? ' checked' : '') + '><span>Acepto que C&amp;C use mis fotos solo para esta simulación y me contacte sobre mi valoración. <a href="/#/politica-privacidad" target="_blank">Privacidad</a></span></label>' +
        '<button class="btn wa go" data-iniciar' + (ok ? '' : ' disabled') + '>Continuar</button></div></div>';
    }
    if (n) h = cabeza(n) + '<div class="q">' + h + '</div>';
    if (n && s !== 'filtro' && s !== 'hecho' && s !== 'sabes') {
      var sig = s === 'escala' ? 'Ver mi simulación' : s === 'foto' ? 'Ver mi simulación' : 'Siguiente';
      var dis = s === 'escala' ? !R.escala : !listo;
      if (!(s === 'foto' && !puedeSim)) h += '<button class="btn wa go" data-next' + (dis ? ' disabled' : '') + '>' + sig + '</button>';
      if (s === 'foto' && puedeSim) h += '<p class="note" style="text-align:center">Falta poco para ver tu resultado</p>';
    }
    return h + agendar + m;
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

  // Qué busca la persona, para el botón y el WhatsApp: así el equipo sabe a qué viene.
  function objetivo() {
    if (R.camino === 'piel') return R.tipo === 'Manchas' ? 'aclarar mis manchas' : R.tipo === 'Cicatrices de acné' ? 'suavizar mis cicatrices de acné' : 'manchas y cicatrices';
    return { labios: 'relleno de labios', armonizacion: 'armonización facial', rejuvenecimiento: 'suavizar mis líneas de expresión' }[R.camino] || 'mi valoración';
  }
  function resumen() {
    var p = ['Quiero agendar una valoración para ' + objetivo() + '.', 'Soy ' + (R.nombre || '').trim() + (sim ? ' e hice la simulación con IA en la web.' : ' y respondí la encuesta de la web.')];
    if (R.tipo) p.push('Quiero mejorar: ' + R.tipo + '.');
    if (R.zonas) p.push('Zonas: ' + arr(R.zonas).join(', ') + '.');
    if (R.meta) p.push('Busco: ' + arr(R.meta).join(', ') + '.');
    if (R.cambio) p.push('Me gustaría: ' + R.cambio.trim() + '.');
    if (R.como) p.push('Son: ' + R.como + (R.tiempo ? ', desde hace ' + R.tiempo.toLowerCase() : '') + '.');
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
    return '<ul class="trat" style="margin-top:12px">' + t.map(function (x) { return '<li><strong style="font-weight:500">' + x[0] + ':</strong> ' + x[1] + '</li>'; }).join('') + '</ul><p class="hint" style="margin-top:4px">Tiempos aproximados. Los resultados varían de persona a persona.</p>';
  }

  function waLink() { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(resumen()); }
  function final() {
    var t = sugeridos(), wa = waLink();
    var tabs = sim ? '<div class="tabs">' + lados().filter(function (l) { return sim[l[0]]; }).map(function (l) { return '<button type="button" class="opt' + (vista === l[0] ? ' on' : '') + '" data-vista="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' : '';
    var img = sim ? tabs + '<div class="ba" id="ba" style="aspect-ratio:' + (R.camino === 'labios' ? '5/4' : '3/4') + '"><img src="' + sim[vista] + '" alt="Simulación con IA"><div class="top"><img src="' + fotos[vista] + '" alt="Tu foto"></div><div class="line"></div><span class="tag" style="left:10px">Antes</span><span class="tag" style="right:10px">Simulación IA</span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y simulación"></div><p class="hint" style="text-align:center;margin-top:6px">Desliza para comparar</p>' + tiempos()
      : '<div class="aviso" style="background:var(--teals);color:#1f3d3e">' + esc(simErr || 'No pudimos hacer la simulación ahora.') + ' Andrea te la muestra en tu valoración.</div>';
    return '<div class="q"><p class="eyebrow" style="text-align:center">' + esc((R.nombre || '').trim().split(' ')[0]) + ', así se vería tu cambio</p>' + img +
      '<div class="aviso"><strong>Simulación con IA, no es un resultado real.</strong> Tu resultado depende de tu piel, tu cuerpo y lo que se defina en tu valoración.</div>' +
      '<h2 style="margin-top:18px">Tratamiento recomendado</h2><ul class="trat">' + t.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint" style="margin:0 0 14px">Sujeto a valoración: Andrea confirma si eres buena candidata antes de hacer nada.</p>' +
      '<a class="btn wa" data-lead="whatsapp" href="' + wa + '" target="_blank" rel="noopener">Agenda ahora tu valoración para ' + esc(objetivo()) + '</a><p class="note" style="text-align:center">Valoración $20, abonables a tu tratamiento</p></div>';
  }

  function slider() {
    var b = document.getElementById('ba'); if (!b) return;
    var r = b.querySelector('input'), top = b.querySelector('.top'), line = b.querySelector('.line'), im = top.querySelector('img');
    function set() { var w = b.clientWidth; top.style.width = r.value + '%'; line.style.left = r.value + '%'; im.style.width = w + 'px'; }
    r.addEventListener('input', set); addEventListener('resize', set); b.querySelector('img').onload = set; set();
  }

  // Reduce la foto a máx. 1024 px en JPEG. Prueba createImageBitmap (lee más formatos en Android) y si no, <img>.
  // El estado queda escrito en la tarjeta: en el celular no se ven errores de consola.
  // Busca la boca en la foto (detector de rostros de Google, se carga solo en el camino de labios).
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0', detector;
  function boca(src) {
    if (!detector) detector = new Function('u', 'return import(u)')(MP + '/vision_bundle.mjs').then(function (v) {
      return v.FilesetResolver.forVisionTasks(MP + '/wasm').then(function (fs) {
        return v.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'IMAGE' });
      });
    });
    var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    return Promise.race([detector.then(function (d) {
      var r = d.detect(src).detections[0], k = r && r.keypoints && r.keypoints[3];
      // ancho del recorte = 80% del ancho de la cara: labios grandes y algo de mentón y nariz
      return k ? { x: k.x * w, y: k.y * h, w: r.boundingBox.width * 0.8 } : null;
    }), new Promise(function (_, no) { setTimeout(no, 8000); })]);
  }

  function leerFoto(file, lado) {
    estado[lado] = 'Cargando…'; pintar();
    function dibujar(src, w, h) {
      if (R.camino === 'labios') return boca(src).then(function (m) { encuadrar(src, w, h, m); }, function () { encuadrar(src, w, h, null); });
      encuadrar(src, w, h, null);
    }
    // Ventana para encuadrar: arrastrar para mover, barra para acercar. En labios arranca centrada en la boca si se encontró.
    function encuadrar(src, w, h, m) {
      var a = aspecto(), max = Math.min(w, h * a), cw = m ? Math.min(max, Math.max(m.w, 80)) : max, cx = m ? m.x : w / 2, cy = m ? m.y : h / 2, p = null;
      var d = document.createElement('div'); d.className = 'modal';
      d.innerHTML = '<div class="caja" role="dialog" aria-modal="true"><h2>Encuadra tu foto</h2><p class="hint" style="margin:0 0 10px;text-align:center">Arrastra para mover y usa la barra para acercar.' + (R.camino === 'labios' ? ' Deja tus labios en el centro.' : ' Deja tu rostro en el centro.') + '</p>' +
        '<div class="encuadre" style="aspect-ratio:' + (a < 1 ? '3/4' : '5/4') + '"><canvas></canvas></div><input type="range" class="zoom" min="1" max="5" step="0.01" aria-label="Acercar o alejar">' +
        '<button type="button" class="btn wa go" data-usar>Usar esta foto</button><button type="button" class="btn otro" data-cancelar>Cancelar</button></div>';
      document.body.appendChild(d);
      var c = d.querySelector('canvas'), z = d.querySelector('.zoom'), ctx = c.getContext('2d');
      c.width = a < 1 ? 600 : 750; c.height = Math.round(c.width / a); z.value = max / cw;
      function dib() {
        cw = Math.min(max, cw); var ch = cw / a;
        cx = Math.max(cw / 2, Math.min(w - cw / 2, cx)); cy = Math.max(ch / 2, Math.min(h - ch / 2, cy));
        ctx.drawImage(src, cx - cw / 2, cy - ch / 2, cw, ch, 0, 0, c.width, c.height);
      }
      dib();
      z.oninput = function () { cw = max / z.value; dib(); };
      c.onpointerdown = function (e) { p = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); };
      c.onpointermove = function (e) { if (!p) return; var k = cw / c.clientWidth; cx -= (e.clientX - p.x) * k; cy -= (e.clientY - p.y) * k; p = { x: e.clientX, y: e.clientY }; dib(); };
      c.onpointerup = c.onpointercancel = function () { p = null; };
      d.querySelector('[data-usar]').onclick = function () { d.remove(); recortar(src, cx - cw / 2, cy - cw / a / 2, cw); };
      d.querySelector('[data-cancelar]').onclick = function () { d.remove(); delete estado[lado]; pintar(); };
    }
    function recortar(src, x, y, cw) {
      // Mismo formato que el antes/después (3:4 rostro, 5:4 labios): la IA devuelve el mismo y coinciden.
      var a = aspecto(), cv = document.createElement('canvas');
      cv.width = a < 1 ? 768 : 1024; cv.height = Math.round(cv.width / a);
      cv.getContext('2d').drawImage(src, x, y, cw, cw / a, 0, 0, cv.width, cv.height);
      fotos[lado] = cv.toDataURL('image/jpeg', 0.85); delete estado[lado]; guardar(); pintar();
    }
    function fallo(e) { estado[lado] = 'No pudimos leer esta foto. Prueba con otra (JPG o PNG) o una captura de pantalla.'; pintar(); }
    function conImg() {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { try { dibujar(img, img.naturalWidth, img.naturalHeight); } catch (e) { fallo(); } URL.revokeObjectURL(u); };
      img.onerror = fallo; img.src = u;
    }
    if (window.createImageBitmap) createImageBitmap(file).then(function (bm) { try { dibujar(bm, bm.width, bm.height); } catch (e) { conImg(); } }, conImg);
    else conImg();
  }

  // Si Android recarga la página al volver del selector de fotos, se retoma donde iba.
  function guardar() { try { sessionStorage.setItem('cnc_quiz', JSON.stringify({ R: R, i: i, fotos: fotos, simId: simId, puedeSim: puedeSim })); } catch (e) {} }
  try { var g = JSON.parse(sessionStorage.getItem('cnc_quiz') || 'null'); if (g && g.R && !DEMO) { R = g.R; fotos = g.fotos || {}; simId = g.simId || null; puedeSim = g.puedeSim !== false; path = pasos(); i = Math.min(g.i, Math.max(0, path.indexOf(simId ? 'foto' : 'escala'))); } } catch (e) {}

  function post(b) { return fetch(FN, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
  function cuerpo() {
    var datos = {}; Object.keys(R).forEach(function (k) { if (['nombre', 'telefono', 'correo'].indexOf(k) < 0) datos[k] = R[k]; });
    return { nombre: R.nombre.trim(), telefono: R.telefono.trim(), correo: R.correo.replace(/\s/g, ''), variante: V, respuestas: datos, visitante: (function () { try { return localStorage.getItem('cnc_visitor_id'); } catch (e) { return null; } })() };
  }
  // Juan (28 dic): al dejar los datos ya queda el lead (Supabase + GHL + Meta), aunque nunca suba las fotos.
  function enviarDatos() {
    if (simId || datosP) return;
    if (window.LPsend) window.LPsend('lead', 'formulario', { em: (R.correo || '').replace(/\s/g, ''), ph: R.telefono || '' });
    if (DEMO) { datosP = Promise.resolve(); return; }
    datosP = post(Object.assign({ accion: 'datos' }, cuerpo())).then(function (j) { if (j.ok && j.id) { simId = j.id; puedeSim = j.sim !== false; guardar(); if (path[i] === 'foto') pintar(); } }).catch(function () {});
  }
  function simular() {
    if (enviado) return; enviado = true;
    try { sessionStorage.removeItem('cnc_quiz'); } catch (e) {}
    if (DEMO) { setTimeout(function () { sim = fotos; listoSim(); }, 2500); return; }
    var f = {}; lados().forEach(function (l) { f[l[0]] = fotos[l[0]]; });
    // Si guardar los datos falló, se manda todo junto como antes (la función crea la fila y el contacto).
    (datosP || Promise.resolve()).then(function () { return post(simId ? { id: simId, fotos: f } : Object.assign(cuerpo(), { fotos: f })); })
      .then(function (j) { simId = j.id || simId; if (j.ok && j.imagenes && j.imagenes.frente) sim = j.imagenes; else simErr = j.error || null; if (!simErr && !sim) simErr = 'No pudimos hacer la simulación ahora.'; })
      .catch(function () { simErr = 'No pudimos hacer la simulación ahora.'; })
      .then(listoSim);
  }
  function listoSim() { if (path[i] === 'cargando') ir(1); }

  el.addEventListener('click', function (e) {
    // Juan 23 dic: clic en WhatsApp -> etiqueta "interesado" en su contacto de GoHighLevel.
    if (simId && e.target.closest && e.target.closest('[data-lead="whatsapp"]')) {
      try { fetch(FN, { method: 'POST', keepalive: true, headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'interesado', id: simId }) }); } catch (x) {}
    }
    if (e.target.hasAttribute('data-cerrar')) { modal = false; return pintar(); }
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-iniciar')) { modal = false; enviarDatos(); return ir(1); }
    if (t.hasAttribute('data-back')) return ir(-1);
    if (t.hasAttribute('data-vista')) { vista = t.getAttribute('data-vista'); return pintar(); }
    if (t.hasAttribute('data-next')) { if (path[i] === 'escala') { if (simId || datosP) return ir(1); modal = true; return pintar(); } if (path[i] === 'foto') simular(); return ir(1); }
    var k = t.getAttribute('data-k'); if (!k) return;
    var v = k === 'escala' ? +t.getAttribute('data-v') : t.getAttribute('data-v');
    if (t.hasAttribute('data-multi')) { var a = arr(R[k]).slice(), j = a.indexOf(v); if (j > -1) a.splice(j, 1); else a.push(v); R[k] = a; return pintar(); }
    if (k === 'camino' && R.camino !== v) R = { camino: v, nombre: R.nombre, telefono: R.telefono, correo: R.correo };
    R[k] = v;
    if (k === 'hecho' && v === 'Sí') delete R.sabes;
    if (k === 'escala' || path[i] === 'q4') return pintar(); // q4 puede tener 2 grupos: espera a "Siguiente"
    ir(1);
  });
  el.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-txt'); if (!k) return;
    R[k] = e.target.value; guardar();
    var sel = modal ? '[data-iniciar]' : '[data-next]', go = el.querySelector(sel), s = path[i];
    // Solo actualiza el botón: re-pintar mueve el cursor (en type=email no se puede restaurar).
    if (go && (s === 'q4' || modal)) { var t = document.createElement('div'); t.innerHTML = vista_html(); go.disabled = t.querySelector(sel).disabled; }
  });
  // Con el teclado abierto, deja visible el campo y el botón de iniciar.
  el.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('.modal')) setTimeout(function () { e.target.scrollIntoView({ block: 'center' }); }, 300); });
  el.addEventListener('change', function (e) {
    if (e.target.hasAttribute('data-foto') && e.target.files[0]) return leerFoto(e.target.files[0], e.target.getAttribute('data-foto'));
    var k = e.target.getAttribute('data-chk'); if (k) { R[k] = e.target.checked; if (k === 'permiso') R.contacto = R.permiso; var t = document.createElement('div'); t.innerHTML = vista_html(); var b = el.querySelector('[data-iniciar]'); if (b) b.disabled = t.querySelector('[data-iniciar]').disabled; }
  });
  pintar();
})();
