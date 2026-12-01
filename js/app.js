/* LexMind · lógica del sitio.
   Menú lateral con árbol, barra superior por sección, tema claro/oscuro, buscador global (Ctrl+K),
   carga con esqueleto y render de cada página (incluyendo Horarios de reingreso y Programa completo). */
(function () {
  var D = window.LEX;
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };
  var limpiarFuente = function (t) {
    var s = String(t || "");
    s = s.replace(/\b(?:Recuperado\s+de|Disponible\s+en|Consultado\s+en|Obtenido\s+de|Tomado\s+de|Enlace\s*:?)\s*:?\s*/gi, "");
    s = s.replace(/https?:\/\/[^\s<>"')]+(?:\s+(?:[a-z0-9_?&=%#/-]{1,24}\.(?:pdf|html?|php|aspx?|jsp)|[0-9]{1,5}(?=\.)|f(?=\s)))?/gi, "");
    s = s.replace(/\bwww\.[^\s<>"')]+/gi, "");
    s = s.split(/\s+/).filter(function (w) {
      if (!w) return false;
      if ((w.match(/\//g) || []).length >= 2 && !/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(w)) return false;
      if (/^[a-z0-9._-]*\/[a-z0-9._?&=%#/-]*(?:\.(?:pdf|html?|php|aspx?)|[?=&]|-[a-z0-9-]{4,})/i.test(w)) return false;
      if (/[?=&]|_[a-z0-9]{4,}/i.test(w)) return false;
      if (/^n\d+\.\d+$/i.test(w)) return false;
      if (/^(?:ISSN|DOI):?$/i.test(w)) return false;
      return true;
    }).join(" ");
    s = s.replace(/\s+y\s*(?=[.,;]|$)/gi, "");
    s = s.replace(/\s+([.,;:])/g, "$1");
    s = s.replace(/[,;:]\s*\./g, ".");
    s = s.replace(/\.{2,}/g, ".");
    s = s.replace(/\s{2,}/g, " ").replace(/^[\s,;.\-]+|[\s,;\-]+$/g, "");
    return s;
  };
  var renderFuentesTexto = function (arr) {
    var limpias = (arr || []).map(limpiarFuente).filter(Boolean);
    if (!limpias.length) return '<p class="muted">Sin fuentes de información registradas.</p>';
    return '<ul class="foot-refs">' + limpias.map(function (ref) {
      return "<li>" + esc(ref) + "</li>";
    }).join("") + "</ul>";
  };
  var cargarProgramas = function (cb) {
    if (window.LEX_PROGRAMAS) { cb(window.LEX_PROGRAMAS); return; }
    var sc = document.createElement("script");
    sc.src = "js/programas.js";
    sc.onload = function () { cb(window.LEX_PROGRAMAS || {}); };
    sc.onerror = function () { cb({}); };
    document.body.appendChild(sc);
  };
  var norm = function (s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  var plural = function (n, a, b) { return n + " " + (n === 1 ? a : b); };
  var semLabel = function (n) { return typeof n === "number" ? "Semestre " + n : n; };
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var ss = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var reducir = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---------- Datos derivados ---------- */
  D.materias = [];
  D.semestres.forEach(function (s) {
    s.materias.forEach(function (r) {
      var pf = (D.perfiles || {})[r[0]] || {}, a = Object.assign({}, pf, D.activas[r[0]] || {}), e = D.estructura[r[0]] || {};
      var ruta = e.slug ? "guias/" + e.sem + "/" + e.slug + "/" : a.ruta;
      D.materias.push({
        clave: r[0], nombre: r[1], creditos: r[2], semestre: s.n,
        slug: e.slug || a.slug || r[0].toLowerCase(), ruta: ruta, guias: a.guias || [],
        programaUrl: e.pdf ? D.buildSubjectPdfUrl(D.carrera, r[0]) : undefined,
        completo: !!a.completo,
        cronograma: a.cronograma || [],
        foto: a.foto,
        area: a.area, recursos: a.recursos || [], descripcion: a.descripcion, competencias: a.competencias || [], unidades: a.unidades || []
      });
    });
  });
  var porSlug = function (s) { return D.materias.filter(function (m) { return m.slug === s; })[0]; };
  var porClave = function (c) {
    if (!c) return null;
    var k = String(c).trim().toUpperCase();
    return D.materias.filter(function (m) { return m.clave.toUpperCase() === k; })[0];
  };
  var urlMateria = function (m, g) { return "materia.html?m=" + m.slug + (g ? "&g=" + g.carpeta : ""); };
  var urlPrograma = function (m) { return "programa.html?id=" + encodeURIComponent(m.clave); };
  var fotoUrl = function (m, w) { return "https://images.unsplash.com/" + m.foto.id + "?auto=format&fit=crop&w=" + w + "&q=70"; };
  var foto = function (m, w, cls) {
    if (!m.foto) return "";
    return '<div class="ph sk ' + (cls || "") + '"><img class="ld" src="' + fotoUrl(m, w) + '" alt=""></div>';
  };

  var params = new URLSearchParams(location.search);
  var cur = porClave(params.get("id")) || porSlug(params.get("m"));
  var curG = cur && cur.guias.filter(function (g) { return g.carpeta === params.get("g"); })[0];
  if (page === "materia" && curG) document.body.classList.add("is-guide");

  /* ---------- Tema claro / oscuro ---------- */
  var root = document.documentElement;
  var tema = function () { return root.dataset.theme === "dark" ? "dark" : "light"; };
  var etiquetaTema = function () {
    var b = $("#theme");
    if (!b) return;
    var esOscuro = tema() === "dark";
    var ico = esOscuro
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    b.innerHTML = ico + "<span>" + (esOscuro ? "Modo claro" : "Modo oscuro") + "</span>";
  };
  var cambiarTema = function () {
    root.classList.add("tt");
    root.dataset.theme = tema() === "dark" ? "light" : "dark";
    ls.set("lx-theme", root.dataset.theme);
    etiquetaTema();
    setTimeout(function () { root.classList.remove("tt"); }, 320);
  };

  /* ---------- Esqueletos: imágenes y marcos ---------- */
  var listo = function (el) { el.classList.remove("ld"); if (el.parentNode) el.parentNode.classList.remove("sk"); };
  document.addEventListener("load", function (e) {
    var t = e.target;
    if (t && (t.tagName === "IMG" || t.tagName === "IFRAME") && t.classList.contains("ld")) listo(t);
  }, true);
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.classList.contains("ld")) {
      var p = t.parentNode; p.classList.remove("sk"); p.classList.add("noimg"); t.remove();
    }
  }, true);
  var revisar = function (r) {
    $$("img.ld", r).forEach(function (i) { if (i.complete && i.naturalWidth) listo(i); });
  };

  /* ---------- Menú lateral ---------- */
  var navItem = function (k, href, txt) {
    var active = k === page || (k === "materia" && page === "programa");
    return '<a href="' + href + '"' + (active ? ' class="on" aria-current="page"' : "") + "><span>" + txt + "</span></a>";
  };
  var saved = ss.get("lx-tree") || {};
  var det = function (id, abierto, titulo, cuerpo, cls, forzado) {
    var open = forzado ? true : (id in saved ? saved[id] : abierto);
    return '<details data-id="' + id + '"' + (cls ? ' class="' + cls + '"' : "") + (open ? " open" : "") +
      "><summary>" + titulo + '</summary><div class="lv">' + cuerpo + "</div></details>";
  };
  var arbol = function () {
    var movil = window.matchMedia("(max-width:860px)").matches;
    var cp = D.semestres.map(function (s) {
      var ms = D.materias.filter(function (m) { return m.semestre === s.n; });
      var cuerpo = ms.map(function (m) {
        return '<a class="' + (m.guias.length ? "" : "off") + (m === cur ? " on" : "") + '" href="' + urlMateria(m) + '">' + esc(m.nombre) + "</a>";
      }).join("");
      return det("s-" + s.n, false, semLabel(s.n), cuerpo, "", !!(cur && cur.semestre === s.n));
    }).join("");
    var otras = D.carreras.filter(function (c) { return !c.activa; }).map(function (c) {
      return '<span class="item off">' + esc(c.nombre.replace("Licenciatura en ", "")) + "</span>";
    }).join("");
    return det("root", !movil, "Pregrado", det("cp", true, esc(D.carrera.nombre), cp) + otras, "root");
  };

  var side = $("#side");
  if (side) {
    side.innerHTML =
      '<div class="side-head">' +
        '<a class="brand" href="index.html" aria-label="LexMind, inicio"><img class="brand-iso" src="assets/img/isotipo.svg" alt=""><img class="brand-logo on-dark" src="assets/img/logo.svg" alt="LexMind"><img class="brand-logo on-light" src="assets/img/logo-dark.svg" alt="LexMind"></a>' +
      "</div>" +
      '<div class="side-scroll"><div class="sec-label">Principal</div>' +
      '<nav class="nav" aria-label="Principal">' + navItem("home", "index.html", "Inicio") + "</nav>" +
      '<div class="sec-label">Consulta</div><nav class="nav" aria-label="Consulta">' +
      navItem("horarios", "horarios.html", "Horarios de reingreso") +
      navItem("simulador", "simulador.html", "Simula tu horario") +
      navItem("evaluacion", "evaluacion.html", "Evaluación docente") +
      navItem("carrera", "carrera.html", "Carrera") +
      navItem("materia", "materia.html", "Materias") + "</nav>" +
      ((page === "materia" || page === "programa") ? '<div class="tree" aria-label="Árbol de la carrera">' + arbol() + "</div>" : "") +
      '</div><div class="side-foot"><nav class="nav" aria-label="Proyecto">' + navItem("acerca", "acerca.html", "Acerca de") + "</nav>" +
      '<button type="button" class="theme-btn" id="theme"></button></div>' +
      '<div class="side-resizer" id="side-resizer" role="separator" aria-orientation="vertical" aria-label="Ajustar ancho del menú lateral" aria-valuemin="200" aria-valuemax="480" aria-valuenow="248" tabindex="0" title="Arrastra para ajustar el ancho (doble clic para restablecer)"></div>';
    etiquetaTema();
    $("#theme").addEventListener("click", cambiarTema);
    var tree = $(".tree", side);
    if (tree) {
      tree.addEventListener("toggle", function (e) {
        var d = e.target; if (d.dataset && d.dataset.id) { saved[d.dataset.id] = d.open; ss.set("lx-tree", saved); }
      }, true);
      var on = $("a.on", tree);
      if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
    }
    var sideBg = document.createElement("div");
    sideBg.className = "side-bg";
    sideBg.hidden = true;
    document.body.appendChild(sideBg);
    var cerrarMenu = function () {
      side.classList.remove("open");
      sideBg.hidden = true;
      document.body.classList.remove("menu-open");
      var mb = $("#menu-open");
      if (mb) mb.setAttribute("aria-expanded", "false");
    };
    var abrirMenu = function () {
      side.classList.add("open");
      sideBg.hidden = false;
      document.body.classList.add("menu-open");
      var mb = $("#menu-open");
      if (mb) mb.setAttribute("aria-expanded", "true");
    };
    sideBg.addEventListener("click", cerrarMenu);
    side.addEventListener("click", function (e) {
      if (e.target.closest("a")) cerrarMenu();
    });
    /* Gestos táctiles para cerrar el menú en móvil al deslizar hacia la izquierda */
    var swX = null;
    side.addEventListener("touchstart", function (e) {
      if (side.classList.contains("open") && e.touches.length === 1) swX = e.touches[0].clientX;
    }, { passive: true });
    side.addEventListener("touchend", function (e) {
      if (swX !== null && e.changedTouches.length === 1 && swX - e.changedTouches[0].clientX > 60) cerrarMenu();
      swX = null;
    }, { passive: true });
    window.__lexMenu = { open: abrirMenu, close: cerrarMenu };

    /* Redimensionamiento arrastrable de la barra lateral en escritorio */
    var resizer = $("#side-resizer", side);
    if (resizer) {
      var SIDE_DEF = 248, SIDE_MIN = 200;
      var maxSideW = function () {
        return Math.max(SIDE_MIN, Math.min(480, Math.floor(window.innerWidth * 0.45)));
      };
      var clampSideW = function (w) {
        return Math.round(Math.max(SIDE_MIN, Math.min(maxSideW(), w)));
      };
      var aplicarAncho = function (w, guardar) {
        var nw = clampSideW(w);
        root.style.setProperty("--side-w", nw + "px");
        resizer.setAttribute("aria-valuenow", String(nw));
        resizer.setAttribute("aria-valuemax", String(maxSideW()));
        if (guardar) ls.set("lx-side-w", String(nw));
      };
      var guardadoW = parseInt(ls.get("lx-side-w"), 10);
      if (guardadoW && !isNaN(guardadoW)) aplicarAncho(guardadoW, false);

      var arrastrando = false;
      resizer.addEventListener("pointerdown", function (e) {
        if (window.matchMedia("(max-width:860px)").matches) return;
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        arrastrando = true;
        document.body.classList.add("resizing");
        resizer.classList.add("active");
        if (resizer.setPointerCapture) resizer.setPointerCapture(e.pointerId);
      });
      resizer.addEventListener("pointermove", function (e) {
        if (!arrastrando) return;
        aplicarAncho(e.clientX, false);
      });
      var terminarArrastre = function (e) {
        if (!arrastrando) return;
        arrastrando = false;
        document.body.classList.remove("resizing");
        resizer.classList.remove("active");
        if (e && resizer.releasePointerCapture && resizer.hasPointerCapture && resizer.hasPointerCapture(e.pointerId)) {
          resizer.releasePointerCapture(e.pointerId);
        }
        var actual = parseInt(getComputedStyle(root).getPropertyValue("--side-w"), 10) || side.getBoundingClientRect().width;
        aplicarAncho(actual, true);
      };
      resizer.addEventListener("pointerup", terminarArrastre);
      resizer.addEventListener("pointercancel", terminarArrastre);
      resizer.addEventListener("dblclick", function () { aplicarAncho(SIDE_DEF, true); });
      resizer.addEventListener("keydown", function (e) {
        var curW = parseInt(getComputedStyle(root).getPropertyValue("--side-w"), 10) || SIDE_DEF;
        if (e.key === "ArrowLeft") { e.preventDefault(); aplicarAncho(curW - 16, true); }
        else if (e.key === "ArrowRight") { e.preventDefault(); aplicarAncho(curW + 16, true); }
        else if (e.key === "Home") { e.preventDefault(); aplicarAncho(SIDE_DEF, true); }
      });
      window.addEventListener("resize", function () {
        var g = parseInt(ls.get("lx-side-w"), 10);
        if (g && !isNaN(g)) aplicarAncho(g, false);
      });
    }
  }

  /* ---------- Barra superior: cambia según la sección ---------- */
  var ultimo = D.evaluacion.periodos[D.evaluacion.periodos.length - 1];
  var cab = { t: "LexMind", s: "", chip: "", acc: "" };
  if (page === "home") cab = { t: "Inicio", s: "Guías de estudio y consulta académica · " + D.carrera.nombre, chip: D.carrera.plan };
  if (page === "carrera") cab = { t: "Carrera", s: "Programas de pregrado de la Facultad de Contaduría y Administración", chip: plural(D.carreras.length, "programa", "programas") };
  if (page === "horarios") cab = {
    t: "Horarios de reingreso",
    s: "Oferta académica, grupos, salones y docentes · FCA UACH",
    chip: "Enlace oficial UACH",
    acc: '<a class="btn btn-primary btn-sm" href="simulador.html">Simula tu horario</a>'
  };
  if (page === "simulador") cab = {
    t: "Simula tu horario",
    s: "Planeador de inscripción con seriación, docentes y banco de 3 horarios · FCA UACH",
    chip: (window.LEX_OFERTA ? window.LEX_OFERTA.periodo + " · " + window.LEX_OFERTA.modalidad : "Oferta UACH"),
    acc: '<a class="btn btn-sm" href="' + esc(D.carrera.currentSchedulePdfUrl || D.carrera.schedulesPageUrl) + '" target="_blank" rel="noopener noreferrer">PDF oficial UACH</a>'
  };
  if (page === "evaluacion") cab = {
    t: "Evaluación docente", s: "Reportes oficiales de 2025 · " + D.evaluacion.unidad, chip: "Actualizado: " + ultimo.impresion,
    acc: '<a class="btn btn-primary btn-sm" href="' + esc(ultimo.pdf) + '" target="_blank" rel="noopener noreferrer">Abrir PDF más reciente</a>'
  };
  if (page === "acerca") cab = { t: "Acerca de", s: "Proyecto estudiantil independiente · FCA UACH", chip: "" };
  if (page === "materia") {
    if (!cur) cab = { t: "Materias", s: "Árbol curricular · " + D.carrera.nombre + " · " + D.carrera.plan, chip: plural(D.materias.length, "materia", "materias") };
    else if (curG) {
      var srcG = cur.ruta + curG.carpeta + "/index.html";
      cab = {
        t: curG.nombre, s: cur.nombre + " · " + semLabel(cur.semestre), chip: "",
        acc: '<a class="btn btn-sm" href="' + urlMateria(cur) + '">Portada</a><a class="btn btn-primary btn-sm" href="' + srcG + '" target="_blank" rel="noopener noreferrer">Abrir en otra pestaña</a>'
      };
    } else cab = { t: "Materia", s: D.carrera.nombre + " · " + semLabel(cur.semestre), chip: cur.guias.length ? plural(cur.guias.length, "guía disponible", "guías disponibles") : "Sin guías aún" };
  }
  if (page === "programa") {
    if (cur) {
      cab = {
        t: "Información completa",
        s: cur.nombre + " · " + cur.clave + " · " + semLabel(cur.semestre),
        chip: "",
        acc: '<a class="btn btn-sm" href="' + urlMateria(cur) + '">Volver a portada</a>' +
          (cur.programaUrl ? '<a class="btn btn-primary btn-sm" href="' + esc(cur.programaUrl) + '" target="_blank" rel="noopener noreferrer">PDF oficial (UACH)</a>' : "")
      };
    } else {
      cab = { t: "Información completa", s: "Carta descriptiva detallada · " + D.carrera.nombre, chip: "" };
    }
  }
  var main = $(".main");
  if (main) {
    var mob = document.createElement("div");
    mob.className = "mob-bar";
    mob.innerHTML =
      '<button type="button" class="icon-btn" id="menu-open" aria-label="Abrir menú" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
      "</button>" +
      '<a class="mob-brand" href="index.html" aria-label="LexMind, inicio">' +
        '<img class="brand-iso" src="assets/img/isotipo.svg" alt="">' +
        '<img class="brand-logo on-dark" src="assets/img/logo.svg" alt="LexMind">' +
        '<img class="brand-logo on-light" src="assets/img/logo-dark.svg" alt="LexMind">' +
      "</a>" +
      '<button type="button" class="icon-btn" id="mob-search" aria-label="Buscar">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      "</button>";

    var top = document.createElement("header");
    top.className = "top";
    top.innerHTML =
      '<div class="top-l">' +
        '<button type="button" class="icon-btn top-back" id="nav-back" aria-label="Volver a la página anterior" title="Volver atrás">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>' +
        "</button>" +
        '<div class="top-t"><h1>' + esc(cab.t) + "</h1>" + (cab.s ? "<p>" + esc(cab.s) + "</p>" : "") + "</div>" +
      "</div>" +
      '<div class="top-a' + (cab.chip || cab.acc ? " has-mob" : "") + '">' + (cab.chip ? '<span class="pill' + (cab.chip === "Sin guías aún" ? " n" : "") + '">' + esc(cab.chip) + "</span>" : "") + (cab.acc || "") +
      '<button type="button" class="sbtn" id="pal-open"><svg class="sbtn-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span class="sbtn-t">Buscar</span><kbd>Ctrl K</kbd></button></div>';
    main.insertBefore(top, main.firstChild);
    main.insertBefore(mob, top);
    var mOpen = $("#menu-open");
    if (mOpen && window.__lexMenu) mOpen.addEventListener("click", window.__lexMenu.open);
    var navBack = $("#nav-back");
    if (navBack) {
      navBack.addEventListener("click", function () {
        if (window.history.length > 1) {
          window.history.back();
          return;
        }
        if (page === "programa" && cur) { location.href = urlMateria(cur); return; }
        if (page === "materia" && curG) { location.href = urlMateria(cur); return; }
        if (page === "materia" && cur) { location.href = "materia.html"; return; }
        if (page !== "home") { location.href = "index.html"; }
      });
    }
  }

  /* ---------- Buscador global ---------- */
  var fixn = function (s) { try { return decodeURIComponent(escape(s)); } catch (e) { return s; } };
  var items = null, docItems = false;
  var cargarDocentes = function () {
    if (docItems || window.DOC) { if (window.DOC && !docItems) agregarDocentes(); return; }
    docItems = true;
    var s = document.createElement("script"); s.src = "js/docentes.js";
    s.onload = function () { agregarDocentes(); if (pal && !pal.hidden) pintarPal(); };
    document.body.appendChild(s);
  };
  var agregarDocentes = function () {
    docItems = true;
    if (!window.DOC || !items || items.some(function (i) { return i.doc; })) return;
    window.DOC.d.forEach(function (d) {
      d[1] = fixn(d[1]);
      var i = { t: d[1], s: "Docente · Evaluación docente · clave " + d[0], u: "evaluacion.html?q=" + encodeURIComponent(d[1]), k: d[0], doc: true };
      i.n = norm(i.t + " " + i.s); items.push(i);
    });
  };
  var armarItems = function () {
    if (items) return items;
    items = [
      { t: "Inicio", s: "Página", u: "index.html" },
      { t: "Horarios de reingreso", s: "Página · Oferta académica y grupos FCA", u: "horarios.html" },
      { t: "Simula tu horario", s: "Página · Arma y guarda 3 horarios, valida créditos y prioridad SEGA", u: "simulador.html" },
      { t: "Evaluación docente", s: "Página", u: "evaluacion.html" },
      { t: "Carrera", s: "Página", u: "carrera.html" },
      { t: "Materias", s: "Página", u: "materia.html" },
      { t: "Acerca de", s: "Página", u: "acerca.html" },
      { t: "Cambiar tema (claro u oscuro)", s: "Acción", fn: cambiarTema }
    ];
    D.carreras.forEach(function (c) { items.push({ t: c.nombre, s: "Carrera", u: "carrera.html?c=" + encodeURIComponent(c.id) }); });
    D.evaluacion.periodos.forEach(function (p) {
      items.push({ t: "Evaluación docente " + p.nombre, s: "Evaluación docente", u: "evaluacion.html?p=" + p.id });
    });
    D.materias.forEach(function (m) {
      items.push({ t: m.nombre, s: semLabel(m.semestre) + " · " + m.clave + (m.guias.length ? " · con guías" : ""), u: urlMateria(m), k: m.clave });
    });
    items.forEach(function (i) { i.n = norm(i.t + " " + i.s + " " + (i.k || "")); });
    if (window.DOC) agregarDocentes();
    return items;
  };
  var pal = null, sel = 0, vis = [];
  var ir = function (i) { if (i.fn) { cerrarPal(); i.fn(); } else location.href = i.u; };
  var pintarPal = function () {
    var q = norm($("#pal-q").value).split(/\s+/).filter(Boolean);
    vis = armarItems().filter(function (i) { return q.every(function (w) { return i.n.indexOf(w) !== -1; }); }).slice(0, 9);
    if (!q.length) vis = items.slice(0, 7);
    sel = 0;
    $("#pal-list").innerHTML = vis.length ? vis.map(function (i, k) {
      return '<li role="option" data-k="' + k + '"' + (k === 0 ? ' class="on"' : "") + "><strong>" + esc(i.t) + "</strong><small>" + esc(i.s) + "</small></li>";
    }).join("") : '<li class="none">Sin resultados.</li>';
  };
  var marcar = function () {
    $$("#pal-list li").forEach(function (li, k) { li.classList.toggle("on", k === sel); });
    var on = $("#pal-list li.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  };
  var abrirPal = function () {
    if (!pal) {
      pal = document.createElement("div");
      pal.className = "pal"; pal.hidden = true;
      pal.innerHTML = '<div class="pal-catch"></div><div class="pal-box" role="dialog" aria-label="Buscar">' +
        '<input id="pal-q" type="search" autocomplete="off" placeholder="Buscar materia, clave, carrera, horarios, docente o página">' +
        '<ul id="pal-list" role="listbox"></ul><p class="pal-foot">Flechas para moverte, Enter para abrir, Esc para cerrar.</p></div>';
      document.body.appendChild(pal);
      $(".pal-catch", pal).addEventListener("click", cerrarPal);
      $("#pal-q").addEventListener("input", pintarPal);
      $("#pal-list").addEventListener("click", function (e) {
        var li = e.target.closest("li[data-k]"); if (li) ir(vis[+li.dataset.k]);
      });
    }
    armarItems(); cargarDocentes();
    pal.hidden = false; $("#pal-q").value = ""; pintarPal(); $("#pal-q").focus();
  };
  var cerrarPal = function () { if (pal) pal.hidden = true; };
  var openBtn = $("#pal-open");
  if (openBtn) openBtn.addEventListener("click", abrirPal);
  var mobSearch = $("#mob-search");
  if (mobSearch) mobSearch.addEventListener("click", abrirPal);
  document.addEventListener("keydown", function (e) {
    var enCampo = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "");
    if (e.key === "Escape" && window.__lexMenu) window.__lexMenu.close();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); abrirPal(); return; }
    if (e.key === "/" && !enCampo && !(pal && !pal.hidden)) { e.preventDefault(); abrirPal(); return; }
    if (!pal || pal.hidden) return;
    if (e.key === "Escape") cerrarPal();
    else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, vis.length - 1); marcar(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); marcar(); }
    else if (e.key === "Enter" && vis[sel]) { e.preventDefault(); ir(vis[sel]); }
  });

  /* ---------- Carga de cada apartado (esqueleto y entrada animada) ---------- */
  var content = $(".content");
  var estado = { t: false, d: true };
  var DEMORA = reducir ? 0 : (typeof D.demora === "number" ? D.demora : 700);
  if (content && main) {
    var sk = document.createElement("div");
    sk.id = "skel"; sk.className = "content skel-page"; sk.setAttribute("aria-busy", "true");
    sk.innerHTML = '<div class="spin" aria-hidden="true"></div><div class="sk sk-hero"></div>' +
      '<div class="sk-row"><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div></div><div class="sk sk-wide"></div>';
    main.insertBefore(sk, content);
    setTimeout(function () { estado.t = true; revelar(); }, DEMORA);
  }
  var contar = function (el) {
    var fin = +el.dataset.count, ini = performance.now(), dur = 800;
    if (reducir) { el.textContent = fin; return; }
    var paso = function (t) {
      var k = Math.min((t - ini) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(fin * e);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  var animarCascada = function (els, inicio) {
    var base = inicio || 0;
    els.forEach(function (el, k) {
      el.setAttribute("data-i", "");
      el.style.setProperty("--i", Math.min(base + k, 14));
    });
  };
  var revelar = function () {
    if (!content || !estado.t || !estado.d || content.classList.contains("shown")) return;
    var s = $("#skel"); if (s) s.remove();
    content.classList.add("shown");
    var idx = 0;
    var marcarEl = function (el) {
      if (!el || el.nodeType !== 1 || el.hidden) return;
      el.setAttribute("data-i", "");
      el.style.setProperty("--i", Math.min(idx++, 14));
    };
    var grupos = ".grid, .info-grid, .mini-grid, .kpis, .kpi-strip, .charts, .charts-strip, .two, .cr-grid, .ed-list, .list-card, .split-panel, .prog-meta, .dlist";
    var topNodes = Array.prototype.slice.call(content.children);
    if (topNodes.length === 1 && topNodes[0].classList.contains("pv")) {
      topNodes = Array.prototype.slice.call(topNodes[0].children);
    }
    topNodes.forEach(function (el) {
      if (el.matches && el.matches(grupos)) {
        Array.prototype.forEach.call(el.children, marcarEl);
      } else {
        marcarEl(el);
        $$(grupos, el).forEach(function (g) {
          Array.prototype.forEach.call(g.children, marcarEl);
        });
      }
    });
    var sf = $("#site-footer");
    if (sf) marcarEl(sf);
    $$("[data-count]").forEach(contar);
    setTimeout(function () { $$(".cov,.bars").forEach(function (c) { c.classList.add("go"); }); $$(".ring").forEach(function (r) { r.style.setProperty("--p", r.dataset.p); }); }, 120);
    revisar();
  };

  /* ---------- Piezas compartidas ---------- */
  var AREAS = {
    derecho: "Derecho", fiscal: "Fiscal", contabilidad: "Contabilidad",
    finanzas: "Finanzas y costos", auditoria: "Auditoría y control",
    digital: "Tecnología", gerencial: "Administración", idiomas: "Idiomas", humano: "Formación integral"
  };
  var tarjeta = function (m) {
    var on = m.guias.length > 0;
    return '<a class="mcard' + (on ? "" : " off") + '" href="' + urlMateria(m) + '">' +
      '<span class="mc-meta">' + semLabel(m.semestre) + "</span>" +
      '<span class="mc-cr"><b>' + m.creditos + "</b><small>créditos</small></span>" +
      '<span class="mc-name">' + esc(m.nombre) + "</span>" +
      '<span class="mc-key">' + esc(m.clave) + "</span>" +
      '<span class="mc-foot">' + (on ? '<span class="tag">' + plural(m.guias.length, "guía", "guías") + "</span>" : '<span class="tag mute">Sin guías</span>') + "</span>" +
      '<span class="mc-go">Abrir</span></a>';
  };
  var ORD = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto", "Sexto", "Séptimo", "Octavo", "Noveno"];
  var tabLabel = function (n) { return typeof n === "number" ? ["1ro.", "2do.", "3ro.", "4to.", "5to.", "6to.", "7mo.", "8vo.", "9no."][n - 1] : n; };
  var semTitulo = function (n) { return typeof n === "number" ? ORD[n - 1] + " semestre" : "Materias optativas"; };

  /* Render visual del cronograma (16 semanas) en tabla con palomitas */
  var renderCronograma = function (rows) {
    if (!rows || !rows.length) {
      return '<p class="muted">El cronograma de esta materia aún no está disponible.</p>';
    }
    var normRows = rows.map(function (r) {
      return Array.isArray(r) ? { tema: r[0], semanas: r[1] || [] } : { tema: r.tema, semanas: r.semanas || [] };
    });
    var haySemanas = normRows.some(function (r) { return r.semanas.length > 0; });
    var ths = "";
    for (var w = 1; w <= 16; w++) ths += '<th scope="col" title="Semana ' + w + '">' + w + "</th>";
    var body = normRows.map(function (r) {
      var isEval = /reconocimiento|parcial|examen|evaluaci[óo]n|final/i.test(r.tema);
      var set = {};
      r.semanas.forEach(function (n) { set[n] = true; });
      var rango = "";
      if (r.semanas.length) {
        var minW = r.semanas[0], maxW = r.semanas[r.semanas.length - 1];
        rango = minW === maxW ? "Sem. " + minW : "Sem. " + minW + "–" + maxW;
      }
      var tds = "";
      for (var wk = 1; wk <= 16; wk++) {
        var on = !!set[wk];
        tds += '<td class="wk' + (on ? " on" : "") + (isEval && on ? " ev" : "") + '"' +
          (on ? ' title="' + esc(r.tema) + " · Semana " + wk + '"' : "") + ">" +
          (on ? '<span class="wk-check" aria-label="Semana ' + wk + '">✓</span>' : "") + "</td>";
      }
      return '<tr' + (isEval ? ' class="crono-ev"' : "") + '><th scope="row" class="crono-t"><span>' + esc(r.tema) + "</span>" +
        (rango ? '<small class="crono-rng">' + rango + "</small>" : "") + "</th>" + tds + "</tr>";
    }).join("");
    return '<div class="crono-wrap"><table class="crono"><thead><tr><th scope="col" class="crono-t">Objeto de estudio / Actividad</th>' +
      ths + "</tr></thead><tbody>" + body + "</tbody></table></div>" +
      (!haySemanas ? '<p class="muted crono-note">El programa oficial de la UACH no marca semanas específicas en su cuadrícula para esta materia.</p>' : "");
  };

  /* ---------- Inicio ---------- */
  if (page === "home") {
    var act = D.materias.filter(function (m) { return m.guias.length; });
    var nGui = act.reduce(function (a, m) { return a + m.guias.length; }, 0);
    $("#lista").innerHTML = act.map(function (m) {
      return '<a class="card gcard pic" href="' + urlMateria(m) + '">' + foto(m, 600) +
        '<div class="gb"><small>' + semLabel(m.semestre) + " · " + esc(m.clave) + "</small><h3>" + esc(m.nombre) + "</h3>" +
        "<p>" + plural(m.guias.length, "guía disponible", "guías disponibles") + "</p></div></a>";
    }).join("");
    var k = function (lbl, n, sub, col) {
      return '<div class="card kpi" style="--k:' + col + '"><small>' + lbl + '</small><b data-count="' + n + '">0</b><span>' + sub + "</span></div>";
    };
    $("#kpis").innerHTML =
      k("Materias con guías", act.length, "de " + D.materias.length + " del plan 2024", "var(--accent)") +
      k("Guías de parcial", nGui, "publicadas", "var(--c2)") +
      k("Periodos de evaluación", D.evaluacion.periodos.length, "reportes oficiales", "var(--c3)") +
      k("Carreras con contenido", D.carreras.filter(function (c) { return c.activa; }).length, "de " + D.carreras.length + " programas", "var(--c4)");

    var pct = Math.round(act.length / D.materias.length * 100);
    $("#cov").innerHTML = '<div class="ring" data-p="' + pct + '"><i>' + pct + '%</i></div><ul class="legend"><li>Con guías: ' + act.length +
      '</li><li class="g">Sin guías: ' + (D.materias.length - act.length) + "</li></ul>";
    var maxN = Math.max.apply(null, D.semestres.map(function (s) { return s.materias.length; }));
    $("#bars").innerHTML = D.semestres.map(function (s) {
      var n = s.materias.length, a = act.filter(function (m) { return m.semestre === s.n; }).length;
      var et = typeof s.n === "number" ? "S" + s.n : "Opt.";
      return '<div class="bcol" title="' + semLabel(s.n) + ": " + plural(n, "materia", "materias") + ", " + plural(a, "con guías", "con guías") + '"><em>' + n +
        '</em><div class="stack" style="--h:' + Math.round(n / maxN * 120) + 'px"><i style="height:' + Math.round(a / n * 100) + '%"></i></div><small>' + et + "</small></div>";
    }).join("");
    revisar();
  }

  /* ---------- Carrera ---------- */
  if (page === "carrera") {
    var reqCid = params.get("c");
    var selC = D.carreras.filter(function (x) { return x.id === reqCid; })[0] ||
      D.carreras.filter(function (x) { return x.activa; })[0] || D.carreras[0];

    var montarVisorMaterias = function (wrap) {
      if (!wrap) return;
      var activo = ss.get("lx-sem");
      if (activo === null || !D.semestres.some(function (s) { return s.n === activo; })) activo = 1;
      wrap.innerHTML =
        '<div class="filters"><label class="search sm"><input id="f" type="search" placeholder="Filtrar por nombre o clave" aria-label="Filtrar materias"></label>' +
        '<button type="button" class="chip" id="solo" aria-pressed="false">Solo con guías</button><span class="count" id="cnt"></span></div>' +
        '<div class="tabs" id="tabs" role="tablist"></div><div id="sems"></div>';
      var pintar = function () {
        var q = norm($("#f", wrap).value).split(/\s+/).filter(Boolean);
        var solo = $("#solo", wrap).getAttribute("aria-pressed") === "true";
        var filtrando = q.length > 0 || solo;
        var tabsEl = $("#tabs", wrap);
        tabsEl.hidden = filtrando;
        tabsEl.innerHTML = D.semestres.map(function (s) {
          return '<button type="button" role="tab" class="tab" data-s="' + s.n + '" aria-selected="' + (s.n === activo) + '">' + tabLabel(s.n) + "</button>";
        }).join("");
        var total = 0, out = "";
        D.semestres.forEach(function (s) {
          if (!filtrando && s.n !== activo) return;
          var ms = D.materias.filter(function (m) {
            return m.semestre === s.n && (!solo || m.guias.length) && q.every(function (w) { return norm(m.nombre + " " + m.clave).indexOf(w) !== -1; });
          });
          total += ms.length;
          if (ms.length) out += '<section class="sem"><h2 class="sem-t">' + semTitulo(s.n) + '</h2><div class="m-grid">' + ms.map(tarjeta).join("") + "</div></section>";
        });
        $("#sems", wrap).innerHTML = out || '<p class="empty">No hay materias con ese criterio.</p>';
        $("#cnt", wrap).textContent = plural(total, "materia", "materias");
        $$("#sems .mcard", wrap).forEach(function (c, k) { c.style.animationDelay = Math.min(k, 10) * 40 + "ms"; });
      };
      $("#f", wrap).addEventListener("input", pintar);
      $("#solo", wrap).addEventListener("click", function () {
        this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true");
        pintar();
      });
      $("#tabs", wrap).addEventListener("click", function (e) {
        var b = e.target.closest("button[data-s]"); if (!b) return;
        var n = b.dataset.s; activo = isNaN(+n) ? n : +n; ss.set("lx-sem", activo); pintar();
      });
      pintar();
    };

    var seleccionarCarrera = function (next, animar) {
      selC = next;
      var crWrap = $("#carreras");
      if (crWrap) {
        $$("button[data-cid]", crWrap).forEach(function (b) {
          var on = b.dataset.cid === selC.id;
          b.classList.toggle("is-selected", on);
          b.setAttribute("aria-pressed", String(on));
        });
      }
      pintarFicha(selC, animar);
    };

    var pintarFicha = function (c, animar) {
      var fh = $("#ficha-head"), fg = $("#ficha"), vm = $("#carrera-materias");
      if (fh) {
        fh.innerHTML =
          '<div class="ficha-title">' +
            "<h2>" + esc(c.nombre) + "</h2>" +
            (c.descripcion ? '<p class="ficha-desc">' + esc(c.descripcion) + "</p>" : "") +
          "</div>" +
          '<span class="tag ' + (c.activa ? "ok" : "mute") + '">' + (c.activa ? "Plan disponible" : "Sin contenido cargado") + "</span>";
      }
      if (fg) {
        fg.innerHTML =
          '<div class="fg-item"><small>Grado</small><strong>' + esc(c.grado || "Licenciatura") + "</strong></div>" +
          '<div class="fg-item"><small>Plan de estudios</small><strong>' + esc(c.plan || ("Plan " + c.planYear)) + "</strong></div>" +
          '<div class="fg-item"><small>Duración</small><strong>' + (c.semestres || 9) + " semestres</strong></div>" +
          '<div class="fg-item"><small>Modalidad</small><strong>' + esc(c.modalidad || "Presencial") + "</strong></div>" +
          '<div class="fg-item"><small>Créditos</small><strong>' + (c.creditos ? esc(c.creditos) : '<span class="fg-mute">Por cargar</span>') + "</strong></div>" +
          '<div class="fg-item"><small>Materias</small><strong>' + (c.materias ? esc(c.materias) : '<span class="fg-mute">Por cargar</span>') + "</strong></div>" +
          (c.curriculumMapUrl
            ? '<div class="fg-item fg-link"><small>Mapa curricular</small><a class="lnk" href="' + esc(c.curriculumMapUrl) + '" target="_blank" rel="noopener noreferrer">Abrir PDF oficial</a></div>'
            : '<div class="fg-item"><small>Estado en LexMind</small><strong><span class="fg-mute">Sin guías aún</span></strong></div>') +
          '<div class="fg-item fg-link"><small>Horarios de reingreso</small><a class="lnk" href="horarios.html">Consultar oferta y salones</a></div>';
        if (animar && !reducir) {
          fg.classList.remove("ficha-swap");
          void fg.offsetWidth;
          fg.classList.add("ficha-swap");
        }
      }
      if (vm) {
        if (c.activa) {
          montarVisorMaterias(vm);
        } else {
          var cpCarrera = D.carreras.filter(function (x) { return x.activa; })[0];
          vm.innerHTML =
            '<div class="card cr-empty">' +
              "<h3>Plan de materias aún no disponible</h3>" +
              "<p>Las materias y guías de <strong>" + esc(c.nombre) + "</strong> todavía no están cargadas en LexMind. Por el momento solo Contador Público cuenta con su plan completo.</p>" +
              (cpCarrera ? '<button type="button" class="btn btn-primary btn-sm" id="ir-cp">Ver materias de Contador Público</button>' : "") +
            "</div>";
          var bCp = $("#ir-cp", vm);
          if (bCp && cpCarrera) bCp.addEventListener("click", function () { seleccionarCarrera(cpCarrera, true); });
        }
      }
    };

    var crWrap = $("#carreras");
    if (crWrap) {
      crWrap.innerHTML = D.carreras.map(function (c) {
        var isSel = c === selC;
        return '<button type="button" class="card cr' + (c.activa ? " on-cr" : " mute-cr") + (isSel ? " is-selected" : "") + '" data-cid="' + esc(c.id) + '" aria-pressed="' + isSel + '">' +
          '<span class="cr-name">' + esc(c.nombre) + "</span>" +
          '<span class="tag ' + (c.activa ? "ok" : "mute") + '">' + (c.activa ? "Disponible" : "Sin contenido") + "</span>" +
        "</button>";
      }).join("");

      crWrap.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-cid]");
        if (!btn) return;
        var next = D.carreras.filter(function (x) { return x.id === btn.dataset.cid; })[0];
        if (!next || next === selC) return;
        seleccionarCarrera(next, true);
      });
    }
    pintarFicha(selC, false);
  }

  /* ---------- Horarios de reingreso ---------- */
  if (page === "horarios") {
    var hv = $("#horarios-vista"), cH = D.carrera;
    if (hv) {
      hv.innerHTML =
        '<section class="home-sec">' +
          '<div class="ed-head">' +
            '<div><h2>Horarios de reingreso y oferta académica</h2>' +
            '<p class="ed-sub">Grupos, materias, horarios, salones y docentes disponibles para el periodo vigente en la FCA UACH.</p></div>' +
            '<a class="btn btn-primary btn-sm" href="' + esc(cH.schedulesPageUrl) + '" target="_blank" rel="noopener noreferrer">Ir a horarios de reingreso</a>' +
          "</div>" +
          '<div class="card uni-panel">' +
            '<div class="split-panel">' +
              '<article class="split-col">' +
                '<span class="tag ok">Enlace principal · Recomendado</span>' +
                "<h3>Página oficial de reingreso (FCA)</h3>" +
                "<p>La facultad publica y actualiza aquí los horarios de todas las modalidades (presencial y virtual) al inicio de cada semestre.</p>" +
                '<div class="row"><a class="btn btn-primary btn-sm" href="' + esc(cH.schedulesPageUrl) + '" target="_blank" rel="noopener noreferrer">Abrir portal de reingreso</a></div>' +
              "</article>" +
              (cH.currentSchedulePdfUrl
                ? '<article class="split-col">' +
                    '<span class="tag mute">Acceso directo · Semestral</span>' +
                    "<h3>PDF vigente: " + esc(cH.currentScheduleLabel || "Semestre en curso") + "</h3>" +
                    "<p>Documento con grupos, salones y profesores en modalidad presencial. Cambia cada semestre; si deja de abrir, usa el portal principal.</p>" +
                    '<div class="row"><a class="btn btn-sm" href="' + esc(cH.currentSchedulePdfUrl) + '" target="_blank" rel="noopener noreferrer">Abrir PDF de grupos</a></div>' +
                  "</article>"
                : "") +
            "</div>" +
          "</div>" +
        "</section>" +
        '<section class="home-sec">' +
          '<div class="sec-title"><h2>Herramientas útiles para armar tu horario</h2></div>' +
          '<div class="card list-card">' +
            '<a class="ed-row" href="simulador.html">' +
              "<div><h3>Simula tu horario</h3><p>Marca tus materias cursadas, revisa cuáles tienes desbloqueadas, elige docentes sin empalmes y guarda hasta 3 horarios con orden de prioridad para SEGA.</p></div>" +
              '<span class="ed-go">Abrir simulador</span>' +
            "</a>" +
            '<a class="ed-row" href="evaluacion.html">' +
              "<div><h3>Evaluación docente</h3><p>Busca por nombre o clave a los profesores que aparecen en el horario para conocer su promedio y encuestas.</p></div>" +
              '<span class="ed-go">Consultar</span>' +
            "</a>" +
            '<a class="ed-row" href="' + esc(cH.curriculumMapUrl) + '" target="_blank" rel="noopener noreferrer">' +
              "<div><h3>Mapa curricular oficial (PDF)</h3><p>Revisa la retícula completa de Contador Público (Plan 2024), créditos y seriación antes de seleccionar tus materias.</p></div>" +
              '<span class="ed-go">Abrir PDF</span>' +
            "</a>" +
            '<a class="ed-row" href="materia.html">' +
              "<div><h3>Catálogo de materias</h3><p>Explora la descripción, objetos de estudio, cronograma y programa completo de las 58 materias de la carrera.</p></div>" +
              '<span class="ed-go">Ver materias</span>' +
            "</a>" +
          "</div>" +
        "</section>";
    }
  }

  /* ---------- Materia: árbol curricular, portada o visor ---------- */
  if (page === "materia") {
    var v = $("#vista"), h = "";
    if (!cur) {
      document.title = "Materias · LexMind";
      v.innerHTML =
        '<div class="filters">' +
          '<label class="search sm"><input id="tf" type="search" placeholder="Filtrar materia o clave en el árbol" aria-label="Filtrar árbol de materias"></label>' +
          '<button type="button" class="chip" id="tsolo" aria-pressed="false">Solo con guías</button>' +
          '<button type="button" class="btn btn-sm" id="texpand">Expandir todo</button>' +
          '<span class="count" id="tcnt"></span>' +
        "</div>" +
        '<section class="card mtree-card" id="mtree" aria-label="Árbol curricular de materias"></section>';

      var todoAbierto = false;
      var pintarArbol = function () {
        var q = norm($("#tf").value).split(/\s+/).filter(Boolean);
        var solo = $("#tsolo").getAttribute("aria-pressed") === "true";
        var filtrando = q.length > 0 || solo;
        var total = 0;

        var semsHtml = D.semestres.map(function (s) {
          var ms = D.materias.filter(function (m) {
            return m.semestre === s.n &&
              (!solo || m.guias.length) &&
              q.every(function (w) { return norm(m.nombre + " " + m.clave).indexOf(w) !== -1; });
          });
          if (!ms.length) return "";
          total += ms.length;
          var nGuias = ms.filter(function (m) { return m.guias.length; }).length;
          var abierto = filtrando || todoAbierto || nGuias > 0;
          var leaves = ms.map(function (m) {
            var conG = m.guias.length > 0;
            return '<a class="mt-leaf' + (conG ? " has-g" : "") + '" href="' + urlMateria(m) + '">' +
              '<span class="mt-code">' + esc(m.clave) + "</span>" +
              '<span class="mt-title">' + esc(m.nombre) + "</span>" +
              '<span class="mt-meta">' +
                '<span class="mt-cr">' + m.creditos + " cr.</span>" +
                (conG ? '<span class="tag ok">' + plural(m.guias.length, "guía", "guías") + "</span>" : '<span class="tag mute">Sin guías</span>') +
              "</span>" +
            "</a>";
          }).join("");
          return '<details class="mt-node mt-sem"' + (abierto ? " open" : "") + ">" +
            "<summary>" +
              '<span class="mt-sum-t">' + esc(semTitulo(s.n)) + "</span>" +
              '<span class="mt-sum-m">' + plural(ms.length, "materia", "materias") + (nGuias ? " · " + nGuias + " con guías" : "") + "</span>" +
            "</summary>" +
            '<div class="mt-branch">' + leaves + "</div>" +
          "</details>";
        }).join("");

        var otrasHtml = filtrando ? "" : D.carreras.filter(function (c) { return !c.activa; }).map(function (c) {
          return '<div class="mt-off-row"><span>' + esc(c.nombre) + '</span><span class="tag mute">Sin contenido</span></div>';
        }).join("");

        $("#mtree").innerHTML = total
          ? '<details class="mt-node mt-root" open>' +
              '<summary><span class="mt-sum-t">Pregrado · FCA UACH</span><span class="mt-sum-m">' + plural(D.carreras.length, "programa", "programas") + "</span></summary>" +
              '<div class="mt-branch">' +
                '<details class="mt-node mt-career" open>' +
                  '<summary><span class="mt-sum-t">' + esc(D.carrera.nombre) + '</span><span class="tag ok">' + esc(D.carrera.plan) + "</span></summary>" +
                  '<div class="mt-branch">' + semsHtml + "</div>" +
                "</details>" +
                otrasHtml +
              "</div>" +
            "</details>"
          : '<p class="empty">No hay materias en el árbol con ese criterio.</p>';

        $("#tcnt").textContent = plural(total, "materia", "materias");
        var expBtn = $("#texpand");
        if (expBtn) expBtn.textContent = todoAbierto ? "Contraer todo" : "Expandir todo";
      };

      $("#tf").addEventListener("input", pintarArbol);
      $("#tsolo").addEventListener("click", function () {
        this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true");
        pintarArbol();
      });
      $("#texpand").addEventListener("click", function () {
        todoAbierto = !todoAbierto;
        $$("#mtree .mt-sem").forEach(function (d) { d.open = todoAbierto; });
        this.textContent = todoAbierto ? "Contraer todo" : "Expandir todo";
      });
      pintarArbol();
    } else if (curG) {
      document.title = cur.nombre + " · " + curG.nombre + " · LexMind";
      var src = cur.ruta + curG.carpeta + "/index.html";
      v.innerHTML = '<section class="viewer"><div class="frame sk"><iframe class="ld" src="' + src + '" title="' + esc(cur.nombre + " · " + curG.nombre) + '"></iframe></div></section>';
    } else {
      document.title = cur.nombre + " · LexMind";
      var nU = cur.unidades.length, g1 = cur.guias[0];
      var heroBtns = '<a class="hbtn hbtn-p" href="#' + (nU ? "unidades" : "temario") + '">' + (nU ? "Explorar " + plural(nU, "objeto", "objetos") : "Ver temario") + "</a>" +
        (g1 ? '<a class="hbtn hbtn-s" href="' + urlMateria(cur, g1) + '">' + (cur.guias.length === 1 ? "Guía disponible" : "Ver guías") + "</a>" : "") +
        (cur.completo ? '<a class="hbtn hbtn-s" href="' + urlPrograma(cur) + '">Información completa</a>' : "");
      h = '<div class="pv" data-area="' + (cur.area || "") + '">';
      h += '<section class="hero' + (cur.foto ? "" : " nofoto") + '">' + (cur.foto ? '<div class="ph sk hero-img"><img class="ld" src="' + fotoUrl(cur, 1600) + '" alt=""></div>' : "") +
        '<div class="hero-shade"></div><div class="hero-in">' +
        '<span class="glass">' + semLabel(cur.semestre) + " · " + cur.creditos + " créditos · " + esc(cur.clave) + "</span>" +
        (cur.area ? '<p class="eyebrow">' + esc(AREAS[cur.area] || cur.area) + "</p>" : "") +
        "<h2>" + esc(cur.nombre) + '</h2><div class="hbtns">' + heroBtns + "</div></div>" +
        "</section>";

      h += '<section class="card block uni warm dq">' +
        '<div class="ub"><h2>Descripción</h2>' +
        (cur.descripcion ? "<p>" + esc(cur.descripcion) + "</p>" : '<p class="muted">La descripción de esta materia se agregará cuando se publique su programa oficial.</p>') + "</div>" +
        '<div class="ub"><h2>Competencias</h2>' +
        (cur.competencias.length ? '<ul class="comp">' + cur.competencias.map(function (c) {
          var m = /^([A-Z]\d+)\.\s*(.+)$/.exec(c.t), tit = m ? m[2] : c.t;
          return "<li>" + (m ? '<span class="code">' + esc(m[1]) + "</span>" : "") + "<div><strong>" + esc(tit) + "</strong>" + (c.d ? "<span>" + esc(c.d) + "</span>" : "") + "</div></li>";
        }).join("") + "</ul>" : '<p class="muted">Las competencias se agregarán cuando se publique el programa de esta materia.</p>') + "</div>" +
        '<div class="ub" id="unidades"><h2>Objetos de estudio</h2>' +
        (nU ? '<ol class="ul">' + cur.unidades.map(function (u, n) {
          return '<li' + (n >= 5 ? ' class="extra" hidden' : "") + '><span class="n">' + (n + 1) + '</span><span class="ut">' + esc(u) + "</span></li>";
        }).join("") + "</ol>" + (nU > 5 ? '<button type="button" class="btn btn-sm" id="ver-u" style="margin-top:12px">Ver todos (' + nU + ")</button>" : "")
          : '<p class="muted">Los objetos de estudio se agregarán cuando se publique el programa de esta materia.</p>') + "</div>" +
        "</section>";

      h += '<section class="home-sec" id="temario" style="margin-top:22px"><div class="sec-title"><h2>Guías de estudio</h2></div>' +
        (cur.guias.length
          ? '<div class="card list-card">' + cur.guias.map(function (g) {
              return '<a class="ed-row" href="' + urlMateria(cur, g) + '"><div><h3>' + esc(g.nombre) + '</h3><p>Guía interactiva de estudio</p></div><span class="ed-go">Abrir</span></a>';
            }).join("") + "</div>"
          : '<div class="card muted">Esta materia todavía no tiene guías interactivas publicadas.</div>') + "</section>";

      h += "</div>";
      v.innerHTML = h;
      var vu = $("#ver-u");
      if (vu) vu.addEventListener("click", function () {
        $$("#unidades .extra").forEach(function (li) { li.hidden = false; }); vu.remove();
      });
    }
    revisar(v);
  }

  /* ---------- Información completa del programa (HTML único dinámico por ID) ---------- */
  if (page === "programa") {
    var pv = $("#prog-vista");
    var P = (window.LEX_PROGRAMAS || {})[cur ? cur.clave : ""];
    if (!cur) {
      document.title = "Información completa · LexMind";
      pv.innerHTML = '<section class="card block"><h2>Materia no especificada</h2><p class="muted" style="margin-bottom:14px">Selecciona una materia del catálogo para consultar la información completa de su programa académico.</p><a class="btn btn-primary btn-sm" href="materia.html">Ir al catálogo de materias</a></section>';
    } else if (!P) {
      document.title = cur.nombre + " · Información completa · LexMind";
      pv.innerHTML =
        '<p class="crumb"><a href="materia.html">Materias</a> / <a href="' + urlMateria(cur) + '">' + esc(cur.nombre) + '</a> / Información completa</p>' +
        '<section class="card block"><h2>' + esc(cur.nombre) + " (" + esc(cur.clave) + ")</h2>" +
        '<p class="muted" style="margin-bottom:14px">El desglose completo de esta materia optativa aún no se encuentra disponible.</p>' +
        '<div class="row"><a class="btn btn-sm" href="' + urlMateria(cur) + '">Volver a la materia</a></div></section>';
    } else {
      document.title = cur.nombre + " · Información completa · LexMind";
      var f = P.ficha || {};
      var fichaRows = [
        ["Clave", f.clave || cur.clave],
        ["Semestre", f.semestre || semLabel(cur.semestre)],
        ["Tipo de materia", f.tipo],
        ["Área en el plan", f.areaPlan],
        ["Créditos", f.creditos || String(cur.creditos)],
        ["Horas por semana", f.horasSemana],
        ["Horas de teoría", f.horasTeoria],
        ["Laboratorio o taller", f.horasLab],
        ["Horas de prácticas", f.horasPracticas],
        ["Trabajo extra-clase", f.horasExtra],
        ["Total horas semestre", f.horasSemestre],
        ["Prerrequisitos", f.prerrequisitos],
        ["Última actualización", f.actualizacion],
        ["DES", f.des]
      ].filter(function (row) { return row[1] && String(row[1]).trim() !== ""; });

      var renderListOrPara = function (arr) {
        if (!arr || !arr.length) return "";
        if (arr.length === 1) return "<p>" + esc(arr[0]) + "</p>";
        return '<ul class="det-list">' + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      };

      var out = '<div class="pv prog-page" data-area="' + (cur.area || "") + '">';
      out += '<p class="crumb"><a href="materia.html">Materias</a> / <a href="' + urlMateria(cur) + '">' + esc(cur.nombre) + "</a> / Información completa</p>";

      out += '<section class="hero prog-hero' + (cur.foto ? "" : " nofoto") + '">' +
        (cur.foto ? '<div class="ph sk hero-img"><img class="ld" src="' + fotoUrl(cur, 1600) + '" alt=""></div>' : "") +
        '<div class="hero-shade"></div><div class="hero-in">' +
        '<span class="glass">' + esc(cur.clave) + " · " + semLabel(cur.semestre) + " · " + cur.creditos + " créditos</span>" +
        (cur.area ? '<p class="eyebrow">' + esc(AREAS[cur.area] || cur.area) + " · Programa detallado</p>" : "") +
        "<h2>" + esc(cur.nombre) + "</h2>" +
        '<div class="hbtns">' +
          '<a class="hbtn hbtn-p" href="#p-objetos">Ver ' + plural(P.objetos.length, "objeto de estudio", "objetos de estudio") + "</a>" +
          (cur.programaUrl ? '<a class="hbtn hbtn-s" href="' + esc(cur.programaUrl) + '" target="_blank" rel="noopener noreferrer">Abrir PDF oficial (UACH)</a>' : "") +
          '<a class="hbtn hbtn-s" href="' + urlMateria(cur) + '">Volver al resumen</a>' +
        "</div></div></section>";

      /* Barra rápida de saltos */
      out += '<nav class="prog-nav" aria-label="Secciones del programa">' +
        '<a href="#p-ficha">Ficha técnica</a>' +
        '<a href="#p-desc">Descripción</a>' +
        '<a href="#p-comp">Competencias</a>' +
        '<a href="#p-objetos">Objetos de estudio (' + P.objetos.length + ")</a>" +
        '<a href="#p-crono">Cronograma</a>' +
        '<a href="#p-eval">Evaluación</a>' +
        '<a href="#site-footer">Fuentes y enlaces</a>' +
        "</nav>";

      /* Card unificada 1: Ficha técnica + Descripción + Competencias */
      out += '<section class="card block uni warm dq">' +
        '<div class="ub" id="p-ficha"><h2>Ficha técnica</h2><div class="prog-meta">' +
          fichaRows.map(function (r) {
            return '<div class="pm-item"><small>' + esc(r[0]) + "</small><strong>" + esc(r[1]) + "</strong></div>";
          }).join("") +
        "</div></div>" +
        '<div class="ub" id="p-desc"><h2>Descripción completa del curso</h2>' +
          (P.descripcion && P.descripcion.length
            ? P.descripcion.map(function (par) { return '<p class="prog-p">' + esc(par) + "</p>"; }).join("")
            : '<p class="muted">Sin descripción registrada.</p>') +
        "</div>" +
        '<div class="ub" id="p-comp"><h2>Competencias</h2>' +
          (P.competencias && P.competencias.length
            ? '<ul class="comp">' + P.competencias.map(function (c) {
                return "<li>" + (c.codigo ? '<span class="code">' + esc(c.codigo) + "</span>" : "") +
                  "<div><strong>" + esc(c.titulo) + "</strong>" + (c.descripcion ? "<span>" + esc(c.descripcion) + "</span>" : "") + "</div></li>";
              }).join("") + "</ul>"
            : '<p class="muted">Sin competencias registradas.</p>') +
        "</div>" +
      "</section>";

      /* Card unificada 2: Objetos de estudio detallados */
      out += '<section class="card block" id="p-objetos"><div class="sec-title"><h2>Objetos de estudio detallados</h2><span class="count">' + plural(P.objetos.length, "objeto", "objetos") + "</span></div>";
      if (P.objetos && P.objetos.length) {
        out += P.objetos.map(function (o, idx) {
          var subCards = [
            ["Dominios", o.dominios],
            ["Resultados de aprendizaje", o.resultados],
            ["Metodología y estrategias", o.metodologia],
            ["Evidencias de desempeño", o.evidencias]
          ].filter(function (x) { return x[1] && x[1].length; });

          return '<article class="obj-item">' +
            '<div class="obj-head"><span class="obj-num">' + (idx + 1) + "</span><h3>" + esc(o.titulo) + "</h3></div>" +
            (o.temas && o.temas.length
              ? '<div class="obj-temas"><h4>Contenidos y subtemas</h4><ul class="det-list">' +
                o.temas.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
                "</ul></div>"
              : "") +
            (subCards.length
              ? '<div class="obj-grid">' + subCards.map(function (sc) {
                  return '<div class="obj-box"><h4>' + esc(sc[0]) + "</h4>" + renderListOrPara(sc[1]) + "</div>";
                }).join("") + "</div>"
              : "") +
            "</article>";
        }).join("");
      } else {
        out += '<p class="muted">No se registraron objetos de estudio detallados.</p>';
      }
      out += "</section>";

      /* Card unificada 3: Cronograma + Evaluación */
      out += '<section class="card block uni">' +
        '<div class="ub" id="p-crono"><h2>Cronograma del avance programático</h2>' +
          renderCronograma(P.cronograma) +
        "</div>" +
        '<div class="ub" id="p-eval"><h2>Evaluación de los aprendizajes</h2>' +
          (P.evaluacion && P.evaluacion.length
            ? '<ul class="det-list">' + P.evaluacion.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>"
            : '<p class="muted">Sin criterios de evaluación registrados.</p>') +
        "</div>" +
      "</section>";

      out += "</div>";
      pv.innerHTML = out;
      revisar(pv);
    }
  }

  /* ---------- Evaluación docente ---------- */
  if (page === "evaluacion") {
    estado.d = false;
    var E = D.evaluacion, per = params.get("p"), ver = 25, rows = [];
    var corto = { ej: "Ene–Jun 2025", ad: "Ago–Dic 2025" };
    var idx = { ej: 2, ad: 4 };
    if (!corto[per]) per = "todos";

    $("#fuente").textContent = E.fuente + ". Unidad académica: " + E.unidad + ".";
    $("#periodos").innerHTML = E.periodos.map(function (p) {
      return '<article class="split-col"><small class="ed-kicker">Ciclo ' + esc(p.ciclo) + "</small><h3>" + esc(p.nombre) + "</h3>" +
        "<p>Impreso el " + esc(p.impresion) + '. <span id="n-' + p.id + '" class="cnt-sk sk">&nbsp;</span></p>' +
        '<div class="row"><a class="btn btn-primary btn-sm" href="' + esc(p.pdf) + '" target="_blank" rel="noopener noreferrer">Abrir PDF oficial</a></div></article>';
    }).join("");

    $("#chips").innerHTML = [["todos", "Todos los periodos"]].concat(E.periodos.map(function (p) { return [p.id, p.nombre]; })).map(function (c) {
      return '<button type="button" class="chip" data-p="' + c[0] + '" aria-pressed="' + (c[0] === per) + '">' + esc(c[1]) + "</button>";
    }).join("");

    var skel = function () {
      var s = ""; for (var i = 0; i < 7; i++) s += '<li class="drow"><div class="dn"><span class="sk sk-l"></span><span class="sk sk-s"></span></div><div class="dv"><span class="sk sk-b"></span></div></li>';
      $("#res").innerHTML = s;
    };
    skel();

    var celda = function (d, id, nombre) {
      var pgs = (window.DOCP || {})[d[0]], pg = pgs && pgs[id === "ej" ? 0 : 1], p = d[idx[id]], n = d[idx[id] + 1], pdf = E.periodos.filter(function (x) { return x.id === id; })[0].pdf;
      if (p == null) return '<span class="val none"><small>' + corto[id] + "</small><b>—</b></span>";
      return '<a class="val" target="_blank" rel="noopener noreferrer" title="Abrir el PDF oficial en la página del docente" href="' + esc(pdf) + (pg ? "#page=" + pg : "#search=" + encodeURIComponent(nombre)) + '">' +
        "<small>" + corto[id] + "</small><b>" + p.toFixed(2) + '</b><span class="meter"><i style="width:' + Math.round(p / 5 * 100) + '%"></i></span><small>' + plural(n, "encuesta", "encuestas") + (pg ? " · pág. " + pg : "") + "</small></a>";
    };
    var resaltar = function (nombre, q) {
      if (!q.length) return esc(nombre);
      var n = norm(nombre), mark = new Array(nombre.length + 1).join("0").split("");
      q.forEach(function (w) { var i = n.indexOf(w); if (i !== -1) for (var k2 = i; k2 < i + w.length; k2++) mark[k2] = "1"; });
      var out = "", on = false;
      for (var j = 0; j < nombre.length; j++) {
        var m = mark[j] === "1";
        if (m && !on) { out += '<span class="hl">'; on = true; }
        if (!m && on) { out += "</span>"; on = false; }
        out += esc(nombre[j]);
      }
      return out + (on ? "</span>" : "");
    };
    var pintarD = function () {
      var q = norm($("#q").value).split(/\s+/).filter(Boolean);
      var orden = $("#orden").value, ids = per === "todos" ? ["ej", "ad"] : [per];
      rows = window.DOC.d.filter(function (d) {
        var tiene = ids.some(function (id) { return d[idx[id]] != null; });
        var txt = norm(d[1] + " " + d[0]);
        return tiene && q.every(function (w) { return txt.indexOf(w) !== -1; });
      });
      var val = function (d) { for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]]]; return 0; };
      var enc = function (d) { for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]] + 1]; return 0; };
      if (orden === "prom") rows.sort(function (a, b) { return val(b) - val(a); });
      else if (orden === "enc") rows.sort(function (a, b) { return enc(b) - enc(a); });
      $("#cuenta").textContent = plural(rows.length, "docente", "docentes");
      var show = rows.slice(0, ver);
      $("#res").innerHTML = show.length ? show.map(function (d) {
        return '<li class="drow"><div class="dn"><strong>' + resaltar(d[1], q) + "</strong><small>Clave " + esc(d[0]) + '</small></div><div class="dv">' +
          ids.map(function (id) { return celda(d, id, d[1]); }).join("") + "</div></li>";
      }).join("") : '<li class="empty">No se encontraron docentes con ese criterio.</li>';
      animarCascada($$("#res .drow"), 0);
      var resta = rows.length - show.length;
      $("#mas").hidden = resta <= 0;
      $("#mas").textContent = "Mostrar más (" + resta + " restantes)";
    };

    var iniciar = function () {
      window.DOC.d.forEach(function (d) { d[1] = fixn(d[1]); });
      E.periodos.forEach(function (p) {
        var n = window.DOC.d.filter(function (d) { return d[idx[p.id]] != null; }).length, el = $("#n-" + p.id);
        el.classList.remove("sk"); el.classList.remove("cnt-sk"); el.textContent = plural(n, "docente indexado", "docentes indexados") + ".";
      });
      $("#q").value = params.get("q") || "";
      var tm; $("#q").addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () { ver = 25; pintarD(); }, 90); });
      $("#orden").addEventListener("change", function () { ver = 25; pintarD(); });
      $("#chips").addEventListener("click", function (e) {
        var b = e.target.closest("button[data-p]"); if (!b) return;
        per = b.dataset.p; ver = 25;
        $$("#chips .chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        pintarD();
      });
      $("#mas").addEventListener("click", function () { ver += 25; pintarD(); });
      pintarD();
      estado.d = true; revelar();
    };
    var sc = document.createElement("script");
    sc.src = "js/docentes.js"; sc.onload = function () { var sp = document.createElement("script"); sp.src = "js/docentes-paginas.js"; sp.onload = iniciar; sp.onerror = iniciar; document.body.appendChild(sp); };
    sc.onerror = function () { $("#res").innerHTML = '<li class="empty">No se pudo cargar el índice de docentes.</li>'; estado.d = true; revelar(); };
    document.body.appendChild(sc);
  }

  /* ---------- Footer limpio (sin repetir enlaces del menú lateral) ---------- */
  if (content && !curG) {
    var foot = document.createElement("footer");
    foot.className = "mat-foot";
    foot.id = "site-footer";
    var topPills = [];
    var drawers = "";
    var isMatView = (page === "materia" && cur) || (page === "programa" && cur);

    if (isMatView) {
      if (page === "materia" && cur.completo) {
        topPills.push('<a class="mf-link primary" href="' + urlPrograma(cur) + '">Información completa</a>');
      } else if (page === "programa") {
        topPills.push('<a class="mf-link primary" href="' + urlMateria(cur) + '">Volver a portada</a>');
      }
      if (cur.programaUrl) topPills.push('<a class="mf-link" href="' + esc(cur.programaUrl) + '" target="_blank" rel="noopener noreferrer">PDF oficial</a>');
      cur.recursos.forEach(function (r) {
        topPills.push('<a class="mf-link" href="' + esc(r.u) + '" target="_blank" rel="noopener noreferrer">' + esc(r.t) + "</a>");
      });

      if (page === "materia") {
        drawers += '<details class="mf-det" id="mf-crono"><summary>Cronograma (16 semanas)</summary><div class="mf-body">' +
          renderCronograma(cur.cronograma) + "</div></details>";
        if (cur.completo) {
          drawers += '<details class="mf-det" id="mf-fuentes"><summary>Fuentes de información</summary><div class="mf-body" id="mf-fuentes-body"><p class="muted">Cargando fuentes…</p></div></details>' +
            '<details class="mf-det" id="mf-acad"><summary>Integrantes de la academia</summary><div class="mf-body" id="mf-acad-body"><p class="muted">Cargando integrantes…</p></div></details>';
        }
      } else if (page === "programa") {
        var progData = (window.LEX_PROGRAMAS || {})[cur.clave];
        if (progData) {
          drawers += '<details class="mf-det"><summary>Fuentes de información</summary><div class="mf-body">' +
            renderFuentesTexto(progData.fuentes) + "</div></details>";
          if (progData.academia && progData.academia.length) {
            drawers += '<details class="mf-det"><summary>Integrantes de la academia</summary><div class="mf-body">' +
              '<p class="foot-acad">' + progData.academia.map(esc).join(" · ") + "</p></div></details>";
          }
        }
      }
    }

    foot.innerHTML =
      (topPills.length ? '<div class="mf-bar">' + topPills.join("") + "</div>" : "") +
      (drawers ? '<div class="mf-drawers">' + drawers + "</div>" : "") +
      '<div class="mf-bottom">' +
        '<p class="mf-copy">LexMind · Contador Público (Plan 2024) · FCA UACH</p>' +
        '<div class="mf-ext">' +
          '<a href="' + esc(D.carrera.curriculumMapUrl) + '" target="_blank" rel="noopener noreferrer">Mapa curricular (PDF)</a>' +
          '<a href="https://uach.mx/fca/" target="_blank" rel="noopener noreferrer">Sitio oficial FCA UACH</a>' +
        "</div>" +
      "</div>";

    content.appendChild(foot);

    if (page === "materia" && cur && cur.completo) {
      var progLoaded = false;
      var hydrateFooter = function () {
        if (progLoaded) return;
        progLoaded = true;
        cargarProgramas(function (allP) {
          var P = allP[cur.clave] || {};
          var fb = $("#mf-fuentes-body");
          if (fb) fb.innerHTML = renderFuentesTexto(P.fuentes);
          var ab = $("#mf-acad-body");
          if (ab) {
            if (P.academia && P.academia.length) {
              ab.innerHTML = '<p class="foot-acad">' + P.academia.map(esc).join(" · ") + "</p>";
            } else {
              var detA = $("#mf-acad");
              if (detA) detA.remove();
            }
          }
        });
      };
      var detF = $("#mf-fuentes"), detA = $("#mf-acad");
      if (detF) detF.addEventListener("toggle", function () { if (this.open) hydrateFooter(); });
      if (detA) detA.addEventListener("toggle", function () { if (this.open) hydrateFooter(); });
    }
  }

  revisar();
  revelar();
})();
