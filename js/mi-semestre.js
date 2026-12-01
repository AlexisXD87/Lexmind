/* LexMind · Mi semestre (js/mi-semestre.js)
   Panel dedicado del ciclo en curso alimentado 100% por el plan activo en js/store.js:
   clases de hoy, horario semanal limpio, lista de materias inscritas con salto a ficha/guía,
   avance total de créditos y respaldo/importación JSON unificado. */
(function () {
  if (document.body.dataset.page !== "mi-semestre") return;

  var rootEl = document.getElementById("ms-root");
  var D = window.LEX;
  var O = window.LEX_OFERTA;
  var S = window.LEX_STORE;
  var ICO = window.LEX_ICO || { chevR: "", ext: "", download: "", upload: "" };
  if (!rootEl || !D || !O || !S) return;

  var DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  var DAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var PALETTE = [
    { bg: "#EEF0FC", bd: "#4B3FBF", tx: "#27207A", dbg: "#1E1D42", dbd: "#8F87F5", dtx: "#E4E2FF" },
    { bg: "#EAF2F9", bd: "#3B6EA5", tx: "#1E426B", dbg: "#17273D", dbd: "#6FA8E8", dtx: "#D9ECFF" },
    { bg: "#E8F5EF", bd: "#2B7A5B", tx: "#174E38", dbg: "#142D26", dbd: "#55C496", dtx: "#D5F5E7" },
    { bg: "#F3EEF9", bd: "#7A4FA3", tx: "#472969", dbg: "#281D3B", dbd: "#B58EE0", dtx: "#EEE2FF" },
    { bg: "#E9F5F5", bd: "#287B7D", tx: "#164E50", dbg: "#142D31", dbd: "#58BDBF", dtx: "#D5F4F5" },
    { bg: "#FBF4E6", bd: "#9F6D24", tx: "#5F3E0E", dbg: "#302617", dbd: "#DEB05B", dtx: "#F9E9C8" }
  ];

  var esc = function (t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var norm = function (t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };
  var fmtMin = function (m) {
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm;
  };
  var PARTICULAS = { de: 1, del: 1, la: 1, las: 1, los: 1, san: 1, santa: 1, y: 1 };
  var shortProf = function (p) {
    var raw = String(p || "").trim();
    if (!raw || /asignar/i.test(raw)) return raw;
    var parts = raw.split(/\s+/);
    if (parts.length <= 2) return raw;
    var out = [], i = 0;
    while (i < parts.length && PARTICULAS[norm(parts[i])]) { out.push(parts[i]); i++; }
    if (i < parts.length) { out.push(parts[i]); i++; }
    if (i < parts.length && PARTICULAS[norm(parts[i])]) {
      while (i < parts.length && PARTICULAS[norm(parts[i])]) { out.push(parts[i]); i++; }
      if (i < parts.length) { out.push(parts[i]); i++; }
      return out.join(" ");
    }
    if (out.length >= 2) return out.join(" ");
    if (i < parts.length) out.push(parts[i]);
    return out.join(" ");
  };

  var resumenHorario = function (g) {
    var buckets = [];
    g.s.forEach(function (s) {
      var key = s[1] + "-" + s[2] + "-" + (s[3] || "");
      var f = null;
      for (var i = 0; i < buckets.length; i++) if (buckets[i].key === key) { f = buckets[i]; break; }
      if (!f) { f = { key: key, dias: [], ini: s[1], fin: s[2], salon: s[3] || "" }; buckets.push(f); }
      f.dias.push(s[0]);
    });
    return buckets.map(function (b) {
      var ds = b.dias.length === 5 && b.dias[0] === 0 && b.dias[4] === 4
        ? "Lun–Vie"
        : b.dias.map(function (d) { return DAYS_SHORT[d]; }).join(", ");
      var sal = b.salon ? (/STV|TV/i.test(b.salon) ? b.salon : "Salón\u00A0" + b.salon) : "";
      return ds + " " + fmtMin(b.ini) + "–" + fmtMin(b.fin) + (sal ? " · " + sal : "");
    }).join(" / ");
  };

  var toastTimer = null;
  var toast = function (msg) {
    var t = document.getElementById("sim-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "sim-toast";
      t.className = "sim-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2500);
  };

  var renderWeekGrid = function (items) {
    var hasSat = items.some(function (it) { return it.grupo.s.some(function (s) { return s[0] === 5; }); });
    var numDays = hasSat ? 6 : 5;
    var minHour = 23, maxHour = 7;
    items.forEach(function (it) {
      it.grupo.s.forEach(function (s) {
        minHour = Math.min(minHour, Math.floor(s[1] / 60));
        maxHour = Math.max(maxHour, Math.ceil(s[2] / 60));
      });
    });
    minHour = Math.max(7, Math.min(minHour, 8));
    maxHour = Math.min(22, Math.max(maxHour, minHour + 5));
    var totalHours = maxHour - minHour;
    var rowPx = 54;
    var esOscuro = document.documentElement.dataset.theme === "dark";

    var timeLabels = "";
    for (var h = 0; h < totalHours; h++) {
      timeLabels += '<div class="sim-cal-hour" style="height:' + rowPx + 'px">' + fmtMin((minHour + h) * 60) + "</div>";
    }
    var dayCols = "";
    for (var d = 0; d < numDays; d++) {
      var blocks = "";
      items.forEach(function (it, idx) {
        var pal = PALETTE[idx % PALETTE.length];
        it.grupo.s.forEach(function (s) {
          if (s[0] !== d) return;
          var topPx = ((s[1] - minHour * 60) / 60) * rowPx + 2;
          var heightPx = Math.max(30, ((s[2] - s[1]) / 60) * rowPx - 4);
          var esVirt = /STV|TV/i.test(s[3] || "");
          var style = "top:" + topPx + "px;height:" + heightPx + "px;" +
            "--cb-bg:" + (esOscuro ? pal.dbg : pal.bg) + ";" +
            "--cb-bd:" + (esOscuro ? pal.dbd : pal.bd) + ";" +
            "--cb-tx:" + (esOscuro ? pal.dtx : pal.tx) + ";";
          blocks +=
            '<a class="sim-block' + (esVirt ? " virt" : "") + '" style="' + style + '" href="materia.html?m=' + esc(it.materia.slug) + '&from=mi-semestre" title="' + esc(it.materia.nombre + " · " + it.grupo.p) + '">' +
              '<span class="sim-b-head"><strong>' + esc(it.clave) + "</strong><em>" + esc(it.grupo.g) + (s[3] ? " · " + esc(s[3]) : "") + "</em></span>" +
              '<span class="sim-b-name">' + esc(it.materia.nombre) + "</span>" +
              (heightPx >= 46 ? '<span class="sim-b-prof">' + esc(shortProf(it.grupo.p)) + "</span>" : "") +
            "</a>";
        });
      });
      var gridLines = "";
      for (var gl = 0; gl < totalHours; gl++) gridLines += '<div class="sim-cal-cell" style="height:' + rowPx + 'px"></div>';
      dayCols +=
        '<div class="sim-cal-col">' +
          '<div class="sim-cal-dayhead">' + DAYS_SHORT[d] + "</div>" +
          '<div class="sim-cal-track" style="height:' + (totalHours * rowPx) + 'px">' + gridLines + blocks + "</div>" +
        "</div>";
    }
    return '<div class="sim-cal-wrap"><div class="sim-cal-grid" style="--days:' + numDays + '"><div class="sim-cal-times"><div class="sim-cal-dayhead">Hora</div>' + timeLabels + "</div>" + dayCols + "</div></div>";
  };

  var render = function () {
    var sum = S.getActivePlanSummary(D, O);
    var st = sum.state;
    var totalCrPlan = D.carrera.creditos || 341;
    var crAprob = D.materias.reduce(function (a, m) { return a + (st.cursadas && st.cursadas[m.clave] ? m.creditos : 0); }, 0);
    var crCursando = sum.creditos;
    var pctAprob = Math.round((crAprob / totalCrPlan) * 100);
    var pctConSem = Math.min(100, Math.round(((crAprob + crCursando) / totalCrPlan) * 100));

    var backupCard =
      '<section class="card ms-backup-bar">' +
        '<div><strong>Respaldo local de tu LexMind (.json)</strong><p class="muted">Exporta tus materias aprobadas, tus 3 planes y tu carrera para no perder nada si cambias de dispositivo o limpias la caché.</p></div>' +
        '<div class="row" style="margin-top:0">' +
          '<button type="button" class="btn btn-sm" id="ms-export">' + ICO.download + "Exportar mi LexMind</button>" +
          '<label class="btn btn-sm sim-file-btn">' + ICO.upload + 'Importar .json<input type="file" id="ms-import" accept="application/json,.json" hidden></label>' +
        "</div>" +
      "</section>";

    if (!sum.items.length) {
      rootEl.innerHTML =
        '<div class="ms-layout">' +
          '<section class="card cr-empty">' +
            '<span class="tag">Sin horario guardado aún</span>' +
            "<h2>Aún no has armado tu horario del ciclo</h2>" +
            "<p>Cuando selecciones tus materias en <strong>Simula tu horario</strong>, este panel mostrará automáticamente tu horario semanal, tus clases del día, tus materias inscritas con salto directo a sus guías y tu avance de créditos.</p>" +
            '<div class="row">' +
              '<a class="btn btn-primary btn-sm" href="simulador.html">Ir a Simula tu horario' + ICO.chevR + "</a>" +
              '<a class="btn btn-sm" href="calendario.html">Ver calendario UACH' + ICO.chevR + "</a>" +
            "</div>" +
          "</section>" +
          backupCard +
        "</div>";
      bindEvents();
      return;
    }

    var now = new Date();
    var jsDay = now.getDay();
    var dayIdx = jsDay === 0 ? -1 : jsDay - 1;
    var nowMin = now.getHours() * 60 + now.getMinutes();

    var clasesDelDia = function (dIdx) {
      var arr = [];
      sum.items.forEach(function (it) {
        it.grupo.s.forEach(function (ses) {
          if (ses[0] === dIdx) arr.push({ ini: ses[1], fin: ses[2], salon: ses[3] || "", materia: it.materia, grupo: it.grupo });
        });
      });
      arr.sort(function (a, b) { return a.ini - b.ini; });
      return arr;
    };

    var hoyList = dayIdx >= 0 ? clasesDelDia(dayIdx) : [];
    var diaLabel = dayIdx >= 0 ? "Clases de hoy · " + DAYS[dayIdx] : "Hoy es domingo · Próximo día con clases";
    if (!hoyList.length) {
      for (var off = 1; off <= 6; off++) {
        var cand = (jsDay === 0 ? 0 : dayIdx + off) % 6;
        var list = clasesDelDia(cand);
        if (list.length) {
          hoyList = list;
          diaLabel = "Próximo día con clases · " + DAYS[cand];
          break;
        }
      }
    }

    var todayHtml = hoyList.length
      ? '<ul class="home-today-list">' + hoyList.map(function (c) {
          var isNow = dayIdx >= 0 && nowMin >= c.ini && nowMin <= c.fin;
          var sal = c.salon ? (/STV|TV/i.test(c.salon) ? c.salon : "Salón\u00A0" + c.salon) : "Sin salón";
          return '<li' + (isNow ? ' class="is-now"' : "") + ">" +
            '<span class="home-today-time">' + fmtMin(c.ini) + "–" + fmtMin(c.fin) + "</span>" +
            '<div class="home-today-info"><strong>' + esc(c.materia.nombre) + "</strong><span>" + esc(c.grupo.p) + " · " + esc(sal) + "</span></div>" +
          "</li>";
        }).join("") + "</ul>"
      : '<p class="muted">Sin sesiones con horario fijo en tu plan.</p>';

    var planSwitcher = st.planes.map(function (pl, i) {
      var cnt = Object.keys(pl.seleccion || {}).length;
      return '<button type="button" class="chip" data-ms-plan="' + i + '" aria-pressed="' + (i === st.planActivo) + '">' +
        esc(pl.nombre) + (cnt ? " (" + cnt + ")" : "") +
      "</button>";
    }).join("");

    var matCardsHtml = sum.items.map(function (it) {
      var m = it.materia;
      var g = it.grupo;
      var g1 = m.guias[0];
      return (
        '<article class="ms-mat-card">' +
          '<div class="ms-mat-card-top">' +
            '<span class="sim-gcode nowrap">' + esc(m.clave) + " · " + esc(g.g) + "</span>" +
            '<span class="tag ' + (g1 ? "ok" : "mute") + '">' + (g1 ? "Guía disponible" : m.creditos + " cr.") + "</span>" +
          "</div>" +
          "<h3>" + esc(m.nombre) + "</h3>" +
          "<p><strong>" + esc(g.p) + "</strong> · " + esc(resumenHorario(g)) + "</p>" +
          '<div class="ms-mat-links">' +
            (g1 ? '<a class="btn btn-primary btn-sm" href="materia.html?m=' + esc(m.slug) + "&g=" + esc(g1.carpeta) + '&from=mi-semestre">Abrir guía' + ICO.chevR + "</a>" : "") +
            '<a class="btn btn-sm" href="materia.html?m=' + esc(m.slug) + '&from=mi-semestre">Ficha' + ICO.chevR + "</a>" +
            (g.dk ? '<a class="btn btn-sm" href="evaluacion.html?q=' + encodeURIComponent(g.p) + '&from=mi-semestre">Docente' + ICO.chevR + "</a>" : "") +
          "</div>" +
        "</article>"
      );
    }).join("");

    rootEl.innerHTML =
      '<div class="ms-layout">' +
        '<div class="chips" role="group" aria-label="Cambiar plan activo">' + planSwitcher + "</div>" +
        '<div class="ms-top-grid">' +
          '<section class="card ms-today-card">' +
            '<div class="sec-title" style="margin:0"><h2>' + esc(diaLabel) + '</h2><span class="tag ok">' + esc(sum.plan.nombre) + "</span></div>" +
            todayHtml +
          "</section>" +
          '<section class="card ms-prog-card">' +
            '<div class="sec-title" style="margin:0"><h2>Avance total de créditos</h2><span class="count">' + pctAprob + "% acreditado</span></div>" +
            '<div class="ms-bar-track"><div class="ms-bar-fill" style="width:' + pctConSem + '%"></div></div>' +
            '<div class="sim-kpis">' +
              '<div class="sim-kpi"><small>Acreditados</small><strong>' + crAprob + " cr.</strong></div>" +
              '<div class="sim-kpi"><small>Este semestre</small><strong>+' + crCursando + " cr.</strong></div>" +
              '<div class="sim-kpi"><small>Al aprobar</small><strong>' + pctConSem + "%</strong></div>" +
              '<div class="sim-kpi"><small>Plan total</small><strong>' + totalCrPlan + " cr.</strong></div>" +
            "</div>" +
            '<p class="muted" style="font-size:.82rem">Ciclo: <strong>' + esc(st.planesPeriodoLabel || O.periodo) + "</strong> · " + sum.items.length + " materias inscritas en " + esc(sum.plan.nombre) + ".</p>" +
          "</section>" +
        "</div>" +
        '<section class="card">' +
          '<div class="sec-title"><h2>Horario semanal · ' + esc(sum.plan.nombre) + '</h2><a class="lnk-ico" href="simulador.html">Editar en Simulador' + ICO.chevR + "</a></div>" +
          renderWeekGrid(sum.items) +
        "</section>" +
        '<section class="card">' +
          '<div class="sec-title"><h2>Tus materias inscritas (' + sum.items.length + ')</h2><a class="lnk-ico" href="calendario.html">Ver calendario' + ICO.chevR + "</a></div>" +
          '<div class="ms-mat-grid">' + matCardsHtml + "</div>" +
        "</section>" +
        backupCard +
      "</div>";
    bindEvents();
  };

  var bindEvents = function () {
    var exp = document.getElementById("ms-export");
    if (exp) exp.addEventListener("click", function () { S.exportBackup(); toast("Respaldo .json descargado."); });
    var imp = document.getElementById("ms-import");
    if (imp) imp.addEventListener("change", function () {
      if (!this.files || !this.files[0]) return;
      S.importBackup(this.files[0], function () { render(); toast("Respaldo importado correctamente."); }, function (err) { toast(err); });
      this.value = "";
    });
  };

  rootEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-ms-plan]");
    if (!b) return;
    var idx = parseInt(b.dataset.msPlan, 10);
    if (!isNaN(idx)) {
      S.patch({ planActivo: idx });
      render();
    }
  });

  S.subscribe(render);
  var obs = new MutationObserver(function () { render(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  render();
})();
