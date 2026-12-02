/* LexMind · Capa local compartida (js/store.js)
   Mi Semestre es la fuente de verdad independiente del estudiante
   (carrera, materias aprobadas/cursadas y horario del semestre en curso).
   El Simulador consume la carrera y el avance desde Mi Semestre y mantiene
   aparte su banco de 3 planes de simulación (Plan A, Plan B, Plan C). */
(function () {
  var STORE_KEY = "lexmind_store_v2";
  var LEGACY_V1_KEY = "lexmind_store_v1";
  var LEGACY_SIM_KEY = "lx-sim-state-v1";
  var THEME_KEY = "lexmind_theme";
  var LEGACY_THEME_KEY = "lx-theme";

  var DEF_NAMES = ["Plan A", "Plan B", "Plan C"];
  var LEGACY_NAMES = {
    "Opción 1 · Ideal": "Plan A",
    "Opción 2 · Respaldo": "Plan B",
    "Opción 3 · Alternativo": "Plan C"
  };

  var listeners = [];

  var crearPlanesVacios = function () {
    return [
      { id: 0, nombre: DEF_NAMES[0], seleccion: {} },
      { id: 1, nombre: DEF_NAMES[1], seleccion: {} },
      { id: 2, nombre: DEF_NAMES[2], seleccion: {} }
    ];
  };

  var normalizePlanes = function (arr) {
    if (!Array.isArray(arr) || arr.length !== 3) return crearPlanesVacios();
    return arr.map(function (pl, i) {
      var rawName = (pl && pl.nombre) || DEF_NAMES[i];
      return {
        id: i,
        nombre: LEGACY_NAMES[rawName] || String(rawName).slice(0, 24),
        seleccion: (pl && pl.seleccion && typeof pl.seleccion === "object") ? pl.seleccion : {}
      };
    });
  };

  var normalizeMiSemestre = function (obj) {
    var out = {};
    if (!obj || typeof obj !== "object") return out;
    Object.keys(obj).forEach(function (cl) {
      var v = obj[cl];
      if (!v) return;
      if (typeof v === "string") {
        out[cl] = { g: v };
      } else if (typeof v === "object") {
        out[cl] = {
          g: String(v.g || "Grupo").slice(0, 24),
          p: v.p ? String(v.p).slice(0, 90) : "",
          s: Array.isArray(v.s) ? v.s : [],
          manual: !!v.manual
        };
      }
    });
    return out;
  };

  var defaultState = function () {
    var O = window.LEX_OFERTA || {};
    return {
      version: 2,
      careerId: (window.LEX && window.LEX.carrera && window.LEX.carrera.id) || "fca-cp-2024",
      /* Datos propios de Mi Semestre (fuente independiente de verdad) */
      cursadas: {},
      esPrimerIngreso: false,
      miSemestrePeriodoId: O.periodoId || "2026-AD",
      miSemestrePeriodoLabel: O.periodo || "Agosto–Diciembre 2026",
      miSemestre: {},
      /* Datos propios del Simulador (consume carrera y cursadas de Mi Semestre) */
      simContarEnCurso: true,
      tab: "armar",
      maxCreditos: O.maxCreditosDefault || 42,
      ignorarSeriacion: false,
      planActivo: 0,
      planesPeriodoId: O.periodoId || "2026-AD",
      planesPeriodoLabel: O.periodo || "Agosto–Diciembre 2026",
      planes: crearPlanesVacios(),
      segaHechas: {},
      segaCompacto: false
    };
  };

  var sanitize = function (raw) {
    var def = defaultState();
    if (!raw || typeof raw !== "object") return def;
    if (typeof raw.careerId === "string" && raw.careerId) def.careerId = raw.careerId;
    if (raw.cursadas && typeof raw.cursadas === "object") def.cursadas = raw.cursadas;
    def.esPrimerIngreso = !!raw.esPrimerIngreso;
    if (typeof raw.miSemestrePeriodoId === "string" && raw.miSemestrePeriodoId) def.miSemestrePeriodoId = raw.miSemestrePeriodoId;
    if (typeof raw.miSemestrePeriodoLabel === "string" && raw.miSemestrePeriodoLabel) def.miSemestrePeriodoLabel = raw.miSemestrePeriodoLabel;
    def.miSemestre = normalizeMiSemestre(raw.miSemestre);
    def.simContarEnCurso = raw.simContarEnCurso !== undefined ? !!raw.simContarEnCurso : true;
    def.maxCreditos = typeof raw.maxCreditos === "number" ? raw.maxCreditos : def.maxCreditos;
    def.ignorarSeriacion = !!raw.ignorarSeriacion;
    def.planActivo = (raw.planActivo >= 0 && raw.planActivo <= 2) ? raw.planActivo : 0;
    def.planes = normalizePlanes(raw.planes);
    if (raw.segaHechas && typeof raw.segaHechas === "object") def.segaHechas = raw.segaHechas;
    def.segaCompacto = !!raw.segaCompacto;
    if (typeof raw.planesPeriodoId === "string" && raw.planesPeriodoId) def.planesPeriodoId = raw.planesPeriodoId;
    if (typeof raw.planesPeriodoLabel === "string" && raw.planesPeriodoLabel) def.planesPeriodoLabel = raw.planesPeriodoLabel;
    if (raw.tab === "prioridad" || raw.tab === "armar") def.tab = raw.tab;
    return def;
  };

  var load = function () {
    try {
      var v2 = localStorage.getItem(STORE_KEY);
      if (v2) return sanitize(JSON.parse(v2));
      var legacy = localStorage.getItem(LEGACY_V1_KEY) || localStorage.getItem(LEGACY_SIM_KEY);
      if (legacy) {
        var parsed = JSON.parse(legacy);
        var migrated = sanitize(parsed);
        try { localStorage.setItem(STORE_KEY, JSON.stringify(migrated)); } catch (e) {}
        return migrated;
      }
    } catch (e) {}
    return defaultState();
  };

  var notify = function (st) {
    listeners.forEach(function (fn) { try { fn(st); } catch (e) {} });
  };

  var save = function (next) {
    var clean = sanitize(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(clean));
    } catch (e) {}
    notify(clean);
    return clean;
  };

  var patch = function (partial) {
    var cur = load();
    var merged = Object.assign({}, cur, partial || {});
    return save(merged);
  };

  /* ¿El estudiante ya configuró sus datos académicos en Mi Semestre? */
  var hasMiSemestreData = function (st) {
    var cur = st || load();
    var nCursadas = Object.keys(cur.cursadas || {}).length;
    var nActuales = Object.keys(cur.miSemestre || {}).length;
    return !!(cur.esPrimerIngreso || nCursadas > 0 || nActuales > 0);
  };

  /* Resuelve las materias inscritas en Mi Semestre (totalmente independiente del Simulador) */
  var getMiSemestreSummary = function (D, O) {
    var st = load();
    var items = [];
    if (D && st.miSemestre) {
      var careerMats = D.getCareerMaterias ? D.getCareerMaterias(st.careerId) : (D.materias || []);
      var byClave = {};
      careerMats.forEach(function (m) { byClave[m.clave] = m; });
      (D.materias || []).forEach(function (m) { if (!byClave[m.clave]) byClave[m.clave] = m; });

      Object.keys(st.miSemestre).forEach(function (cl) {
        var rec = st.miSemestre[cl];
        var m = byClave[cl];
        if (!m || !rec) return;
        var g = null;
        if (!rec.manual && O && O.grupos && O.grupos[cl]) {
          var list = O.grupos[cl];
          for (var i = 0; i < list.length; i++) {
            if (list[i].g === rec.g) { g = list[i]; break; }
          }
        }
        if (!g) {
          g = {
            g: rec.g || "Inscrita",
            p: rec.p || "Sin docente especificado",
            s: Array.isArray(rec.s) ? rec.s : [],
            manual: true
          };
        }
        items.push({ clave: cl, materia: m, grupo: g, manual: !!g.manual });
      });
      items.sort(function (a, b) { return a.clave.localeCompare(b.clave); });
    }
    var creditos = items.reduce(function (acc, it) { return acc + (it.materia.creditos || 0); }, 0);
    var cursadasCount = Object.keys(st.cursadas || {}).length;
    return {
      state: st,
      items: items,
      creditos: creditos,
      cursadasCount: cursadasCount,
      configured: hasMiSemestreData(st)
    };
  };

  var getTheme = function () {
    try {
      var t = localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY);
      if (t === "dark" || t === "light") return t;
    } catch (e) {}
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches) ? "dark" : "light";
  };

  var broadcastThemeToIframes = function (t) {
    var frames = document.querySelectorAll("iframe");
    var origin = (location.origin && location.origin !== "null") ? location.origin : "*";
    for (var i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentWindow) {
          frames[i].contentWindow.postMessage({ type: "lexmind-theme", theme: t }, origin);
        }
      } catch (e) {}
    }
  };

  var setTheme = function (t) {
    var val = t === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = val;
    try {
      localStorage.setItem(THEME_KEY, val);
      localStorage.setItem(LEGACY_THEME_KEY, val);
    } catch (e) {}
    broadcastThemeToIframes(val);
    return val;
  };

  /* Compartir texto limpio por WhatsApp */
  var shareWhatsApp = function (text) {
    var url = "https://wa.me/?text=" + encodeURIComponent(String(text || ""));
    window.open(url, "_blank", "noopener,noreferrer");
  };

  /* Portada limpia de LexMind para impresión / Guardar PDF (sin cortes) */
  var buildPrintCover = function (opts) {
    var o = opts || {};
    var esc = function (s) {
      return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    };
    var hoy = new Date();
    var meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    var fechaTxt = hoy.getDate() + " de " + meses[hoy.getMonth()] + " de " + hoy.getFullYear();
    var kpisHtml = (o.kpis || []).map(function (k) {
      return '<div class="lx-pc-kpi"><small>' + esc(k.label) + "</small><strong>" + esc(k.value) + "</strong></div>";
    }).join("");
    var listHtml = (o.highlights && o.highlights.length)
      ? '<div class="lx-pc-list"><h3>' + esc(o.highlightsTitle || "Contenido incluido") + "</h3><ul>" +
          o.highlights.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") +
        "</ul></div>"
      : "";

    return (
      '<section class="lx-print-cover" aria-hidden="true">' +
        '<div class="lx-pc-top">' +
          '<div class="lx-pc-brand">' +
            '<img class="lx-pc-iso" src="assets/img/isotipo.svg" alt="">' +
            '<img class="lx-pc-logo" src="assets/img/logo-dark.svg" alt="LexMind">' +
          "</div>" +
          '<span class="lx-pc-badge">' + esc(o.badge || "LexMind · FCA UACH") + "</span>" +
        "</div>" +
        '<div class="lx-pc-accent"></div>' +
        '<div class="lx-pc-hero">' +
          '<p class="lx-pc-kicker">' + esc(o.kicker || "Facultad de Contaduría y Administración · UACH") + "</p>" +
          "<h1>" + esc(o.title || "Documento académico") + "</h1>" +
          (o.subtitle ? '<p class="lx-pc-sub">' + esc(o.subtitle) + "</p>" : "") +
        "</div>" +
        (kpisHtml ? '<div class="lx-pc-kpis">' + kpisHtml + "</div>" : "") +
        listHtml +
        '<div class="lx-pc-foot">' +
          "<div><strong>LexMind</strong> · Herramienta estudiantil independiente · FCA UACH</div>" +
          "<div>Generado el " + esc(fechaTxt) + "</div>" +
        "</div>" +
      "</section>"
    );
  };

  var subscribe = function (fn) {
    if (typeof fn === "function") listeners.push(fn);
  };

  window.addEventListener("storage", function (e) {
    if (e.key === STORE_KEY) notify(load());
    if (e.key === THEME_KEY || e.key === LEGACY_THEME_KEY) {
      var t = getTheme();
      document.documentElement.dataset.theme = t;
      broadcastThemeToIframes(t);
    }
  });

  window.LEX_STORE = {
    KEY: STORE_KEY,
    THEME_KEY: THEME_KEY,
    DEF_NAMES: DEF_NAMES,
    crearPlanesVacios: crearPlanesVacios,
    load: load,
    save: save,
    patch: patch,
    hasMiSemestreData: hasMiSemestreData,
    getMiSemestreSummary: getMiSemestreSummary,
    getTheme: getTheme,
    setTheme: setTheme,
    broadcastThemeToIframes: broadcastThemeToIframes,
    shareWhatsApp: shareWhatsApp,
    buildPrintCover: buildPrintCover,
    subscribe: subscribe
  };
})();
