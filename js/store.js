/* LexMind · Capa local compartida (js/store.js)
   Un solo esquema ligero en localStorage que guarda únicamente referencias
   (materias aprobadas, claves de grupos del Plan A/B/C, carrera seleccionada y tema)
   y alimenta Inicio, Mi semestre, Simula tu horario y el mapa visual de seriación. */
(function () {
  var STORE_KEY = "lexmind_store_v1";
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

  var defaultState = function () {
    var O = window.LEX_OFERTA || {};
    return {
      version: 1,
      careerId: (window.LEX && window.LEX.carrera && window.LEX.carrera.id) || "fca-cp-2024",
      tab: "avance",
      cursadas: {},
      esPrimerIngreso: false,
      paso1Confirmado: false,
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
    def.maxCreditos = typeof raw.maxCreditos === "number" ? raw.maxCreditos : def.maxCreditos;
    def.ignorarSeriacion = !!raw.ignorarSeriacion;
    def.planActivo = (raw.planActivo >= 0 && raw.planActivo <= 2) ? raw.planActivo : 0;
    def.planes = normalizePlanes(raw.planes);
    if (raw.segaHechas && typeof raw.segaHechas === "object") def.segaHechas = raw.segaHechas;
    def.segaCompacto = !!raw.segaCompacto;
    if (typeof raw.planesPeriodoId === "string" && raw.planesPeriodoId) def.planesPeriodoId = raw.planesPeriodoId;
    if (typeof raw.planesPeriodoLabel === "string" && raw.planesPeriodoLabel) def.planesPeriodoLabel = raw.planesPeriodoLabel;
    var tieneCursadas = Object.keys(def.cursadas).length > 0;
    var tienePlanes = def.planes.some(function (pl) { return Object.keys(pl.seleccion).length > 0; });
    def.paso1Confirmado = !!(raw.paso1Confirmado || tieneCursadas || def.esPrimerIngreso || tienePlanes);
    if (raw.tab === "prioridad" || raw.tab === "armar" || raw.tab === "avance") def.tab = raw.tab;
    return def;
  };

  var load = function () {
    try {
      var unified = localStorage.getItem(STORE_KEY);
      if (unified) return sanitize(JSON.parse(unified));
      // Migración transparente desde lx-sim-state-v1
      var legacy = localStorage.getItem(LEGACY_SIM_KEY);
      if (legacy) {
        var migrated = sanitize(JSON.parse(legacy));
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
      var serialized = JSON.stringify(clean);
      localStorage.setItem(STORE_KEY, serialized);
      // Mantener espejo ligero para compatibilidad retroactiva
      localStorage.setItem(LEGACY_SIM_KEY, serialized);
    } catch (e) {}
    notify(clean);
    return clean;
  };

  var patch = function (partial) {
    var cur = load();
    var merged = Object.assign({}, cur, partial || {});
    return save(merged);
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

  var exportBackup = function () {
    var st = load();
    var payload = {
      app: "LexMind",
      version: 2,
      exportado: new Date().toISOString(),
      theme: getTheme(),
      careerId: st.careerId,
      periodoId: st.planesPeriodoId,
      periodo: st.planesPeriodoLabel,
      cursadas: st.cursadas,
      esPrimerIngreso: st.esPrimerIngreso,
      maxCreditos: st.maxCreditos,
      ignorarSeriacion: st.ignorarSeriacion,
      planActivo: st.planActivo,
      planes: st.planes,
      segaHechas: st.segaHechas
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var a = document.createElement("a");
    var today = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(blob);
    a.download = "LexMind-respaldo-" + today + ".json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    return payload;
  };

  var importBackup = function (file, onSuccess, onError) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || typeof parsed !== "object" || (!Array.isArray(parsed.planes) && !parsed.cursadas)) {
          if (onError) onError("El archivo no es un respaldo válido de LexMind.");
          return;
        }
        var cur = load();
        var merged = Object.assign({}, cur, {
          careerId: parsed.careerId || cur.careerId,
          cursadas: (parsed.cursadas && typeof parsed.cursadas === "object") ? parsed.cursadas : cur.cursadas,
          esPrimerIngreso: !!parsed.esPrimerIngreso,
          maxCreditos: typeof parsed.maxCreditos === "number" ? parsed.maxCreditos : cur.maxCreditos,
          ignorarSeriacion: !!parsed.ignorarSeriacion,
          planActivo: (parsed.planActivo >= 0 && parsed.planActivo <= 2) ? parsed.planActivo : cur.planActivo,
          planes: Array.isArray(parsed.planes) ? normalizePlanes(parsed.planes) : cur.planes,
          segaHechas: (parsed.segaHechas && typeof parsed.segaHechas === "object") ? parsed.segaHechas : cur.segaHechas,
          planesPeriodoId: parsed.periodoId || parsed.planesPeriodoId || cur.planesPeriodoId,
          planesPeriodoLabel: parsed.periodo || parsed.planesPeriodoLabel || cur.planesPeriodoLabel,
          paso1Confirmado: true
        });
        var saved = save(merged);
        if (parsed.theme === "dark" || parsed.theme === "light") setTheme(parsed.theme);
        if (onSuccess) onSuccess(saved, parsed);
      } catch (e) {
        if (onError) onError("No se pudo leer el archivo JSON.");
      }
    };
    reader.readAsText(file);
  };

  var getActivePlanSummary = function (D, O) {
    var st = load();
    var plan = st.planes[st.planActivo] || st.planes[0];
    var items = [];
    if (D && D.materias && O && O.grupos && plan && plan.seleccion) {
      var byClave = {};
      D.materias.forEach(function (m) { byClave[m.clave] = m; });
      Object.keys(plan.seleccion).forEach(function (cl) {
        var gid = plan.seleccion[cl];
        var m = byClave[cl];
        var list = O.grupos[cl] || [];
        var g = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].g === gid) { g = list[i]; break; }
        }
        if (m && g) items.push({ clave: cl, materia: m, grupo: g });
      });
      items.sort(function (a, b) { return a.clave.localeCompare(b.clave); });
    }
    var creditos = items.reduce(function (acc, it) { return acc + (it.materia.creditos || 0); }, 0);
    var cursadasCount = Object.keys(st.cursadas || {}).length;
    return {
      state: st,
      plan: plan,
      planIndex: st.planActivo,
      items: items,
      creditos: creditos,
      cursadasCount: cursadasCount
    };
  };

  var subscribe = function (fn) {
    if (typeof fn === "function") listeners.push(fn);
  };

  window.addEventListener("storage", function (e) {
    if (e.key === STORE_KEY || e.key === LEGACY_SIM_KEY) notify(load());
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
    getTheme: getTheme,
    setTheme: setTheme,
    broadcastThemeToIframes: broadcastThemeToIframes,
    exportBackup: exportBackup,
    importBackup: importBackup,
    getActivePlanSummary: getActivePlanSummary,
    subscribe: subscribe
  };
})();
