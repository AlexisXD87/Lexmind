/* LexMind · lógica del sitio.
   Menú lateral con árbol, barra superior por sección, tema claro/oscuro, buscador global (Ctrl+K),
   carga con esqueleto y render de cada página. */
(function () {
  var D = window.LEX;
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };
  var norm = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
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
        programa: e.pdf ? "programa/" + r[0] + ".pdf" : undefined, foto: a.foto,
        area: a.area, recursos: a.recursos || [], descripcion: a.descripcion, competencias: a.competencias || [], unidades: a.unidades || []
      });
    });
  });
  var porSlug = function (s) { return D.materias.filter(function (m) { return m.slug === s; })[0]; };
  var urlMateria = function (m, g) { return "materia.html?m=" + m.slug + (g ? "&g=" + g.carpeta : ""); };
  var fotoUrl = function (m, w) { return "https://images.unsplash.com/" + m.foto.id + "?auto=format&fit=crop&w=" + w + "&q=70"; };
  var foto = function (m, w, cls) {
    if (!m.foto) return "";
    return '<div class="ph sk ' + (cls || "") + '"><img class="ld" src="' + fotoUrl(m, w) + '" alt=""></div>';
  };

  var params = new URLSearchParams(location.search);
  var cur = porSlug(params.get("m"));
  var curG = cur && cur.guias.filter(function (g) { return g.carpeta === params.get("g"); })[0];

  /* ---------- Íconos ---------- */
  var ic = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
    carrera: '<path d="M2 9l10-5 10 5-10 5-10-5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
    materia: '<path d="M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2V5zM18 19v2H6"/>',
    evaluacion: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
    acerca: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    luna: '<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13L17 22l-5-3-5 3 1.5-9"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    file: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    link: '<path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>',
    users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ic[k] + "</svg>"; };

  /* ---------- Tema claro / oscuro ---------- */
  var root = document.documentElement;
  var tema = function () { return root.dataset.theme === "dark" ? "dark" : "light"; };
  var etiquetaTema = function () {
    var b = $("#theme");
    if (b) b.textContent = tema() === "dark" ? "Modo claro" : "Modo oscuro";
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
    return '<a href="' + href + '"' + (k === page ? ' class="on" aria-current="page"' : "") + "><span>" + txt + "</span></a>";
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
      '<a class="brand" href="index.html" aria-label="LexMind, inicio"><img class="brand-iso" src="assets/img/isotipo.svg" alt=""><img class="brand-logo on-dark" src="assets/img/logo.svg" alt="LexMind"><img class="brand-logo on-light" src="assets/img/logo-dark.svg" alt="LexMind"></a>' +
      '<div class="side-scroll"><div class="sec-label">Principal</div>' +
      '<nav class="nav" aria-label="Principal">' + navItem("home", "index.html", "Inicio") + "</nav>" +
      '<div class="sec-label">Consulta</div><nav class="nav" aria-label="Consulta">' +
      navItem("carrera", "carrera.html", "Carrera") + navItem("materia", "materia.html", "Materia") +
      navItem("evaluacion", "evaluacion.html", "Evaluación docente") + "</nav>" +
      ((page === "carrera" || page === "materia") ? '<div class="tree" aria-label="Árbol de la carrera">' + arbol() + "</div>" : "") +
      '</div><div class="side-foot"><nav class="nav" aria-label="Proyecto">' + navItem("acerca", "acerca.html", "Acerca de") + "</nav>" +
      '<button type="button" class="theme-btn" id="theme"></button></div>';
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
  }

  /* ---------- Barra superior: cambia según la sección ---------- */
  var ultimo = D.evaluacion.periodos[D.evaluacion.periodos.length - 1];
  var cab = { t: "LexMind", s: "", chip: "", acc: "" };
  if (page === "home") cab = { t: "Inicio", s: "Guías de estudio y consulta académica · " + D.carrera.nombre, chip: D.carrera.plan };
  if (page === "carrera") cab = { t: "Carrera", s: "Programas de pregrado de la Facultad de Contaduría y Administración", chip: plural(D.carreras.length, "programa", "programas") };
  if (page === "evaluacion") cab = {
    t: "Evaluación docente", s: "Reportes oficiales de 2025 · " + D.evaluacion.unidad, chip: "Actualizado: " + ultimo.impresion,
    acc: '<a class="btn btn-primary btn-sm" href="' + ultimo.pdf + '" target="_blank" rel="noopener">Abrir PDF más reciente</a>'
  };
  if (page === "acerca") cab = { t: "Acerca de", s: "Proyecto estudiantil independiente · FCA UACH", chip: "" };
  if (page === "materia") {
    if (!cur) cab = { t: "Materias", s: D.carrera.nombre + " · " + D.carrera.plan, chip: plural(D.materias.length, "materia", "materias") };
    else if (curG) {
      var srcG = cur.ruta + curG.carpeta + "/index.html";
      cab = {
        t: curG.nombre, s: cur.nombre + " · " + semLabel(cur.semestre), chip: "",
        acc: '<a class="btn btn-sm" href="' + urlMateria(cur) + '">Portada</a><a class="btn btn-primary btn-sm" href="' + srcG + '" target="_blank" rel="noopener">Abrir en otra pestaña</a>'
      };
    } else cab = { t: "Materia", s: D.carrera.nombre + " · " + semLabel(cur.semestre), chip: cur.guias.length ? plural(cur.guias.length, "guía disponible", "guías disponibles") : "Sin guías aún" };
  }
  var main = $(".main");
  if (main) {
    var top = document.createElement("header");
    top.className = "top";
    top.innerHTML = '<div class="top-t"><h1>' + esc(cab.t) + "</h1>" + (cab.s ? "<p>" + esc(cab.s) + "</p>" : "") + "</div>" +
      '<div class="top-a">' + (cab.chip ? '<span class="pill' + (cab.chip === "Sin guías aún" ? " n" : "") + '">' + esc(cab.chip) + "</span>" : "") + (cab.acc || "") +
      '<button type="button" class="sbtn" id="pal-open"><span class="sbtn-t">Buscar</span><kbd>Ctrl K</kbd></button></div>';
    main.insertBefore(top, main.firstChild);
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
      { t: "Inicio", s: "Página", u: "index.html" }, { t: "Carrera", s: "Página", u: "carrera.html" },
      { t: "Materia", s: "Página", u: "materia.html" }, { t: "Evaluación docente", s: "Página", u: "evaluacion.html" },
      { t: "Acerca de", s: "Página", u: "acerca.html" },
      { t: "Cambiar tema (claro u oscuro)", s: "Acción", fn: cambiarTema }
    ];
    D.carreras.forEach(function (c) { items.push({ t: c.nombre, s: "Carrera", u: "carrera.html" }); });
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
    if (!q.length) vis = items.slice(0, 6);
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
        '<input id="pal-q" type="search" autocomplete="off" placeholder="Buscar materia, clave, carrera, docente o página">' +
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
  document.addEventListener("keydown", function (e) {
    var enCampo = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "");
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
  var revelar = function () {
    if (!content || !estado.t || !estado.d || content.classList.contains("shown")) return;
    var s = $("#skel"); if (s) s.remove();
    content.classList.add("shown");
    $$(".content > *").forEach(function (el, k) { el.setAttribute("data-i", Math.min(k, 8)); });
    $$(".content .grid, .content .info-grid, .content .mini-grid, .content .kpis, .content .charts, .content .two, .content .cr-grid").forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c, n) { c.setAttribute("data-i", Math.min(n + 1, 12)); });
    });
    $$("[data-count]").forEach(contar);
    setTimeout(function () { $$(".cov,.bars").forEach(function (c) { c.classList.add("go"); }); $$(".ring").forEach(function (r) { r.style.setProperty("--p", r.dataset.p); }); }, 120);
    revisar();
  };

  /* ---------- Piezas compartidas ---------- */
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
    $("#carreras").innerHTML = D.carreras.map(function (c) {
      return c.activa
        ? '<a class="card cr on-cr" href="materia.html"><strong>' + esc(c.nombre) + '</strong><span class="tag ok">Disponible</span></a>'
        : '<div class="card cr mute-cr"><strong>' + esc(c.nombre) + '</strong><span class="tag mute">Sin contenido</span></div>';
    }).join("");
    var c = D.carrera;
    $("#ficha").innerHTML =
      "<dt>Grado</dt><dd>" + c.grado + "</dd><dt>Plan de estudios</dt><dd>" + c.plan + "</dd>" +
      "<dt>Duración</dt><dd>" + c.semestres + " semestres</dd><dt>Créditos</dt><dd>" + c.creditos + "</dd>" +
      "<dt>Materias</dt><dd>" + c.materias + "</dd>" +
      '<dt>Documento oficial</dt><dd><a class="lnk" href="' + c.pdf + '" target="_blank" rel="noopener">Mapa curricular (PDF)</a></dd>';
  }

  /* ---------- Materia: lista, portada o visor ---------- */
  if (page === "materia") {
    var v = $("#vista"), h = "";
    if (!cur) {
      document.title = "Materias · LexMind";
      var primera = D.semestres.filter(function (s) { return D.materias.some(function (m) { return m.semestre === s.n && m.guias.length; }); })[0];
      var activo = ss.get("lx-sem"); if (activo === null || !D.semestres.some(function (s) { return s.n === activo; })) activo = primera ? primera.n : 1;
      v.innerHTML = '<div class="filters"><label class="search sm"><input id="f" type="search" placeholder="Filtrar por nombre o clave" aria-label="Filtrar materias"></label>' +
        '<button type="button" class="chip" id="solo" aria-pressed="false">Solo con guías</button><span class="count" id="cnt"></span></div>' +
        '<div class="tabs" id="tabs" role="tablist"></div><div id="sems"></div>';
      var pintar = function () {
        var q = norm($("#f").value).split(/\s+/).filter(Boolean), solo = $("#solo").getAttribute("aria-pressed") === "true", filtrando = q.length > 0 || solo;
        $("#tabs").hidden = filtrando;
        $("#tabs").innerHTML = D.semestres.map(function (s) {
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
        $("#sems").innerHTML = out || '<p class="empty">No hay materias con ese criterio.</p>';
        $("#cnt").textContent = plural(total, "materia", "materias");
        $$("#sems .mcard").forEach(function (c, k) { c.style.animationDelay = Math.min(k, 10) * 40 + "ms"; });
      };
      $("#f").addEventListener("input", pintar);
      $("#solo").addEventListener("click", function () {
        this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true"); pintar();
      });
      $("#tabs").addEventListener("click", function (e) {
        var b = e.target.closest("button[data-s]"); if (!b) return;
        var n = b.dataset.s; activo = isNaN(+n) ? n : +n; ss.set("lx-sem", activo); pintar();
      });
      pintar();
    } else if (curG) {
      document.title = cur.nombre + " · " + curG.nombre + " · LexMind";
      var src = cur.ruta + curG.carpeta + "/index.html";
      v.innerHTML = '<section class="card viewer"><div class="frame sk"><iframe class="ld" src="' + src + '" title="' + esc(cur.nombre + " · " + curG.nombre) + '"></iframe></div></section>';
    } else {
      document.title = cur.nombre + " · LexMind";
      var AREAS = { derecho: "Derecho", fiscal: "Fiscal", contabilidad: "Contabilidad", finanzas: "Finanzas y costos", auditoria: "Auditoría y control", digital: "Tecnología", gerencial: "Administración", idiomas: "Idiomas", humano: "Formación integral" };
      var nU = cur.unidades.length, g1 = cur.guias[0];
      var heroBtns = '<a class="hbtn hbtn-p" href="#' + (nU ? "unidades" : "temario") + '">' + (nU ? "Explorar " + plural(nU, "unidad", "unidades") : "Ver temario") + "</a>" +
        (g1 ? '<a class="hbtn hbtn-s" href="' + urlMateria(cur, g1) + '">' + (cur.guias.length === 1 ? "Guía disponible" : "Ver guías") + "</a>" : "");
      h = '<div class="pv" data-area="' + (cur.area || "") + '">';
      h += '<section class="hero' + (cur.foto ? "" : " nofoto") + '">' + (cur.foto ? '<div class="ph sk hero-img"><img class="ld" src="' + fotoUrl(cur, 1600) + '" alt=""></div>' : "") +
        '<div class="hero-shade"></div><div class="hero-in">' +
        '<span class="glass">' + semLabel(cur.semestre) + " · " + cur.creditos + " créditos · " + esc(cur.clave) + "</span>" +
        (cur.area ? '<p class="eyebrow">' + AREAS[cur.area] + "</p>" : "") +
        "<h2>" + esc(cur.nombre) + '</h2><div class="hbtns">' + heroBtns + "</div></div>" +
        "</section>";

      h += '<div class="pv-cols"><div class="pv-main">';
      h += '<section class="card block uni warm dq">' +
        '<div class="ub"><h2>Descripción</h2>' +
        (cur.descripcion ? "<p>" + esc(cur.descripcion) + "</p>" : '<p class="muted">La descripción de esta materia se agregará junto con sus guías.</p>') + "</div>" +
        '<div class="ub"><h2>Competencias</h2>' +
        (cur.competencias.length ? '<ul class="comp">' + cur.competencias.map(function (c, n) {
          var m = /^([A-Z]\d+)\.\s*(.+)$/.exec(c.t), tit = m ? m[2] : c.t;
          return "<li>" + (m ? '<span class="code">' + esc(m[1]) + "</span>" : "") + "<div><strong>" + esc(tit) + "</strong>" + (c.d ? "<span>" + esc(c.d) + "</span>" : "") + "</div></li>";
        }).join("") + "</ul>" : '<p class="muted">Las competencias se agregarán junto con las guías de esta materia.</p>') + "</div>" +
        '<div class="ub" id="unidades"><h2>Unidades</h2>' +
        (nU ? '<ol class="ul">' + cur.unidades.map(function (u, n) {
          return '<li' + (n >= 4 ? ' class="extra" hidden' : "") + '><span class="n">' + (n + 1) + '</span><span class="ut">' + esc(u) + "</span></li>";
        }).join("") + "</ol>" + (nU > 4 ? '<button type="button" class="btn btn-sm" id="ver-u" style="margin-top:12px">Ver todas (' + nU + ")</button>" : "")
          : '<p class="muted">Las unidades se agregarán junto con las guías de esta materia.</p>') + "</div></section>";
      h += '<div id="temario"><div class="sec-title"><h2>Temario de evaluación</h2></div>' +
        (cur.guias.length
          ? '<div class="grid">' + cur.guias.map(function (g) {
              return '<article class="card gcard"><h3>' + esc(g.nombre) + '</h3><a class="btn btn-primary btn-sm" href="' + urlMateria(cur, g) + '">Abrir guía</a></article>';
            }).join("") + "</div>"
          : '<div class="card muted">Esta materia todavía no tiene guías publicadas.</div>') + "</div>";
      h += '</div><aside class="pv-side">';
      h += '<section class="card block"><h2>Programa oficial</h2>' +
        (cur.programa ? '<a class="btn btn-sm" href="' + cur.ruta + cur.programa + '" target="_blank" rel="noopener">Abrir programa (PDF)</a>'
                      : '<p class="muted">Disponible cuando se publique la materia.</p>') + "</section>";
      if (cur.recursos.length) {
        h += '<section class="card block"><h2>Recursos clave</h2><ul class="res">' + cur.recursos.map(function (r) {
          return '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + "</a></li>";
        }).join("") + "</ul></section>";
      }
      h += '<section class="card block"><h2>Maestros que imparten</h2>' +
        '<div class="stars-row"><span class="stars" role="img" aria-label="4 de 5 estrellas, dato de ejemplo"><span class="on">★★★★</span>★</span><span class="muted">Calificación de ejemplo</span></div>' +
        '<button type="button" class="btn btn-sm" disabled>Ver maestros · Próximamente</button></section>';
      h += "</aside></div></div>";
      v.innerHTML = h;
      var vu = $("#ver-u");
      if (vu) vu.addEventListener("click", function () {
        $$("#unidades .extra").forEach(function (li) { li.hidden = false; }); vu.remove();
      });
    }
    revisar(v);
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
      return '<article class="card gcard"><small>Ciclo ' + esc(p.ciclo) + "</small><h3>" + esc(p.nombre) + "</h3>" +
        "<p>Impreso el " + esc(p.impresion) + '. <span id="n-' + p.id + '" class="cnt-sk sk">&nbsp;</span></p>' +
        '<div class="row"><a class="btn btn-primary btn-sm" href="' + p.pdf + '" target="_blank" rel="noopener">Abrir PDF oficial</a>' +
        '<a class="btn btn-sm" href="' + p.pdf + '" download>Descargar</a></div></article>';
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
      return '<a class="val" target="_blank" rel="noopener" title="Abrir el PDF oficial en la página del docente" href="' + pdf + (pg ? "#page=" + pg : "#search=" + encodeURIComponent(nombre)) + '">' +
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

  revisar();
  revelar();
})();
