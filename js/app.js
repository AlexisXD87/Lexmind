/* LexMind · lógica del sitio.
   Menú lateral con árbol, buscador global (Ctrl+K), esqueletos de carga y render de cada página. */
(function () {
  var D = window.LEX;
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };
  var norm = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var plural = function (n, a, b) { return n + " " + (n === 1 ? a : b); };
  var semLabel = function (n) { return typeof n === "number" ? "Semestre " + n : n; };
  var store = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- Datos derivados ---------- */
  D.materias = [];
  D.semestres.forEach(function (s) {
    s.materias.forEach(function (r) {
      var a = D.activas[r[0]] || {};
      D.materias.push({
        clave: r[0], nombre: r[1], creditos: r[2], semestre: s.n,
        slug: a.slug || r[0].toLowerCase(), ruta: a.ruta, guias: a.guias || [], programa: a.programa, foto: a.foto, descripcion: a.descripcion, competencias: a.competencias || [], unidades: a.unidades || []
      });
    });
  });
  var porSlug = function (s) { return D.materias.filter(function (m) { return m.slug === s; })[0]; };
  var urlMateria = function (m, g) { return "materia.html?m=" + m.slug + (g ? "&g=" + g.carpeta : ""); };
  var fotoUrl = function (m, w) { return "https://images.unsplash.com/" + m.foto.id + "?auto=format&fit=crop&w=" + w + "&q=70"; };
  var foto = function (m, w, cls) {
    if (!m.foto) return "";
    return '<div class="ph sk ' + (cls || "") + '"><img class="ld" src="' + fotoUrl(m, w) + '" alt="" loading="lazy"></div>';
  };

  var params = new URLSearchParams(location.search);
  var cur = porSlug(params.get("m"));
  var curG = cur && cur.guias.filter(function (g) { return g.carpeta === params.get("g"); })[0];

  /* ---------- Esqueletos: imágenes y marcos se muestran al terminar de cargar ---------- */
  var listo = function (el) {
    el.classList.remove("ld");
    if (el.parentNode) el.parentNode.classList.remove("sk");
  };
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
  var revisar = function (root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("img.ld"), function (i) {
      if (i.complete && i.naturalWidth) listo(i);
    });
  };

  /* ---------- Menú lateral ---------- */
  var links = [
    ["home", "index.html", "Inicio"], ["carrera", "carrera.html", "Carrera"],
    ["materia", "materia.html", "Materia"], ["evaluacion", "evaluacion.html", "Evaluación docente"]
  ];
  var saved = store.get("lx-tree") || {};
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
        if (!m.guias.length) return '<a class="off' + (m === cur ? " on" : "") + '" href="' + urlMateria(m) + '">' + esc(m.nombre) + "</a>";
        var inner = '<a' + (m === cur && !curG ? ' class="on"' : "") + ' href="' + urlMateria(m) + '">Portada</a>' +
          m.guias.map(function (g) {
            return '<a' + (g === curG ? ' class="on"' : "") + ' href="' + urlMateria(m, g) + '">' + esc(g.nombre) + "</a>";
          }).join("");
        return det("m-" + m.slug, false, esc(m.nombre), inner, "", m === cur);
      }).join("");
      return det("s-" + s.n, false, semLabel(s.n), cuerpo, "", !!(cur && cur.semestre === s.n));
    }).join("");
    var otras = D.carreras.filter(function (c) { return !c.activa; }).map(function (c) {
      return '<span class="off item">' + esc(c.nombre.replace("Licenciatura en ", "")) + "<em>Próximamente</em></span>";
    }).join("");
    return det("root", !movil, "Pregrado", det("cp", true, esc(D.carrera.nombre), cp) + otras, "root");
  };

  var side = $("#side");
  if (side) {
    side.innerHTML =
      '<a class="brand" href="index.html"><img src="assets/img/isotipo.png" alt="">LexMind</a>' +
      '<nav class="nav" aria-label="Principal">' +
      links.map(function (l) {
        return '<a href="' + l[1] + '"' + (l[0] === page ? ' class="on" aria-current="page"' : "") + ">" + l[2] + "</a>";
      }).join("") + "</nav>" +
      ((page === "carrera" || page === "materia") ? '<div class="tree" aria-label="Árbol de la carrera">' + arbol() + "</div>" : "") +
      '<nav class="nav foot" aria-label="Secundaria"><a href="acerca.html"' +
      (page === "acerca" ? ' class="on" aria-current="page"' : "") + ">Acerca de</a></nav>";
    var tree = $(".tree", side);
    if (tree) {
      tree.addEventListener("toggle", function (e) {
        var d = e.target; if (d.dataset && d.dataset.id) { saved[d.dataset.id] = d.open; store.set("lx-tree", saved); }
      }, true);
      var on = $("a.on", tree);
      if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
    }
  }

  /* ---------- Barra superior y buscador global ---------- */
  var main = $(".main");
  if (main) {
    var top = document.createElement("div");
    top.className = "top";
    top.innerHTML = '<button type="button" class="sbtn" id="pal-open"><span aria-hidden="true">⌕</span><span class="sbtn-t">Buscar materias y páginas</span><kbd>Ctrl K</kbd></button>';
    main.insertBefore(top, main.firstChild);
  }

  var items = null;
  var armarItems = function () {
    if (items) return items;
    items = [
      { t: "Inicio", s: "Página", u: "index.html" }, { t: "Carrera", s: "Página", u: "carrera.html" },
      { t: "Materia", s: "Página", u: "materia.html" }, { t: "Evaluación docente", s: "Página", u: "evaluacion.html" },
      { t: "Acerca de", s: "Página", u: "acerca.html" }
    ];
    D.carreras.forEach(function (c) { items.push({ t: c.nombre, s: "Carrera", u: "carrera.html" }); });
    D.evaluacion.periodos.forEach(function (p) {
      items.push({ t: "Evaluación docente " + p.nombre, s: "Evaluación docente", u: "evaluacion.html?p=" + p.id });
    });
    D.materias.forEach(function (m) {
      items.push({ t: m.nombre, s: semLabel(m.semestre) + " · " + m.clave + (m.guias.length ? " · con guías" : ""), u: urlMateria(m), k: m.clave });
    });
    items.forEach(function (i) { i.n = norm(i.t + " " + i.s + " " + (i.k || "")); });
    return items;
  };
  var pal = null, sel = 0, vis = [];
  var pintarPal = function () {
    var q = norm($("#pal-q").value).split(/\s+/).filter(Boolean);
    vis = armarItems().filter(function (i) { return q.every(function (w) { return i.n.indexOf(w) !== -1; }); }).slice(0, 9);
    if (!q.length) vis = items.slice(0, 5);
    sel = 0;
    $("#pal-list").innerHTML = vis.length ? vis.map(function (i, k) {
      return '<li role="option" data-k="' + k + '"' + (k === 0 ? ' class="on"' : "") + '><strong>' + esc(i.t) + "</strong><small>" + esc(i.s) + "</small></li>";
    }).join("") : '<li class="none">Sin resultados.</li>';
  };
  var marcar = function () {
    Array.prototype.forEach.call($("#pal-list").children, function (li, k) { li.classList.toggle("on", k === sel); });
    var on = $("#pal-list li.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  };
  var abrirPal = function () {
    if (!pal) {
      pal = document.createElement("div");
      pal.className = "pal"; pal.hidden = true;
      pal.innerHTML = '<div class="pal-catch"></div><div class="pal-box" role="dialog" aria-label="Buscar">' +
        '<input id="pal-q" type="search" autocomplete="off" placeholder="Buscar materia, clave, carrera o página">' +
        '<ul id="pal-list" role="listbox"></ul><p class="pal-foot">Flechas para moverte, Enter para abrir, Esc para cerrar.</p></div>';
      document.body.appendChild(pal);
      $(".pal-catch", pal).addEventListener("click", cerrarPal);
      $("#pal-q").addEventListener("input", pintarPal);
      $("#pal-list").addEventListener("click", function (e) {
        var li = e.target.closest("li[data-k]"); if (li) location.href = vis[+li.dataset.k].u;
      });
    }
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
    else if (e.key === "Enter" && vis[sel]) { e.preventDefault(); location.href = vis[sel].u; }
  });

  /* ---------- Piezas compartidas ---------- */
  var tarjeta = function (m) {
    return '<a class="mini' + (m.guias.length ? "" : " off") + '" href="' + urlMateria(m) + '"><small>' + esc(m.clave) + "</small><strong>" + esc(m.nombre) + "</strong>" +
      (m.guias.length ? '<span class="tag">' + plural(m.guias.length, "guía", "guías") + "</span>" : "") + "</a>";
  };

  /* ---------- Inicio ---------- */
  if (page === "home") {
    var act = D.materias.filter(function (m) { return m.guias.length; });
    $("#lista").innerHTML = act.map(function (m) {
      return '<a class="card gcard pic" href="' + urlMateria(m) + '">' + foto(m, 600) +
        '<div class="gb"><small>' + semLabel(m.semestre) + " · " + esc(m.clave) + "</small><h3>" + esc(m.nombre) + "</h3>" +
        "<p>" + plural(m.guias.length, "guía disponible", "guías disponibles") + "</p></div></a>";
    }).join("");
    $("#e-mat").textContent = act.length + " de " + D.materias.length;
    $("#e-gui").textContent = act.reduce(function (a, m) { return a + m.guias.length; }, 0);
    $("#e-per").textContent = D.evaluacion.periodos.length;
    $("#e-car").textContent = "1 de " + D.carreras.length;
    revisar();
  }

  /* ---------- Carrera ---------- */
  if (page === "carrera") {
    $("#carreras").innerHTML = D.carreras.map(function (c) {
      return c.activa
        ? '<a class="card cr on-cr" href="materia.html"><strong>' + esc(c.nombre) + '</strong><span class="tag ok">Disponible</span></a>'
        : '<div class="card cr"><strong>' + esc(c.nombre) + '</strong><span class="tag mute">Próximamente</span></div>';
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
      h = '<div class="page-head"><h1>Materias</h1><p>' + esc(D.carrera.nombre) + ", " + esc(D.carrera.plan) + ". Selecciona una materia para abrir su portada.</p></div>" +
        '<div class="filters"><label class="search sm"><span aria-hidden="true">⌕</span><input id="f" type="search" placeholder="Filtrar por nombre o clave" aria-label="Filtrar materias"></label>' +
        '<button type="button" class="chip" id="solo" aria-pressed="false">Solo con guías</button><span class="count" id="cnt"></span></div><div id="sems"></div>';
      v.innerHTML = h;
      var pintar = function () {
        var q = norm($("#f").value).split(/\s+/).filter(Boolean), solo = $("#solo").getAttribute("aria-pressed") === "true", total = 0, out = "";
        D.semestres.forEach(function (s) {
          var ms = D.materias.filter(function (m) {
            return m.semestre === s.n && (!solo || m.guias.length) && q.every(function (w) { return norm(m.nombre + " " + m.clave).indexOf(w) !== -1; });
          });
          total += ms.length;
          if (ms.length) out += '<section class="sem"><h2>' + semLabel(s.n) + '</h2><div class="mini-grid">' + ms.map(tarjeta).join("") + "</div></section>";
        });
        $("#sems").innerHTML = out || '<p class="empty">No hay materias con ese criterio.</p>';
        $("#cnt").textContent = plural(total, "materia", "materias");
      };
      $("#f").addEventListener("input", pintar);
      $("#solo").addEventListener("click", function () {
        this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true"); pintar();
      });
      pintar();
    } else if (curG) {
      document.title = cur.nombre + " · " + curG.nombre + " · LexMind";
      var src = cur.ruta + curG.carpeta + "/index.html";
      v.innerHTML = '<div class="page-head"><p class="crumb"><a href="' + urlMateria(cur) + '">' + esc(cur.nombre) + "</a> · " + esc(curG.nombre) + "</p><h1>" + esc(curG.nombre) + "</h1></div>" +
        '<section class="card viewer"><div class="viewer-bar"><strong>' + esc(cur.nombre) + "</strong>" +
        '<a class="btn btn-sm" href="' + src + '" target="_blank" rel="noopener">Abrir en otra pestaña</a></div>' +
        '<div class="frame sk"><iframe class="ld" src="' + src + '" title="' + esc(cur.nombre + " · " + curG.nombre) + '"></iframe></div></section>';
    } else {
      document.title = cur.nombre + " · LexMind";
      h = '<p class="crumb"><a href="materia.html">Materia</a> · ' + semLabel(cur.semestre) + "</p>" +
        '<section class="card portada">' + foto(cur, 1400, "wide") +
        (cur.foto ? '<p class="credit">Foto: ' + esc(cur.foto.autor) + ' en <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a></p>' : "") +
        '<div class="pb"><h1>' + esc(cur.nombre) + '</h1><div class="tags"><span class="tag">Clave ' + esc(cur.clave) + '</span><span class="tag mute">' +
        semLabel(cur.semestre) + '</span><span class="tag mute">' + cur.creditos + " créditos</span></div></div></section>";
      h += '<section class="card block"><h2>De qué trata</h2>' +
        (cur.descripcion ? "<p>" + esc(cur.descripcion) + "</p>" : '<p class="muted">La descripción de esta materia se agregará junto con sus guías.</p>') +
        (cur.unidades.length ? '<details class="units"><summary>Ver unidades (' + cur.unidades.length + ')</summary><ol>' +
          cur.unidades.map(function (u) { return "<li>" + esc(u) + "</li>"; }).join("") + "</ol></details>" : "") + "</section>";
      h += '<section class="card block"><h2>Competencias</h2>' +
        (cur.competencias.length ? '<ul class="comp">' + cur.competencias.map(function (c) {
          return "<li><strong>" + esc(c.t) + "</strong>" + (c.d ? "<span>" + esc(c.d) + "</span>" : "") + "</li>";
        }).join("") + "</ul>" : '<p class="muted">Las competencias se agregarán junto con las guías de esta materia.</p>') + "</section>";
      h += '<div class="sec-title"><h2>Temario de evaluación</h2></div>';
      h += cur.guias.length
        ? '<div class="grid">' + cur.guias.map(function (g) {
            return '<article class="card gcard"><h3>' + esc(g.nombre) + '</h3><a class="btn btn-primary btn-sm" href="' + urlMateria(cur, g) + '">Abrir guía</a></article>';
          }).join("") + "</div>"
        : '<div class="card muted">Esta materia todavía no tiene guías publicadas.</div>';
      h += '<div class="two">' +
        '<section class="card block"><h2>Programa oficial</h2>' +
        (cur.programa ? '<a class="btn btn-sm" href="' + cur.ruta + cur.programa + '" target="_blank" rel="noopener">Abrir programa (PDF)</a>'
                      : '<p class="muted">Disponible cuando se publique la materia.</p>') + "</section>" +
        '<section class="card block"><h2>Maestros que imparten</h2>' +
        '<div class="stars-row"><span class="stars" role="img" aria-label="4 de 5 estrellas, dato de ejemplo"><span class="on">★★★★</span>★</span><span class="muted">Calificación de ejemplo</span></div>' +
        '<button type="button" class="btn btn-sm" disabled>Ver maestros · Próximamente</button></section></div>';
      v.innerHTML = h;
    }
    revisar(v);
  }

  /* ---------- Evaluación docente ---------- */
  if (page === "evaluacion") {
    var E = D.evaluacion, per = params.get("p"), ver = 25, rows = [];
    var corto = { ej: "Ene–Jun 2025", ad: "Ago–Dic 2025" };
    var idx = { ej: 2, ad: 4 };
    if (!corto[per]) per = "todos";

    $("#fuente").textContent = E.fuente + ". Unidad académica: " + E.unidad + ".";
    $("#periodos").innerHTML = E.periodos.map(function (p) {
      return '<article class="card gcard"><small>Ciclo ' + esc(p.ciclo) + '</small><h3>' + esc(p.nombre) + '</h3>' +
        '<p>Impreso el ' + esc(p.impresion) + '. <span id="n-' + p.id + '" class="cnt-sk sk">&nbsp;</span></p>' +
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
      var p = d[idx[id]], n = d[idx[id] + 1], pdf = E.periodos.filter(function (x) { return x.id === id; })[0].pdf;
      if (p == null) return '<span class="val none"><small>' + corto[id] + "</small><b>—</b></span>";
      return '<a class="val" target="_blank" rel="noopener" title="Abrir el PDF oficial y buscar al docente" href="' + pdf + "#search=" + encodeURIComponent(nombre) + '">' +
        "<small>" + corto[id] + "</small><b>" + p.toFixed(2) + '</b><span class="meter"><i style="width:' + Math.round(p / 5 * 100) + '%"></i></span><small>' + plural(n, "encuesta", "encuestas") + "</small></a>";
    };
    var resaltar = function (nombre, q) {
      if (!q.length) return esc(nombre);
      var n = norm(nombre), mark = new Array(nombre.length + 1).join("0").split("");
      q.forEach(function (w) { var i = n.indexOf(w); if (i !== -1) for (var k = i; k < i + w.length; k++) mark[k] = "1"; });
      var out = "", on = false;
      for (var j = 0; j < nombre.length; j++) {
        var m = mark[j] === "1";
        if (m && !on) { out += '<span class="hl">'; on = true; }
        if (!m && on) { out += "</span>"; on = false; }
        out += esc(nombre[j]);
      }
      return out + (on ? "</span>" : "");
    };
    var pintar = function () {
      var q = norm($("#q").value).split(/\s+/).filter(Boolean);
      var orden = $("#orden").value, ids = per === "todos" ? ["ej", "ad"] : [per];
      rows = window.DOC.d.filter(function (d) {
        var tiene = ids.some(function (id) { return d[idx[id]] != null; });
        var txt = norm(d[1] + " " + d[0]);
        return tiene && q.every(function (w) { return txt.indexOf(w) !== -1; });
      });
      var val = function (d) {
        for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]]];
        return 0;
      };
      var enc = function (d) {
        for (var i = ids.length - 1; i >= 0; i--) if (d[idx[ids[i]]] != null) return d[idx[ids[i]] + 1];
        return 0;
      };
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
      E.periodos.forEach(function (p) {
        var n = window.DOC.d.filter(function (d) { return d[idx[p.id]] != null; }).length, el = $("#n-" + p.id);
        el.classList.remove("sk"); el.classList.remove("cnt-sk"); el.textContent = plural(n, "docente indexado", "docentes indexados") + ".";
      });
      $("#q").value = params.get("q") || "";
      var tm; $("#q").addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () { ver = 25; pintar(); }, 90); });
      $("#orden").addEventListener("change", function () { ver = 25; pintar(); });
      $("#chips").addEventListener("click", function (e) {
        var b = e.target.closest("button[data-p]"); if (!b) return;
        per = b.dataset.p; ver = 25;
        Array.prototype.forEach.call($("#chips").children, function (x) { x.setAttribute("aria-pressed", x === b); });
        pintar();
      });
      $("#mas").addEventListener("click", function () { ver += 25; pintar(); });
      pintar();
    };
    var s = document.createElement("script");
    s.src = "js/docentes.js"; s.onload = iniciar;
    s.onerror = function () { $("#res").innerHTML = '<li class="empty">No se pudo cargar el índice de docentes.</li>'; };
    document.body.appendChild(s);
  }

  revisar();
})();
