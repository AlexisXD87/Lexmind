/* LexMind · Calendario escolar UACH (js/calendario.js)
   - Avisos principales de periodos en curso y próximos periodos clave.
   - Formato visual de CALENDARIO MENSUAL (cuadrícula Lun–Dom), no lista.
   - Detalle interactivo por día/evento, filtro por categoría,
     exportación a calendario (.ics), compartir por WhatsApp e impresión con portada LexMind. */
(function () {
  if (document.body.dataset.page !== "calendario") return;

  var rootEl = document.getElementById("cal-root");
  var C = window.LEX_CALENDARIO;
  var S = window.LEX_STORE;
  var ICO = window.LEX_ICO || { chevL: "", chevR: "", download: "", ext: "", share: "", print: "" };
  if (!rootEl || !C) return;

  var esc = function (t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  var MESES_LARGO = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  var MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  var parseISO = function (s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  };
  var toISO = function (d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  };
  var fmtFecha = function (iso) {
    var d = parseISO(iso);
    return d.getDate() + " " + MESES_CORTO[d.getMonth()] + " " + d.getFullYear();
  };
  var fmtRango = function (ev) {
    if (!ev.fin || ev.fin === ev.inicio) return fmtFecha(ev.inicio);
    var a = parseISO(ev.inicio), b = parseISO(ev.fin);
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
      return a.getDate() + "–" + b.getDate() + " " + MESES_CORTO[a.getMonth()] + " " + a.getFullYear();
    }
    return fmtFecha(ev.inicio) + " – " + fmtFecha(ev.fin);
  };
  var todayStart = function () {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  var daysBetween = function (a, b) {
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  };

  var catById = {};
  (C.categorias || []).forEach(function (cat) { catById[cat.id] = cat.nombre; });

  var allEvents = [];
  (C.ciclos || []).forEach(function (ci) {
    (ci.eventos || []).forEach(function (ev) {
      allEvents.push(Object.assign({}, ev, { cicloId: ci.id, cicloNombre: ci.nombre }));
    });
  });
  allEvents.sort(function (a, b) { return a.inicio.localeCompare(b.inicio); });

  /* Rango de meses cubiertos por el calendario UACH (Jul 2026 – Jun 2027) */
  var MONTHS_RANGE = [
    { y: 2026, m: 6, ciclo: "2026-AD" },
    { y: 2026, m: 7, ciclo: "2026-AD" },
    { y: 2026, m: 8, ciclo: "2026-AD" },
    { y: 2026, m: 9, ciclo: "2026-AD" },
    { y: 2026, m: 10, ciclo: "2026-AD" },
    { y: 2026, m: 11, ciclo: "2026-AD" },
    { y: 2027, m: 0, ciclo: "2027-EJ" },
    { y: 2027, m: 1, ciclo: "2027-EJ" },
    { y: 2027, m: 2, ciclo: "2027-EJ" },
    { y: 2027, m: 3, ciclo: "2027-EJ" },
    { y: 2027, m: 4, ciclo: "2027-EJ" },
    { y: 2027, m: 5, ciclo: "2027-EJ" }
  ];

  var hoyInit = todayStart();
  var initYear = hoyInit.getFullYear();
  var initMonth = hoyInit.getMonth();
  /* Si hoy cae fuera del rango 2026-07..2027-06, abrir el mes con el próximo evento */
  var inRange = MONTHS_RANGE.some(function (x) { return x.y === initYear && x.m === initMonth; });
  if (!inRange) {
    var nextEv = allEvents.filter(function (ev) { return parseISO(ev.fin || ev.inicio) >= hoyInit; })[0] || allEvents[0];
    if (nextEv) {
      var nd = parseISO(nextEv.inicio);
      initYear = nd.getFullYear();
      initMonth = nd.getMonth();
    }
  }

  var ui = {
    year: initYear,
    month: initMonth,
    cat: "todas",
    selectedDay: toISO(hoyInit)
  };

  var eventsOnDay = function (isoStr, list) {
    return (list || allEvents).filter(function (ev) {
      var fin = ev.fin || ev.inicio;
      return isoStr >= ev.inicio && isoStr <= fin;
    });
  };

  var eventsInMonth = function (year, month, list) {
    var first = toISO(new Date(year, month, 1));
    var last = toISO(new Date(year, month + 1, 0));
    return (list || allEvents).filter(function (ev) {
      var fin = ev.fin || ev.inicio;
      return ev.inicio <= last && fin >= first;
    });
  };

  var exportarICS = function (events, fileName) {
    if (!events.length) return;
    var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
    var toIcsDate = function (dt) {
      return dt.getFullYear() + pad2(dt.getMonth() + 1) + pad2(dt.getDate());
    };
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//LexMind//Calendario UACH//ES",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:Calendario Escolar UACH · LexMind"
    ];
    events.forEach(function (ev) {
      var dStart = parseISO(ev.inicio);
      var dEnd = parseISO(ev.fin || ev.inicio);
      dEnd.setDate(dEnd.getDate() + 1);
      lines.push("BEGIN:VEVENT");
      lines.push("UID:" + ev.id + "@lexmind.uach");
      lines.push("SUMMARY:" + ev.titulo);
      lines.push("DESCRIPTION:" + (ev.descripcion || "") + " (" + ev.cicloNombre + ")");
      lines.push("DTSTART;VALUE=DATE:" + toIcsDate(dStart));
      lines.push("DTEND;VALUE=DATE:" + toIcsDate(dEnd));
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName || "Calendario-UACH-LexMind.ics";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  };

  var compartirWhatsApp = function (events, titulo) {
    if (!S || !S.shareWhatsApp) return;
    var lines = ["*Calendario Escolar UACH · LexMind*", titulo || "Próximos periodos importantes", ""];
    events.slice(0, 8).forEach(function (ev) {
      lines.push("• " + fmtRango(ev) + " — " + ev.titulo);
    });
    lines.push("", "Consulta el calendario completo en LexMind (FCA UACH).");
    S.shareWhatsApp(lines.join("\n"));
  };

  var buildMonthGridHtml = function (year, month, filteredEvents, interactive) {
    var hoyIso = toISO(todayStart());
    var firstDay = new Date(year, month, 1);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    /* Lunes = 0 .. Domingo = 6 */
    var startOffset = (firstDay.getDay() + 6) % 7;
    var totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    var headHtml = DIAS_SEMANA.map(function (d, idx) {
      return '<div class="cg-dow' + (idx >= 5 ? " wknd" : "") + '">' + d + "</div>";
    }).join("");

    var cellsHtml = "";
    for (var i = 0; i < totalCells; i++) {
      var dayNum = i - startOffset + 1;
      var inMonth = dayNum >= 1 && dayNum <= daysInMonth;
      var cellDate = new Date(year, month, dayNum);
      var iso = toISO(cellDate);
      var evs = inMonth ? eventsOnDay(iso, filteredEvents) : [];
      var isToday = inMonth && iso === hoyIso;
      var isSel = interactive && inMonth && iso === ui.selectedDay;
      var isWknd = (i % 7) >= 5;

      var pillsHtml = "";
      if (evs.length) {
        var maxShow = interactive ? 2 : 3;
        pillsHtml = '<div class="cg-ev-list">' + evs.slice(0, maxShow).map(function (ev) {
          var isStart = ev.inicio === iso;
          var isEnd = (ev.fin || ev.inicio) === iso;
          var isRange = ev.fin && ev.fin !== ev.inicio;
          var rCls = isRange ? (isStart ? " r-start" : (isEnd ? " r-end" : " r-mid")) : "";
          return '<span class="cg-ev-pill cat-' + esc(ev.categoria) + rCls + '" title="' + esc(ev.titulo + " (" + fmtRango(ev) + ")") + '">' +
            esc(ev.titulo) +
          "</span>";
        }).join("") + (evs.length > maxShow ? '<span class="cg-ev-more">+' + (evs.length - maxShow) + " más</span>" : "") + "</div>";

        /* Puntos compactos visibles en pantallas móviles angostas */
        pillsHtml += '<div class="cg-dots" aria-hidden="true">' + evs.slice(0, 4).map(function (ev) {
          return '<i class="cg-dot cat-' + esc(ev.categoria) + '"></i>';
        }).join("") + "</div>";
      }

      var cls = "cg-cell" +
        (!inMonth ? " out" : "") +
        (isToday ? " is-today" : "") +
        (isSel ? " is-selected" : "") +
        (isWknd ? " is-wknd" : "") +
        (evs.length ? " has-ev" : "");

      if (interactive && inMonth) {
        cellsHtml +=
          '<button type="button" class="' + cls + '" data-cal-day="' + iso + '" aria-pressed="' + isSel + '" aria-label="' + cellDate.getDate() + " de " + MESES_LARGO[month] + (evs.length ? ", " + evs.length + " eventos" : "") + '">' +
            '<span class="cg-daynum">' + cellDate.getDate() + (isToday ? '<em class="cg-today-tag">Hoy</em>' : "") + "</span>" +
            pillsHtml +
          "</button>";
      } else {
        cellsHtml +=
          '<div class="' + cls + '">' +
            '<span class="cg-daynum">' + (inMonth ? cellDate.getDate() : "") + "</span>" +
            pillsHtml +
          "</div>";
      }
    }

    return '<div class="cg-grid">' + headHtml + cellsHtml + "</div>";
  };

  var render = function () {
    var hoy = todayStart();

    /* 1. Avisos principales: periodos en curso + próximos periodos importantes */
    var enCurso = allEvents.filter(function (ev) {
      var ini = parseISO(ev.inicio), fin = parseISO(ev.fin || ev.inicio);
      return hoy >= ini && hoy <= fin;
    });
    var proximos = allEvents.filter(function (ev) {
      var ini = parseISO(ev.inicio);
      return ev.importante && ini > hoy;
    }).slice(0, 4);

    var avisosList = enCurso.concat(proximos).slice(0, 4);

    var avisosHtml = "";
    if (avisosList.length) {
      avisosHtml =
        '<section class="cal-avisos" aria-label="Avisos principales de periodos próximos">' +
          '<div class="cal-avisos-head">' +
            '<div><h2>Avisos principales · Periodos que se vienen</h2><p class="muted">Fechas clave en curso y próximas ventanas importantes de la UACH.</p></div>' +
            '<div class="row" style="margin-top:0">' +
              '<button type="button" class="btn btn-sm" id="cal-wa-avisos">' + (ICO.share || "") + "Compartir en WhatsApp</button>" +
            "</div>" +
          "</div>" +
          '<div class="cal-avisos-grid">' +
            avisosList.map(function (ev) {
              var ini = parseISO(ev.inicio), fin = parseISO(ev.fin || ev.inicio);
              var isNow = hoy >= ini && hoy <= fin;
              var diff = daysBetween(hoy, ini);
              var remEnd = daysBetween(hoy, fin);
              var badgeTxt = isNow
                ? (remEnd > 0 ? "En curso · termina en " + remEnd + (remEnd === 1 ? " día" : " días") : "En curso · último día")
                : (diff === 1 ? "Empieza mañana" : "En " + diff + " días");
              return (
                '<article class="cal-aviso-card cat-' + esc(ev.categoria) + (isNow ? " is-live" : "") + '">' +
                  '<div class="cal-aviso-top">' +
                    '<span class="cal-aviso-badge' + (isNow ? " live" : "") + '">' + esc(badgeTxt) + "</span>" +
                    '<span class="cal-cat-pill cat-' + esc(ev.categoria) + '">' + esc(catById[ev.categoria] || ev.categoria) + "</span>" +
                  "</div>" +
                  "<h3>" + esc(ev.titulo) + "</h3>" +
                  '<p class="cal-aviso-date">' + esc(fmtRango(ev)) + " · " + esc(ev.cicloNombre) + "</p>" +
                  '<p class="cal-aviso-desc">' + esc(ev.descripcion) + "</p>" +
                  '<div class="cal-aviso-foot">' +
                    '<button type="button" class="sim-mini-link" data-jump-date="' + esc(ev.inicio) + '">Ver en calendario</button>' +
                    '<button type="button" class="sim-mini-link" data-ics-one="' + esc(ev.id) + '">Agregar a calendario</button>' +
                  "</div>" +
                "</article>"
              );
            }).join("") +
          "</div>" +
        "</section>";
    }

    /* 2. Filtrado por categoría */
    var filtered = allEvents.filter(function (ev) {
      return ui.cat === "todas" || ev.categoria === ui.cat;
    });

    var monthEvs = eventsInMonth(ui.year, ui.month, filtered);
    /* Asegurar que selectedDay pertenezca al mes visible o mostrar resumen del mes */
    var selD = ui.selectedDay ? parseISO(ui.selectedDay) : null;
    var selInCurrentMonth = selD && selD.getFullYear() === ui.year && selD.getMonth() === ui.month;
    var dayEvs = selInCurrentMonth ? eventsOnDay(ui.selectedDay, filtered) : [];

    var catChips =
      '<button type="button" class="chip" data-cal-cat="todas" aria-pressed="' + (ui.cat === "todas") + '">Todas</button>' +
      C.categorias.map(function (cat) {
        return '<button type="button" class="chip" data-cal-cat="' + esc(cat.id) + '" aria-pressed="' + (ui.cat === cat.id) + '">' +
          '<i class="cg-leg-dot cat-' + esc(cat.id) + '"></i>' + esc(cat.nombre) +
        "</button>";
      }).join("");

    var quickMonthsHtml = MONTHS_RANGE.map(function (item) {
      var active = item.y === ui.year && item.m === ui.month;
      var hasEv = eventsInMonth(item.y, item.m, filtered).length > 0;
      return '<button type="button" class="cg-mpill' + (active ? " on" : "") + (hasEv ? " has-ev" : "") + '" data-cal-ym="' + item.y + "-" + item.m + '" aria-pressed="' + active + '">' +
        MESES_CORTO[item.m].toUpperCase() + " <small>" + String(item.y).slice(2) + "</small>" +
      "</button>";
    }).join("");

    /* Panel lateral / inferior del día seleccionado o hitos del mes visible */
    var sideDetailHtml = "";
    if (selInCurrentMonth) {
      sideDetailHtml =
        '<div class="cg-side-head">' +
          '<span class="tag ok">' + esc(fmtFecha(ui.selectedDay)) + "</span>" +
          "<h3>" + (dayEvs.length ? dayEvs.length + (dayEvs.length === 1 ? " evento este día" : " eventos este día") : "Sin eventos oficiales este día") + "</h3>" +
        "</div>" +
        (dayEvs.length
          ? '<div class="cg-side-items">' + dayEvs.map(function (ev) {
              return (
                '<article class="cg-side-card cat-' + esc(ev.categoria) + '">' +
                  '<span class="cal-cat-pill cat-' + esc(ev.categoria) + '">' + esc(catById[ev.categoria] || ev.categoria) + "</span>" +
                  "<h4>" + esc(ev.titulo) + "</h4>" +
                  '<p class="cg-side-rng">' + esc(fmtRango(ev)) + "</p>" +
                  "<p>" + esc(ev.descripcion) + "</p>" +
                  '<div class="cg-side-actions">' +
                    '<button type="button" class="btn btn-sm" data-ics-one="' + esc(ev.id) + '">' + ICO.download + "Agregar a calendario</button>" +
                    '<button type="button" class="btn btn-sm" data-wa-one="' + esc(ev.id) + '">WhatsApp</button>' +
                  "</div>" +
                "</article>"
              );
            }).join("") + "</div>"
          : '<p class="muted" style="font-size:.84rem">Selecciona cualquier fecha resaltada en el calendario para ver sus detalles.</p>');
    }

    var monthHighlightsHtml =
      '<div class="cg-month-summary">' +
        '<h4>Eventos de ' + esc(MESES_LARGO[ui.month] + " " + ui.year) + " (" + monthEvs.length + ")</h4>" +
        (monthEvs.length
          ? '<ul class="cg-mini-list">' + monthEvs.map(function (ev) {
              return '<li>' +
                '<button type="button" class="cg-mini-item" data-jump-date="' + esc(ev.inicio) + '">' +
                  '<i class="cg-leg-dot cat-' + esc(ev.categoria) + '"></i>' +
                  '<div><strong>' + esc(ev.titulo) + '</strong><span>' + esc(fmtRango(ev)) + "</span></div>" +
                "</button>" +
              "</li>";
            }).join("") + "</ul>"
          : '<p class="muted" style="font-size:.82rem">Sin eventos registrados con el filtro actual en este mes.</p>') +
      "</div>";

    /* Portada y vista limpia para impresión */
    var printCover = S && S.buildPrintCover ? S.buildPrintCover({
      badge: "CALENDARIO ESCOLAR · UACH",
      kicker: "Facultad de Contaduría y Administración · Universidad Autónoma de Chihuahua",
      title: "Calendario Escolar " + MESES_LARGO[ui.month] + " " + ui.year,
      subtitle: "Ciclos escolares 2026–2027 · Fechas oficiales de referencia, parciales, bajas, inscripciones SEGA y días inhábiles.",
      kpis: [
        { label: "Mes impreso", value: MESES_LARGO[ui.month] + " " + ui.year },
        { label: "Eventos en el mes", value: String(monthEvs.length) },
        { label: "Próximos avisos", value: String(avisosList.length) },
        { label: "Fuente", value: "UACH / SEGA" }
      ],
      highlightsTitle: "Próximos periodos importantes",
      highlights: avisosList.map(function (ev) { return fmtRango(ev) + " — " + ev.titulo; })
    }) : "";

    var printMonthSheet =
      '<section class="lx-print-sheet" aria-hidden="true">' +
        '<div class="lx-ps-head"><h2>' + esc(MESES_LARGO[ui.month] + " " + ui.year) + '</h2><span>Calendario Escolar UACH · LexMind</span></div>' +
        buildMonthGridHtml(ui.year, ui.month, filtered, false) +
        (monthEvs.length
          ? '<table class="lx-print-table"><thead><tr><th>Fecha</th><th>Evento</th><th>Categoría</th></tr></thead><tbody>' +
              monthEvs.map(function (ev) {
                return "<tr><td><strong>" + esc(fmtRango(ev)) + "</strong></td><td><strong>" + esc(ev.titulo) + "</strong><br><small>" + esc(ev.descripcion) + "</small></td><td>" + esc(catById[ev.categoria] || ev.categoria) + "</td></tr>";
              }).join("") +
            "</tbody></table>"
          : "") +
      "</section>";

    rootEl.innerHTML =
      printCover +
      '<div class="cal-layout no-print-cal-chrome">' +
        avisosHtml +
        '<section class="card cal-calendar-card">' +
          '<div class="cal-toolbar">' +
            '<div class="cal-nav-group">' +
              '<button type="button" class="ico-btn-ghost" id="cal-prev" aria-label="Mes anterior">' + ICO.chevL + "</button>" +
              '<h2 class="cal-month-title">' + esc(MESES_LARGO[ui.month] + " " + ui.year) + "</h2>" +
              '<button type="button" class="ico-btn-ghost" id="cal-next" aria-label="Mes siguiente">' + ICO.chevR + "</button>" +
              '<button type="button" class="btn btn-sm" id="cal-today">Hoy</button>' +
            "</div>" +
            '<div class="row" style="margin-top:0">' +
              '<button type="button" class="btn btn-sm" id="cal-print">Imprimir / PDF</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="cal-export-all">' + ICO.download + "Exportar a calendario</button>" +
              '<a class="btn btn-sm" href="' + esc(C.segaUrl) + '" target="_blank" rel="noopener noreferrer">SEGA' + ICO.ext + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="cg-months-bar" role="group" aria-label="Meses del ciclo escolar">' + quickMonthsHtml + "</div>" +
          '<div class="chips cal-cat-chips" role="group" aria-label="Filtrar por categoría">' + catChips + "</div>" +
          '<div class="cg-workspace">' +
            '<div class="cg-board">' + buildMonthGridHtml(ui.year, ui.month, filtered, true) + "</div>" +
            '<aside class="cg-side">' + sideDetailHtml + monthHighlightsHtml + "</aside>" +
          "</div>" +
        "</section>" +
      "</div>" +
      printMonthSheet;

    var btnPrev = document.getElementById("cal-prev");
    if (btnPrev) btnPrev.addEventListener("click", function () {
      ui.month--;
      if (ui.month < 0) { ui.month = 11; ui.year--; }
      render();
    });
    var btnNext = document.getElementById("cal-next");
    if (btnNext) btnNext.addEventListener("click", function () {
      ui.month++;
      if (ui.month > 11) { ui.month = 0; ui.year++; }
      render();
    });
    var btnToday = document.getElementById("cal-today");
    if (btnToday) btnToday.addEventListener("click", function () {
      var t = todayStart();
      ui.year = t.getFullYear();
      ui.month = t.getMonth();
      ui.selectedDay = toISO(t);
      render();
    });
    var btnPrint = document.getElementById("cal-print");
    if (btnPrint) btnPrint.addEventListener("click", function () { window.print(); });
    var btnAll = document.getElementById("cal-export-all");
    if (btnAll) btnAll.addEventListener("click", function () {
      exportarICS(filtered, "Calendario-UACH-LexMind.ics");
    });
    var btnWaAvisos = document.getElementById("cal-wa-avisos");
    if (btnWaAvisos) btnWaAvisos.addEventListener("click", function () {
      compartirWhatsApp(avisosList, "Avisos principales del ciclo escolar UACH");
    });
  };

  rootEl.addEventListener("click", function (e) {
    var ymBtn = e.target.closest("button[data-cal-ym]");
    if (ymBtn) {
      var p = ymBtn.dataset.calYm.split("-");
      ui.year = +p[0];
      ui.month = +p[1];
      ui.selectedDay = toISO(new Date(ui.year, ui.month, 1));
      render();
      return;
    }
    var kBtn = e.target.closest("button[data-cal-cat]");
    if (kBtn) { ui.cat = kBtn.dataset.calCat; render(); return; }
    var dBtn = e.target.closest("button[data-cal-day]");
    if (dBtn) { ui.selectedDay = dBtn.dataset.calDay; render(); return; }
    var jumpBtn = e.target.closest("button[data-jump-date]");
    if (jumpBtn) {
      var dt = parseISO(jumpBtn.dataset.jumpDate);
      ui.year = dt.getFullYear();
      ui.month = dt.getMonth();
      ui.selectedDay = jumpBtn.dataset.jumpDate;
      render();
      var card = rootEl.querySelector(".cal-calendar-card");
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var oneBtn = e.target.closest("button[data-ics-one]");
    if (oneBtn) {
      var found = allEvents.filter(function (ev) { return ev.id === oneBtn.dataset.icsOne; });
      if (found.length) exportarICS(found, found[0].id + ".ics");
      return;
    }
    var waOne = e.target.closest("button[data-wa-one]");
    if (waOne) {
      var fwa = allEvents.filter(function (ev) { return ev.id === waOne.dataset.waOne; });
      if (fwa.length) compartirWhatsApp(fwa, fwa[0].titulo);
    }
  });

  render();
})();
