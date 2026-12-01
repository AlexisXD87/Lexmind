/* LexMind · Calendario UACH (js/calendario.js)
   Alimentado por js/calendario-data.js: cuentas regresivas a próximos hitos,
   filtro por ciclo y categoría, y exportación de fechas clave en .ics para Google/Apple Calendar. */
(function () {
  if (document.body.dataset.page !== "calendario") return;

  var rootEl = document.getElementById("cal-root");
  var C = window.LEX_CALENDARIO;
  var ICO = window.LEX_ICO || { download: "", ext: "" };
  if (!rootEl || !C) return;

  var esc = function (t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var parseISO = function (s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  };
  var fmtFecha = function (iso) {
    var d = parseISO(iso);
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear();
  };
  var fmtRango = function (ev) {
    if (!ev.fin || ev.fin === ev.inicio) return fmtFecha(ev.inicio);
    var a = parseISO(ev.inicio), b = parseISO(ev.fin);
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
      return a.getDate() + "–" + b.getDate() + " " + MESES[a.getMonth()] + " " + a.getFullYear();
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

  var ui = {
    ciclo: "todos",
    cat: "todas"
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
      dEnd.setDate(dEnd.getDate() + 1); // DTEND exclusivo en eventos de día completo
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

  var render = function () {
    var hoy = todayStart();

    // Próximos hitos importantes para cuentas regresivas
    var upcoming = allEvents.filter(function (ev) {
      var fin = parseISO(ev.fin || ev.inicio);
      return ev.importante && fin >= hoy;
    }).slice(0, 4);

    var cdColors = ["var(--accent)", "var(--c2)", "var(--c3)", "var(--c4)"];
    var countdownsHtml = upcoming.length
      ? '<section class="cal-countdowns" aria-label="Próximos hitos importantes">' + upcoming.map(function (ev, idx) {
          var ini = parseISO(ev.inicio);
          var fin = parseISO(ev.fin || ev.inicio);
          var diff = daysBetween(hoy, ini);
          var badge = "";
          if (hoy >= ini && hoy <= fin) badge = '<span class="cal-cd-days">En curso</span>';
          else if (diff === 0) badge = '<span class="cal-cd-days">Hoy</span>';
          else if (diff === 1) badge = '<span class="cal-cd-days">Mañana</span>';
          else badge = '<span class="cal-cd-days">' + diff + "<small>días</small></span>";
          return (
            '<article class="cal-cd" style="--cd-col:' + cdColors[idx % cdColors.length] + '">' +
              badge +
              "<strong>" + esc(ev.titulo) + "</strong>" +
              "<span>" + esc(fmtRango(ev)) + " · " + esc(ev.cicloNombre) + "</span>" +
            "</article>"
          );
        }).join("") + "</section>"
      : "";

    var filtrados = allEvents.filter(function (ev) {
      if (ui.ciclo !== "todos" && ev.cicloId !== ui.ciclo) return false;
      if (ui.cat !== "todas" && ev.categoria !== ui.cat) return false;
      return true;
    });

    var cicloChips =
      '<button type="button" class="chip" data-cal-ciclo="todos" aria-pressed="' + (ui.ciclo === "todos") + '">Todos los ciclos</button>' +
      C.ciclos.map(function (ci) {
        return '<button type="button" class="chip" data-cal-ciclo="' + esc(ci.id) + '" aria-pressed="' + (ui.ciclo === ci.id) + '">' + esc(ci.nombre) + "</button>";
      }).join("");

    var catChips =
      '<button type="button" class="chip" data-cal-cat="todas" aria-pressed="' + (ui.cat === "todas") + '">Todas</button>' +
      C.categorias.map(function (cat) {
        return '<button type="button" class="chip" data-cal-cat="' + esc(cat.id) + '" aria-pressed="' + (ui.cat === cat.id) + '">' + esc(cat.nombre) + "</button>";
      }).join("");

    var listHtml = filtrados.length
      ? '<div class="cal-list">' + filtrados.map(function (ev) {
          var ini = parseISO(ev.inicio);
          var fin = parseISO(ev.fin || ev.inicio);
          var isPast = fin < hoy;
          var isNow = hoy >= ini && hoy <= fin;
          var diff = daysBetween(hoy, ini);
          var relTxt = isNow ? "En curso" : (isPast ? "Finalizado" : (diff === 0 ? "Hoy" : (diff === 1 ? "Mañana" : "En " + diff + " días")));
          return (
            '<article class="cal-row' + (isPast ? " is-past" : "") + (isNow ? " is-now" : "") + '">' +
              '<div class="cal-date"><strong>' + esc(fmtRango(ev)) + "</strong><small>" + esc(relTxt) + "</small></div>" +
              '<div class="cal-info"><h3>' + esc(ev.titulo) + "</h3><p>" + esc(ev.descripcion) + "</p></div>" +
              '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' +
                '<span class="cal-cat-pill cat-' + esc(ev.categoria) + '">' + esc(catById[ev.categoria] || ev.categoria) + "</span>" +
                '<button type="button" class="ico-btn-ghost" data-ics-one="' + esc(ev.id) + '" title="Agregar este evento a Google/Apple Calendar (.ics)" aria-label="Exportar ' + esc(ev.titulo) + ' en .ics">' + ICO.download + "</button>" +
              "</div>" +
            "</article>"
          );
        }).join("") + "</div>"
      : '<p class="empty">No hay eventos en esta categoría para el ciclo seleccionado.</p>';

    rootEl.innerHTML =
      '<div class="cal-layout">' +
        countdownsHtml +
        '<section class="card">' +
          '<div class="cal-toolbar">' +
            '<div><h2 style="font-size:1.1rem">Fechas oficiales del ciclo escolar</h2><p class="muted" style="font-size:.84rem">Ciclos 2026–2027 · UACH. Confirma fechas particulares de exámenes y bajas en tu facultad y SEGA.</p></div>' +
            '<div class="row" style="margin-top:0">' +
              '<button type="button" class="btn btn-primary btn-sm" id="cal-export-all">' + ICO.download + "Exportar fechas en .ics</button>" +
              '<a class="btn btn-sm" href="' + esc(C.segaUrl) + '" target="_blank" rel="noopener noreferrer">Abrir SEGA' + ICO.ext + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="chips" style="margin-top:14px">' + cicloChips + "</div>" +
          '<div class="chips" style="margin-top:6px">' + catChips + "</div>" +
          '<div style="margin-top:14px">' + listHtml + "</div>" +
        "</section>" +
      "</div>";

    var btnAll = document.getElementById("cal-export-all");
    if (btnAll) {
      btnAll.addEventListener("click", function () {
        exportarICS(filtrados, "Calendario-UACH-" + ui.ciclo + ".ics");
      });
    }
  };

  rootEl.addEventListener("click", function (e) {
    var cBtn = e.target.closest("button[data-cal-ciclo]");
    if (cBtn) { ui.ciclo = cBtn.dataset.calCiclo; render(); return; }
    var kBtn = e.target.closest("button[data-cal-cat]");
    if (kBtn) { ui.cat = kBtn.dataset.calCat; render(); return; }
    var oneBtn = e.target.closest("button[data-ics-one]");
    if (oneBtn) {
      var found = allEvents.filter(function (ev) { return ev.id === oneBtn.dataset.icsOne; });
      if (found.length) exportarICS(found, found[0].id + ".ics");
    }
  });

  render();
})();
