/* LexMind · Mi semestre (js/mi-semestre.js)
   Fuente independiente de verdad del estudiante:
   - Aquí viven tu carrera, tus materias aprobadas (avance) y las materias/horario de tu semestre en curso.
   - NO depende de los planes de simulación (Plan A/B/C): el Simulador vive de los datos que guardes aquí.
   - Acciones limpias: Imprimir/PDF con portada LexMind sin cortes, Exportar a calendario (.ics) y Compartir por WhatsApp. */
(function () {
  if (document.body.dataset.page !== "mi-semestre") return;

  var rootEl = document.getElementById("ms-root");
  var D = window.LEX;
  var O = window.LEX_OFERTA;
  var S = window.LEX_STORE;
  var ICO = window.LEX_ICO || { chevL: "", chevR: "", chevD: "", ext: "", download: "", share: "", print: "", edit: "", close: "×", plus: "+", info: "i" };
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
  var semLabel = function (n) { return typeof n === "number" ? n + "° semestre" : String(n); };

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
    if (!g || !g.s || !g.s.length) return "Sin horario fijo / Virtual";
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

  var sesionesChocan = function (sA, sB) {
    if (!sA || !sB) return null;
    for (var i = 0; i < sA.length; i++) {
      for (var j = 0; j < sB.length; j++) {
        if (sA[i][0] === sB[j][0] && sA[i][1] < sB[j][2] && sB[j][1] < sA[i][2]) {
          return { dia: sA[i][0], ini: Math.max(sA[i][1], sB[j][1]), fin: Math.min(sA[i][2], sB[j][2]) };
        }
      }
    }
    return null;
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

  var ui = {
    tab: "horario", // horario | inscribir | avance
    q: "",
    sem: "all",
    abierta: null
  };

  /* Abrir pestaña directa por query (?tab=avance | ?tab=inscribir) */
  var initTab = new URLSearchParams(location.search).get("tab");
  if (initTab === "avance" || initTab === "inscribir" || initTab === "horario") ui.tab = initTab;

  var renderWeekGrid = function (items, forPrint) {
    var timedItems = items.filter(function (it) { return it.grupo.s && it.grupo.s.length > 0; });
    if (!timedItems.length) {
      return '<p class="muted" style="padding:14px 0">Tus materias inscritas no tienen bloques de horario fijo registrados.</p>';
    }
    var hasSat = timedItems.some(function (it) { return it.grupo.s.some(function (s) { return s[0] === 5; }); });
    var numDays = hasSat ? 6 : 5;
    var minHour = 23, maxHour = 7;
    timedItems.forEach(function (it) {
      it.grupo.s.forEach(function (s) {
        minHour = Math.min(minHour, Math.floor(s[1] / 60));
        maxHour = Math.max(maxHour, Math.ceil(s[2] / 60));
      });
    });
    minHour = Math.max(7, Math.min(minHour, 8));
    maxHour = Math.min(22, Math.max(maxHour, minHour + 5));
    var totalHours = maxHour - minHour;
    var rowPx = forPrint ? 36 : 54;
    var esOscuro = !forPrint && document.documentElement.dataset.theme === "dark";

    var timeLabels = "";
    for (var h = 0; h < totalHours; h++) {
      timeLabels += '<div class="sim-cal-hour" style="height:' + rowPx + 'px">' + fmtMin((minHour + h) * 60) + "</div>";
    }
    var dayCols = "";
    for (var d = 0; d < numDays; d++) {
      var blocks = "";
      timedItems.forEach(function (it, idx) {
        var pal = PALETTE[idx % PALETTE.length];
        it.grupo.s.forEach(function (s) {
          if (s[0] !== d) return;
          var topPx = ((s[1] - minHour * 60) / 60) * rowPx + 2;
          var heightPx = Math.max(forPrint ? 24 : 30, ((s[2] - s[1]) / 60) * rowPx - 4);
          var esVirt = /STV|TV/i.test(s[3] || "");
          var style = "top:" + topPx + "px;height:" + heightPx + "px;" +
            "--cb-bg:" + (esOscuro ? pal.dbg : pal.bg) + ";" +
            "--cb-bd:" + (esOscuro ? pal.dbd : pal.bd) + ";" +
            "--cb-tx:" + (esOscuro ? pal.dtx : pal.tx) + ";";
          var tag = forPrint ? "div" : "a";
          var hrefAttr = forPrint ? "" : ' href="materia.html?m=' + esc(it.materia.slug) + '&from=mi-semestre"';
          blocks +=
            "<" + tag + ' class="sim-block' + (esVirt ? " virt" : "") + '" style="' + style + '"' + hrefAttr + ' title="' + esc(it.materia.nombre + " · " + it.grupo.p) + '">' +
              '<span class="sim-b-head"><strong>' + esc(it.clave) + "</strong><em>" + esc(it.grupo.g) + (s[3] ? " · " + esc(s[3]) : "") + "</em></span>" +
              '<span class="sim-b-name">' + esc(it.materia.nombre) + "</span>" +
              (heightPx >= (forPrint ? 32 : 46) ? '<span class="sim-b-prof">' + esc(shortProf(it.grupo.p)) + "</span>" : "") +
            "</" + tag + ">";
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
    return '<div class="sim-cal-wrap' + (forPrint ? " is-print" : "") + '"><div class="sim-cal-grid" style="--days:' + numDays + '"><div class="sim-cal-times"><div class="sim-cal-dayhead">Hora</div>' + timeLabels + "</div>" + dayCols + "</div></div>";
  };

  var exportarICS = function (items, career, st) {
    var timed = items.filter(function (it) { return it.grupo.s && it.grupo.s.length; });
    if (!timed.length) { toast("Agrega materias con horario para exportar a calendario."); return; }
    var byDay = ["MO", "TU", "WE", "TH", "FR", "SA"];
    var baseMonday = new Date();
    baseMonday.setDate(baseMonday.getDate() + ((1 - baseMonday.getDay() + 7) % 7));
    var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
    var fmtDate = function (dt, mins) {
      return dt.getFullYear() + pad2(dt.getMonth() + 1) + pad2(dt.getDate()) + "T" +
        pad2(Math.floor(mins / 60)) + pad2(mins % 60) + "00";
    };
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//LexMind//Mi Semestre FCA UACH//ES",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:Mi Semestre · " + (career.siglas || "FCA") + " (" + (st.miSemestrePeriodoLabel || O.periodo) + ")"
    ];
    timed.forEach(function (it) {
      it.grupo.s.forEach(function (s, sIdx) {
        var evDate = new Date(baseMonday.getTime());
        evDate.setDate(baseMonday.getDate() + s[0]);
        lines.push("BEGIN:VEVENT");
        lines.push("UID:lexmind-ms-" + it.clave + "-" + it.grupo.g + "-" + sIdx + "@lexmind");
        lines.push("SUMMARY:" + it.materia.nombre + " (" + it.clave + " · " + it.grupo.g + ")");
        lines.push("LOCATION:" + (s[3] ? (/STV|TV/i.test(s[3]) ? "Trabajo Virtual (" + s[3] + ")" : "FCA UACH Salón " + s[3]) : "FCA UACH"));
        lines.push("DESCRIPTION:Docente: " + it.grupo.p + "\\nCarrera: " + career.nombre);
        lines.push("DTSTART:" + fmtDate(evDate, s[1]));
        lines.push("DTEND:" + fmtDate(evDate, s[2]));
        lines.push("RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=" + byDay[s[0]]);
        lines.push("END:VEVENT");
      });
    });
    lines.push("END:VCALENDAR");
    var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Mi-Semestre-LexMind-" + (career.siglas || "FCA") + ".ics";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    toast("Horario exportado a calendario (.ics).");
  };

  var compartirWhatsApp = function (items, career, st) {
    if (!items.length) { toast("Agrega materias primero para compartir."); return; }
    var lines = [
      "*Mi Semestre · LexMind (FCA UACH)*",
      career.nombre + " · " + (st.miSemestrePeriodoLabel || O.periodo),
      ""
    ];
    items.forEach(function (it) {
      lines.push("• *" + it.materia.nombre + "* (" + it.clave + " · " + it.grupo.g + ")");
      lines.push("  " + it.grupo.p + " · " + resumenHorario(it.grupo));
    });
    S.shareWhatsApp(lines.join("\n"));
  };

  var detectarEmpalmeMiSemestre = function (items, clave, grupo) {
    if (!grupo || !grupo.s || !grupo.s.length) return null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].clave === clave) continue;
      var ch = sesionesChocan(grupo.s, items[i].grupo.s);
      if (ch) return { conNombre: items[i].materia.nombre, dia: ch.dia, ini: ch.ini };
    }
    return null;
  };

  var renderTabHorario = function (sum, career, crAprob, totalCrPlan, nAprob) {
    var st = sum.state;
    var crCursando = sum.creditos;
    var pctAprob = totalCrPlan ? Math.round((crAprob / totalCrPlan) * 100) : 0;
    var pctConSem = totalCrPlan ? Math.min(100, Math.round(((crAprob + crCursando) / totalCrPlan) * 100)) : 0;

    if (!sum.items.length) {
      return (
        '<section class="card cr-empty ms-setup-card">' +
          '<div class="ms-setup-head">' +
            "<h2>Configura tu semestre</h2>" +
            "<p>Elige tu carrera y agrega las materias que cursas en este ciclo para ver tu horario semanal.</p>" +
          "</div>" +
          '<div class="ms-career-pick ms-setup-career">' +
            '<label for="ms-career-sel">Carrera</label>' +
            '<select id="ms-career-sel" class="cr-select" aria-label="Seleccionar mi carrera">' +
              D.carreras.map(function (c) {
                return '<option value="' + esc(c.id) + '"' + (c.id === career.id ? " selected" : "") + ">" + esc(c.nombre) + "</option>";
              }).join("") +
            "</select>" +
          "</div>" +
          '<div class="ms-setup-status">' +
            '<div class="ms-status-item' + (nAprob > 0 ? " is-done" : "") + '">' +
              '<div class="ms-status-copy">' +
                '<small>1 · Materias ya aprobadas (semestres anteriores)</small>' +
                '<strong>' + (nAprob > 0 ? nAprob + " materias · " + crAprob + "/" + totalCrPlan + " cr. (" + pctAprob + "%)" : "Sin materias aprobadas registradas") + "</strong>" +
              "</div>" +
              '<span class="tag ' + (nAprob > 0 ? "ok" : "mute") + '">' + (nAprob > 0 ? "Registradas" : "Pendiente") + "</span>" +
            "</div>" +
            '<div class="ms-status-item is-pending">' +
              '<div class="ms-status-copy">' +
                '<small>2 · Materias en curso (semestre actual)</small>' +
                '<strong>0 materias agregadas</strong>' +
              "</div>" +
              '<span class="tag mute">Falta agregar</span>' +
            "</div>" +
          "</div>" +
          '<div class="row">' +
            '<button type="button" class="btn btn-primary btn-sm" data-ms-tab="inscribir">' + ICO.plus + "Agregar materias de este semestre</button>" +
            '<button type="button" class="btn btn-sm" data-ms-tab="avance">' + (nAprob ? "Editar ya aprobadas (" + nAprob + ")" : "Marcar ya aprobadas") + ICO.chevR + "</button>" +
          "</div>" +
        "</section>"
      );
    }

    var now = new Date();
    var jsDay = now.getDay();
    var dayIdx = jsDay === 0 ? -1 : jsDay - 1;
    var nowMin = now.getHours() * 60 + now.getMinutes();

    var clasesDelDia = function (dIdx) {
      var arr = [];
      sum.items.forEach(function (it) {
        (it.grupo.s || []).forEach(function (ses) {
          if (ses[0] === dIdx) arr.push({ ini: ses[1], fin: ses[2], salon: ses[3] || "", materia: it.materia, grupo: it.grupo });
        });
      });
      arr.sort(function (a, b) { return a.ini - b.ini; });
      return arr;
    };

    var hoyList = dayIdx >= 0 ? clasesDelDia(dayIdx) : [];
    var diaLabel = dayIdx >= 0 ? "Clases de hoy · " + DAYS[dayIdx] : "Próximo día con clases";
    if (!hoyList.length) {
      for (var off = 1; off <= 6; off++) {
        var cand = (jsDay === 0 ? 0 : dayIdx + off) % 6;
        var list = clasesDelDia(cand);
        if (list.length) {
          hoyList = list;
          diaLabel = "Próximas clases · " + DAYS[cand];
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
      : '<p class="muted">Sin horario fijo registrado.</p>';

    var matCardsHtml = sum.items.map(function (it) {
      var m = it.materia;
      var g = it.grupo;
      var g1 = m.guias[0];
      return (
        '<article class="ms-mat-card">' +
          '<div class="ms-mat-card-top">' +
            '<span class="sim-gcode nowrap">' + esc(m.clave) + " · " + esc(g.g) + "</span>" +
            '<span class="tag ' + (g1 ? "ok" : "mute") + '">' + (g1 ? "Guía" : m.creditos + " cr.") + "</span>" +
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

    return (
      '<section class="card ms-prog-card">' +
        '<div class="ms-prog-top">' +
          '<div class="sec-title" style="margin:0"><h2>Avance de créditos</h2><span class="tag ok">' + esc(career.siglas || career.corto) + "</span></div>" +
          '<div class="ms-bar-track"><div class="ms-bar-fill" style="width:' + pctConSem + '%"></div></div>' +
          '<div class="sim-kpis">' +
            '<div class="sim-kpi"><small>Acreditados</small><strong>' + crAprob + " cr.</strong></div>" +
            '<div class="sim-kpi"><small>Este semestre</small><strong>+' + crCursando + " cr.</strong></div>" +
            '<div class="sim-kpi"><small>Al aprobar</small><strong>' + pctConSem + "%</strong></div>" +
            '<div class="sim-kpi"><small>Plan total</small><strong>' + totalCrPlan + " cr.</strong></div>" +
          "</div>" +
        "</div>" +
        '<div class="ms-prog-foot">' +
          '<div class="ms-prog-career">' +
            '<small>Mi carrera</small>' +
            '<strong>' + esc(career.nombre) + "</strong>" +
            '<span class="muted">' + esc(st.miSemestrePeriodoLabel || O.periodo) + " · " + sum.items.length + " en curso · " + nAprob + " aprobadas (" + pctAprob + "%)</span>" +
          "</div>" +
          '<button type="button" class="btn btn-sm ms-cfg-btn" data-ms-tab="inscribir">' + ICO.edit + "Editar datos</button>" +
        "</div>" +
      "</section>" +
      '<section class="card ms-today-card">' +
        '<div class="sec-title" style="margin:0"><h2>' + esc(diaLabel) + "</h2></div>" +
        todayHtml +
      "</section>" +
      '<section class="card">' +
        '<div class="sec-title">' +
          '<h2>Horario semanal</h2>' +
          '<div class="cal-ico-actions">' +
            '<button type="button" class="ico-btn-ghost" id="ms-print" title="Imprimir / Guardar PDF" aria-label="Imprimir horario">' + ICO.print + "</button>" +
            '<button type="button" class="ico-btn-ghost" id="ms-ics" title="Exportar a calendario (.ics)" aria-label="Exportar a calendario">' + ICO.download + "</button>" +
            '<button type="button" class="ico-btn-ghost" id="ms-wa" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp">' + ICO.share + "</button>" +
          "</div>" +
        "</div>" +
        renderWeekGrid(sum.items, false) +
      "</section>" +
      '<section class="card">' +
        '<div class="sec-title"><h2>Materias en curso (' + sum.items.length + ')</h2><a class="lnk-ico" href="calendario.html">Ver calendario' + ICO.chevR + "</a></div>" +
        '<div class="ms-mat-grid">' + matCardsHtml + "</div>" +
      "</section>"
    );
  };

  var renderTabInscribir = function (sum, career, matsC) {
    var st = sum.state;
    var qTokens = norm(ui.q).split(/\s+/).filter(Boolean);
    var semsC = career.semestresData || [];

    var filtered = matsC.filter(function (m) {
      if (st.cursadas[m.clave]) return false;
      if (ui.sem !== "all" && String(m.semestre) !== ui.sem) return false;
      if (qTokens.length) {
        var grps = O.grupos[m.clave] || [];
        var hay = norm(m.nombre + " " + m.clave + " " + grps.map(function (g) { return g.p + " " + g.g; }).join(" "));
        if (!qTokens.every(function (w) { return hay.indexOf(w) !== -1; })) return false;
      }
      return true;
    });

    var listHtml = filtered.length ? filtered.map(function (m) {
      var curRec = st.miSemestre[m.clave];
      var grps = O.grupos[m.clave] || [];
      var open = ui.abierta === m.clave;

      var bodyHtml = "";
      if (open) {
        var rows = grps.map(function (g) {
          var esSel = curRec && !curRec.manual && curRec.g === g.g;
          var emp = esSel ? null : detectarEmpalmeMiSemestre(sum.items, m.clave, g);
          return (
            '<div class="sim-grow' + (esSel ? " selected" : "") + (emp ? " conflict" : "") + '">' +
              '<div class="sim-ginfo">' +
                '<div class="sim-ghead"><span class="sim-gprof">' + esc(g.p) + "</span></div>" +
                '<div class="sim-gsched"><span class="sim-gcode-inline">' + esc(g.g) + "</span> · " + esc(resumenHorario(g)) + "</div>" +
                (emp ? '<div class="sim-gwarn">Empalme con ' + esc(emp.conNombre) + " (" + DAYS_SHORT[emp.dia] + " " + fmtMin(emp.ini) + ")</div>" : "") +
              "</div>" +
              '<button type="button" class="btn btn-sm' + (esSel ? " btn-danger-soft" : " btn-primary") + '"' +
                (emp ? " disabled" : "") +
                ' data-ms-pick="' + esc(m.clave) + "|" + esc(g.g) + '">' +
                (esSel ? "Quitar" : "Elegir") +
              "</button>" +
            "</div>"
          );
        }).join("");

        var manualSelected = curRec && curRec.manual;
        var manualRow =
          '<div class="sim-grow' + (manualSelected ? " selected" : "") + '">' +
            '<div class="sim-ginfo">' +
              '<div class="sim-ghead"><span class="sim-gprof">Modalidad virtual / sin horario fijo</span></div>' +
            "</div>" +
            '<button type="button" class="btn btn-sm' + (manualSelected ? " btn-danger-soft" : "") + '" data-ms-pick-manual="' + esc(m.clave) + '">' +
              (manualSelected ? "Quitar" : "Agregar") +
            "</button>" +
          "</div>";

        bodyHtml = '<div class="sim-glist">' + rows + manualRow + "</div>";
      }

      return (
        '<div class="sim-mcard' + (curRec ? " picked" : "") + (open ? " open" : "") + '">' +
          '<div class="sim-mhead-wrap">' +
            '<button type="button" class="sim-mhead" data-ms-open="' + esc(m.clave) + '" aria-expanded="' + open + '">' +
              '<div class="sim-mhead-l">' +
                '<div class="sim-mhead-row">' +
                  "<strong>" + esc(m.nombre) + "</strong>" +
                  '<span class="sim-meta-inline">' + esc(m.clave) + " · " + semLabel(m.semestre) + " · " + m.creditos + " cr.</span>" +
                "</div>" +
                (curRec
                  ? '<small class="sim-picked-sub">✓ En tu semestre · ' + esc(curRec.g) + "</small>"
                  : '<small class="sim-avail-sub">' + (grps.length ? grps.length + (grps.length === 1 ? " grupo" : " grupos") : "Modalidad virtual") + "</small>") +
              "</div>" +
              '<span class="sim-chev" aria-hidden="true">' + ICO.chevD + "</span>" +
            "</button>" +
            '<a class="sim-mhead-info" href="materia.html?m=' + esc(m.slug) + '&from=mi-semestre" title="Ver ficha de ' + esc(m.nombre) + '">' + ICO.info + "</a>" +
          "</div>" +
          bodyHtml +
        "</div>"
      );
    }).join("") : '<p class="empty">No hay materias pendientes con esos filtros.</p>';

    var addedStripHtml = sum.items.length
      ? '<div class="ms-added-strip">' +
          '<span class="ms-added-label">Ya agregadas este semestre (' + sum.items.length + '):</span>' +
          '<div class="ms-added-chips">' +
            sum.items.map(function (it) {
              return '<span class="ms-added-chip"><span>' + esc(it.materia.nombre) + ' <em>(' + esc(it.grupo.g) + ')</em></span><button type="button" class="ms-added-rm" data-ms-remove="' + esc(it.clave) + '" title="Quitar ' + esc(it.materia.nombre) + '" aria-label="Quitar ' + esc(it.materia.nombre) + '">' + ICO.close + "</button></span>";
            }).join("") +
          "</div>" +
        "</div>"
      : '<p class="ms-inscribir-hint muted">Aún no has agregado materias para este semestre. Abre una materia y elige tu grupo.</p>';

    return (
      '<section class="card">' +
        '<div class="sec-title">' +
          '<div><h2>Materias en curso (semestre actual)</h2><p class="muted" style="font-size:.84rem">' + esc(career.nombre) + " · Solo las materias que cursas ahorita (las ya aprobadas van en la pestaña «Ya aprobadas»)</p></div>" +
          '<button type="button" class="btn btn-primary btn-sm" data-ms-tab="horario">Listo (' + sum.items.length + ")" + ICO.chevR + "</button>" +
        "</div>" +
        addedStripHtml +
        '<div class="sim-filters" style="margin-bottom:14px">' +
          '<div class="sim-filter-row ms-filter-row">' +
            '<input type="search" id="ms-q" class="sim-input" placeholder="Buscar materia, clave o docente…" value="' + esc(ui.q) + '" aria-label="Buscar materia">' +
            '<select id="ms-sem" aria-label="Filtrar semestre">' +
              '<option value="all">Todos los semestres</option>' +
              semsC.map(function (s) {
                return '<option value="' + esc(String(s.n)) + '"' + (ui.sem === String(s.n) ? " selected" : "") + ">" + esc(semLabel(s.n)) + "</option>";
              }).join("") +
            "</select>" +
          "</div>" +
        "</div>" +
        '<div class="ms-pick-list">' + listHtml + "</div>" +
      "</section>"
    );
  };

  var renderTabAvance = function (sum, career, matsC, crAprob, totalCrPlan) {
    var st = sum.state;
    var semsC = career.semestresData || [];
    var nAprob = matsC.filter(function (m) { return !!st.cursadas[m.clave]; }).length;
    var pct = totalCrPlan ? Math.round((crAprob / totalCrPlan) * 100) : 0;

    var semsHtml = semsC.map(function (s) {
      var ms = matsC.filter(function (m) { return m.semestre === s.n; });
      var todas = ms.every(function (m) { return !!st.cursadas[m.clave]; });
      var marcadas = ms.filter(function (m) { return !!st.cursadas[m.clave]; }).length;
      var crSem = ms.reduce(function (a, m) { return a + m.creditos; }, 0);

      var cards = ms.map(function (m) {
        var checked = !!st.cursadas[m.clave];
        var enCurso = !!st.miSemestre[m.clave];
        var statusTxt = checked ? "Aprobada" : (enCurso ? "En curso" : "Pendiente");
        return (
          '<div class="sim-mat-card-wrap">' +
            '<a class="sim-mat-info" href="materia.html?m=' + esc(m.slug) + '&from=mi-semestre" title="Ver ficha de ' + esc(m.nombre) + '">' + ICO.info + "</a>" +
            '<button type="button" class="sim-mat-btn ' + (checked ? "cursada" : (enCurso ? "disponible" : "")) + '" data-ms-cursada="' + esc(m.clave) + '" aria-pressed="' + checked + '">' +
              '<div class="sim-mat-top">' +
                '<span class="sim-chk" aria-hidden="true">' + (checked ? "✓" : "") + "</span>" +
                '<span class="sim-code-txt">' + esc(m.clave) + "</span>" +
                '<span class="sim-cr">' + m.creditos + " cr.</span>" +
              "</div>" +
              '<strong class="sim-mat-name">' + esc(m.nombre) + "</strong>" +
              '<span class="sim-mat-status ' + (checked ? "cursada" : (enCurso ? "disponible" : "")) + '">' + esc(statusTxt) + "</span>" +
            "</button>" +
          "</div>"
        );
      }).join("");

      return (
        '<section class="card sim-sem-card">' +
          '<div class="sim-sem-head">' +
            "<div><h3>" + esc(semLabel(s.n)) + "</h3><small>" + marcadas + "/" + ms.length + " aprobadas · " + crSem + " cr.</small></div>" +
            '<button type="button" class="btn btn-sm" data-ms-toggle-sem="' + esc(String(s.n)) + '">' + (todas ? "Desmarcar" : "Marcar todo") + "</button>" +
          "</div>" +
          '<div class="sim-mat-grid">' + cards + "</div>" +
        "</section>"
      );
    }).join("");

    return (
      '<section class="card sim-avance-bar">' +
        '<div class="sim-av-head">' +
          '<div><h2>Materias ya aprobadas · ' + esc(career.corto || career.nombre) + "</h2>" +
          '<p class="ed-sub">Semestres anteriores ya acreditados · <strong>' + nAprob + "/" + matsC.length + " materias · " + crAprob + "/" + totalCrPlan + " cr. (" + pct + "%)</strong></p></div>" +
          '<div class="sim-av-cta">' +
            '<button type="button" class="btn btn-primary btn-sm" data-ms-tab="horario">Listo' + ICO.chevR + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="sim-av-controls">' +
          '<div class="sim-quick-row">' +
            '<span class="sim-qlabel">Atajo:</span>' +
            '<button type="button" class="chip' + (st.esPrimerIngreso && nAprob === 0 ? " on" : "") + '" data-ms-primer="1">1° ingreso</button>' +
            '<button type="button" class="chip" data-ms-preset="1">1°</button>' +
            '<button type="button" class="chip" data-ms-preset="2">Hasta 2°</button>' +
            '<button type="button" class="chip" data-ms-preset="3">Hasta 3°</button>' +
            '<button type="button" class="chip" data-ms-preset="4">Hasta 4°</button>' +
            '<button type="button" class="chip" data-ms-preset="5">Hasta 5°</button>' +
            (nAprob > 0 || st.esPrimerIngreso ? '<button type="button" class="chip" data-ms-preset="0">Limpiar</button>' : "") +
          "</div>" +
        "</div>" +
      "</section>" +
      '<div class="sim-sem-list">' + semsHtml + "</div>"
    );
  };

  var render = function () {
    var sum = S.getMiSemestreSummary(D, O);
    var st = sum.state;
    var career = D.getCareerById(st.careerId);
    var matsC = D.getCareerMaterias(career.id);
    var totalCrPlan = career.creditos || matsC.reduce(function (a, m) { return a + m.creditos; }, 0);
    var crAprob = matsC.reduce(function (a, m) { return a + (st.cursadas && st.cursadas[m.clave] ? m.creditos : 0); }, 0);
    var nAprob = matsC.filter(function (m) { return !!(st.cursadas && st.cursadas[m.clave]); }).length;
    var pctAprob = totalCrPlan ? Math.round((crAprob / totalCrPlan) * 100) : 0;

    var headerBar = ui.tab !== "horario"
      ? '<section class="card ms-header-bar ms-edit-bar">' +
          '<div class="ms-edit-top">' +
            '<button type="button" class="btn btn-sm" data-ms-tab="horario">' + ICO.chevL + "Volver</button>" +
            '<div class="sim-steps ms-steps-2" role="tablist" aria-label="Configurar Mi semestre">' +
              '<button type="button" role="tab" class="sim-tab' + (ui.tab === "inscribir" ? " on" : "") + '" aria-selected="' + (ui.tab === "inscribir") + '" data-ms-tab="inscribir"><span>En curso (actual)</span><small>' + sum.items.length + "</small></button>" +
              '<button type="button" role="tab" class="sim-tab' + (ui.tab === "avance" ? " on" : "") + '" aria-selected="' + (ui.tab === "avance") + '" data-ms-tab="avance"><span>Ya aprobadas</span><small>' + nAprob + "</small></button>" +
            "</div>" +
          "</div>" +
          '<div class="ms-career-pick">' +
            '<label for="ms-career-sel">Carrera</label>' +
            '<select id="ms-career-sel" class="cr-select" aria-label="Seleccionar mi carrera">' +
              D.carreras.map(function (c) {
                return '<option value="' + esc(c.id) + '"' + (c.id === career.id ? " selected" : "") + ">" + esc(c.nombre) + "</option>";
              }).join("") +
            "</select>" +
          "</div>" +
        "</section>"
      : "";

    var bodyHtml = "";
    if (ui.tab === "horario") bodyHtml = renderTabHorario(sum, career, crAprob, totalCrPlan, nAprob);
    else if (ui.tab === "inscribir") bodyHtml = renderTabInscribir(sum, career, matsC);
    else bodyHtml = renderTabAvance(sum, career, matsC, crAprob, totalCrPlan);

    /* Portada y hojas limpias para impresión (sin cortes) */
    var printCover = S.buildPrintCover({
      badge: "MI SEMESTRE · HORARIO",
      kicker: career.nombre + " · Plan 2024 · FCA UACH",
      title: "Mi Semestre · " + (st.miSemestrePeriodoLabel || O.periodo),
      subtitle: "Horario semanal vigente, créditos en curso y resumen de avance académico generado desde LexMind.",
      kpis: [
        { label: "Carrera", value: career.siglas || career.corto },
        { label: "Materias en curso", value: String(sum.items.length) },
        { label: "Créditos semestre", value: sum.creditos + " cr." },
        { label: "Avance acreditado", value: crAprob + "/" + totalCrPlan + " (" + pctAprob + "%)" }
      ],
      highlightsTitle: "Materias inscritas en este ciclo",
      highlights: sum.items.map(function (it) {
        return it.clave + " · " + it.materia.nombre + " (" + it.grupo.g + " · " + shortProf(it.grupo.p) + ")";
      })
    });

    var printSheets = sum.items.length
      ? '<section class="lx-print-sheet" aria-hidden="true">' +
          '<div class="lx-ps-head"><h2>Horario semanal · ' + esc(career.siglas || career.corto) + "</h2><span>" + esc(st.miSemestrePeriodoLabel || O.periodo) + " · LexMind</span></div>" +
          renderWeekGrid(sum.items, true) +
        "</section>" +
        '<section class="lx-print-sheet" aria-hidden="true">' +
          '<div class="lx-ps-head"><h2>Detalle de materias inscritas</h2><span>' + sum.items.length + " materias · " + sum.creditos + " créditos</span></div>" +
          '<table class="lx-print-table"><thead><tr><th>Clave</th><th>Materia</th><th>Grupo</th><th>Docente</th><th>Horario y salón</th></tr></thead><tbody>' +
            sum.items.map(function (it) {
              return "<tr><td><strong>" + esc(it.clave) + "</strong><br><small>" + it.materia.creditos + " cr.</small></td><td><strong>" + esc(it.materia.nombre) + "</strong></td><td>" + esc(it.grupo.g) + "</td><td>" + esc(it.grupo.p) + "</td><td>" + esc(resumenHorario(it.grupo)) + "</td></tr>";
            }).join("") +
          "</tbody></table>" +
        "</section>"
      : "";

    var activeId = document.activeElement && document.activeElement.id;
    var selPos = activeId === "ms-q" ? document.activeElement.selectionStart : null;

    rootEl.innerHTML =
      printCover +
      '<div class="ms-layout no-print-ms-chrome">' +
        headerBar +
        bodyHtml +
      "</div>" +
      printSheets;

    if (activeId === "ms-q") {
      var qEl = document.getElementById("ms-q");
      if (qEl) {
        qEl.focus();
        if (selPos !== null && qEl.setSelectionRange) qEl.setSelectionRange(selPos, selPos);
      }
    }

    var pBtn = document.getElementById("ms-print");
    if (pBtn) pBtn.addEventListener("click", function () { window.print(); });
    var icsBtn = document.getElementById("ms-ics");
    if (icsBtn) icsBtn.addEventListener("click", function () { exportarICS(sum.items, career, st); });
    var waBtn = document.getElementById("ms-wa");
    if (waBtn) waBtn.addEventListener("click", function () { compartirWhatsApp(sum.items, career, st); });
  };

  rootEl.addEventListener("click", function (e) {
    var tabBtn = e.target.closest("[data-ms-tab]");
    if (tabBtn) { ui.tab = tabBtn.dataset.msTab; render(); return; }

    var openBtn = e.target.closest("[data-ms-open]");
    if (openBtn) {
      ui.abierta = ui.abierta === openBtn.dataset.msOpen ? null : openBtn.dataset.msOpen;
      render();
      return;
    }

    var rmBtn = e.target.closest("[data-ms-remove]");
    if (rmBtn) {
      var st0 = S.load();
      delete st0.miSemestre[rmBtn.dataset.msRemove];
      S.save(st0);
      toast("Materia quitada de Mi semestre.");
      render();
      return;
    }

    var pickBtn = e.target.closest("[data-ms-pick]");
    if (pickBtn && !pickBtn.disabled) {
      var parts = pickBtn.dataset.msPick.split("|");
      var cl = parts[0], gid = parts[1];
      var st1 = S.load();
      if (st1.miSemestre[cl] && !st1.miSemestre[cl].manual && st1.miSemestre[cl].g === gid) {
        delete st1.miSemestre[cl];
        toast("Quitada de Mi semestre.");
      } else {
        st1.miSemestre[cl] = { g: gid };
        st1.miSemestrePeriodoId = O.periodoId;
        st1.miSemestrePeriodoLabel = O.periodo;
        toast("Agregada " + cl + " (" + gid + ") a Mi semestre.");
      }
      S.save(st1);
      render();
      return;
    }

    var manBtn = e.target.closest("[data-ms-pick-manual]");
    if (manBtn) {
      var clM = manBtn.dataset.msPickManual;
      var stM = S.load();
      if (stM.miSemestre[clM] && stM.miSemestre[clM].manual) {
        delete stM.miSemestre[clM];
        toast("Quitada de Mi semestre.");
      } else {
        stM.miSemestre[clM] = { g: "Virtual", p: "Modalidad virtual / sin grupo asignado", s: [], manual: true };
        toast("Agregada " + clM + " a Mi semestre.");
      }
      S.save(stM);
      render();
      return;
    }

    var curBtn = e.target.closest("[data-ms-cursada]");
    if (curBtn) {
      var clC = curBtn.dataset.msCursada;
      var stC = S.load();
      stC.esPrimerIngreso = false;
      if (stC.cursadas[clC]) delete stC.cursadas[clC];
      else {
        stC.cursadas[clC] = true;
        delete stC.miSemestre[clC];
      }
      S.save(stC);
      render();
      return;
    }

    var semBtn = e.target.closest("[data-ms-toggle-sem]");
    if (semBtn) {
      var sVal = semBtn.dataset.msToggleSem;
      var stS = S.load();
      stS.esPrimerIngreso = false;
      var mats = D.getCareerMaterias(stS.careerId).filter(function (m) { return String(m.semestre) === sVal; });
      var todas = mats.every(function (m) { return !!stS.cursadas[m.clave]; });
      mats.forEach(function (m) {
        if (todas) delete stS.cursadas[m.clave];
        else {
          stS.cursadas[m.clave] = true;
          delete stS.miSemestre[m.clave];
        }
      });
      S.save(stS);
      render();
      return;
    }

    var priBtn = e.target.closest("[data-ms-primer]");
    if (priBtn) {
      var stP = S.load();
      var prevAprob = Object.keys(stP.cursadas || {}).length;
      if (prevAprob > 0 && !window.confirm("¿Marcar como 1° ingreso? Esto desmarcará tus " + prevAprob + " materias aprobadas.")) return;
      stP.cursadas = {};
      stP.esPrimerIngreso = !stP.esPrimerIngreso;
      S.save(stP);
      toast(stP.esPrimerIngreso ? "Marcado como 1° ingreso." : "1° ingreso desactivado.");
      render();
      return;
    }

    var preBtn = e.target.closest("[data-ms-preset]");
    if (preBtn) {
      var lim = parseInt(preBtn.dataset.msPreset, 10);
      var stPr = S.load();
      if (lim === 0 && Object.keys(stPr.cursadas || {}).length > 0) {
        if (!window.confirm("¿Seguro que quieres desmarcar todas tus materias aprobadas?")) return;
      }
      stPr.cursadas = {};
      stPr.esPrimerIngreso = false;
      if (lim > 0) {
        D.getCareerMaterias(stPr.careerId).forEach(function (m) {
          if (typeof m.semestre === "number" && m.semestre <= lim) {
            stPr.cursadas[m.clave] = true;
            delete stPr.miSemestre[m.clave];
          }
        });
      }
      S.save(stPr);
      toast(lim > 0 ? "Aprobadas marcadas hasta " + lim + "° semestre." : "Aprobadas reiniciadas.");
      render();
    }
  });

  rootEl.addEventListener("input", function (e) {
    if (e.target && e.target.id === "ms-q") {
      ui.q = e.target.value;
      render();
    }
  });

  rootEl.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "ms-career-sel") {
      var stNow = S.load();
      if (t.value !== stNow.careerId && S.hasMiSemestreData(stNow)) {
        if (!window.confirm("¿Cambiar tu carrera activa? Tus materias se ajustarán al plan seleccionado.")) {
          t.value = stNow.careerId;
          return;
        }
      }
      S.patch({ careerId: t.value });
      ui.sem = "all";
      ui.abierta = null;
      toast("Carrera actualizada.");
      render();
    } else if (t.id === "ms-sem") {
      ui.sem = t.value;
      render();
    }
  });

  S.subscribe(render);
  var obs = new MutationObserver(function () { render(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  render();
})();
