/* LexMind · lógica del sitio.
   Menú lateral con árbol, barra superior sin flechas innecesarias, íconos SVG uniformes,
   tema claro/oscuro con contrato Host↔Iframe, buscador global unificado (Ctrl+K),
   retorno contextual (?from=), resumen de Mi semestre en Inicio, mapa de seriación en Carrera,
   puente Evaluación↔Simulador y render de cada sección. */
(function () {
  var D = window.LEX;
  var S = window.LEX_STORE;
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  /* ---------- Íconos SVG inline (estilo Lucide, sin flechas Unicode) ---------- */
  var ICO = {
    chevR: '<svg class="lx-ico lx-ico-chev-r" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    chevL: '<svg class="lx-ico lx-ico-chev-l" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    chevD: '<svg class="lx-ico lx-ico-chev-d" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    ext: '<svg class="lx-ico lx-ico-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"/></svg>',
    info: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>',
    copy: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    upload: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>',
    spark: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    edit: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    close: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    share: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    print: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    cal: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    plus: '<svg class="lx-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };
  window.LEX_ICO = ICO;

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
    sc.src = "js/programas.js?v=9";
    sc.onload = function () { cb(window.LEX_PROGRAMAS || {}); };
    sc.onerror = function () { cb({}); };
    document.body.appendChild(sc);
  };
  var norm = function (s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  };
  var plural = function (n, a, b) { return n + " " + (n === 1 ? a : b); };
  var semLabel = function (n) { return typeof n === "number" ? "Semestre " + n : n; };
  var fmtMin = function (m) {
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm;
  };
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var ss = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var reducir = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---------- Datos derivados (catálogo canónico único por clave, reciclado entre carreras) ---------- */
  D.getCareerById = function (cid) {
    var found = null;
    for (var i = 0; i < D.carreras.length; i++) {
      if (D.carreras[i].id === cid) { found = D.carreras[i]; break; }
    }
    return found || D.carreras[0];
  };

  D.materiasByClave = {};
  D.materias = [];

  var registerUniqueSubject = function (career, semN, r) {
    var clave = r[0];
    var existing = D.materiasByClave[clave];
    if (!existing) {
      var pf = (D.perfiles || {})[clave] || {};
      var a = Object.assign({}, pf, (D.activas || {})[clave] || {});
      var e = (D.estructura || {})[clave] || {};
      var ruta = e.slug ? "guias/" + e.sem + "/" + e.slug + "/" : a.ruta;
      var pdfCareer = {
        faculty: career.faculty || "fca",
        planYear: career.planYear || 2024,
        uachCareerId: e.pdfCareerId || career.uachCareerId || "1325"
      };
      existing = {
        clave: clave,
        nombre: r[1],
        creditos: r[2],
        semestre: semN,
        slug: e.slug || a.slug || clave.toLowerCase(),
        ruta: ruta,
        guias: a.guias || [],
        programaUrl: e.pdf ? D.buildSubjectPdfUrl(pdfCareer, clave) : undefined,
        completo: !!a.completo,
        cronograma: a.cronograma || [],
        foto: a.foto,
        area: a.area,
        recursos: a.recursos || [],
        descripcion: a.descripcion,
        competencias: a.competencias || [],
        unidades: a.unidades || [],
        carreras: []
      };
      D.materiasByClave[clave] = existing;
      D.materias.push(existing);
    }
    if (!existing.carreras.some(function (c) { return c.id === career.id; })) {
      existing.carreras.push({
        id: career.id,
        nombre: career.nombre,
        corto: career.corto || career.nombre.replace("Licenciatura en ", ""),
        siglas: career.siglas || "",
        semestre: semN,
        creditos: r[2]
      });
    }
  };

  D.carreras.forEach(function (c) {
    var sems = c.semestresData || (c.id === D.carrera.id ? D.semestres : []);
    sems.forEach(function (s) {
      (s.materias || []).forEach(function (r) {
        registerUniqueSubject(c, s.n, r);
      });
    });
  });

  D.getCareerMaterias = function (cid) {
    var c = D.getCareerById(cid);
    var sems = (c && c.semestresData) || D.semestres || [];
    var out = [];
    sems.forEach(function (s) {
      (s.materias || []).forEach(function (r) {
        var canon = D.materiasByClave[r[0]];
        if (!canon) return;
        out.push(Object.assign({}, canon, {
          semestre: s.n,
          creditos: r[2],
          nombreEnCarrera: r[1]
        }));
      });
    });
    return out;
  };

  var porSlug = function (s) { return D.materias.filter(function (m) { return m.slug === s; })[0]; };
  var porClave = function (c) {
    if (!c) return null;
    var k = String(c).trim().toUpperCase();
    return D.materiasByClave[k] || D.materias.filter(function (m) { return m.clave.toUpperCase() === k; })[0];
  };
  var urlMateria = function (m, g, fromKey) {
    return "materia.html?m=" + m.slug + (g ? "&g=" + g.carpeta : "") + (fromKey ? "&from=" + encodeURIComponent(fromKey) : "");
  };
  var urlPrograma = function (m) { return "programa.html?id=" + encodeURIComponent(m.clave); };
  var fotoUrl = function (m, w) { return "https://images.unsplash.com/" + m.foto.id + "?auto=format&fit=crop&w=" + w + "&q=70"; };
  var foto = function (m, w, cls) {
    if (!m.foto) return "";
    return '<div class="ph sk ' + (cls || "") + '"><img class="ld" src="' + fotoUrl(m, w) + '" alt=""></div>';
  };

  var params = new URLSearchParams(location.search);
  var cur = porClave(params.get("id")) || porSlug(params.get("m"));
  var curG = cur && cur.guias.filter(function (g) { return g.carpeta === params.get("g"); })[0];
  if (page === "materia" && curG) {
    document.documentElement.classList.add("is-guide");
    document.body.classList.add("is-guide");
  }

  /* ---------- Tema claro / oscuro + Contrato Host↔Iframe ---------- */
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
  var syncIframeTheme = function (iframeEl) {
    if (!iframeEl || !iframeEl.contentWindow) return;
    var origin = (location.origin && location.origin !== "null") ? location.origin : "*";
    try {
      iframeEl.contentWindow.postMessage({ type: "lexmind-theme", theme: tema() }, origin);
    } catch (e) {}
  };
  var cambiarTema = function () {
    root.classList.add("tt");
    var next = tema() === "dark" ? "light" : "dark";
    if (S && S.setTheme) S.setTheme(next);
    else {
      root.dataset.theme = next;
      ls.set("lexmind_theme", next);
      ls.set("lx-theme", next);
      $$("iframe").forEach(syncIframeTheme);
    }
    etiquetaTema();
    setTimeout(function () { root.classList.remove("tt"); }, 320);
  };

  /* ---------- Esqueletos: imágenes y marcos ---------- */
  var listo = function (el) { el.classList.remove("ld"); if (el.parentNode) el.parentNode.classList.remove("sk"); };
  document.addEventListener("load", function (e) {
    var t = e.target;
    if (t && (t.tagName === "IMG" || t.tagName === "IFRAME") && t.classList.contains("ld")) listo(t);
    if (t && t.tagName === "IFRAME") syncIframeTheme(t);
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

  /* ---------- Menú lateral (Arquitectura limpia PRINCIPAL + CONSULTA) ---------- */
  var navItem = function (k, href, txt) {
    var active = k === page || (k === "materia" && page === "programa");
    return '<a href="' + href + '"' + (active ? ' class="on" aria-current="page"' : "") + "><span>" + txt + "</span></a>";
  };
  var saved = ss.get("lx-tree") || {};
  var det = function (id, abierto, titulo, cuerpo, cls, forzado) {
    var open = forzado ? true : (id in saved ? saved[id] : abierto);
    return '<details data-id="' + id + '"' + (cls ? ' class="' + cls + '"' : "") + (open ? " open" : "") +
      "><summary><span>" + titulo + "</span>" + ICO.chevD + '</summary><div class="lv">' + cuerpo + "</div></details>";
  };
  var arbol = function () {
    var movil = window.matchMedia("(max-width:860px)").matches;
    var activeCid = (S && S.load().careerId) || D.carrera.id;
    var careersHtml = D.carreras.map(function (c) {
      var sems = c.semestresData || [];
      var hasCur = !!(cur && cur.carreras.some(function (cc) { return cc.id === c.id; }));
      var openCareer = hasCur || (!cur && c.id === activeCid);
      var semsHtml = sems.map(function (s) {
        var cuerpo = (s.materias || []).map(function (row) {
          var m = D.materiasByClave[row[0]];
          if (!m) return "";
          return '<a class="' + (m.guias.length ? "" : "off") + (cur && m.clave === cur.clave ? " on" : "") + '" href="' + urlMateria(m) + '">' + esc(m.nombre) + "</a>";
        }).join("");
        var semHasCur = !!(cur && s.materias.some(function (row) { return row[0] === cur.clave; }));
        return det("s-" + c.id + "-" + s.n, false, semLabel(s.n), cuerpo, "", semHasCur);
      }).join("");
      return det("c-" + c.id, openCareer, esc(c.corto || c.nombre.replace("Licenciatura en ", "")), semsHtml, "", hasCur);
    }).join("");
    return det("root", !movil, "Pregrado · FCA", careersHtml, "root");
  };

  var side = $("#side");
  if (side) {
    side.innerHTML =
      '<div class="side-head">' +
        '<a class="brand" href="index.html" aria-label="LexMind, inicio"><img class="brand-iso" src="assets/img/isotipo.svg" alt=""><img class="brand-logo on-dark" src="assets/img/logo.svg" alt="LexMind"><img class="brand-logo on-light" src="assets/img/logo-dark.svg" alt="LexMind"></a>' +
      "</div>" +
      '<div class="side-scroll">' +
        '<div class="sec-label">Principal</div>' +
        '<nav class="nav" aria-label="Principal">' +
          navItem("home", "index.html", "Inicio") +
          navItem("mi-semestre", "mi-semestre.html", "Mi semestre") +
          navItem("calendario", "calendario.html", "Calendario") +
        "</nav>" +
        '<div class="sec-label">Consulta</div>' +
        '<nav class="nav" aria-label="Consulta">' +
          navItem("simulador", "simulador.html", "Simula tu horario") +
          navItem("evaluacion", "evaluacion.html", "Evaluación docente") +
          navItem("horarios", "horarios.html", "Horarios de reingreso") +
          navItem("carrera", "carrera.html", "Carrera") +
          navItem("materia", "materia.html", "Materias") +
        "</nav>" +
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
      if (on && on.scrollIntoView) {
        setTimeout(function () { on.scrollIntoView({ block: "nearest" }); }, 60);
      }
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

  /* ---------- Retorno contextual real (?from=) ---------- */
  var FROM_MAP = {
    simulador: { label: "Simula tu horario", href: "simulador.html" },
    "mi-semestre": { label: "Mi semestre", href: "mi-semestre.html" },
    evaluacion: { label: "Evaluación docente", href: "evaluacion.html" },
    carrera: { label: "Carrera", href: "carrera.html" },
    inicio: { label: "Inicio", href: "index.html" },
    calendario: { label: "Calendario", href: "calendario.html" }
  };
  var fromKey = params.get("from");
  var fromMeta = fromKey && FROM_MAP[fromKey] ? FROM_MAP[fromKey] : null;

  /* ---------- Barra superior: sin flechas en páginas raíz, breadcrumb en subpáginas ---------- */
  var activeCareer = D.getCareerById(S ? S.load().careerId : D.carrera.id);
  var ultimo = D.evaluacion.periodos[D.evaluacion.periodos.length - 1];
  var cab = { t: "LexMind", s: "", chip: "", acc: "", crumb: "" };
  if (page === "home") cab = { t: "Inicio", s: "6 licenciaturas · Plan 2024 · FCA UACH", chip: "", acc: "" };
  if (page === "mi-semestre") cab = { t: "Mi semestre", s: "Tu carrera, materias aprobadas, horario semanal y clases de hoy", chip: "", acc: '<a class="btn btn-sm" href="simulador.html">Simula tu horario' + ICO.chevR + "</a>" };
  if (page === "calendario") cab = { t: "Calendario", s: "Calendario mensual y avisos de próximos periodos · UACH", chip: "", acc: '<a class="btn btn-sm" href="https://uach.mx/calendario/" target="_blank" rel="noopener noreferrer">Portal UACH' + ICO.ext + "</a>" };
  if (page === "carrera") cab = { t: "Carrera", s: "Las 6 licenciaturas Plan 2024 y mapa visual de seriación · FCA UACH", chip: "", acc: "" };
  if (page === "horarios") cab = {
    t: "Horarios de reingreso",
    s: "Oferta académica, grupos, salones y docentes · FCA UACH",
    chip: "",
    acc: '<a class="btn btn-primary btn-sm" href="simulador.html">Simula tu horario' + ICO.chevR + "</a>"
  };
  if (page === "simulador") cab = {
    t: "Simula tu horario",
    s: "Planeador de inscripción conectado a Mi Semestre con auto-armador y prioridad SEGA · FCA UACH",
    chip: "",
    acc: ""
  };
  if (page === "evaluacion") cab = {
    t: "Evaluación docente", s: "Reportes oficiales de 2025 (datos crudos) · " + D.evaluacion.unidad, chip: "",
    acc: '<a class="btn btn-primary btn-sm" href="' + esc(ultimo.pdf) + '" target="_blank" rel="noopener noreferrer">PDF más reciente' + ICO.ext + "</a>"
  };
  if (page === "acerca") cab = { t: "Acerca de", s: "Información del proyecto, aviso legal y contacto", chip: "", acc: "" };
  if (page === "materia") {
    if (!cur) cab = { t: "Materias", s: "Árbol curricular de las 6 licenciaturas · FCA UACH Plan 2024", chip: plural(D.materias.length, "materia única", "materias únicas"), acc: "" };
    else if (curG) {
      var srcG = cur.ruta + curG.carpeta + "/index.html";
      cab = {
        t: curG.nombre,
        s: cur.nombre + " · " + semLabel(cur.semestre),
        crumb: '<a href="materia.html">Materias</a>' + ICO.chevR + '<a href="' + urlMateria(cur) + '">' + esc(cur.nombre) + "</a>" + ICO.chevR + "<span>" + esc(curG.nombre) + "</span>",
        acc: '<a class="btn btn-primary btn-sm" href="' + srcG + '" target="_blank" rel="noopener noreferrer">Nueva pestaña' + ICO.ext + "</a>"
      };
    } else {
      var siglasList = cur.carreras.map(function (cc) { return cc.siglas; }).filter(Boolean).join(", ");
      cab = {
        t: cur.nombre,
        s: cur.clave + " · " + cur.creditos + " créditos" + (siglasList ? " · " + siglasList : ""),
        crumb: '<a href="materia.html">Materias</a>' + ICO.chevR + "<span>" + esc(cur.nombre) + "</span>",
        chip: cur.guias.length ? plural(cur.guias.length, "guía", "guías") : ""
      };
    }
  }
  if (page === "programa") {
    if (cur) {
      cab = {
        t: "Información completa",
        s: cur.nombre + " · " + cur.clave + " · " + semLabel(cur.semestre),
        crumb: '<a href="materia.html">Materias</a>' + ICO.chevR + '<a href="' + urlMateria(cur) + '">' + esc(cur.nombre) + "</a>" + ICO.chevR + "<span>Programa</span>",
        acc: cur.programaUrl ? '<a class="btn btn-primary btn-sm" href="' + esc(cur.programaUrl) + '" target="_blank" rel="noopener noreferrer">PDF oficial (UACH)' + ICO.ext + "</a>" : ""
      };
    } else {
      cab = { t: "Información completa", s: "Carta descriptiva detallada · FCA UACH", chip: "", acc: "" };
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

    var contextualBackHtml = fromMeta
      ? '<a class="top-ghost-back" href="' + esc(fromMeta.href) + '">' + ICO.chevL + "<span>Volver a " + esc(fromMeta.label) + "</span></a>"
      : "";

    var top = document.createElement("header");
    top.className = "top";
    top.innerHTML =
      '<div class="top-l">' +
        contextualBackHtml +
        '<div class="top-t">' +
          (cab.crumb ? '<nav class="top-crumb" aria-label="Ruta de navegación">' + cab.crumb + "</nav>" : "") +
          "<h1>" + esc(cab.t) + "</h1>" +
          (cab.s ? "<p>" + esc(cab.s) + "</p>" : "") +
        "</div>" +
      "</div>" +
      '<div class="top-a' + (cab.chip || cab.acc ? " has-mob" : "") + '">' +
        (cab.chip ? '<span class="pill">' + esc(cab.chip) + "</span>" : "") +
        (cab.acc || "") +
        '<button type="button" class="sbtn" id="pal-open"><svg class="sbtn-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span class="sbtn-t">Buscar</span><kbd>Ctrl K</kbd></button>' +
      "</div>";
    main.insertBefore(top, main.firstChild);
    main.insertBefore(mob, top);
    var mOpen = $("#menu-open");
    if (mOpen && window.__lexMenu) mOpen.addEventListener("click", window.__lexMenu.open);
    /* Sincronizar variable CSS --topbar-height para vistas con guía embebida */
    var syncTopH = function () {
      var h = top.getBoundingClientRect().height;
      var mh = mob.offsetParent ? mob.getBoundingClientRect().height : 0;
      if (h > 0) root.style.setProperty("--topbar-height", Math.round(h + mh) + "px");
    };
    syncTopH();
    window.addEventListener("resize", syncTopH);
  }

  /* ---------- Buscador global unificado (Ctrl+K): Materias, Docentes y Secciones ---------- */
  var fixn = function (s) {
    var str = String(s || "");
    if (/[ÃÂ]/.test(str)) {
      try { return decodeURIComponent(escape(str)); } catch (e) { return str; }
    }
    return str;
  };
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
    if (!window.DOC || !items || items.some(function (i) { return i.cat === "docente"; })) return;
    window.DOC.d.forEach(function (d) {
      d[1] = fixn(d[1]);
      var ultProm = d[4] != null ? d[4] : d[2];
      var ultPer = d[4] != null ? "Ago–Dic 2025" : "Ene–Jun 2025";
      var ultEnc = d[4] != null ? d[5] : d[3];
      var i = {
        cat: "docente",
        t: d[1],
        s: "Evaluación docente · " + ultPer + (ultEnc ? " · " + plural(ultEnc, "encuesta", "encuestas") : ""),
        u: "evaluacion.html?q=" + encodeURIComponent(d[1]),
        k: d[0],
        score: typeof ultProm === "number" ? ultProm : null
      };
      i.n = norm(i.t + " " + i.s + " " + i.k);
      items.push(i);
    });
  };
  var armarItems = function () {
    if (items) return items;
    items = [
      { cat: "seccion", t: "Inicio", s: "Resumen de Mi semestre y catálogo de las 6 carreras", u: "index.html" },
      { cat: "seccion", t: "Mi semestre", s: "Tu carrera, materias aprobadas, horario semanal y clases de hoy", u: "mi-semestre.html" },
      { cat: "seccion", t: "Calendario", s: "Calendario mensual UACH, avisos de periodos y exportar a calendario", u: "calendario.html" },
      { cat: "seccion", t: "Simula tu horario", s: "Seriación desde Mi semestre, auto-armador, 3 planes y prioridad SEGA", u: "simulador.html" },
      { cat: "seccion", t: "Evaluación docente", s: "Reportes oficiales de 2025 por docente", u: "evaluacion.html" },
      { cat: "seccion", t: "Horarios de reingreso", s: "Oferta académica oficial y grupos FCA", u: "horarios.html" },
      { cat: "seccion", t: "Carrera y mapa de seriación", s: "6 licenciaturas FCA UACH y ruta crítica interactiva", u: "carrera.html" },
      { cat: "seccion", t: "Materias", s: "Árbol curricular de las " + D.materias.length + " materias únicas (6 carreras)", u: "materia.html" },
      { cat: "seccion", t: "Acerca de", s: "Proyecto, aviso legal y contacto", u: "acerca.html" },
      { cat: "seccion", t: "Cambiar tema (claro u oscuro)", s: "Acción · Alterna el aspecto visual", fn: cambiarTema }
    ];
    D.carreras.forEach(function (c) {
      items.push({ cat: "seccion", t: c.nombre, s: "Carrera · " + c.creditos + " cr. · " + c.materias + " materias · FCA UACH", u: "carrera.html?c=" + encodeURIComponent(c.id) });
    });
    D.materias.forEach(function (m) {
      var sigs = m.carreras.map(function (cc) { return cc.siglas; }).filter(Boolean).join(", ");
      items.push({
        cat: "materia",
        t: m.nombre,
        s: m.clave + " · " + m.creditos + " cr." + (sigs ? " · " + sigs : "") + (m.guias.length ? " · con guías" : ""),
        u: urlMateria(m),
        k: m.clave,
        hasG: m.guias.length > 0
      });
    });
    items.forEach(function (i) { i.n = norm(i.t + " " + i.s + " " + (i.k || "")); });
    if (window.DOC) agregarDocentes();
    return items;
  };
  var pal = null, sel = 0, vis = [];
  var ir = function (i) { if (i.fn) { cerrarPal(); i.fn(); } else location.href = i.u; };
  var scoreCls = function (v) { return v >= 4.5 ? "ok" : (v >= 4.0 ? "mid" : "low"); };
  var pintarPal = function () {
    var raw = $("#pal-q").value;
    var q = norm(raw).split(/\s+/).filter(Boolean);
    var all = armarItems();
    var match = function (i) { return q.every(function (w) { return i.n.indexOf(w) !== -1; }); };

    var mats = [], docs = [], secs = [];
    if (!q.length) {
      secs = all.filter(function (i) { return i.cat === "seccion"; }).slice(0, 6);
      mats = all.filter(function (i) { return i.cat === "materia" && i.hasG; }).slice(0, 3);
    } else {
      mats = all.filter(function (i) { return i.cat === "materia" && match(i); }).slice(0, 5);
      docs = all.filter(function (i) { return i.cat === "docente" && match(i); }).slice(0, 5);
      secs = all.filter(function (i) { return i.cat === "seccion" && match(i); }).slice(0, 4);
    }

    vis = [];
    var html = "";
    var addGroup = function (label, arr) {
      if (!arr.length) return;
      html += '<li class="pal-group" role="presentation">' + label + "</li>";
      arr.forEach(function (i) {
        var idxK = vis.length;
        vis.push(i);
        var right = "";
        if (i.cat === "docente" && typeof i.score === "number") {
          right = '<span class="pal-score neutral">' + i.score.toFixed(2) + "</span>";
        } else if (i.cat === "materia" && i.hasG) {
          right = '<span class="tag ok">Guía</span>';
        }
        html += '<li class="pal-item' + (idxK === 0 ? " on" : "") + '" role="option" data-k="' + idxK + '">' +
          '<div class="pal-l"><strong>' + esc(i.t) + "</strong><span>" + esc(i.s) + "</span></div>" +
          '<div class="pal-r">' + right + ICO.chevR + "</div>" +
        "</li>";
      });
    };

    if (!q.length) {
      addGroup("Secciones y herramientas", secs);
      addGroup("Materias con guías", mats);
    } else {
      addGroup("Materias", mats);
      addGroup("Docentes", docs);
      addGroup("Secciones y herramientas", secs);
    }

    sel = 0;
    $("#pal-list").innerHTML = vis.length ? html : '<li class="none">Sin resultados para "' + esc(raw.trim()) + '".</li>';
  };
  var marcar = function () {
    $$("#pal-list li[data-k]").forEach(function (li) { li.classList.toggle("on", +li.dataset.k === sel); });
    var on = $("#pal-list li.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  };
  var abrirPal = function () {
    if (!pal) {
      pal = document.createElement("div");
      pal.className = "pal"; pal.hidden = true;
      pal.innerHTML = '<div class="pal-catch"></div><div class="pal-box" role="dialog" aria-label="Buscador global">' +
        '<input id="pal-q" type="search" autocomplete="off" placeholder="Buscar materias, docentes o herramientas de LexMind…">' +
        '<ul id="pal-list" role="listbox"></ul><p class="pal-foot">Flechas para moverte · Enter para abrir · Esc para cerrar.</p></div>';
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
  var DEMORA = reducir ? 0 : (typeof D.demora === "number" ? D.demora : 450);
  if (content && main) {
    var sk = document.createElement("div");
    sk.id = "skel"; sk.className = "content skel-page"; sk.setAttribute("aria-busy", "true");
    sk.innerHTML = '<div class="spin" aria-hidden="true"></div><div class="sk sk-hero"></div>' +
      '<div class="sk-row"><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div></div><div class="sk sk-wide"></div>';
    main.insertBefore(sk, content);
    setTimeout(function () { estado.t = true; revelar(); }, DEMORA);
  }
  var contar = function (el) {
    var fin = +el.dataset.count, ini = performance.now(), dur = 750;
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
    var grupos = ".grid, .info-grid, .mini-grid, .kpis, .kpi-strip, .charts, .charts-strip, .two, .ed-list, .list-card, .split-panel, .prog-meta, .dlist";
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
      '<span class="mc-go">Abrir' + ICO.chevR + "</span></a>";
  };
  var ORD = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto", "Sexto", "Séptimo", "Octavo", "Noveno"];
  var tabLabel = function (n) { return typeof n === "number" ? ["1ro.", "2do.", "3ro.", "4to.", "5to.", "6to.", "7mo.", "8vo.", "9no."][n - 1] : n; };
  var semTitulo = function (n) { return typeof n === "number" ? ORD[n - 1] + " semestre" : "Materias optativas"; };

  /* Render visual del cronograma (16 semanas): omite tabla vacía si el PDF no marca semanas */
  var renderCronograma = function (rows) {
    if (!rows || !rows.length) {
      return '<p class="muted">El cronograma de esta materia aún no está disponible.</p>';
    }
    var normRows = rows.map(function (r) {
      return Array.isArray(r) ? { tema: r[0], semanas: r[1] || [] } : { tema: r.tema, semanas: r.semanas || [] };
    });
    var haySemanas = normRows.some(function (r) { return r.semanas.length > 0; });
    if (!haySemanas) {
      return '<p class="muted crono-note">El programa oficial de la UACH no marca semanas específicas en su cuadrícula para esta materia.</p>';
    }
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
      ths + "</tr></thead><tbody>" + body + "</tbody></table></div>";
  };

  /* ---------- Inicio: Resumen de Mi semestre (independiente) + Catálogo multi-carrera ---------- */
  if (page === "home") {
    var hs = $("#home-semestre");
    if (hs) {
      var renderHomeSemestre = function () {
        var sum = S ? S.getMiSemestreSummary(D, window.LEX_OFERTA) : null;
        var stHome = sum ? sum.state : { careerId: D.carrera.id };
        var curCareer = D.getCareerById(stHome.careerId);
        if (sum && sum.items.length) {
          var now = new Date();
          var jsDay = now.getDay();
          var dayIdx = jsDay === 0 ? -1 : jsDay - 1;
          var nowMin = now.getHours() * 60 + now.getMinutes();
          var DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

          var getDayClasses = function (dIdx) {
            var list = [];
            sum.items.forEach(function (it) {
              (it.grupo.s || []).forEach(function (ses) {
                if (ses[0] === dIdx) {
                  list.push({
                    ini: ses[1], fin: ses[2], salon: ses[3] || "",
                    materia: it.materia, grupo: it.grupo
                  });
                }
              });
            });
            list.sort(function (a, b) { return a.ini - b.ini; });
            return list;
          };

          var hoyClases = dayIdx >= 0 ? getDayClasses(dayIdx) : [];
          var labelDia = dayIdx >= 0 ? "Clases de hoy (" + DAY_NAMES[dayIdx] + ")" : "Próximas clases";
          if (!hoyClases.length) {
            for (var off = 1; off <= 6; off++) {
              var candDay = (jsDay === 0 ? 0 : dayIdx + off) % 6;
              var cand = getDayClasses(candDay);
              if (cand.length) {
                hoyClases = cand;
                labelDia = "Próximo día con clases (" + DAY_NAMES[candDay] + ")";
                break;
              }
            }
          }

          var todayHtml = hoyClases.length
            ? '<ul class="home-today-list">' + hoyClases.slice(0, 4).map(function (c) {
                var isNow = dayIdx >= 0 && nowMin >= c.ini && nowMin <= c.fin;
                var sal = c.salon ? (/STV|TV/i.test(c.salon) ? c.salon : "Salón\u00A0" + c.salon) : "Sin salón";
                return '<li' + (isNow ? ' class="is-now"' : "") + ">" +
                  '<span class="home-today-time">' + fmtMin(c.ini) + "–" + fmtMin(c.fin) + "</span>" +
                  '<div class="home-today-info"><strong>' + esc(c.materia.nombre) + "</strong><span>" + esc(c.grupo.p) + " · " + esc(sal) + "</span></div>" +
                "</li>";
              }).join("") + "</ul>"
            : '<p class="muted">Tus materias inscritas no tienen sesiones presenciales fijas registradas.</p>';

          var chipsHtml = sum.items.map(function (it) {
            var g1 = it.materia.guias[0];
            var href = urlMateria(it.materia, g1 || null, "inicio");
            return '<a class="home-mat-chip' + (g1 ? " has-g" : "") + '" href="' + href + '">' +
              "<span>" + esc(it.materia.nombre) + "</span>" +
              '<small>' + esc(it.grupo.g) + (g1 ? " · Guía" : "") + "</small>" +
            "</a>";
          }).join("");

          hs.innerHTML =
            '<div class="card home-sem">' +
              '<div class="home-sem-head">' +
                '<div>' +
                  '<span class="tag ok">' + esc(curCareer.corto || curCareer.nombre) + "</span>" +
                  "<h2>Resumen de Mi semestre</h2>" +
                  "<p>" + plural(sum.items.length, "materia cursando", "materias cursando") + " · " + sum.creditos + " créditos" +
                  (sum.state.miSemestrePeriodoLabel ? " · " + esc(sum.state.miSemestrePeriodoLabel) : "") + "</p>" +
                "</div>" +
                '<div class="home-sem-actions">' +
                  '<a class="btn btn-sm" href="simulador.html">Simulador' + ICO.chevR + "</a>" +
                  '<a class="btn btn-primary btn-sm" href="mi-semestre.html">Abrir Mi semestre' + ICO.chevR + "</a>" +
                "</div>" +
              "</div>" +
              '<div class="home-sem-grid">' +
                '<div class="home-sem-box"><small class="kicker">' + esc(labelDia) + "</small>" + todayHtml + "</div>" +
                '<div class="home-sem-box"><small class="kicker">Acceso rápido a tus materias en curso</small><div class="home-mat-chips">' + chipsHtml + "</div></div>" +
              "</div>" +
            "</div>";
        } else {
          hs.innerHTML =
            '<div class="home-sem-cta">' +
              '<div>' +
                "<strong>Configura Mi semestre para personalizar LexMind</strong>" +
                "<p>Registra tu carrera, tus materias aprobadas y las materias que cursas este ciclo en <strong>Mi semestre</strong>. Desde ahí se alimenta también el Simulador.</p>" +
              "</div>" +
              '<a class="btn btn-primary btn-sm" href="mi-semestre.html">Configurar Mi semestre' + ICO.chevR + "</a>" +
            "</div>";
        }
      };
      renderHomeSemestre();
      if (S) S.subscribe(renderHomeSemestre);
    }

    var curC = D.getCareerById(S ? S.load().careerId : D.carrera.id);
    var curSems = curC.semestresData || D.semestres;
    var curMats = D.getCareerMaterias(curC.id);
    var actAll = D.materias.filter(function (m) { return m.guias.length; });
    var actCareer = curMats.filter(function (m) { return m.guias.length; });
    var nGui = actAll.reduce(function (a, m) { return a + m.guias.length; }, 0);
    $("#lista").innerHTML = actAll.map(function (m) {
      return '<a class="card gcard pic" href="' + urlMateria(m, null, "inicio") + '">' + foto(m, 600) +
        '<div class="gb"><small>' + esc(m.clave) + " · " + esc(m.carreras.map(function (cc) { return cc.siglas; }).join(", ")) + "</small><h3>" + esc(m.nombre) + "</h3>" +
        "<p>" + plural(m.guias.length, "guía disponible", "guías disponibles") + "</p></div></a>";
    }).join("");
    var k = function (lbl, n, sub, col) {
      return '<div class="card kpi" style="--k:' + col + '"><small>' + lbl + '</small><b data-count="' + n + '">0</b><span>' + sub + "</span></div>";
    };
    $("#kpis").innerHTML =
      k("Carreras Plan 2024", D.carreras.length, "pregrado FCA cargadas", "var(--accent)") +
      k("Materias únicas", D.materias.length, "recicladas por clave", "var(--c2)") +
      k("Guías de parcial", nGui, "en " + actAll.length + " materias", "var(--c3)") +
      k("Periodos de evaluación", D.evaluacion.periodos.length, "reportes oficiales 2025", "var(--c4)");

    var pct = curMats.length ? Math.round(actCareer.length / curMats.length * 100) : 0;
    $("#cov").innerHTML = '<div class="ring" data-p="' + pct + '"><i>' + pct + '%</i></div><ul class="legend"><li>Con guías (' + esc(curC.siglas || curC.corto) + "): " + actCareer.length +
      '</li><li class="g">Sin guías: ' + (curMats.length - actCareer.length) + "</li></ul>";
    var maxN = Math.max.apply(null, curSems.map(function (s) { return s.materias.length; }));
    $("#bars").innerHTML = curSems.map(function (s) {
      var n = s.materias.length, a = actCareer.filter(function (m) { return m.semestre === s.n; }).length;
      var et = typeof s.n === "number" ? "S" + s.n : "Opt.";
      return '<div class="bcol" title="' + semLabel(s.n) + ": " + plural(n, "materia", "materias") + ", " + plural(a, "con guías", "con guías") + '"><em>' + n +
        '</em><div class="stack" style="--h:' + Math.round(n / maxN * 120) + 'px"><i style="height:' + Math.round(a / n * 100) + '%"></i></div><small>' + et + "</small></div>";
    }).join("");
    revisar();
  }

  /* ---------- Carrera: Selector de las 6 carreras + Ficha + Visor + Mapa visual de seriación ---------- */
  if (page === "carrera") {
    var stC = S ? S.load() : null;
    var reqCid = params.get("c") || (stC && stC.careerId);
    var selC = D.getCareerById(reqCid);

    var montarVisorMaterias = function (wrap, career) {
      if (!wrap || !career) return;
      var semsC = career.semestresData || D.semestres;
      var matsC = D.getCareerMaterias(career.id);
      var activo = ss.get("lx-sem-" + career.id);
      if (activo === null || !semsC.some(function (s) { return s.n === activo; })) activo = semsC[0] ? semsC[0].n : 1;
      wrap.innerHTML =
        '<div class="filters"><label class="search sm"><input id="f" type="search" placeholder="Filtrar por nombre o clave en ' + esc(career.siglas || career.corto) + '" aria-label="Filtrar materias"></label>' +
        '<button type="button" class="chip" id="solo" aria-pressed="false">Solo con guías</button><span class="count" id="cnt"></span></div>' +
        '<div class="tabs" id="tabs" role="tablist"></div><div id="sems"></div>';
      var pintar = function () {
        var q = norm($("#f", wrap).value).split(/\s+/).filter(Boolean);
        var solo = $("#solo", wrap).getAttribute("aria-pressed") === "true";
        var filtrando = q.length > 0 || solo;
        var tabsEl = $("#tabs", wrap);
        tabsEl.hidden = filtrando;
        tabsEl.innerHTML = semsC.map(function (s) {
          return '<button type="button" role="tab" class="tab" data-s="' + s.n + '" aria-selected="' + (s.n === activo) + '">' + tabLabel(s.n) + "</button>";
        }).join("");
        var total = 0, out = "";
        semsC.forEach(function (s) {
          if (!filtrando && s.n !== activo) return;
          var ms = matsC.filter(function (m) {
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
        var n = b.dataset.s; activo = isNaN(+n) ? n : +n; ss.set("lx-sem-" + career.id, activo); pintar();
      });
      pintar();
    };

    /* Mapa visual de seriación / ruta crítica por carrera */
    var montarMapaSeriacion = function (wrap, career) {
      if (!wrap || !career) return;
      var O = window.LEX_OFERTA;
      var reglas = (O && O.reglasPorCarrera && O.reglasPorCarrera[career.id]) || (O && career.id === "fca-cp-2024" ? O.reglas : null);
      if (!reglas) { wrap.innerHTML = ""; return; }
      var semsC = career.semestresData || D.semestres;
      var matsC = D.getCareerMaterias(career.id);
      var totalCrC = career.creditos || matsC.reduce(function (a, m) { return a + m.creditos; }, 0);
      var byClave = {};
      matsC.forEach(function (m) { byClave[m.clave] = m; });
      var hijos = {};
      matsC.forEach(function (m) { hijos[m.clave] = []; });
      Object.keys(reglas).forEach(function (cl) {
        (reglas[cl].req || []).forEach(function (r) { if (hijos[r]) hijos[r].push(cl); });
      });

      var getAncestros = function (cl) {
        var visA = {}, st = ((reglas[cl] && reglas[cl].req) || []).slice();
        while (st.length) {
          var c = st.pop();
          if (visA[c]) continue;
          visA[c] = true;
          ((reglas[c] && reglas[c].req) || []).forEach(function (p) { if (!visA[p]) st.push(p); });
        }
        return visA;
      };
      var getDescendientes = function (cl) {
        var visD = {}, st = (hijos[cl] || []).slice();
        while (st.length) {
          var c = st.pop();
          if (visD[c]) continue;
          visD[c] = true;
          (hijos[c] || []).forEach(function (nx) { if (!visD[nx]) st.push(nx); });
        }
        return visD;
      };

      var focoClave = null;
      var pintarSeriacion = function () {
        var stNow = S ? S.load() : { cursadas: {} };
        var cursadas = stNow.cursadas || {};
        var crAprob = matsC.reduce(function (a, m) { return a + (cursadas[m.clave] ? m.creditos : 0); }, 0);
        var pctAprob = totalCrC ? Math.round((crAprob / totalCrC) * 100) : 0;

        var preMap = focoClave ? getAncestros(focoClave) : {};
        var depMap = focoClave ? getDescendientes(focoClave) : {};
        var preList = Object.keys(preMap);
        var depList = Object.keys(depMap);

        var detailHtml = "";
        if (focoClave && byClave[focoClave]) {
          var fm = byClave[focoClave];
          var reg = reglas[focoClave] || {};
          var isApr = !!cursadas[focoClave];
          var msg = "<strong>" + esc(fm.nombre) + "</strong> (" + esc(fm.clave) + " · " + fm.creditos + " cr.): ";
          if (depList.length) {
            msg += "desbloquea <strong>" + plural(depList.length, "materia futura", "materias futuras") + "</strong> en cascada. ";
          } else {
            msg += "no bloquea materias posteriores directamente. ";
          }
          if (preList.length) {
            msg += "Requiere " + preList.map(function (c) { return byClave[c] ? byClave[c].nombre : c; }).join(", ") + ". ";
          }
          if (reg.minPct) {
            var reqCr = Math.ceil(totalCrC * reg.minPct);
            msg += "Candado de " + Math.round(reg.minPct * 100) + "% (" + reqCr + " cr.; tienes " + crAprob + " cr.).";
          }
          detailHtml =
            '<div class="ser-detail">' +
              "<div>" + msg + "</div>" +
              '<div class="ser-detail-actions">' +
                '<button type="button" class="btn btn-sm" id="ser-toggle-ok">' + (isApr ? "Quitar aprobada" : "Marcar aprobada") + "</button>" +
                '<a class="btn btn-primary btn-sm" href="' + urlMateria(fm, null, "carrera") + '">Ver ficha' + ICO.chevR + "</a>" +
                '<button type="button" class="ico-btn-ghost" id="ser-clear" title="Limpiar selección" aria-label="Limpiar selección">' + ICO.close + "</button>" +
              "</div>" +
            "</div>";
        } else {
          detailHtml =
            '<div class="ser-detail">' +
              "<div>Toca cualquier materia del mapa de <strong>" + esc(career.corto || career.nombre) + "</strong> para resaltar sus <strong>prerrequisitos</strong> y qué materias te <strong>desbloquea</strong>. Avance guardado en Mi Semestre: <strong>" + crAprob + "/" + totalCrC + " cr. (" + pctAprob + "%)</strong>.</div>" +
              '<div class="ser-detail-actions"><a class="btn btn-sm" href="mi-semestre.html">Editar en Mi Semestre' + ICO.chevR + "</a></div>" +
            "</div>";
        }

        var colsHtml = semsC.map(function (s) {
          var ms = matsC.filter(function (m) { return m.semestre === s.n; });
          var nodes = ms.map(function (m) {
            var reg = reglas[m.clave] || {};
            var isApr = !!cursadas[m.clave];
            var isSel = focoClave === m.clave;
            var isPre = !!preMap[m.clave];
            var isDep = !!depMap[m.clave];
            var isDim = !!focoClave && !isSel && !isPre && !isDep;
            var cls = "ser-node" +
              (isApr ? " is-approved" : "") +
              (isSel ? " is-selected" : "") +
              (isPre ? " is-prereq" : "") +
              (isDep ? " is-dep" : "") +
              (isDim ? " is-dim" : "");
            var nHijos = (hijos[m.clave] || []).length;
            return '<button type="button" class="' + cls + '" data-ser="' + esc(m.clave) + '" aria-pressed="' + isSel + '">' +
              '<span class="ser-node-top"><span>' + esc(m.clave) + "</span><span>" + (isApr ? "✓" : (m.creditos + " cr.")) + "</span></span>" +
              '<span class="ser-node-name">' + esc(m.nombre) + "</span>" +
              ((reg.minPct || nHijos > 0)
                ? '<span class="ser-node-badges">' +
                    (reg.minPct ? '<span class="ser-lock-pill">' + Math.round(reg.minPct * 100) + "% cr.</span>" : "") +
                    (nHijos > 0 ? '<span class="ser-lock-pill">Abre ' + nHijos + "</span>" : "") +
                  "</span>"
                : "") +
            "</button>";
          }).join("");
          return '<div class="ser-col"><div class="ser-col-head">' + esc(tabLabel(s.n)) + "</div>" + nodes + "</div>";
        }).join("");

        wrap.innerHTML =
          '<div class="card ser-card">' +
            '<div class="ser-head">' +
              '<div><h2>Mapa visual de seriación · ' + esc(career.siglas || career.corto) + "</h2>" +
              "<p>Prerrequisitos y candados del Plan 2024. Las materias que marcaste como aprobadas en Mi Semestre se muestran en verde.</p></div>" +
              '<div class="ser-legend">' +
                '<span class="ser-leg"><i class="ser-dot ok"></i>Aprobada</span>' +
                '<span class="ser-leg"><i class="ser-dot sel"></i>Seleccionada</span>' +
                '<span class="ser-leg"><i class="ser-dot pre"></i>Prerrequisito</span>' +
                '<span class="ser-leg"><i class="ser-dot dep"></i>Se desbloquea / bloquea</span>' +
                '<span class="ser-leg"><i class="ser-dot lock"></i>Candado 60–70% cr.</span>' +
              "</div>" +
            "</div>" +
            detailHtml +
            '<div class="ser-board-wrap"><div class="ser-board">' + colsHtml + "</div></div>" +
          "</div>";

        var clBtn = $("#ser-clear", wrap);
        if (clBtn) clBtn.addEventListener("click", function () { focoClave = null; pintarSeriacion(); });
        var tgBtn = $("#ser-toggle-ok", wrap);
        if (tgBtn && focoClave && S) {
          tgBtn.addEventListener("click", function () {
            var curSt = S.load();
            if (curSt.cursadas[focoClave]) delete curSt.cursadas[focoClave];
            else curSt.cursadas[focoClave] = true;
            S.save(curSt);
            pintarSeriacion();
          });
        }
      };

      wrap.onclick = function (e) {
        var btn = e.target.closest("button[data-ser]");
        if (!btn) return;
        focoClave = focoClave === btn.dataset.ser ? null : btn.dataset.ser;
        pintarSeriacion();
      };
      pintarSeriacion();
    };

    var seleccionarCarrera = function (next, animar) {
      selC = next;
      if (S) S.patch({ careerId: selC.id });
      var selEl = $("#career-select");
      if (selEl && selEl.value !== selC.id) selEl.value = selC.id;
      var statusEl = $("#career-status");
      if (statusEl) {
        statusEl.className = "tag ok";
        statusEl.textContent = "Plan 2024 completo";
      }
      pintarFicha(selC, animar);
    };

    var pintarFicha = function (c, animar) {
      var fh = $("#ficha-head"), fg = $("#ficha"), vm = $("#carrera-materias"), vs = $("#carrera-seriacion");
      if (fh) {
        fh.innerHTML =
          '<div class="ficha-title">' +
            "<h2>" + esc(c.nombre) + "</h2>" +
            (c.descripcion ? '<p class="ficha-desc">' + esc(c.descripcion) + "</p>" : "") +
          "</div>" +
          '<span class="tag ok">Plan 2024 disponible</span>';
      }
      if (fg) {
        fg.innerHTML =
          '<div class="fg-item"><small>Grado</small><strong>' + esc(c.grado || "Licenciatura") + "</strong></div>" +
          '<div class="fg-item"><small>Plan de estudios</small><strong>' + esc(c.plan || ("Plan " + c.planYear)) + "</strong></div>" +
          '<div class="fg-item"><small>Duración</small><strong>' + (c.semestres || 9) + " semestres</strong></div>" +
          '<div class="fg-item"><small>Modalidad</small><strong>' + esc(c.modalidad || "Presencial y virtual") + "</strong></div>" +
          '<div class="fg-item"><small>Créditos</small><strong>' + esc(c.creditos || "—") + "</strong></div>" +
          '<div class="fg-item"><small>Materias</small><strong>' + esc(c.materias || "—") + "</strong></div>" +
          (c.curriculumMapUrl
            ? '<div class="fg-item fg-link"><small>Mapa curricular</small><a class="lnk" href="' + esc(c.curriculumMapUrl) + '" target="_blank" rel="noopener noreferrer">Abrir PDF oficial' + ICO.ext + "</a></div>"
            : "") +
          (c.planUrl
            ? '<div class="fg-item fg-link"><small>Portal UACH</small><a class="lnk" href="' + esc(c.planUrl) + '" target="_blank" rel="noopener noreferrer">Plan en uach.mx' + ICO.ext + "</a></div>"
            : '<div class="fg-item fg-link"><small>Horarios de reingreso</small><a class="lnk" href="horarios.html">Consultar oferta' + ICO.chevR + "</a></div>");
        if (animar && !reducir) {
          fg.classList.remove("ficha-swap");
          void fg.offsetWidth;
          fg.classList.add("ficha-swap");
        }
      }
      if (vm) {
        montarVisorMaterias(vm, c);
        montarMapaSeriacion(vs, c);
      }
    };

    var crWrap = $("#carreras");
    if (crWrap) {
      crWrap.innerHTML =
        '<div class="cr-picker-l">' +
          '<label for="career-select">Carrera FCA UACH</label>' +
          '<select id="career-select" class="cr-select" aria-label="Seleccionar carrera">' +
            D.carreras.map(function (c) {
              return '<option value="' + esc(c.id) + '"' + (c.id === selC.id ? " selected" : "") + ">" +
                esc(c.nombre) + " (" + c.materias + " mat. · " + c.creditos + " cr.)" +
              "</option>";
            }).join("") +
          "</select>" +
        "</div>" +
        '<div class="cr-picker-r">' +
          '<span id="career-status" class="tag ok">Plan 2024 completo</span>' +
        "</div>";

      $("#career-select", crWrap).addEventListener("change", function () {
        var next = D.getCareerById(this.value);
        if (next && next.id !== selC.id) seleccionarCarrera(next, true);
      });
    }
    pintarFicha(selC, false);
  }

  /* ---------- Horarios de reingreso (sin enlace doble consecutivo, sin "o clave") ---------- */
  if (page === "horarios") {
    var hv = $("#horarios-vista"), cH = D.carrera;
    if (hv) {
      hv.innerHTML =
        '<section class="home-sec">' +
          '<div class="ed-head">' +
            '<div><h2>Horarios de reingreso y oferta académica</h2>' +
            '<p class="ed-sub">Grupos, materias, horarios, salones y docentes disponibles para el periodo vigente en la FCA UACH.</p></div>' +
          "</div>" +
          '<div class="card uni-panel">' +
            '<div class="split-panel">' +
              '<article class="split-col">' +
                '<span class="tag ok">Enlace principal · Recomendado</span>' +
                "<h3>Página oficial de reingreso (FCA)</h3>" +
                "<p>La facultad publica y actualiza aquí los horarios de todas las modalidades (presencial y virtual) al inicio de cada semestre.</p>" +
                '<div class="row"><a class="btn btn-primary btn-sm" href="' + esc(cH.schedulesPageUrl) + '" target="_blank" rel="noopener noreferrer">Abrir portal de reingreso' + ICO.ext + "</a></div>" +
              "</article>" +
              (cH.currentSchedulePdfUrl
                ? '<article class="split-col">' +
                    '<span class="tag mute">Acceso directo · Semestral</span>' +
                    "<h3>PDF vigente: " + esc(cH.currentScheduleLabel || "Semestre en curso") + "</h3>" +
                    "<p>Documento con grupos, salones y profesores en modalidad presencial. Cambia cada semestre; si deja de abrir, usa el portal principal.</p>" +
                    '<div class="row"><a class="btn btn-sm" href="' + esc(cH.currentSchedulePdfUrl) + '" target="_blank" rel="noopener noreferrer">Abrir PDF de grupos' + ICO.ext + "</a></div>" +
                  "</article>"
                : "") +
            "</div>" +
          "</div>" +
        "</section>" +
        '<section class="home-sec">' +
          '<div class="sec-title"><h2>Herramientas útiles para armar tu horario</h2></div>' +
          '<div class="card list-card">' +
            '<a class="ed-row" href="simulador.html">' +
              "<div><h3>Simula tu horario</h3><p>Marca tus materias cursadas, revisa cuáles tienes desbloqueadas, usa el auto-armador y obtén tu orden de prioridad para SEGA.</p></div>" +
              '<span class="ed-go">Abrir simulador' + ICO.chevR + "</span>" +
            "</a>" +
            '<a class="ed-row" href="evaluacion.html">' +
              "<div><h3>Evaluación docente</h3><p>Busca por nombre a los profesores que aparecen en el horario para conocer su promedio y encuestas oficiales.</p></div>" +
              '<span class="ed-go">Consultar' + ICO.chevR + "</span>" +
            "</a>" +
            '<a class="ed-row" href="carrera.html">' +
              "<div><h3>Mapas curriculares oficiales (PDF)</h3><p>Revisa la retícula, créditos y seriación de las 6 licenciaturas Plan 2024 de la FCA UACH.</p></div>" +
              '<span class="ed-go">Ver carreras' + ICO.chevR + "</span>" +
            "</a>" +
            '<a class="ed-row" href="materia.html">' +
              "<div><h3>Catálogo de materias</h3><p>Explora la descripción, objetos de estudio, cronograma y programa completo de las " + D.materias.length + " materias únicas de la FCA.</p></div>" +
              '<span class="ed-go">Ver materias' + ICO.chevR + "</span>" +
            "</a>" +
          "</div>" +
        "</section>";
    }
  }

  /* ---------- Materia: árbol curricular multi-carrera, portada reciclada por clave o visor ---------- */
  if (page === "materia") {
    var v = $("#vista"), h = "";
    if (!cur) {
      document.title = "Materias · LexMind";
      var selTreeCareer = "todas";
      v.innerHTML =
        '<div class="filters">' +
          '<label class="search sm"><input id="tf" type="search" placeholder="Filtrar materia o clave en las 6 carreras" aria-label="Filtrar árbol de materias"></label>' +
          '<button type="button" class="chip" id="tsolo" aria-pressed="false">Solo con guías</button>' +
          '<button type="button" class="btn btn-sm" id="texpand">Expandir todo</button>' +
          '<span class="count" id="tcnt"></span>' +
        "</div>" +
        '<div class="chips" id="tcareers" style="margin-bottom:14px">' +
          '<button type="button" class="chip" data-tc="todas" aria-pressed="true">Todas las carreras (6)</button>' +
          D.carreras.map(function (c) {
            return '<button type="button" class="chip" data-tc="' + esc(c.id) + '" aria-pressed="false">' + esc(c.siglas || c.corto) + "</button>";
          }).join("") +
        "</div>" +
        '<section class="card mtree-card" id="mtree" aria-label="Árbol curricular de materias"></section>';

      var todoAbierto = false;
      var activeCidTree = S ? S.load().careerId : D.carrera.id;
      var pintarArbol = function () {
        var q = norm($("#tf").value).split(/\s+/).filter(Boolean);
        var solo = $("#tsolo").getAttribute("aria-pressed") === "true";
        var filtrando = q.length > 0 || solo;
        var seenUnique = {};

        var careersList = selTreeCareer === "todas"
          ? D.carreras
          : D.carreras.filter(function (c) { return c.id === selTreeCareer; });

        var careersHtml = careersList.map(function (c) {
          var semsC = c.semestresData || [];
          var countCareer = 0;
          var semsHtml = semsC.map(function (s) {
            var ms = [];
            (s.materias || []).forEach(function (row) {
              var canon = D.materiasByClave[row[0]];
              if (!canon) return;
              if (solo && !canon.guias.length) return;
              if (q.length && !q.every(function (w) { return norm(canon.nombre + " " + canon.clave + " " + c.siglas).indexOf(w) !== -1; })) return;
              seenUnique[canon.clave] = true;
              ms.push(Object.assign({}, canon, { semestre: s.n, creditos: row[2] }));
            });
            if (!ms.length) return "";
            countCareer += ms.length;
            var nGuias = ms.filter(function (m) { return m.guias.length; }).length;
            var abierto = filtrando || todoAbierto || (selTreeCareer !== "todas" && nGuias > 0);
            var leaves = ms.map(function (m) {
              var conG = m.guias.length > 0;
              var shared = m.carreras.length > 1;
              return '<a class="mt-leaf' + (conG ? " has-g" : "") + '" href="' + urlMateria(m) + '">' +
                '<span class="mt-code">' + esc(m.clave) + "</span>" +
                '<span class="mt-title">' + esc(m.nombre) + "</span>" +
                '<span class="mt-meta">' +
                  (shared ? '<span class="tag mute" title="Materia compartida en ' + m.carreras.length + ' carreras">' + m.carreras.length + " car.</span>" : "") +
                  '<span class="mt-cr">' + m.creditos + " cr.</span>" +
                  (conG ? '<span class="tag ok">' + plural(m.guias.length, "guía", "guías") + "</span>" : "") +
                  ICO.chevR +
                "</span>" +
              "</a>";
            }).join("");
            return '<details class="mt-node mt-sem"' + (abierto ? " open" : "") + ">" +
              "<summary>" +
                ICO.chevD +
                '<span class="mt-sum-t">' + esc(semTitulo(s.n)) + "</span>" +
                '<span class="mt-sum-m">' + plural(ms.length, "materia", "materias") + (nGuias ? " · " + nGuias + " con guías" : "") + "</span>" +
              "</summary>" +
              '<div class="mt-branch">' + leaves + "</div>" +
            "</details>";
          }).join("");

          if (!countCareer) return "";
          var openCareer = filtrando || todoAbierto || selTreeCareer !== "todas" || c.id === activeCidTree;
          return '<details class="mt-node mt-career"' + (openCareer ? " open" : "") + ">" +
            "<summary>" + ICO.chevD + '<span class="mt-sum-t">' + esc(c.nombre) + '</span><span class="tag ok">' + esc(c.siglas) + " · " + countCareer + "</span></summary>" +
            '<div class="mt-branch">' + semsHtml + "</div>" +
          "</details>";
        }).join("");

        var totalUnique = Object.keys(seenUnique).length;
        $("#mtree").innerHTML = totalUnique
          ? '<details class="mt-node mt-root" open>' +
              "<summary>" + ICO.chevD + '<span class="mt-sum-t">Pregrado · FCA UACH</span><span class="mt-sum-m">' + plural(careersList.length, "carrera", "carreras") + " · " + plural(totalUnique, "materia única", "materias únicas") + "</span></summary>" +
              '<div class="mt-branch">' + careersHtml + "</div>" +
            "</details>"
          : '<p class="empty">No hay materias en el árbol con ese criterio.</p>';

        $("#tcnt").textContent = plural(totalUnique, "materia única", "materias únicas");
        var expBtn = $("#texpand");
        if (expBtn) expBtn.textContent = todoAbierto ? "Contraer todo" : "Expandir todo";
      };

      $("#tf").addEventListener("input", pintarArbol);
      $("#tsolo").addEventListener("click", function () {
        this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true");
        pintarArbol();
      });
      $("#tcareers").addEventListener("click", function (e) {
        var b = e.target.closest("button[data-tc]");
        if (!b) return;
        selTreeCareer = b.dataset.tc;
        $$("#tcareers .chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        pintarArbol();
      });
      $("#texpand").addEventListener("click", function () {
        todoAbierto = !todoAbierto;
        $$("#mtree .mt-career, #mtree .mt-sem").forEach(function (d) { d.open = todoAbierto; });
        this.textContent = todoAbierto ? "Contraer todo" : "Expandir todo";
      });
      pintarArbol();
    } else if (curG) {
      var guideTitle = cur.nombre + " · " + curG.nombre;
      document.title = guideTitle + " · LexMind";
      var src = cur.ruta + curG.carpeta + "/index.html";
      v.innerHTML = '<section class="viewer"><div class="frame sk"><iframe id="guide-frame" class="ld" src="' + src + '" title="' + esc(guideTitle) + '"></iframe></div></section>';
      var gf = $("#guide-frame", v);
      if (gf) {
        gf.title = guideTitle;
        gf.addEventListener("load", function () { syncIframeTheme(gf); });
      }
    } else {
      document.title = cur.nombre + " · LexMind";
      var nU = cur.unidades.length, g1 = cur.guias[0];
      var heroBtns =
        (g1 ? '<a class="hbtn hbtn-p" href="' + urlMateria(cur, g1) + '">Abrir ' + esc(g1.nombre) + "</a>" : "") +
        '<a class="hbtn ' + (g1 ? "hbtn-s" : "hbtn-p") + '" href="#unidades">' + (nU ? "Explorar " + plural(nU, "objeto", "objetos") : "Ver temario") + "</a>" +
        (cur.completo ? '<a class="hbtn hbtn-s" href="' + urlPrograma(cur) + '">Información completa</a>' : "");
      var sharedStrip = cur.carreras && cur.carreras.length
        ? '<div class="ub"><h2>Carreras que incluyen esta materia</h2><div class="mat-careers-pills">' +
            cur.carreras.map(function (cc) {
              return '<a class="mat-career-pill" href="carrera.html?c=' + esc(cc.id) + '">' +
                "<strong>" + esc(cc.siglas || cc.corto) + "</strong>" +
                "<span>" + esc(cc.corto) + " · " + esc(semLabel(cc.semestre)) + " · " + cc.creditos + " cr.</span>" +
              "</a>";
            }).join("") +
          "</div></div>"
        : "";
      h = '<div class="pv" data-area="' + (cur.area || "") + '">';
      h += '<section class="hero' + (cur.foto ? "" : " nofoto") + '">' + (cur.foto ? '<div class="ph sk hero-img"><img class="ld" src="' + fotoUrl(cur, 1600) + '" alt=""></div>' : "") +
        '<div class="hero-shade"></div><div class="hero-in">' +
        '<span class="glass">' + esc(cur.clave) + " · " + cur.creditos + " créditos" + (cur.carreras.length > 1 ? " · " + cur.carreras.length + " carreras" : " · " + semLabel(cur.semestre)) + "</span>" +
        (cur.area ? '<p class="eyebrow">' + esc(AREAS[cur.area] || cur.area) + "</p>" : "") +
        "<h2>" + esc(cur.nombre) + '</h2><div class="hbtns">' + heroBtns + "</div></div>" +
        "</section>";

      /* Bloque 1: Descripción + Guías de estudio + Carreras que la comparten */
      h += '<section class="card block uni warm dq">' +
        '<div class="ub"><h2>Descripción</h2>' +
        (cur.descripcion ? "<p>" + esc(cur.descripcion) + "</p>" : '<p class="muted">Consulta el programa detallado o el PDF oficial de la UACH para más información de esta materia.</p>') + "</div>" +
        sharedStrip +
        '<div class="ub pv-guides-inline" id="temario"><h2>Guías de estudio</h2>' +
        (cur.guias.length
          ? '<div class="card list-card">' + cur.guias.map(function (g) {
              return '<a class="ed-row" href="' + urlMateria(cur, g) + '"><div><h3>' + esc(g.nombre) + '</h3><p>Guía interactiva de estudio</p></div><span class="ed-go">Abrir' + ICO.chevR + "</span></a>";
            }).join("") + "</div>"
          : '<p class="muted">Esta materia todavía no tiene guías interactivas publicadas.</p>') + "</div>" +
        '<div class="ub"><h2>Competencias</h2>' +
        (cur.competencias.length ? '<ul class="comp">' + cur.competencias.map(function (c) {
          var m = /^([A-Z]\d+)\.\s*(.+)$/.exec(c.t), tit = m ? m[2] : c.t;
          return "<li>" + (m ? '<span class="code">' + esc(m[1]) + "</span>" : "") + "<div><strong>" + esc(tit) + "</strong>" + (c.d ? "<span>" + esc(c.d) + "</span>" : "") + "</div></li>";
        }).join("") + "</ul>" : '<p class="muted">Las competencias se consultan en el programa oficial de la materia.</p>') + "</div>" +
        '<div class="ub" id="unidades"><h2>Objetos de estudio</h2>' +
        (nU ? '<ol class="ul">' + cur.unidades.map(function (u, n) {
          return '<li' + (n >= 5 ? ' class="extra" hidden' : "") + '><span class="n">' + (n + 1) + '</span><span class="ut">' + esc(u) + "</span></li>";
        }).join("") + "</ol>" + (nU > 5 ? '<button type="button" class="btn btn-sm" id="ver-u" style="margin-top:12px">Ver todos (' + nU + ")</button>" : "")
          : '<p class="muted">Los objetos de estudio se consultan en el programa oficial de la materia.</p>') + "</div>" +
        "</section>";

      h += "</div>";
      v.innerHTML = h;
      var vu = $("#ver-u");
      if (vu) vu.addEventListener("click", function () {
        $$("#unidades .extra").forEach(function (li) { li.hidden = false; }); vu.remove();
      });
    }
    revisar(v);
  }

  /* ---------- Información completa del programa (sin duplicación topbar/hero) ---------- */
  if (page === "programa") {
    var pv = $("#prog-vista");
    var P = (window.LEX_PROGRAMAS || {})[cur ? cur.clave : ""];
    if (!cur) {
      document.title = "Información completa · LexMind";
      pv.innerHTML = '<section class="card block"><h2>Materia no especificada</h2><p class="muted" style="margin-bottom:14px">Selecciona una materia del catálogo para consultar la información completa de su programa académico.</p><a class="btn btn-primary btn-sm" href="materia.html">Ir al catálogo de materias' + ICO.chevR + "</a></section>";
    } else if (!P) {
      document.title = cur.nombre + " · Información completa · LexMind";
      pv.innerHTML =
        '<section class="card block"><h2>' + esc(cur.nombre) + " (" + esc(cur.clave) + ")</h2>" +
        '<p class="muted" style="margin-bottom:14px">El desglose completo de esta materia optativa aún no se encuentra disponible.</p>' +
        '<div class="row"><a class="btn btn-sm" href="' + urlMateria(cur) + '">' + ICO.chevL + "Volver a la materia</a></div></section>";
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
      out += '<section class="hero prog-hero' + (cur.foto ? "" : " nofoto") + '">' +
        (cur.foto ? '<div class="ph sk hero-img"><img class="ld" src="' + fotoUrl(cur, 1600) + '" alt=""></div>' : "") +
        '<div class="hero-shade"></div><div class="hero-in">' +
        '<span class="glass">' + esc(cur.clave) + " · " + semLabel(cur.semestre) + " · " + cur.creditos + " créditos</span>" +
        (cur.area ? '<p class="eyebrow">' + esc(AREAS[cur.area] || cur.area) + " · Programa detallado</p>" : "") +
        "<h2>" + esc(cur.nombre) + "</h2>" +
        '<div class="hbtns">' +
          '<a class="hbtn hbtn-p" href="#p-objetos">Ver ' + plural(P.objetos.length, "objeto de estudio", "objetos de estudio") + "</a>" +
        "</div></div></section>";

      out += '<nav class="prog-nav" aria-label="Secciones del programa">' +
        '<a href="#p-ficha">Ficha técnica</a>' +
        '<a href="#p-desc">Descripción</a>' +
        '<a href="#p-comp">Competencias</a>' +
        '<a href="#p-objetos">Objetos de estudio (' + P.objetos.length + ")</a>" +
        '<a href="#p-crono">Cronograma</a>' +
        '<a href="#p-eval">Evaluación</a>' +
        '<a href="#site-footer">Fuentes y enlaces</a>' +
        "</nav>";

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

  /* ---------- Evaluación docente: únicamente datos crudos oficiales de la UACH ---------- */
  if (page === "evaluacion") {
    estado.d = false;
    var E = D.evaluacion, per = params.get("p"), ver = 25, rows = [];
    var corto = { ej: "Ene–Jun 2025", ad: "Ago–Dic 2025" };
    var idx = { ej: 2, ad: 4 };
    if (!corto[per]) per = "todos";

    /* Índice inverso de grupos ofertados por docente para puente Evaluación -> Simulador */
    var gruposPorDocDk = {}, gruposPorDocNom = {};
    if (window.LEX_OFERTA && window.LEX_OFERTA.grupos) {
      Object.keys(window.LEX_OFERTA.grupos).forEach(function (cl) {
        (window.LEX_OFERTA.grupos[cl] || []).forEach(function (g) {
          if (g.dk) gruposPorDocDk[g.dk] = (gruposPorDocDk[g.dk] || 0) + 1;
          var pn = norm(g.p);
          if (pn) gruposPorDocNom[pn] = (gruposPorDocNom[pn] || 0) + 1;
        });
      });
    }
    var contarGruposDoc = function (d) {
      return gruposPorDocDk[d[0]] || gruposPorDocNom[norm(d[1])] || 0;
    };

    $("#fuente").textContent = E.fuente + ". Unidad académica: " + E.unidad + ". Solo se muestran los datos oficiales publicados por la UACH, sin análisis ni interpretaciones adicionales.";
    $("#periodos").innerHTML = E.periodos.map(function (p) {
      return '<article class="split-col"><small class="ed-kicker">Ciclo ' + esc(p.ciclo) + "</small><h3>" + esc(p.nombre) + "</h3>" +
        "<p>Impreso el " + esc(p.impresion) + '. <span id="n-' + p.id + '" class="cnt-sk sk">&nbsp;</span></p>' +
        '<div class="row"><a class="btn btn-primary btn-sm" href="' + esc(p.pdf) + '" target="_blank" rel="noopener noreferrer">Abrir PDF oficial' + ICO.ext + "</a></div></article>";
    }).join("");

    $("#chips").innerHTML =
      [["todos", "Todos los periodos"]].concat(E.periodos.map(function (p) { return [p.id, p.nombre]; })).map(function (c) {
        return '<button type="button" class="chip" data-p="' + c[0] + '" aria-pressed="' + (c[0] === per) + '">' + esc(c[1]) + "</button>";
      }).join("");

    var skel = function () {
      var s = ""; for (var i = 0; i < 7; i++) s += '<li class="drow"><div class="dn"><span class="sk sk-l"></span><span class="sk sk-s"></span></div><div class="dv"><span class="sk sk-b"></span></div></li>';
      $("#res").innerHTML = s;
    };
    skel();

    var celda = function (d, id, nombre) {
      var pgs = (window.DOCP || {})[d[0]], pg = pgs && pgs[id === "ej" ? 0 : 1], p = d[idx[id]], n = d[idx[id] + 1], pdf = E.periodos.filter(function (x) { return x.id === id; })[0].pdf;
      if (p == null) {
        return '<span class="val none"><span class="val-top"><small>' + corto[id] + '</small></span><b>—</b><span class="val-empty-lbl">Sin registro</span></span>';
      }
      return '<a class="val neutral" target="_blank" rel="noopener noreferrer" title="Abrir PDF oficial en la página del docente" href="' + esc(pdf) + (pg ? "#page=" + pg : "#search=" + encodeURIComponent(nombre)) + '">' +
        '<span class="val-top"><small>' + corto[id] + "</small>" + ICO.ext + "</span>" +
        '<span class="val-score-row"><b>' + p.toFixed(2) + "</b></span>" +
        '<span class="meter"><i style="width:' + Math.round(p / 5 * 100) + '%"></i></span>' +
        '<span class="val-foot"><small>' + plural(n, "encuesta", "encuestas") + (pg ? " · p." + pg : "") + "</small></span>" +
      "</a>";
    };

    var resaltar = function (nombre, q) {
      var nfc = String(nombre || "").normalize("NFC");
      if (!q.length) return esc(nfc);
      var n = norm(nfc), mark = new Array(nfc.length + 1).join("0").split("");
      q.forEach(function (w) {
        var pos = 0;
        while ((pos = n.indexOf(w, pos)) !== -1) {
          for (var k2 = pos; k2 < pos + w.length && k2 < mark.length; k2++) mark[k2] = "1";
          pos += w.length;
        }
      });
      var out = "", on = false;
      for (var j = 0; j < nfc.length; j++) {
        var m = mark[j] === "1";
        if (m && !on) { out += '<span class="hl">'; on = true; }
        if (!m && on) { out += "</span>"; on = false; }
        out += esc(nfc[j]);
      }
      return out + (on ? "</span>" : "");
    };

    var pintarD = function () {
      var q = norm($("#q").value).split(/\s+/).filter(Boolean);
      var orden = $("#orden").value, ids = per === "todos" ? ["ej", "ad"] : [per];
      var getLatestEnc = function (d) {
        for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]] + 1] || 0;
        return 0;
      };
      var getLatestVal = function (d) {
        for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]]];
        return 0;
      };

      rows = window.DOC.d.filter(function (d) {
        var tiene = ids.some(function (id) { return d[idx[id]] != null; });
        if (!tiene) return false;
        var txt = norm(d[1] + " " + d[0]);
        return q.every(function (w) { return txt.indexOf(w) !== -1; });
      });
      if (orden === "prom") rows.sort(function (a, b) { return getLatestVal(b) - getLatestVal(a) || getLatestEnc(b) - getLatestEnc(a); });
      else if (orden === "enc") rows.sort(function (a, b) { return getLatestEnc(b) - getLatestEnc(a); });
      $("#cuenta").textContent = plural(rows.length, "docente", "docentes");
      var show = rows.slice(0, ver);
      $("#res").innerHTML = show.length ? show.map(function (d) {
        var nGr = contarGruposDoc(d);
        var simBridge = nGr > 0
          ? '<a class="doc-sim-lnk" href="simulador.html?prof=' + encodeURIComponent(d[1]) + '&from=evaluacion">Ver ' + plural(nGr, "grupo", "grupos") + " en Simulador" + ICO.chevR + "</a>"
          : "";
        return '<li class="drow"><div class="dn"><strong>' + resaltar(d[1], q) + '</strong><div class="drow-sub"><small>Clave ' + esc(d[0]) + "</small>" + simBridge + '</div></div><div class="dv">' +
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
        $$("#chips .chip[data-p]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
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

  /* ---------- Footer global limpio (generalizado en páginas de toda la facultad) ---------- */
  if (content && !curG) {
    var foot = document.createElement("footer");
    foot.className = "mat-foot";
    foot.id = "site-footer";
    var topPills = [];
    var drawers = "";
    var isMatView = (page === "materia" && cur) || (page === "programa" && cur);
    var isFacultyWide = (page === "acerca" || page === "evaluacion" || page === "horarios" || page === "calendario");

    if (isMatView) {
      if (page === "materia" && cur.completo) {
        topPills.push('<a class="mf-link primary" href="' + urlPrograma(cur) + '">Información completa' + ICO.chevR + "</a>");
      } else if (page === "programa") {
        topPills.push('<a class="mf-link primary" href="' + urlMateria(cur) + '">' + ICO.chevL + "Volver a portada</a>");
      }
      if (cur.programaUrl) topPills.push('<a class="mf-link" href="' + esc(cur.programaUrl) + '" target="_blank" rel="noopener noreferrer">PDF oficial' + ICO.ext + "</a>");
      cur.recursos.forEach(function (r) {
        topPills.push('<a class="mf-link" href="' + esc(r.u) + '" target="_blank" rel="noopener noreferrer">' + esc(r.t) + ICO.ext + "</a>");
      });

      if (page === "materia") {
        drawers += '<details class="mf-det" id="mf-crono"><summary><span>Cronograma (16 semanas)</span>' + ICO.chevD + '</summary><div class="mf-body">' +
          renderCronograma(cur.cronograma) + "</div></details>";
        if (cur.completo) {
          drawers += '<details class="mf-det" id="mf-fuentes"><summary><span>Fuentes de información</span>' + ICO.chevD + '</summary><div class="mf-body" id="mf-fuentes-body"><p class="muted">Cargando fuentes…</p></div></details>' +
            '<details class="mf-det" id="mf-acad"><summary><span>Integrantes de la academia</span>' + ICO.chevD + '</summary><div class="mf-body" id="mf-acad-body"><p class="muted">Cargando integrantes…</p></div></details>';
        }
      } else if (page === "programa") {
        var progData = (window.LEX_PROGRAMAS || {})[cur.clave];
        if (progData) {
          drawers += '<details class="mf-det"><summary><span>Fuentes de información</span>' + ICO.chevD + '</summary><div class="mf-body">' +
            renderFuentesTexto(progData.fuentes) + "</div></details>";
          if (progData.academia && progData.academia.length) {
            drawers += '<details class="mf-det"><summary><span>Integrantes de la academia</span>' + ICO.chevD + '</summary><div class="mf-body">' +
              '<p class="foot-acad">' + progData.academia.map(esc).join(" · ") + "</p></div></details>";
          }
        }
      }
    }

    foot.innerHTML =
      (topPills.length ? '<div class="mf-bar">' + topPills.join("") + "</div>" : "") +
      (drawers ? '<div class="mf-drawers">' + drawers + "</div>" : "") +
      '<div class="mf-bottom">' +
        '<p class="mf-copy">' + (isFacultyWide ? "LexMind · FCA UACH" : "LexMind · Pregrado Plan 2024 · FCA UACH") + "</p>" +
        '<div class="mf-ext">' +
          '<a href="carrera.html">Carreras y mapas' + ICO.chevR + "</a>" +
          '<a href="https://uach.mx/fca/" target="_blank" rel="noopener noreferrer">Sitio oficial FCA UACH' + ICO.ext + "</a>" +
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
