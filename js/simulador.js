/* LexMind · Simula tu horario (Contador Público Plan 2024 · FCA UACH)
   - Conectado a la capa local compartida (js/store.js) con respaldo/importación JSON unificado.
   - Flujo por pasos: 1. Cursadas -> 2. Armar horarios + Auto-armador -> 3. Prioridad SEGA.
   - Fix apellidos compuestos (De la O, Del Río, San Martín), no-wrap en ★ y Salón,
     ícono de info a portada de materia, deep-link ?prof= desde Evaluación docente,
     mayor peso a 0 alternativas sin empalme, botones explícitos de copiado y Vista compacta SEGA. */
(function () {
  if (document.body.dataset.page !== "simulador") return;

  var rootEl = document.getElementById("sim-root");
  var D = window.LEX;
  var O = window.LEX_OFERTA;
  var S = window.LEX_STORE;
  var ICO = window.LEX_ICO || {
    chevR: "", chevL: "", chevD: "", ext: "", info: "i", copy: "", download: "", upload: "", spark: "", edit: "", close: "×"
  };
  if (!rootEl || !D || !O) return;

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

  /* Detectar partículas de apellidos compuestos (de, del, la, las, los, san, santa, y)
     antes de recortar el nombre para mostrar p. ej. "De la O" en lugar de "De la". */
  var PARTICULAS = { de: 1, del: 1, la: 1, las: 1, los: 1, san: 1, santa: 1, y: 1 };
  var shortProf = function (p) {
    var raw = String(p || "").trim();
    if (!raw || /asignar/i.test(raw)) return raw;
    var parts = raw.split(/\s+/);
    if (parts.length <= 2) return raw;
    // Leer primer apellido completo (incluyendo partículas al inicio o intermedias como "Beltrán del Río")
    var out = [];
    var i = 0;
    while (i < parts.length && PARTICULAS[norm(parts[i])]) {
      out.push(parts[i]);
      i++;
    }
    if (i < parts.length) {
      out.push(parts[i]);
      i++;
    }
    // Si le sigue una partícula que conecta el mismo apellido (ej. "Beltrán del Río", "Payán de los Santos")
    if (i < parts.length && PARTICULAS[norm(parts[i])]) {
      while (i < parts.length && PARTICULAS[norm(parts[i])]) {
        out.push(parts[i]);
        i++;
      }
      if (i < parts.length) {
        out.push(parts[i]);
        i++;
      }
      return out.join(" ");
    }
    // Si el primer apellido ya tuvo partículas (ej. "De la O"), devolverlo completo y limpio
    if (out.length >= 2) return out.join(" ");
    // Caso estándar (ej. "Acosta García Anabel"): devolver 2 apellidos
    if (i < parts.length) {
      out.push(parts[i]);
    }
    return out.join(" ");
  };

  /* ---------- Índices de materias y grafo de seriación ---------- */
  var matByClave = {};
  D.materias.forEach(function (m) { matByClave[m.clave] = m; });
  var totalPlanCreditos = D.carrera.creditos || D.materias.reduce(function (a, m) { return a + (m.creditos || 0); }, 0);
  var semestresConOferta = D.semestres.filter(function (s) {
    return s.materias.some(function (row) { return !!(O.grupos[row[0]] && O.grupos[row[0]].length); });
  }).map(function (s) { return s.n; });

  var hijosDirectos = {};
  D.materias.forEach(function (m) { hijosDirectos[m.clave] = []; });
  Object.keys(O.reglas).forEach(function (cl) {
    var reqs = (O.reglas[cl] && O.reglas[cl].req) || [];
    reqs.forEach(function (r) {
      if (hijosDirectos[r]) hijosDirectos[r].push(cl);
    });
  });

  var contarDescendientes = function (clave) {
    var vis = {}, stack = (hijosDirectos[clave] || []).slice();
    while (stack.length) {
      var cur = stack.pop();
      if (vis[cur]) continue;
      vis[cur] = true;
      (hijosDirectos[cur] || []).forEach(function (nx) {
        if (!vis[nx]) stack.push(nx);
      });
    }
    return Object.keys(vis);
  };
  var descendientesPorClave = {};
  D.materias.forEach(function (m) { descendientesPorClave[m.clave] = contarDescendientes(m.clave); });

  /* ---------- Estado conectado a LEX_STORE ---------- */
  var DEF_NAMES = (S && S.DEF_NAMES) || ["Plan A", "Plan B", "Plan C"];
  var crearPlanesVacios = function () {
    return S ? S.crearPlanesVacios() : [
      { id: 0, nombre: DEF_NAMES[0], seleccion: {} },
      { id: 1, nombre: DEF_NAMES[1], seleccion: {} },
      { id: 2, nombre: DEF_NAMES[2], seleccion: {} }
    ];
  };

  var cargarEstado = function () {
    var st = S ? S.load() : {
      tab: "avance", cursadas: {}, esPrimerIngreso: false, paso1Confirmado: false,
      maxCreditos: O.maxCreditosDefault || 42, ignorarSeriacion: false,
      planActivo: 0, planesPeriodoId: O.periodoId, planesPeriodoLabel: O.periodo,
      planes: crearPlanesVacios(), segaHechas: {}, segaCompacto: false
    };
    var tienePlanes = st.planes.some(function (pl) { return Object.keys(pl.seleccion).length > 0; });
    st.avisoCambioCiclo = null;
    if (st.planesPeriodoId && st.planesPeriodoId !== O.periodoId && tienePlanes) {
      st.avisoCambioCiclo = { prevPid: st.planesPeriodoId, prevLabel: st.planesPeriodoLabel || st.planesPeriodoId };
    } else {
      st.planesPeriodoId = O.periodoId;
      st.planesPeriodoLabel = O.periodo;
    }
    if (st.tab === "prioridad" && (!st.paso1Confirmado || !tienePlanes)) st.tab = st.paso1Confirmado ? "armar" : "avance";
    if (st.tab === "armar" && !st.paso1Confirmado) st.tab = "avance";
    return st;
  };

  var state = cargarEstado();
  var params = new URLSearchParams(location.search);
  var initProf = params.get("prof") || "";
  var initMat = params.get("m") || "";

  var ui = {
    q: initProf || initMat || "",
    sem: "all",
    turno: "all",
    orden: "rating",
    ocultarEmpalmes: false,
    abierta: null,
    toastTimer: null,
    autoOpen: false,
    autoGoal: "huecos", // huecos | rating | matutino | vespertino
    autoTarget: 6,
    autoKeepCurrent: true,
    autoResults: null
  };

  /* Deep-link desde Evaluación docente (?prof=Nombre) -> abrir Paso 2 filtrado */
  if (initProf) {
    if (!state.paso1Confirmado && Object.keys(state.cursadas).length === 0) {
      state.esPrimerIngreso = true;
      state.paso1Confirmado = true;
    }
    state.ignorarSeriacion = Object.keys(state.cursadas).length === 0 ? true : state.ignorarSeriacion;
    state.tab = "armar";
  }

  var guardarEstado = function () {
    if (S) {
      S.save({
        careerId: state.careerId || D.carrera.id,
        tab: state.tab,
        cursadas: state.cursadas,
        esPrimerIngreso: state.esPrimerIngreso,
        paso1Confirmado: state.paso1Confirmado,
        maxCreditos: state.maxCreditos,
        ignorarSeriacion: state.ignorarSeriacion,
        planActivo: state.planActivo,
        planesPeriodoId: state.planesPeriodoId,
        planesPeriodoLabel: state.planesPeriodoLabel,
        planes: state.planes,
        segaHechas: state.segaHechas,
        segaCompacto: !!state.segaCompacto
      });
    }
  };

  /* ---------- Lógica académica y control de pasos ---------- */
  var calcAvance = function () {
    var creditos = 0, count = 0;
    D.materias.forEach(function (m) {
      if (state.cursadas[m.clave]) {
        creditos += (m.creditos || 0);
        count++;
      }
    });
    var pct = totalPlanCreditos ? creditos / totalPlanCreditos : 0;
    return { creditos: creditos, count: count, pct: pct, pct100: Math.round(pct * 100) };
  };

  var puedeIrPaso2 = function (avance) {
    return avance.count > 0 || state.esPrimerIngreso;
  };

  var puedeIrPaso3 = function (avance, metricasTodos) {
    return puedeIrPaso2(avance) && metricasTodos.some(function (m) { return m.materias > 0; });
  };

  var evaluarMateria = function (m, avance) {
    if (state.cursadas[m.clave]) {
      return { estado: "cursada", razones: [], grupos: O.grupos[m.clave] || [] };
    }
    var regla = O.reglas[m.clave] || { req: [] };
    var razones = [];
    if (!state.ignorarSeriacion) {
      (regla.req || []).forEach(function (reqClave) {
        if (!state.cursadas[reqClave]) {
          var rm = matByClave[reqClave];
          razones.push("Falta " + (rm ? rm.nombre : reqClave));
        }
      });
      if (regla.minPct && avance.pct < regla.minPct) {
        var reqCr = Math.ceil(totalPlanCreditos * regla.minPct);
        razones.push("Requiere " + Math.round(regla.minPct * 100) + "% cr. (" + reqCr + ")");
      }
    }
    var grupos = O.grupos[m.clave] || [];
    if (razones.length) {
      return { estado: "bloqueada", razones: razones, grupos: grupos, nota: regla.nota || "" };
    }
    return {
      estado: grupos.length ? "disponible" : "sin_oferta",
      razones: [],
      grupos: grupos,
      nota: regla.nota || ""
    };
  };

  var buscarGrupo = function (clave, grupoId) {
    var list = O.grupos[clave] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].g === grupoId) return list[i];
    }
    return null;
  };

  var sesionesChocan = function (sA, sB) {
    for (var i = 0; i < sA.length; i++) {
      for (var j = 0; j < sB.length; j++) {
        if (sA[i][0] === sB[j][0] && sA[i][1] < sB[j][2] && sB[j][1] < sA[i][2]) {
          return { dia: sA[i][0], ini: Math.max(sA[i][1], sB[j][1]), fin: Math.min(sA[i][2], sB[j][2]) };
        }
      }
    }
    return null;
  };

  var obtenerItemsPlan = function (plan) {
    var items = [];
    Object.keys(plan.seleccion).forEach(function (clave) {
      var gid = plan.seleccion[clave];
      var m = matByClave[clave];
      var g = buscarGrupo(clave, gid);
      if (m && g) items.push({ clave: clave, materia: m, grupo: g, colorIdx: 0 });
    });
    items.sort(function (a, b) { return a.clave.localeCompare(b.clave); });
    items.forEach(function (it, idx) { it.colorIdx = idx % PALETTE.length; });
    return items;
  };

  var detectarEmpalmeConPlan = function (plan, clave, grupo) {
    var items = obtenerItemsPlan(plan);
    for (var i = 0; i < items.length; i++) {
      if (items[i].clave === clave) continue;
      var choque = sesionesChocan(grupo.s, items[i].grupo.s);
      if (choque) {
        return {
          conClave: items[i].clave,
          conNombre: items[i].materia.nombre,
          conGrupo: items[i].grupo.g,
          dia: choque.dia,
          ini: choque.ini,
          fin: choque.fin
        };
      }
    }
    return null;
  };

  var calcMetricasPlan = function (plan) {
    var items = obtenerItemsPlan(plan);
    var creditos = 0, sumRating = 0, cntRating = 0, minH = 24 * 60, maxH = 0;
    var porDia = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };
    items.forEach(function (it) {
      creditos += (it.materia.creditos || 0);
      if (typeof it.grupo.pr === "number") { sumRating += it.grupo.pr; cntRating++; }
      it.grupo.s.forEach(function (s) {
        var esVirtual = /STV|TV/i.test(s[3] || "");
        if (!esVirtual) {
          if (s[1] < minH) minH = s[1];
          if (s[2] > maxH) maxH = s[2];
          porDia[s[0]].push([s[1], s[2]]);
        }
      });
    });
    var huecosMin = 0;
    for (var d = 0; d < 6; d++) {
      var arr = porDia[d].sort(function (a, b) { return a[0] - b[0]; });
      for (var k = 1; k < arr.length; k++) {
        if (arr[k][0] > arr[k - 1][1]) huecosMin += (arr[k][0] - arr[k - 1][1]);
      }
    }
    return {
      items: items,
      materias: items.length,
      creditos: creditos,
      ratingProm: cntRating ? (sumRating / cntRating) : null,
      huecosHoras: Math.round((huecosMin / 60) * 10) / 10,
      huecosMin: huecosMin,
      minH: minH,
      maxH: maxH,
      rango: items.length && minH < maxH ? fmtMin(minH) + "–" + fmtMin(maxH) : "—"
    };
  };

  /* Usa espacio indivisible (\u00A0) en "Salón 75" para que nunca quede huérfano */
  var resumenHorarioGrupo = function (g) {
    var buckets = [];
    g.s.forEach(function (s) {
      var key = s[1] + "-" + s[2] + "-" + (s[3] || "");
      var found = null;
      for (var i = 0; i < buckets.length; i++) {
        if (buckets[i].key === key) { found = buckets[i]; break; }
      }
      if (!found) {
        found = { key: key, dias: [], ini: s[1], fin: s[2], salon: s[3] || "" };
        buckets.push(found);
      }
      found.dias.push(s[0]);
    });
    return buckets.map(function (b) {
      var ds = b.dias.length === 5 && b.dias[0] === 0 && b.dias[4] === 4
        ? "Lun–Vie"
        : b.dias.map(function (d) { return DAYS_SHORT[d]; }).join(", ");
      var sal = b.salon ? (/STV|TV/i.test(b.salon) ? b.salon : "Salón\u00A0" + b.salon) : "";
      return ds + " " + fmtMin(b.ini) + "–" + fmtMin(b.fin) + (sal ? " · " + sal : "");
    }).join(" / ");
  };

  var turnoGrupo = function (g) {
    var ini = g.s[0] ? g.s[0][1] : 0;
    if (ini < 13 * 60) return "manana";
    if (ini < 18 * 60) return "tarde";
    return "noche";
  };

  /* ---------- Auto-armador de horarios (generador rápido en milisegundos) ---------- */
  var ejecutarAutoArmador = function (evalMap) {
    var plan = state.planes[state.planActivo];
    var goal = ui.autoGoal;
    var targetN = Math.max(2, Math.min(8, parseInt(ui.autoTarget, 10) || 6));
    var maxCr = state.maxCreditos > 0 ? state.maxCreditos : 99;

    var baseSel = ui.autoKeepCurrent ? Object.assign({}, plan.seleccion) : {};
    var baseClaves = Object.keys(baseSel).filter(function (cl) { return !!buscarGrupo(cl, baseSel[cl]); });
    var baseCr = baseClaves.reduce(function (a, cl) { return a + ((matByClave[cl] && matByClave[cl].creditos) || 0); }, 0);

    // Reunir materias candidatas (priorizando semestres más tempranos para avanzar ordenadamente)
    var candidatas = D.materias.filter(function (m) {
      if (baseSel[m.clave]) return false;
      var ev = evalMap[m.clave];
      return ev && ev.estado === "disponible" && ev.grupos.length > 0;
    });
    candidatas.sort(function (a, b) {
      var sa = typeof a.semestre === "number" ? a.semestre : 99;
      var sb = typeof b.semestre === "number" ? b.semestre : 99;
      if (sa !== sb) return sa - sb;
      return (descendientesPorClave[b.clave] || []).length - (descendientesPorClave[a.clave] || []).length;
    });

    // Tomar el pool más relevante (hasta 10 materias candidatas) y ordenar sus grupos según objetivo
    var need = Math.max(0, targetN - baseClaves.length);
    var pool = candidatas.slice(0, Math.max(need + 3, 9)).map(function (m) {
      var grps = (O.grupos[m.clave] || []).slice();
      grps.sort(function (a, b) {
        var ra = typeof a.pr === "number" ? a.pr : 3.5;
        var rb = typeof b.pr === "number" ? b.pr : 3.5;
        var ia = a.s[0] ? a.s[0][1] : 720;
        var ib = b.s[0] ? b.s[0][1] : 720;
        if (goal === "rating") return rb - ra || (b.pe || 0) - (a.pe || 0);
        if (goal === "matutino") return (ia < 780 ? 0 : 1) - (ib < 780 ? 0 : 1) || ia - ib || rb - ra;
        if (goal === "vespertino") return (ia >= 780 ? 0 : 1) - (ib >= 780 ? 0 : 1) || ib - ia || rb - ra;
        // huecos: preferir grupos con buen promedio en horarios contiguos
        return rb - ra || ia - ib;
      });
      return { m: m, grupos: grps.slice(0, 6) };
    });

    var solutions = [];
    var seenKeys = {};
    var nodes = 0;
    var MAX_NODES = 18000;

    var evalSolution = function (selObj) {
      var tmpPlan = { id: -1, nombre: "Auto", seleccion: selObj };
      var met = calcMetricasPlan(tmpPlan);
      var sc = met.materias * 1000;
      var rating = met.ratingProm || 3.8;
      if (goal === "huecos") {
        sc += -met.huecosMin * 4 + rating * 45;
      } else if (goal === "rating") {
        sc += rating * 220 - met.huecosMin * 1.2;
      } else if (goal === "matutino") {
        var penM = 0;
        met.items.forEach(function (it) {
          var ini = it.grupo.s[0] ? it.grupo.s[0][1] : 720;
          if (ini >= 13 * 60) penM += 180;
          else penM += (ini - 7 * 60) * 0.25;
        });
        sc += -penM - met.huecosMin * 2 + rating * 40;
      } else if (goal === "vespertino") {
        var penV = 0;
        met.items.forEach(function (it) {
          var ini = it.grupo.s[0] ? it.grupo.s[0][1] : 720;
          if (ini < 13 * 60) penV += 180;
          else penV += Math.abs(ini - 16 * 60) * 0.15;
        });
        sc += -penV - met.huecosMin * 2 + rating * 40;
      }
      return { seleccion: Object.assign({}, selObj), met: met, score: sc };
    };

    var curSel = Object.assign({}, baseSel);
    var curSess = [];
    baseClaves.forEach(function (cl) {
      var g = buscarGrupo(cl, baseSel[cl]);
      if (g) curSess.push(g.s);
    });

    var clashesCurrent = function (sCand) {
      for (var i = 0; i < curSess.length; i++) {
        if (sesionesChocan(sCand, curSess[i])) return true;
      }
      return false;
    };

    var recordSolution = function () {
      var sig = Object.keys(curSel).sort().map(function (k) { return k + ":" + curSel[k]; }).join("|");
      if (seenKeys[sig]) return;
      seenKeys[sig] = true;
      solutions.push(evalSolution(curSel));
      if (solutions.length > 24) {
        solutions.sort(function (a, b) { return b.score - a.score; });
        solutions.length = 12;
      }
    };

    var bt = function (idx, pickedCount, crSum) {
      nodes++;
      if (nodes > MAX_NODES) return;
      if (pickedCount === targetN || idx >= pool.length) {
        if (pickedCount > baseClaves.length || (pickedCount === baseClaves.length && pickedCount > 0)) {
          recordSolution();
        }
        return;
      }
      // Poda si ya no quedan suficientes materias para mejorar el mejor conteo
      var entry = pool[idx];
      var m = entry.m;
      if (crSum + m.creditos <= maxCr) {
        for (var gi = 0; gi < entry.grupos.length; gi++) {
          if (nodes > MAX_NODES) break;
          var g = entry.grupos[gi];
          if (clashesCurrent(g.s)) continue;
          curSel[m.clave] = g.g;
          curSess.push(g.s);
          bt(idx + 1, pickedCount + 1, crSum + m.creditos);
          curSess.pop();
          delete curSel[m.clave];
        }
      }
      // Rama omitiendo esta materia (solo si aún podemos alcanzar targetN o explorar variantes)
      if (pool.length - idx - 1 >= targetN - pickedCount || solutions.length < 3) {
        bt(idx + 1, pickedCount, crSum);
      }
    };

    bt(0, baseClaves.length, baseCr);

    solutions.sort(function (a, b) { return b.score - a.score; });
    // Seleccionar hasta 3 combinaciones suficientemente distintas
    var top = [];
    for (var i = 0; i < solutions.length && top.length < 3; i++) {
      var cand = solutions[i];
      var tooSimilar = top.some(function (prev) {
        var ks = Object.keys(cand.seleccion);
        var same = ks.filter(function (k) { return prev.seleccion[k] === cand.seleccion[k]; }).length;
        return ks.length > 0 && same === ks.length;
      });
      if (!tooSimilar) top.push(cand);
    }
    return top;
  };

  /* ---------- Motor de prioridad GLOBAL (reforzando peso de "0 alternativas sin empalme") ---------- */
  var calcularPrioridadGlobal = function () {
    var planesConDatos = state.planes.filter(function (pl) { return Object.keys(pl.seleccion).length > 0; });
    var totalPlanesActivos = planesConDatos.length;
    var mapa = {};

    state.planes.forEach(function (pl, pIdx) {
      Object.keys(pl.seleccion).forEach(function (clave) {
        var g = buscarGrupo(clave, pl.seleccion[clave]);
        var m = matByClave[clave];
        if (!g || !m) return;
        if (!mapa[clave]) {
          mapa[clave] = { clave: clave, materia: m, apariciones: [] };
        }
        mapa[clave].apariciones.push({ planIdx: pIdx, planNombre: pl.nombre, grupo: g });
      });
    });

    var lista = Object.keys(mapa).map(function (clave) {
      var entry = mapa[clave];
      var m = entry.materia;
      var apar = entry.apariciones;
      var principal = apar[0];
      var g = principal.grupo;
      var todosGrupos = O.grupos[clave] || [];
      var nGrupos = todosGrupos.length;

      // Calcular respaldos ANTES del score para ponderar adecuadamente "0 alternativas sin empalme"
      var respaldosPlanes = [];
      var vistosRespaldo = {};
      vistosRespaldo[g.g] = true;
      apar.forEach(function (a) {
        if (!vistosRespaldo[a.grupo.g]) {
          vistosRespaldo[a.grupo.g] = true;
          respaldosPlanes.push(a);
        }
      });

      var respaldoAuto = null;
      var planBase = state.planes[principal.planIdx];
      var alternativasSinEmpalme = todosGrupos.filter(function (cand) {
        if (cand.g === g.g) return false;
        return !detectarEmpalmeConPlan(planBase, clave, cand);
      });
      alternativasSinEmpalme.sort(function (a, b) { return (b.pr || 0) - (a.pr || 0); });
      if (!respaldosPlanes.length && alternativasSinEmpalme.length) {
        respaldoAuto = alternativasSinEmpalme[0];
      }
      var sinAlternativa = !respaldosPlanes.length && alternativasSinEmpalme.length === 0;

      var score = 0;
      var explicaciones = [];

      // 1. Riesgo real por falta de alternativas sin empalme (peso reforzado: hasta +24 pts)
      if (sinAlternativa) {
        score += 24;
        explicaciones.push("0 alternativas sin empalme en tu horario: si pierdes este grupo tendrías que rearmar otras materias.");
      } else if (respaldosPlanes.length === 0 && alternativasSinEmpalme.length === 1) {
        score += 10;
        explicaciones.push("Solo existe 1 alternativa libre de empalmes en la oferta actual.");
      }

      // 2. Escasez de oferta en el PDF oficial (hasta 28 pts)
      if (nGrupos <= 1) {
        score += 28;
        explicaciones.push("Es grupo único en toda la oferta de " + O.periodo + "; si se llena ya no hay otra opción.");
      } else if (nGrupos === 2) {
        score += 23;
        explicaciones.push("Solo existen 2 grupos disponibles en toda la facultad, suelen agotarse en minutos.");
      } else if (nGrupos <= 4) {
        score += 14;
        explicaciones.push("Tiene poca oferta (" + nGrupos + " grupos en total), conviene asegurarla temprano.");
      } else if (nGrupos <= 8) {
        score += 7;
      } else {
        score += 2;
      }

      // 3. Demanda del docente elegido (hasta 20 pts)
      var mejorRatingMat = todosGrupos.reduce(function (mx, x) {
        return typeof x.pr === "number" && x.pr > mx ? x.pr : mx;
      }, 0);
      if (typeof g.pr === "number") {
        var esTop = mejorRatingMat > 0 && g.pr >= mejorRatingMat - 0.05 && nGrupos > 1;
        if (g.pr >= 4.70 && (g.pt || 0) >= 80) {
          score += 20;
          explicaciones.push("Tu docente elegido (" + shortProf(g.p) + ") es de los más solicitados (★ " + g.pr.toFixed(2) + " con " + g.pt + " encuestas).");
        } else if (esTop) {
          score += 15;
          explicaciones.push("Elegiste al docente mejor evaluado de esta materia (★ " + g.pr.toFixed(2) + "), suele llenarse primero.");
        } else if (g.pr >= 4.55) {
          score += 12;
          explicaciones.push("El docente cuenta con alta evaluación (★ " + g.pr.toFixed(2) + "), lo que aumenta la competencia.");
        } else if (g.pr >= 4.25) {
          score += 7;
        } else {
          score += 3;
        }
      } else {
        score += 3;
      }

      // 4. Impacto en seriación / cuello de botella (hasta 14 pts)
      var desc = descendientesPorClave[clave] || [];
      if (desc.length >= 4) {
        score += 14;
        var ejemplo = matByClave[desc[0]] ? matByClave[desc[0]].nombre : desc[0];
        explicaciones.push("Cuello de botella: desbloquea " + desc.length + " materias futuras (iniciando con " + ejemplo + ").");
      } else if (desc.length >= 2) {
        score += 10;
        explicaciones.push("Seriación importante: abre paso a " + desc.length + " materias de semestres posteriores.");
      } else if (desc.length === 1) {
        score += 5;
        var dm = matByClave[desc[0]];
        explicaciones.push("Es prerrequisito directo de " + (dm ? dm.nombre : desc[0]) + ".");
      }

      // 5. Horario pico (hasta 8 pts)
      var ini = g.s[0] ? g.s[0][1] : 0;
      if (ini >= 8 * 60 && ini <= 12 * 60) {
        score += 8;
        explicaciones.push("Su horario (" + fmtMin(ini) + ") cae en la franja matutina de mayor demanda.");
      } else if (ini === 7 * 60 || (ini >= 13 * 60 && ini < 17 * 60)) {
        score += 5;
      } else {
        score += 2;
      }

      // 6. Peso transversal en tu banco de planes (hasta 6 pts)
      var gruposDistintos = {};
      apar.forEach(function (a) { gruposDistintos[a.grupo.g] = true; });
      var nGruposElegidos = Object.keys(gruposDistintos).length;
      if (totalPlanesActivos >= 2 && apar.length === totalPlanesActivos) {
        score += nGruposElegidos === 1 ? 6 : 3;
        if (nGruposElegidos === 1) {
          explicaciones.push("Base fija de tu estrategia: repetiste el mismo grupo (" + g.g + ") en todos tus planes.");
        }
      } else if (apar.length >= 2) {
        score += 4;
      }

      if (!explicaciones.length) {
        explicaciones.push("Tiene oferta amplia y alternativas disponibles; puedes inscribirla al final.");
      }

      var finalScore = Math.min(100, score);
      var nivel = finalScore >= 62 ? "critica" : (finalScore >= 42 ? "alta" : "normal");
      var nivelLabel = finalScore >= 62 ? "Corretear primero" : (finalScore >= 42 ? "Prioridad alta" : "Prioridad normal");

      return {
        clave: clave,
        materia: m,
        principal: principal,
        apariciones: apar,
        score: finalScore,
        nivel: nivel,
        nivelLabel: nivelLabel,
        nGrupos: nGrupos,
        sinAlternativa: sinAlternativa,
        explicaciones: explicaciones,
        respaldosPlanes: respaldosPlanes,
        respaldoAuto: respaldoAuto
      };
    });

    lista.sort(function (a, b) {
      return b.score - a.score || (b.sinAlternativa ? 1 : 0) - (a.sinAlternativa ? 1 : 0) || a.nGrupos - b.nGrupos;
    });
    return { lista: lista, totalPlanesActivos: totalPlanesActivos };
  };

  /* ---------- Toast ---------- */
  var mostrarToast = function (msg) {
    var t = document.getElementById("sim-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "sim-toast";
      t.className = "sim-toast";
      t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2500);
  };

  /* ---------- Exportadores ---------- */
  var exportarPNG = function (planIdx) {
    var plan = state.planes[planIdx];
    var met = calcMetricasPlan(plan);
    if (!met.items.length) { mostrarToast("Agrega al menos una materia para exportar."); return; }

    var esOscuro = document.documentElement.dataset.theme === "dark";
    var hasSat = met.items.some(function (it) { return it.grupo.s.some(function (s) { return s[0] === 5; }); });
    var numDays = hasSat ? 6 : 5;

    var minHour = 23, maxHour = 7;
    met.items.forEach(function (it) {
      it.grupo.s.forEach(function (s) {
        minHour = Math.min(minHour, Math.floor(s[1] / 60));
        maxHour = Math.max(maxHour, Math.ceil(s[2] / 60));
      });
    });
    minHour = Math.max(7, Math.min(minHour, 8));
    maxHour = Math.min(22, Math.max(maxHour, minHour + 6));
    var hours = maxHour - minHour;

    var dpr = 2, W = 1280, pad = 40, headH = 92, timeCol = 72, colHeadH = 38, rowH = 54;
    var gridH = colHeadH + hours * rowH;
    var tableHeadH = 42, tableRowH = 34;
    var tableH = tableHeadH + met.items.length * tableRowH + 16;
    var H = pad + headH + gridH + 24 + tableH + pad;

    var canvas = document.createElement("canvas");
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    var C = esOscuro
      ? { bg: "#0A0E1A", card: "#121829", line: "#232C46", tx: "#EAEDF7", tx2: "#A6AFC7", acc: "#8F87F5" }
      : { bg: "#F3F4FA", card: "#FFFFFF", line: "#E4E6F0", tx: "#171B2D", tx2: "#555F78", acc: "#4B3FBF" };

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = C.tx;
    ctx.font = "800 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("LexMind · " + plan.nombre, pad, pad + 26);
    ctx.fillStyle = C.tx2;
    ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(
      "Contador Público (Plan 2024) · " + O.periodo + " (" + O.modalidad + ")" +
      (O.esReferencia ? " · Referencia" : "") + " · " + met.materias + " materias · " + met.creditos + " créditos" +
      (met.ratingProm ? " · ★ " + met.ratingProm.toFixed(2) : ""),
      pad, pad + 54
    );

    var gx = pad, gy = pad + headH, gw = W - pad * 2;
    var dayW = (gw - timeCol) / numDays;

    ctx.fillStyle = C.card;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(gx, gy, gw, gridH, 14) : ctx.rect(gx, gy, gw, gridH);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 13px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    for (var d = 0; d < numDays; d++) {
      var dx = gx + timeCol + d * dayW;
      ctx.fillStyle = C.tx;
      ctx.fillText(DAYS[d], dx + dayW / 2, gy + 24);
      ctx.strokeStyle = C.line;
      ctx.beginPath(); ctx.moveTo(dx, gy); ctx.lineTo(dx, gy + gridH); ctx.stroke();
    }
    ctx.textAlign = "left";

    for (var h = 0; h <= hours; h++) {
      var hy = gy + colHeadH + h * rowH;
      ctx.strokeStyle = C.line;
      ctx.beginPath(); ctx.moveTo(gx, hy); ctx.lineTo(gx + gw, hy); ctx.stroke();
      if (h < hours) {
        ctx.fillStyle = C.tx2;
        ctx.font = "600 12px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(fmtMin((minHour + h) * 60), gx + 12, hy + 18);
      }
    }

    met.items.forEach(function (it) {
      var pal = PALETTE[it.colorIdx];
      it.grupo.s.forEach(function (s) {
        if (s[0] >= numDays) return;
        var bx = gx + timeCol + s[0] * dayW + 4;
        var by = gy + colHeadH + ((s[1] - minHour * 60) / 60) * rowH + 2;
        var bw = dayW - 8;
        var bh = Math.max(28, ((s[2] - s[1]) / 60) * rowH - 4);

        ctx.fillStyle = esOscuro ? pal.dbg : pal.bg;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 8) : ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.fillStyle = esOscuro ? pal.dbd : pal.bd;
        ctx.fillRect(bx, by + 3, 3.5, bh - 6);

        ctx.save();
        ctx.beginPath(); ctx.rect(bx + 8, by + 2, bw - 14, bh - 4); ctx.clip();
        ctx.fillStyle = esOscuro ? pal.dtx : pal.tx;
        ctx.font = "800 11.5px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(it.clave + " · " + it.grupo.g + (s[3] ? " (" + s[3] + ")" : ""), bx + 10, by + 16);
        ctx.font = "600 11px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(it.materia.nombre, bx + 10, by + 31);
        if (bh >= 46) {
          ctx.globalAlpha = 0.82;
          ctx.font = "600 10.5px 'Plus Jakarta Sans', system-ui, sans-serif";
          ctx.fillText(shortProf(it.grupo.p), bx + 10, by + 45);
        }
        ctx.restore();
      });
    });

    var ty = gy + gridH + 24;
    ctx.fillStyle = C.card;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(gx, ty, gw, tableH, 14) : ctx.rect(gx, ty, gw, tableH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = C.tx;
    ctx.font = "800 12.5px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Clave", gx + 18, ty + 27);
    ctx.fillText("Grupo", gx + 100, ty + 27);
    ctx.fillText("Materia", gx + 175, ty + 27);
    ctx.fillText("Docente", gx + 520, ty + 27);
    ctx.fillText("Eval.", gx + 820, ty + 27);
    ctx.fillText("Horario", gx + 890, ty + 27);

    met.items.forEach(function (it, idx) {
      var ry = ty + tableHeadH + idx * tableRowH;
      ctx.strokeStyle = C.line;
      ctx.beginPath(); ctx.moveTo(gx, ry); ctx.lineTo(gx + gw, ry); ctx.stroke();
      ctx.fillStyle = C.tx;
      ctx.font = "700 12px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(it.clave, gx + 18, ry + 22);
      ctx.fillText(it.grupo.g, gx + 100, ry + 22);
      ctx.font = "600 12px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(it.materia.nombre.slice(0, 42), gx + 175, ry + 22);
      ctx.fillStyle = C.tx2;
      ctx.fillText(it.grupo.p.slice(0, 34), gx + 520, ry + 22);
      ctx.fillText(typeof it.grupo.pr === "number" ? "★ " + it.grupo.pr.toFixed(2) : "—", gx + 820, ry + 22);
      ctx.fillText(resumenHorarioGrupo(it.grupo).slice(0, 44), gx + 890, ry + 22);
    });

    var link = document.createElement("a");
    link.download = "LexMind-" + O.periodoId + "-" + plan.nombre.replace(/\s+/g, "-") + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    mostrarToast("Imagen PNG de " + plan.nombre + " descargada.");
  };

  var exportarICS = function (planIdx) {
    var plan = state.planes[planIdx];
    var met = calcMetricasPlan(plan);
    if (!met.items.length) { mostrarToast("Agrega al menos una materia para exportar."); return; }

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
      "PRODID:-//LexMind//Simulador Horarios FCA UACH//ES",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:LexMind - " + plan.nombre + " (" + O.periodo + ")"
    ];

    met.items.forEach(function (it) {
      it.grupo.s.forEach(function (s, sIdx) {
        var evDate = new Date(baseMonday.getTime());
        evDate.setDate(baseMonday.getDate() + s[0]);
        lines.push("BEGIN:VEVENT");
        lines.push("UID:lexmind-" + O.periodoId + "-" + it.clave + "-" + it.grupo.g + "-" + sIdx + "@lexmind");
        lines.push("SUMMARY:" + it.materia.nombre + " (" + it.clave + " · " + it.grupo.g + ")");
        lines.push("LOCATION:" + (s[3] ? (/STV|TV/i.test(s[3]) ? "Trabajo Virtual (" + s[3] + ")" : "FCA UACH Salón " + s[3]) : "FCA UACH"));
        lines.push("DESCRIPTION:Docente: " + it.grupo.p + (typeof it.grupo.pr === "number" ? " (★ " + it.grupo.pr.toFixed(2) + ")" : "") + "\\nPeriodo: " + O.periodo);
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
    a.download = "LexMind-" + O.periodoId + "-" + plan.nombre.replace(/\s+/g, "-") + ".ics";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    mostrarToast("Calendario .ics de " + plan.nombre + " descargado.");
  };

  var exportarJSON = function () {
    guardarEstado();
    if (S) {
      S.exportBackup();
      mostrarToast("Respaldo unificado de LexMind (.json) descargado.");
    }
  };

  var importarJSON = function (file) {
    if (!file || !S) return;
    S.importBackup(
      file,
      function (saved, parsed) {
        state = cargarEstado();
        if (parsed.periodoId && parsed.periodoId !== O.periodoId) {
          state.avisoCambioCiclo = { prevPid: parsed.periodoId, prevLabel: parsed.periodo || parsed.periodoId };
        }
        render();
        mostrarToast("Respaldo de LexMind importado correctamente.");
      },
      function (err) {
        mostrarToast(err || "No se pudo leer el archivo JSON.");
      }
    );
  };

  /* ---------- Piezas de UI ---------- */
  var ratingTag = function (g) {
    if (typeof g.pr !== "number") {
      return '<span class="sim-rate mute">' + (/asignar/i.test(g.p) ? "Por asignar" : "Sin eval.") + "</span>";
    }
    var cls = g.pr >= 4.5 ? "ok" : (g.pr >= 4.0 ? "mid" : "low");
    return '<span class="sim-rate ' + cls + '" title="Evaluación docente 2025 (' + (g.pe || 0) + ' encuestas)"><span>★</span><span>' + g.pr.toFixed(2) + "</span></span>";
  };

  var renderTopeSelect = function (idAttr) {
    return '<label class="sim-sel-field sim-tope-inline"><span>Tope:</span>' +
      '<select id="' + idAttr + '" data-max-cr-sel>' +
        '<option value="36"' + (state.maxCreditos === 36 ? " selected" : "") + '>36 cr.</option>' +
        '<option value="42"' + (state.maxCreditos === 42 ? " selected" : "") + '>42 cr. (estándar)</option>' +
        '<option value="48"' + (state.maxCreditos === 48 ? " selected" : "") + '>48 cr.</option>' +
        '<option value="0"' + (state.maxCreditos === 0 ? " selected" : "") + '>Sin límite</option>' +
      "</select></label>";
  };

  var renderBannerCiclo = function () {
    var html = "";
    if (state.avisoCambioCiclo) {
      html +=
        '<div class="sim-alert" role="alert">' +
          '<div class="sim-alert-body">' +
            "<strong>Nueva oferta disponible: " + esc(O.periodo) + "</strong>" +
            "<p>Tus materias cursadas siguen guardadas. Tus 3 planes en caché eran de " + esc(state.avisoCambioCiclo.prevLabel) + ".</p>" +
          "</div>" +
          '<div class="sim-alert-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="reset-ciclo">Limpiar planes anteriores</button>' +
            '<button type="button" class="btn btn-sm" data-act="mantener-ciclo">Conservar compatibles</button>' +
          "</div>" +
        "</div>";
    }
    html +=
      '<div class="sim-cycle' + (O.esReferencia ? " is-ref" : "") + '">' +
        '<div class="sim-cycle-l">' +
          '<span class="sim-dot ' + (O.esReferencia ? "ref" : "live") + '" aria-hidden="true"></span>' +
          "<p>" +
            "<strong>" + esc(O.periodo) + " · " + esc(O.modalidad) + "</strong>" +
            (O.esReferencia
              ? " — Base de referencia hasta que la FCA publique <strong>" + esc(O.siguientePeriodo || "el nuevo ciclo") + "</strong>."
              : " — Oferta oficial vigente (" + esc(O.resumenOferta || "") + ").") +
          "</p>" +
        "</div>" +
        '<div class="sim-cycle-r">' +
          '<a class="sim-text-link" href="' + esc(O.portalReingreso) + '" target="_blank" rel="noopener noreferrer">' +
            (O.esReferencia && O.siguientePeriodo ? "Portal " + esc(O.siguientePeriodo) : "Portal FCA") + ICO.ext +
          "</a>" +
          '<a class="sim-text-link" href="' + esc(O.fuentePdf) + '" target="_blank" rel="noopener noreferrer">PDF oficial' + ICO.ext + "</a>" +
        "</div>" +
      "</div>";
    return html;
  };

  var renderHeaderBar = function (avance, elegiblesCount, okPaso2, okPaso3, totalUnicasGlobal) {
    return (
      '<section class="sim-top-bar card">' +
        '<div class="sim-steps" role="tablist" aria-label="Pasos del simulador">' +
          '<button type="button" role="tab" class="sim-tab' + (state.tab === "avance" ? " on" : "") + (okPaso2 && state.tab !== "avance" ? " done" : "") + '" aria-selected="' + (state.tab === "avance") + '" data-tab="avance">' +
            '<span class="sim-step-n">' + (okPaso2 && state.tab !== "avance" ? "✓" : "1") + '</span><span>Cursadas</span>' +
          "</button>" +
          '<button type="button" role="tab" class="sim-tab' + (state.tab === "armar" ? " on" : "") + (!okPaso2 ? " locked" : "") + '" aria-selected="' + (state.tab === "armar") + '"' + (!okPaso2 ? ' disabled title="Primero selecciona tus materias cursadas"' : "") + ' data-tab="armar">' +
            '<span class="sim-step-n">2</span><span>Armar horarios</span>' +
            (okPaso2 ? "<small>" + elegiblesCount + "</small>" : '<small class="sim-lock">Bloqueado</small>') +
          "</button>" +
          '<button type="button" role="tab" class="sim-tab' + (state.tab === "prioridad" ? " on" : "") + (!okPaso3 ? " locked" : "") + '" aria-selected="' + (state.tab === "prioridad") + '"' + (!okPaso3 ? ' disabled title="Primero arma al menos un horario en el paso 2"' : "") + ' data-tab="prioridad">' +
            '<span class="sim-step-n">3</span><span>Prioridad SEGA</span>' +
            (okPaso3 ? "<small>" + totalUnicasGlobal + "</small>" : '<small class="sim-lock">Bloqueado</small>') +
          "</button>" +
        "</div>" +
        '<div class="sim-progress-pill" title="Créditos acreditados sobre 341 del Plan 2024">' +
          "<span>Avance</span><strong>" + avance.creditos + "/" + totalPlanCreditos + " cr. (" + avance.pct100 + "%)</strong>" +
        "</div>" +
      "</section>"
    );
  };

  var renderBankSlots = function (metricasTodos) {
    var activo = state.planActivo;
    var otros = [0, 1, 2].filter(function (i) { return i !== activo; });
    var metAct = metricasTodos[activo];

    return (
      '<section class="sim-bank-wrap card" aria-label="Banco de 3 horarios guardados en caché">' +
        '<div class="sim-bank">' +
          state.planes.map(function (pl, idx) {
            var m = metricasTodos[idx];
            var isOn = idx === activo;
            return (
              '<div class="sim-slot' + (isOn ? " active" : "") + '" data-pick-plan="' + idx + '" role="button" tabindex="0">' +
                '<div class="sim-slot-top">' +
                  '<span class="sim-slot-dot" aria-hidden="true"></span>' +
                  "<strong>" + esc(pl.nombre) + "</strong>" +
                  '<button type="button" class="sim-icon-mini" data-rename-plan="' + idx + '" title="Renombrar" aria-label="Renombrar ' + esc(pl.nombre) + '">' + ICO.edit + "</button>" +
                "</div>" +
                '<div class="sim-slot-meta">' +
                  (m.materias
                    ? "<span>" + m.materias + " mat. · " + m.creditos + " cr." + (m.ratingProm ? " · ★ " + m.ratingProm.toFixed(2) : "") + "</span>"
                    : '<span class="mute">Sin materias aún</span>') +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
        '<div class="sim-bank-foot">' +
          '<span class="sim-cache-note">Guardado automático · Editando <strong>' + esc(state.planes[activo].nombre) + "</strong></span>" +
          (metAct.materias
            ? '<div class="sim-bank-tools">' +
                '<button type="button" class="sim-mini-link" data-clone-from="' + activo + '" data-clone-to="' + otros[0] + '">Copiar a ' + esc(state.planes[otros[0]].nombre) + "</button>" +
                '<button type="button" class="sim-mini-link" data-clone-from="' + activo + '" data-clone-to="' + otros[1] + '">Copiar a ' + esc(state.planes[otros[1]].nombre) + "</button>" +
                '<button type="button" class="sim-mini-link danger" data-clear-plan="' + activo + '">Vaciar</button>' +
              "</div>"
            : "") +
        "</div>" +
      "</section>"
    );
  };

  var renderTabAvance = function (avance, evalMap, okPaso2) {
    var dispOferta = 0;
    D.materias.forEach(function (m) {
      if (evalMap[m.clave].estado === "disponible") dispOferta++;
    });

    var semsHtml = D.semestres.map(function (s) {
      var ms = D.materias.filter(function (m) { return m.semestre === s.n; });
      var todasMarcadas = ms.every(function (m) { return !!state.cursadas[m.clave]; });
      var marcadasSem = ms.filter(function (m) { return !!state.cursadas[m.clave]; }).length;
      var crSem = ms.reduce(function (a, m) { return a + m.creditos; }, 0);

      var cards = ms.map(function (m) {
        var ev = evalMap[m.clave];
        var checked = ev.estado === "cursada";
        var statusTxt = "";
        if (checked) statusTxt = "Cursada";
        else if (ev.estado === "disponible") statusTxt = "Disponible · " + ev.grupos.length + " gpos";
        else if (ev.estado === "sin_oferta") statusTxt = "Desbloqueada · sin PDF " + O.periodoId;
        else statusTxt = ev.razones[0] || "Bloqueada";

        return (
          '<div class="sim-mat-card-wrap">' +
            '<a class="sim-mat-info" href="materia.html?m=' + esc(m.slug) + '&from=simulador" title="Ver ficha y temario de ' + esc(m.nombre) + '" aria-label="Ver ficha de ' + esc(m.nombre) + '">' + ICO.info + "</a>" +
            '<button type="button" class="sim-mat-btn ' + ev.estado + '" data-toggle-cursada="' + esc(m.clave) + '" aria-pressed="' + checked + '">' +
              '<div class="sim-mat-top">' +
                '<span class="sim-chk" aria-hidden="true">' + (checked ? "✓" : "") + "</span>" +
                '<span class="sim-code-txt">' + esc(m.clave) + "</span>" +
                '<span class="sim-cr">' + m.creditos + " cr.</span>" +
              "</div>" +
              '<strong class="sim-mat-name">' + esc(m.nombre) + "</strong>" +
              '<span class="sim-mat-status ' + ev.estado + '">' + esc(statusTxt) + "</span>" +
            "</button>" +
          "</div>"
        );
      }).join("");

      return (
        '<section class="card sim-sem-card">' +
          '<div class="sim-sem-head">' +
            "<div><h3>" + esc(semLabel(s.n)) + "</h3><small>" + marcadasSem + "/" + ms.length + " cursadas · " + crSem + " cr.</small></div>" +
            '<button type="button" class="btn btn-sm" data-toggle-sem="' + esc(String(s.n)) + '">' +
              (todasMarcadas ? "Desmarcar" : "Marcar todo") +
            "</button>" +
          "</div>" +
          '<div class="sim-mat-grid">' + cards + "</div>" +
        "</section>"
      );
    }).join("");

    return (
      '<section class="card sim-avance-bar">' +
        '<div class="sim-av-head">' +
          '<div><h2>Paso 1 · Marca las materias que ya aprobaste</h2>' +
          '<p class="ed-sub">' +
            (okPaso2
              ? "Listo: tienes " + dispOferta + " materias disponibles con oferta para armar tus horarios."
              : "Selecciona al menos una materia cursada (o marca 1° ingreso) para desbloquear el armador de horarios.") +
          "</p></div>" +
          '<div class="sim-av-cta">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="continuar-armar"' + (!okPaso2 ? " disabled" : "") + ">" +
              "Continuar a armar horarios" + ICO.chevR +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="sim-av-controls">' +
          '<div class="sim-quick-row">' +
            '<span class="sim-qlabel">Atajo:</span>' +
            '<button type="button" class="chip' + (state.esPrimerIngreso && avance.count === 0 ? " on" : "") + '" data-act="primer-ingreso">1° ingreso</button>' +
            '<button type="button" class="chip" data-preset-sem="1">1°</button>' +
            '<button type="button" class="chip" data-preset-sem="2">Hasta 2°</button>' +
            '<button type="button" class="chip" data-preset-sem="3">Hasta 3°</button>' +
            '<button type="button" class="chip" data-preset-sem="4">Hasta 4°</button>' +
            '<button type="button" class="chip" data-preset-sem="5">Hasta 5°</button>' +
            (avance.count > 0 || state.esPrimerIngreso ? '<button type="button" class="chip" data-preset-sem="0">Limpiar</button>' : "") +
          "</div>" +
          '<div class="sim-rules-inline">' +
            renderTopeSelect("sim-max-cr-1") +
            '<label class="sim-check-inline">' +
              '<input type="checkbox" id="sim-flex"' + (state.ignorarSeriacion ? " checked" : "") + ">" +
              "<span>Ignorar seriación</span>" +
            "</label>" +
            '<label class="sim-mini-link sim-file-btn" title="Importar respaldo guardado">' + ICO.upload + ' Importar JSON<input type="file" id="sim-import-json" accept="application/json,.json" hidden></label>' +
          "</div>" +
        "</div>" +
      "</section>" +
      '<div class="sim-sem-list">' + semsHtml + "</div>" +
      '<div class="sim-step-footer">' +
        '<span class="sim-step-hint">' +
          (okPaso2
            ? "Tu avance (" + avance.creditos + " cr.) se guarda automáticamente y alimenta Inicio, Mi semestre y el mapa de seriación."
            : 'Marca tus materias cursadas arriba o elige "1° ingreso" para continuar.') +
        "</span>" +
        '<button type="button" class="btn btn-primary" data-act="continuar-armar"' + (!okPaso2 ? " disabled" : "") + ">Continuar a armar horarios" + ICO.chevR + "</button>" +
      "</div>"
    );
  };

  var renderCalendarGrid = function (met) {
    if (!met.items.length) {
      return (
        '<div class="sim-cal-empty">' +
          "<h3>Horario vacío</h3>" +
          "<p>Elige una materia en el panel izquierdo o usa el <strong>Auto-armador</strong> para generar combinaciones válidas al instante.</p>" +
        "</div>"
      );
    }

    var hasSat = met.items.some(function (it) { return it.grupo.s.some(function (s) { return s[0] === 5; }); });
    var numDays = hasSat ? 6 : 5;
    var minHour = 23, maxHour = 7;
    met.items.forEach(function (it) {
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
      met.items.forEach(function (it) {
        var pal = PALETTE[it.colorIdx];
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
            '<button type="button" class="sim-block' + (esVirt ? " virt" : "") + '" style="' + style + '" data-focus-mat="' + esc(it.clave) + '" title="' + esc(it.materia.nombre + " · " + it.grupo.p + " · " + fmtMin(s[1]) + "–" + fmtMin(s[2])) + '">' +
              '<span class="sim-b-head"><strong>' + esc(it.clave) + "</strong><em>" + esc(it.grupo.g) + (s[3] ? " · " + esc(s[3]) : "") + "</em></span>" +
              '<span class="sim-b-name">' + esc(it.materia.nombre) + "</span>" +
              (heightPx >= 46 ? '<span class="sim-b-prof">' + esc(shortProf(it.grupo.p)) + "</span>" : "") +
            "</button>";
        });
      });

      var gridLines = "";
      for (var gl = 0; gl < totalHours; gl++) {
        gridLines += '<div class="sim-cal-cell" style="height:' + rowPx + 'px"></div>';
      }

      dayCols +=
        '<div class="sim-cal-col">' +
          '<div class="sim-cal-dayhead">' + DAYS_SHORT[d] + "</div>" +
          '<div class="sim-cal-track" style="height:' + (totalHours * rowPx) + 'px">' + gridLines + blocks + "</div>" +
        "</div>";
    }

    return (
      '<div class="sim-cal-wrap">' +
        '<div class="sim-cal-grid" style="--days:' + numDays + '">' +
          '<div class="sim-cal-times"><div class="sim-cal-dayhead">Hora</div>' + timeLabels + "</div>" +
          dayCols +
        "</div>" +
      "</div>"
    );
  };

  var renderAutoPanel = function () {
    if (!ui.autoOpen) return "";
    var resHtml = "";
    if (ui.autoResults) {
      if (!ui.autoResults.length) {
        resHtml = '<p class="muted">No se encontraron combinaciones válidas con este criterio y tope de créditos. Prueba desactivar "Respetar elegidas" o ampliar el tope.</p>';
      } else {
        resHtml = '<div class="sim-auto-results">' + ui.autoResults.map(function (sol, idx) {
          var m = sol.met;
          return (
            '<div class="sim-auto-card">' +
              '<div class="sim-auto-card-head"><strong>Opción ' + (idx + 1) + '</strong><span class="tag ok">' + m.materias + " mat. · " + m.creditos + " cr.</span></div>" +
              '<div class="sim-auto-metrics">' +
                "<span>★ " + (m.ratingProm ? m.ratingProm.toFixed(2) : "—") + "</span>" +
                "<span>Huecos: " + m.huecosHoras + " h</span>" +
                "<span>" + esc(m.rango) + "</span>" +
              "</div>" +
              '<div class="sim-auto-chips">' + m.items.map(function (it) {
                return '<span class="sim-mini-chip" title="' + esc(it.materia.nombre + " · " + it.grupo.p) + '">' + esc(it.clave) + " · " + esc(it.grupo.g) + "</span>";
              }).join("") + "</div>" +
              '<div class="sim-auto-save">' +
                state.planes.map(function (pl, pIdx) {
                  return '<button type="button" class="btn btn-sm' + (pIdx === state.planActivo ? " btn-primary" : "") + '" data-apply-auto="' + idx + "|" + pIdx + '">Usar en ' + esc(pl.nombre) + "</button>";
                }).join("") +
              "</div>" +
            "</div>"
          );
        }).join("") + "</div>";
      }
    }

    return (
      '<div class="sim-auto-panel">' +
        '<div class="sim-auto-head">' +
          '<h3>' + ICO.spark + " Auto-armador de horarios</h3>" +
          '<button type="button" class="ico-btn-ghost" data-act="toggle-auto" aria-label="Cerrar auto-armador">' + ICO.close + "</button>" +
        "</div>" +
        '<div class="sim-auto-controls">' +
          '<label class="sim-sel-field"><span>Priorizar:</span>' +
            '<select id="sim-auto-goal">' +
              '<option value="huecos"' + (ui.autoGoal === "huecos" ? " selected" : "") + '>Menos huecos</option>' +
              '<option value="rating"' + (ui.autoGoal === "rating" ? " selected" : "") + '>Mejor promedio docente</option>' +
              '<option value="matutino"' + (ui.autoGoal === "matutino" ? " selected" : "") + '>Franja matutina</option>' +
              '<option value="vespertino"' + (ui.autoGoal === "vespertino" ? " selected" : "") + '>Franja vespertina</option>' +
            "</select>" +
          "</label>" +
          '<label class="sim-sel-field"><span>Materias:</span>' +
            '<select id="sim-auto-target">' +
              [4, 5, 6, 7].map(function (n) {
                return '<option value="' + n + '"' + (ui.autoTarget === n ? " selected" : "") + ">" + n + " materias</option>";
              }).join("") +
            "</select>" +
          "</label>" +
          '<label class="sim-check-inline">' +
            '<input type="checkbox" id="sim-auto-keep"' + (ui.autoKeepCurrent ? " checked" : "") + ">" +
            "<span>Respetar elegidas</span>" +
          "</label>" +
          '<button type="button" class="btn btn-primary btn-sm" data-act="run-auto">' + ICO.spark + " Generar combinaciones</button>" +
        "</div>" +
        resHtml +
      "</div>"
    );
  };

  var renderTabArmar = function (avance, evalMap, metricasTodos, okPaso3) {
    var plan = state.planes[state.planActivo];
    var met = metricasTodos[state.planActivo];
    var qTokens = norm(ui.q).split(/\s+/).filter(Boolean);

    var disponibles = [], sinOferta = [], bloqueadas = [];

    D.materias.forEach(function (m) {
      var ev = evalMap[m.clave];
      if (ev.estado === "cursada") return;
      if (ev.estado === "bloqueada") { bloqueadas.push({ m: m, ev: ev }); return; }
      if (ev.estado === "sin_oferta") { sinOferta.push({ m: m, ev: ev }); return; }
      if (ui.sem !== "all" && String(m.semestre) !== ui.sem) return;

      var gruposFilt = ev.grupos.filter(function (g) {
        if (ui.turno !== "all" && turnoGrupo(g) !== ui.turno) return false;
        if (ui.ocultarEmpalmes && plan.seleccion[m.clave] !== g.g && detectarEmpalmeConPlan(plan, m.clave, g)) return false;
        if (qTokens.length) {
          var hay = norm(m.nombre + " " + m.clave + " " + g.p + " " + g.g);
          if (!qTokens.every(function (w) { return hay.indexOf(w) !== -1; })) return false;
        }
        return true;
      });

      if (!gruposFilt.length && (qTokens.length || ui.turno !== "all" || ui.ocultarEmpalmes)) return;

      gruposFilt = gruposFilt.slice().sort(function (a, b) {
        if (ui.orden === "rating") {
          var ra = typeof a.pr === "number" ? a.pr : -1;
          var rb = typeof b.pr === "number" ? b.pr : -1;
          if (rb !== ra) return rb - ra;
          return (b.pe || 0) - (a.pe || 0);
        }
        if (ui.orden === "temprano") return (a.s[0][1] - b.s[0][1]) || a.g.localeCompare(b.g);
        if (ui.orden === "tarde") return (b.s[0][1] - a.s[0][1]) || a.g.localeCompare(b.g);
        return a.g.localeCompare(b.g);
      });

      disponibles.push({ m: m, ev: ev, grupos: gruposFilt });
    });

    // Si venimos con ?prof= y ninguna materia está abierta, abrir automáticamente la primera coincidencia
    if (initProf && !ui.abierta && disponibles.length) {
      ui.abierta = disponibles[0].m.clave;
      initProf = "";
    }

    var catHtml = disponibles.length ? disponibles.map(function (entry) {
      var m = entry.m;
      var selGid = plan.seleccion[m.clave];
      var selG = selGid ? buscarGrupo(m.clave, selGid) : null;
      var open = ui.abierta === m.clave;

      var gruposHtml = "";
      if (open) {
        gruposHtml = '<div class="sim-glist">' + entry.grupos.map(function (g) {
          var esSel = selGid === g.g;
          var empalme = esSel ? null : detectarEmpalmeConPlan(plan, m.clave, g);
          var crResult = met.creditos + (selG ? 0 : m.creditos);
          var pasaCr = !esSel && state.maxCreditos > 0 && crResult > state.maxCreditos;
          var profHtml = g.dk
            ? '<a class="sim-gprof-lnk" href="evaluacion.html?q=' + encodeURIComponent(g.p) + '&from=simulador" title="Ver evaluación docente">' + esc(g.p) + "</a>"
            : '<span class="sim-gprof">' + esc(g.p) + "</span>";

          return (
            '<div class="sim-grow' + (esSel ? " selected" : "") + (empalme ? " conflict" : "") + '">' +
              '<div class="sim-ginfo">' +
                '<div class="sim-ghead">' + profHtml + ratingTag(g) + "</div>" +
                '<div class="sim-gsched"><span class="sim-gcode-inline">' + esc(g.g) + "</span> · " + esc(resumenHorarioGrupo(g)) + "</div>" +
                (empalme ? '<div class="sim-gwarn">Empalme con ' + esc(empalme.conNombre) + " (" + DAYS_SHORT[empalme.dia] + " " + fmtMin(empalme.ini) + ")</div>" : "") +
                (!empalme && pasaCr ? '<div class="sim-gwarn soft">Supera tope de ' + state.maxCreditos + " cr.</div>" : "") +
              "</div>" +
              '<button type="button" class="btn btn-sm' + (esSel ? " btn-danger-soft" : " btn-primary") + '"' +
                (empalme ? " disabled" : "") +
                ' data-pick-grupo="' + esc(m.clave) + "|" + esc(g.g) + '">' +
                (esSel ? "Quitar" : "Elegir") +
              "</button>" +
            "</div>"
          );
        }).join("") + "</div>";
      }

      return (
        '<div class="sim-mcard' + (selG ? " picked" : "") + (open ? " open" : "") + '">' +
          '<div class="sim-mhead-wrap">' +
            '<button type="button" class="sim-mhead" data-open-mat="' + esc(m.clave) + '" aria-expanded="' + open + '">' +
              '<div class="sim-mhead-l">' +
                '<div class="sim-mhead-row">' +
                  "<strong>" + esc(m.nombre) + "</strong>" +
                  '<span class="sim-meta-inline">' + esc(m.clave) + " · " + m.creditos + " cr.</span>" +
                "</div>" +
                (selG
                  ? '<small class="sim-picked-sub">✓ ' + esc(selG.g) + " · " + esc(shortProf(selG.p)) + " · " + esc(resumenHorarioGrupo(selG)) + "</small>"
                  : '<small class="sim-avail-sub">' + entry.grupos.length + " " + (entry.grupos.length === 1 ? "grupo" : "grupos") +
                      (entry.ev.grupos.length <= 2 ? ' · <span class="sim-scarcity-txt">pocos grupos</span>' : "") + "</small>") +
              "</div>" +
              '<span class="sim-chev" aria-hidden="true">' + ICO.chevD + "</span>" +
            "</button>" +
            '<a class="sim-mhead-info" href="materia.html?m=' + esc(m.slug) + '&from=simulador" title="Ver ficha y temario de ' + esc(m.nombre) + '" aria-label="Ficha de ' + esc(m.nombre) + '">' + ICO.info + "</a>" +
          "</div>" +
          gruposHtml +
        "</div>"
      );
    }).join("") : '<div class="sim-empty-list"><p>Sin materias con estos filtros.</p></div>';

    var selTableHtml = met.items.length
      ? '<div class="sim-sel-table-wrap"><table class="sim-table"><thead><tr>' +
          "<th>Materia</th><th>Grupo</th><th>Docente</th><th>Eval.</th><th>Horario</th><th></th>" +
        "</tr></thead><tbody>" +
        met.items.map(function (it) {
          return "<tr>" +
            "<td><strong>" + esc(it.materia.nombre) + '</strong><small class="sim-td-sub">' + esc(it.clave) + " · " + it.materia.creditos + " cr.</small></td>" +
            '<td><span class="sim-gcode nowrap">' + esc(it.grupo.g) + "</span></td>" +
            "<td>" + esc(it.grupo.p) + "</td>" +
            "<td>" + ratingTag(it.grupo) + "</td>" +
            '<td class="sim-td-sched">' + esc(resumenHorarioGrupo(it.grupo)) + "</td>" +
            '<td><button type="button" class="sim-rm-btn" data-remove-mat="' + esc(it.clave) + '" title="Quitar" aria-label="Quitar ' + esc(it.materia.nombre) + '">' + ICO.close + "</button></td>" +
          "</tr>";
        }).join("") +
        "</tbody></table></div>"
      : "";

    var extrasCardHtml = (sinOferta.length || bloqueadas.length)
      ? '<section class="card sim-extras-card">' +
          (sinOferta.length
            ? '<details class="sim-extra-det">' +
                "<summary><span>Desbloqueadas sin grupos en " + esc(O.periodo) + " (" + sinOferta.length + ")</span>" + ICO.chevD + "</summary>" +
                '<p class="sim-extra-note">Cumples requisitos para llevarlas, pero aún no aparecen en el PDF de ' + esc(O.periodo) + ". Se habilitarán en ciclos posteriores del Plan 2024.</p>" +
                '<ul class="sim-extra-list">' + sinOferta.map(function (x) {
                  return "<li><strong>" + esc(x.m.clave) + "</strong> · " + esc(x.m.nombre) + " <span>(" + esc(semLabel(x.m.semestre)) + ")</span></li>";
                }).join("") + "</ul>" +
              "</details>"
            : "") +
          (bloqueadas.length
            ? '<details class="sim-extra-det">' +
                "<summary><span>Bloqueadas por seriación o créditos (" + bloqueadas.length + ")</span>" + ICO.chevD + "</summary>" +
                '<ul class="sim-extra-list">' + bloqueadas.map(function (x) {
                  return "<li><strong>" + esc(x.m.clave) + "</strong> · " + esc(x.m.nombre) + " <span>— " + esc(x.ev.razones.join("; ")) + "</span></li>";
                }).join("") + "</ul>" +
              "</details>"
            : "") +
        "</section>"
      : "";

    var overCr = state.maxCreditos > 0 && met.creditos > state.maxCreditos;
    var planesConMaterias = metricasTodos.filter(function (m) { return m.materias > 0; }).length;

    return (
      renderBankSlots(metricasTodos) +
      '<div class="sim-workspace">' +
        '<section class="card sim-catalog">' +
          '<div class="sim-cat-head">' +
            "<h3>Materias disponibles (" + disponibles.length + ")</h3>" +
            '<button type="button" class="sim-mini-link" data-tab="avance">Editar cursadas</button>' +
          "</div>" +
          '<div class="sim-filters">' +
            '<input type="search" id="sim-q" class="sim-input" placeholder="Buscar materia, clave o maestro…" value="' + esc(ui.q) + '" aria-label="Buscar materia o docente">' +
            '<div class="sim-filter-row">' +
              '<select id="sim-sem" aria-label="Semestre">' +
                '<option value="all">Semestre</option>' +
                semestresConOferta.map(function (n) {
                  return '<option value="' + esc(String(n)) + '"' + (ui.sem === String(n) ? " selected" : "") + ">" + esc(semLabel(n)) + "</option>";
                }).join("") +
              "</select>" +
              '<select id="sim-turno" aria-label="Turno">' +
                '<option value="all"' + (ui.turno === "all" ? " selected" : "") + '>Turno</option>' +
                '<option value="manana"' + (ui.turno === "manana" ? " selected" : "") + '>Mañana</option>' +
                '<option value="tarde"' + (ui.turno === "tarde" ? " selected" : "") + '>Tarde</option>' +
                '<option value="noche"' + (ui.turno === "noche" ? " selected" : "") + '>Noche</option>' +
              "</select>" +
              '<select id="sim-orden" aria-label="Ordenar">' +
                '<option value="rating"' + (ui.orden === "rating" ? " selected" : "") + '>Mejor ★</option>' +
                '<option value="temprano"' + (ui.orden === "temprano" ? " selected" : "") + '>Temprano</option>' +
                '<option value="tarde"' + (ui.orden === "tarde" ? " selected" : "") + '>Tarde</option>' +
              "</select>" +
            "</div>" +
            '<label class="sim-check-inline">' +
              '<input type="checkbox" id="sim-no-conflict"' + (ui.ocultarEmpalmes ? " checked" : "") + ">" +
              "<span>Ocultar grupos con empalme</span>" +
            "</label>" +
          "</div>" +
          '<div class="sim-cat-list">' + catHtml + "</div>" +
        "</section>" +
        '<section class="sim-board">' +
          '<div class="card sim-board-card">' +
            '<div class="sim-board-head">' +
              "<div><h2>" + esc(plan.nombre) + '</h2><p class="ed-sub">' + esc(O.periodo) + " · " + esc(O.modalidad) + "</p></div>" +
              '<div class="sim-board-actions">' +
                renderTopeSelect("sim-max-cr-2") +
                '<button type="button" class="btn btn-sm" data-act="toggle-auto">' + ICO.spark + " Auto-armar</button>" +
                '<button type="button" class="btn btn-sm" data-export-png="' + state.planActivo + '"' + (!met.items.length ? " disabled" : "") + '>PNG</button>' +
                '<button type="button" class="btn btn-sm" data-export-ics="' + state.planActivo + '"' + (!met.items.length ? " disabled" : "") + '>.ics</button>' +
                '<button type="button" class="btn btn-primary btn-sm" data-tab="prioridad"' + (!okPaso3 ? " disabled" : "") + ">Prioridad SEGA" + ICO.chevR + "</button>" +
              "</div>" +
            "</div>" +
            renderAutoPanel() +
            '<div class="sim-kpis">' +
              '<div class="sim-kpi"><small>Materias</small><strong>' + met.materias + "</strong></div>" +
              '<div class="sim-kpi' + (overCr ? " warn" : "") + '"><small>Créditos</small><strong>' + met.creditos + (state.maxCreditos > 0 ? "/" + state.maxCreditos : "") + "</strong></div>" +
              '<div class="sim-kpi"><small>Docentes</small><strong>' + (met.ratingProm ? "★ " + met.ratingProm.toFixed(2) : "—") + "</strong></div>" +
              '<div class="sim-kpi"><small>Huecos/sem</small><strong>' + met.huecosHoras + " h</strong></div>" +
            "</div>" +
            (overCr ? '<div class="sim-inline-warn">Superaste tu tope de ' + state.maxCreditos + " créditos. Quita una materia o ajusta el tope aquí arriba.</div>" : "") +
            renderCalendarGrid(met) +
            selTableHtml +
          "</div>" +
        "</section>" +
      "</div>" +
      extrasCardHtml +
      '<div class="sim-step-footer">' +
        '<button type="button" class="btn btn-sm" data-tab="avance">' + ICO.chevL + "Volver a cursadas</button>" +
        '<span class="sim-step-hint">' +
          (okPaso3
            ? planesConMaterias + (planesConMaterias === 1 ? " plan armado" : " planes armados") + " en caché. Al continuar verás la recomendación global para SEGA."
            : "Agrega al menos una materia para desbloquear la recomendación de prioridad SEGA.") +
        "</span>" +
        '<button type="button" class="btn btn-primary" data-tab="prioridad"' + (!okPaso3 ? " disabled" : "") + ">Continuar a Prioridad SEGA" + ICO.chevR + "</button>" +
      "</div>"
    );
  };

  var renderTabPrioridad = function (metricasTodos, globalData) {
    var lista = globalData.lista;
    var nPlanes = globalData.totalPlanesActivos;

    var segaListHtml = lista.map(function (p, idx) {
      var g = p.principal.grupo;
      var doneKey = "global|" + p.clave;
      var done = !!state.segaHechas[doneKey];

      var planesTags = p.apariciones.map(function (a) {
        return '<span class="sim-plan-tag">' + esc(a.planNombre) + ": " + esc(a.grupo.g) + "</span>";
      }).join("");

      var respaldoHtml = "";
      if (p.respaldosPlanes.length) {
        var firstAlt = p.respaldosPlanes[0].grupo;
        respaldoHtml =
          '<div class="sim-backup-row">' +
            '<div class="sim-backup"><strong>Respaldo:</strong> ' +
              p.respaldosPlanes.map(function (r) {
                return "<span><b>" + esc(r.grupo.g) + "</b> · " + esc(shortProf(r.grupo.p)) +
                  (typeof r.grupo.pr === "number" ? " (★ " + r.grupo.pr.toFixed(2) + ")" : "") +
                  " <em>(" + esc(r.planNombre) + ")</em></span>";
              }).join(" · ") +
            "</div>" +
            '<button type="button" class="btn btn-sm" data-copy="' + esc(firstAlt.g) + '">' + ICO.copy + "Copiar " + esc(firstAlt.g) + "</button>" +
          "</div>";
      } else if (p.respaldoAuto) {
        respaldoHtml =
          '<div class="sim-backup-row">' +
            '<div class="sim-backup"><strong>Plan B sugerido sin empalme:</strong> Grupo <b>' + esc(p.respaldoAuto.g) + "</b> · " + esc(shortProf(p.respaldoAuto.p)) +
              (typeof p.respaldoAuto.pr === "number" ? " (★ " + p.respaldoAuto.pr.toFixed(2) + ")" : "") +
              " · " + esc(resumenHorarioGrupo(p.respaldoAuto)) +
            "</div>" +
            '<button type="button" class="btn btn-sm" data-copy="' + esc(p.respaldoAuto.g) + '">' + ICO.copy + "Copiar " + esc(p.respaldoAuto.g) + "</button>" +
          "</div>";
      } else {
        respaldoHtml = '<div class="sim-backup-row"><div class="sim-backup"><strong>0 alternativas sin empalme:</strong> asegúrala en los primeros segundos de SEGA.</div></div>';
      }

      return (
        '<article class="sim-prio-card ' + p.nivel + (done ? " done" : "") + '">' +
          '<div class="sim-prio-rank">' +
            '<span class="sim-rank-num">' + (idx + 1) + "°</span>" +
            '<span class="sim-rank-score">' + p.score + " pts</span>" +
            '<span class="sim-rank-lbl ' + p.nivel + '">' + esc(p.nivelLabel) + "</span>" +
          "</div>" +
          '<div class="sim-prio-main">' +
            '<div class="sim-prio-head">' +
              "<h3>" + esc(p.materia.nombre) + "</h3>" +
              '<span class="sim-gcode nowrap">' + esc(p.clave) + " · " + esc(g.g) + "</span>" +
              ratingTag(g) +
            "</div>" +
            '<p class="sim-prio-prof"><strong>' + esc(g.p) + "</strong> · " + esc(resumenHorarioGrupo(g)) + "</p>" +
            '<div class="sim-plan-tags">' + planesTags + "</div>" +
            '<div class="sim-why-box">' +
              "<small>Por qué ir por esta materia en este orden</small>" +
              '<ul class="sim-why-list">' +
                p.explicaciones.map(function (txt) { return "<li>" + esc(txt) + "</li>"; }).join("") +
              "</ul>" +
            "</div>" +
            respaldoHtml +
          "</div>" +
          '<div class="sim-prio-side">' +
            '<button type="button" class="btn btn-primary btn-sm" data-copy="' + esc(g.g) + '">' + ICO.copy + "Copiar " + esc(g.g) + "</button>" +
            '<label class="sim-check-sega">' +
              '<input type="checkbox" data-sega-done="' + esc(doneKey) + '"' + (done ? " checked" : "") + ">" +
              "<span>Inscrita</span>" +
            "</label>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    var compHtml =
      '<div class="sim-comp-grid">' +
        state.planes.map(function (pl, idx) {
          var m = metricasTodos[idx];
          return (
            '<div class="sim-comp-card' + (m.materias ? "" : " empty") + '">' +
              '<div class="sim-comp-head"><strong>' + esc(pl.nombre) + "</strong>" +
                '<button type="button" class="sim-mini-link" data-edit-plan="' + idx + '">' + (m.materias ? "Editar" : "Armar") + "</button>" +
              "</div>" +
              '<dl class="sim-comp-dl">' +
                "<div><dt>Materias</dt><dd>" + m.materias + "</dd></div>" +
                "<div><dt>Créditos</dt><dd>" + m.creditos + "</dd></div>" +
                "<div><dt>Docentes</dt><dd>" + (m.ratingProm ? "★ " + m.ratingProm.toFixed(2) : "—") + "</dd></div>" +
                "<div><dt>Horario</dt><dd>" + m.rango + "</dd></div>" +
              "</dl>" +
              (m.items.length ? '<div class="sim-comp-codes">' + m.items.map(function (it) {
                return '<span class="sim-mini-chip">' + esc(it.clave) + " · " + esc(it.grupo.g) + "</span>";
              }).join("") + "</div>" : '<p class="sim-comp-empty">Sin materias asignadas</p>') +
            "</div>"
          );
        }).join("") +
      "</div>";

    var printSheets = state.planes.map(function (pl, idx) {
      var m = metricasTodos[idx];
      if (!m.items.length) return "";
      return '<section class="sim-print-sheet" aria-hidden="true">' +
        "<h2>" + esc(pl.nombre) + " · " + esc(O.periodo) + " (" + esc(O.modalidad) + ")</h2>" +
        "<p>" + m.materias + " materias · " + m.creditos + " créditos" + (m.ratingProm ? " · ★ " + m.ratingProm.toFixed(2) : "") + "</p>" +
        renderCalendarGrid(m) +
      "</section>";
    }).join("");

    return (
      '<section class="card sim-prio-sec">' +
        '<div class="sim-prio-header">' +
          '<div class="sim-prio-top">' +
            "<h2>Recomendación global para el día de inscripción en SEGA</h2>" +
            '<p class="ed-sub">Estrategia consolidada de ' + (nPlanes === 1 ? "tu plan guardado" : "tus " + nPlanes + " planes guardados") +
            " (" + lista.length + " materias), priorizando materias sin alternativa libre de empalmes, escasez de grupos, demanda docente y seriación.</p>" +
          "</div>" +
          '<div class="sim-global-actions">' +
            '<button type="button" class="chip' + (state.segaCompacto ? " on" : "") + '" data-act="toggle-compact" aria-pressed="' + (!!state.segaCompacto) + '">Vista compacta SEGA</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="print">Imprimir / PDF</button>' +
            '<button type="button" class="btn btn-sm" data-act="export-json">' + ICO.download + "Respaldo .json</button>" +
            '<label class="btn btn-sm sim-file-btn">' + ICO.upload + 'Importar .json<input type="file" id="sim-import-json" accept="application/json,.json" hidden></label>' +
          "</div>" +
        "</div>" +
        '<div class="sim-prio-list' + (state.segaCompacto ? " compact" : "") + '">' + segaListHtml + "</div>" +
      "</section>" +
      '<section class="card sim-comp-sec">' +
        '<div class="sim-comp-top">' +
          "<h2>Resumen de tu banco de 3 horarios</h2>" +
          '<p class="ed-sub">También puedes consultar tu horario semanal y clases de hoy directamente en <a class="lnk" href="mi-semestre.html">Mi semestre' + ICO.chevR + "</a>.</p>" +
        "</div>" +
        compHtml +
      "</section>" +
      '<div class="sim-step-footer">' +
        '<button type="button" class="btn btn-sm" data-tab="armar">' + ICO.chevL + "Volver a editar horarios</button>" +
        '<span class="sim-step-hint">Tu banco completo y checklist SEGA permanecen sincronizados con todo LexMind.</span>' +
      "</div>" +
      printSheets
    );
  };

  /* ---------- Render maestro ---------- */
  var lastEvalMap = {};
  var render = function () {
    var avance = calcAvance();
    var evalMap = {};
    var elegiblesCount = 0;
    D.materias.forEach(function (m) {
      var ev = evaluarMateria(m, avance);
      evalMap[m.clave] = ev;
      if (ev.estado === "disponible") elegiblesCount++;
    });
    lastEvalMap = evalMap;

    var metricasTodos = state.planes.map(calcMetricasPlan);
    var okPaso2 = puedeIrPaso2(avance);
    var okPaso3 = puedeIrPaso3(avance, metricasTodos);

    if (state.tab === "prioridad" && !okPaso3) state.tab = okPaso2 ? "armar" : "avance";
    if (state.tab === "armar" && !okPaso2) state.tab = "avance";

    var globalData = calcularPrioridadGlobal();
    var bodyHtml = "";
    if (state.tab === "avance") bodyHtml = renderTabAvance(avance, evalMap, okPaso2);
    else if (state.tab === "armar") bodyHtml = renderTabArmar(avance, evalMap, metricasTodos, okPaso3);
    else bodyHtml = renderTabPrioridad(metricasTodos, globalData);

    var activeId = document.activeElement && document.activeElement.id;
    var selPos = activeId === "sim-q" ? document.activeElement.selectionStart : null;

    rootEl.innerHTML =
      '<div class="sim-app">' +
        renderBannerCiclo() +
        renderHeaderBar(avance, elegiblesCount, okPaso2, okPaso3, globalData.lista.length) +
        bodyHtml +
      "</div>";

    if (activeId === "sim-q") {
      var qEl = document.getElementById("sim-q");
      if (qEl) {
        qEl.focus();
        if (selPos !== null && qEl.setSelectionRange) qEl.setSelectionRange(selPos, selPos);
      }
    }
  };

  /* ---------- Eventos ---------- */
  rootEl.addEventListener("click", function (e) {
    var renameBtn = e.target.closest("[data-rename-plan]");
    if (renameBtn) {
      e.stopPropagation();
      var rIdx = parseInt(renameBtn.dataset.renamePlan, 10);
      var nuevo = window.prompt("Nombre para este horario:", state.planes[rIdx].nombre);
      if (nuevo && nuevo.trim()) {
        state.planes[rIdx].nombre = nuevo.trim().slice(0, 24);
        guardarEstado();
        render();
      }
      return;
    }

    var btn = e.target.closest("button, [data-tab], [data-pick-plan]");
    if (!btn || btn.disabled) return;

    if (btn.dataset.act === "toggle-auto") {
      ui.autoOpen = !ui.autoOpen;
      if (ui.autoOpen && !ui.autoResults) ui.autoResults = ejecutarAutoArmador(lastEvalMap);
      render();
      return;
    }

    if (btn.dataset.act === "run-auto") {
      ui.autoResults = ejecutarAutoArmador(lastEvalMap);
      render();
      mostrarToast(ui.autoResults.length ? ui.autoResults.length + " combinaciones válidas generadas." : "Sin combinaciones con esos filtros.");
      return;
    }

    if (btn.dataset.applyAuto) {
      var ap = btn.dataset.applyAuto.split("|");
      var solIdx = parseInt(ap[0], 10), pIdx = parseInt(ap[1], 10);
      var sol = ui.autoResults && ui.autoResults[solIdx];
      if (sol && state.planes[pIdx]) {
        state.planes[pIdx].seleccion = Object.assign({}, sol.seleccion);
        state.planActivo = pIdx;
        state.planesPeriodoId = O.periodoId;
        state.planesPeriodoLabel = O.periodo;
        ui.autoOpen = false;
        guardarEstado();
        render();
        mostrarToast("Horario guardado en " + state.planes[pIdx].nombre + ".");
      }
      return;
    }

    if (btn.dataset.act === "toggle-compact") {
      state.segaCompacto = !state.segaCompacto;
      guardarEstado();
      render();
      return;
    }

    if (btn.dataset.act === "primer-ingreso") {
      state.cursadas = {};
      state.esPrimerIngreso = !state.esPrimerIngreso;
      state.paso1Confirmado = state.esPrimerIngreso;
      guardarEstado();
      render();
      if (state.esPrimerIngreso) mostrarToast("Modo 1° ingreso activado. Ya puedes continuar a armar horarios.");
      return;
    }

    if (btn.dataset.act === "continuar-armar") {
      var av = calcAvance();
      if (!puedeIrPaso2(av)) {
        mostrarToast("Marca primero tus materias cursadas o selecciona 1° ingreso.");
        return;
      }
      state.paso1Confirmado = true;
      state.tab = "armar";
      guardarEstado();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (btn.dataset.editPlan !== undefined) {
      state.planActivo = parseInt(btn.dataset.editPlan, 10);
      state.tab = "armar";
      guardarEstado();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (btn.dataset.tab) {
      var targetTab = btn.dataset.tab;
      var avCheck = calcAvance();
      var metCheck = state.planes.map(calcMetricasPlan);
      if (targetTab === "armar" && !puedeIrPaso2(avCheck)) {
        mostrarToast("Primero selecciona tus materias cursadas.");
        return;
      }
      if (targetTab === "prioridad" && !puedeIrPaso3(avCheck, metCheck)) {
        mostrarToast("Primero agrega al menos una materia a tu horario.");
        return;
      }
      state.tab = targetTab;
      if (targetTab !== "avance") state.paso1Confirmado = true;
      guardarEstado();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (btn.dataset.toggleCursada) {
      var cl = btn.dataset.toggleCursada;
      state.esPrimerIngreso = false;
      if (state.cursadas[cl]) {
        delete state.cursadas[cl];
      } else {
        state.cursadas[cl] = true;
        state.planes.forEach(function (pl) { delete pl.seleccion[cl]; });
      }
      guardarEstado();
      render();
      return;
    }

    if (btn.dataset.toggleSem) {
      var sVal = btn.dataset.toggleSem;
      state.esPrimerIngreso = false;
      var ms = D.materias.filter(function (m) { return String(m.semestre) === sVal; });
      var todas = ms.every(function (m) { return !!state.cursadas[m.clave]; });
      ms.forEach(function (m) {
        if (todas) delete state.cursadas[m.clave];
        else {
          state.cursadas[m.clave] = true;
          state.planes.forEach(function (pl) { delete pl.seleccion[m.clave]; });
        }
      });
      guardarEstado();
      render();
      return;
    }

    if (btn.dataset.presetSem !== undefined) {
      var lim = parseInt(btn.dataset.presetSem, 10);
      state.cursadas = {};
      state.esPrimerIngreso = false;
      if (lim > 0) {
        D.materias.forEach(function (m) {
          if (typeof m.semestre === "number" && m.semestre <= lim) {
            state.cursadas[m.clave] = true;
            state.planes.forEach(function (pl) { delete pl.seleccion[m.clave]; });
          }
        });
      } else {
        state.paso1Confirmado = false;
      }
      guardarEstado();
      render();
      mostrarToast(lim > 0 ? "Marcadas hasta " + lim + "° semestre." : "Materias reiniciadas.");
      return;
    }

    if (btn.dataset.pickPlan !== undefined) {
      var nextIdx = parseInt(btn.dataset.pickPlan, 10);
      if (nextIdx !== state.planActivo) {
        state.planActivo = nextIdx;
        guardarEstado();
        render();
      }
      return;
    }

    if (btn.dataset.cloneFrom !== undefined) {
      var from = parseInt(btn.dataset.cloneFrom, 10);
      var to = parseInt(btn.dataset.cloneTo, 10);
      state.planes[to].seleccion = JSON.parse(JSON.stringify(state.planes[from].seleccion));
      state.planActivo = to;
      guardarEstado();
      render();
      mostrarToast("Copiado a " + state.planes[to].nombre + ".");
      return;
    }

    if (btn.dataset.clearPlan !== undefined) {
      var cIdx = parseInt(btn.dataset.clearPlan, 10);
      if (!Object.keys(state.planes[cIdx].seleccion).length) return;
      state.planes[cIdx].seleccion = {};
      guardarEstado();
      render();
      mostrarToast(state.planes[cIdx].nombre + " vaciado.");
      return;
    }

    if (btn.dataset.openMat) {
      ui.abierta = ui.abierta === btn.dataset.openMat ? null : btn.dataset.openMat;
      render();
      return;
    }

    if (btn.dataset.focusMat) {
      ui.abierta = btn.dataset.focusMat;
      render();
      return;
    }

    if (btn.dataset.pickGrupo) {
      var parts = btn.dataset.pickGrupo.split("|");
      var mClave = parts[0], gId = parts[1];
      var pl = state.planes[state.planActivo];
      if (pl.seleccion[mClave] === gId) {
        delete pl.seleccion[mClave];
        mostrarToast("Quitado de " + pl.nombre + ".");
      } else {
        var grp = buscarGrupo(mClave, gId);
        if (!grp) return;
        var emp = detectarEmpalmeConPlan(pl, mClave, grp);
        if (emp) { mostrarToast("Empalme con " + emp.conNombre + "."); return; }
        pl.seleccion[mClave] = gId;
        state.planesPeriodoId = O.periodoId;
        state.planesPeriodoLabel = O.periodo;
        mostrarToast("Agregado " + mClave + " (" + gId + ").");
      }
      guardarEstado();
      render();
      return;
    }

    if (btn.dataset.removeMat) {
      delete state.planes[state.planActivo].seleccion[btn.dataset.removeMat];
      guardarEstado();
      render();
      return;
    }

    if (btn.dataset.exportPng !== undefined) { exportarPNG(parseInt(btn.dataset.exportPng, 10)); return; }
    if (btn.dataset.exportIcs !== undefined) { exportarICS(parseInt(btn.dataset.exportIcs, 10)); return; }

    if (btn.dataset.copy) {
      var txt = btn.dataset.copy;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { mostrarToast("Copiado: " + txt); });
      } else {
        mostrarToast("Clave: " + txt);
      }
      return;
    }

    if (btn.dataset.act === "print") { window.print(); return; }
    if (btn.dataset.act === "export-json") { exportarJSON(); return; }

    if (btn.dataset.act === "reset-ciclo") {
      state.planes = crearPlanesVacios();
      state.planesPeriodoId = O.periodoId;
      state.planesPeriodoLabel = O.periodo;
      state.avisoCambioCiclo = null;
      state.segaHechas = {};
      guardarEstado();
      render();
      mostrarToast("Planes reiniciados para " + O.periodo + ".");
      return;
    }

    if (btn.dataset.act === "mantener-ciclo") {
      state.planes.forEach(function (pl) {
        Object.keys(pl.seleccion).forEach(function (cl) {
          if (!buscarGrupo(cl, pl.seleccion[cl])) delete pl.seleccion[cl];
        });
      });
      state.planesPeriodoId = O.periodoId;
      state.planesPeriodoLabel = O.periodo;
      state.avisoCambioCiclo = null;
      guardarEstado();
      render();
      mostrarToast("Grupos compatibles conservados.");
      return;
    }
  });

  rootEl.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("sim-slot")) {
      e.preventDefault();
      var idx = parseInt(e.target.dataset.pickPlan, 10);
      if (!isNaN(idx) && idx !== state.planActivo) {
        state.planActivo = idx;
        guardarEstado();
        render();
      }
    }
  });

  rootEl.addEventListener("input", function (e) {
    if (e.target && e.target.id === "sim-q") {
      ui.q = e.target.value;
      render();
    }
  });

  rootEl.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.hasAttribute("data-max-cr-sel")) { state.maxCreditos = parseInt(t.value, 10) || 0; guardarEstado(); render(); }
    else if (t.id === "sim-flex") { state.ignorarSeriacion = !!t.checked; guardarEstado(); render(); }
    else if (t.id === "sim-sem") { ui.sem = t.value; render(); }
    else if (t.id === "sim-turno") { ui.turno = t.value; render(); }
    else if (t.id === "sim-orden") { ui.orden = t.value; render(); }
    else if (t.id === "sim-no-conflict") { ui.ocultarEmpalmes = !!t.checked; render(); }
    else if (t.id === "sim-auto-goal") { ui.autoGoal = t.value; ui.autoResults = ejecutarAutoArmador(lastEvalMap); render(); }
    else if (t.id === "sim-auto-target") { ui.autoTarget = parseInt(t.value, 10) || 6; ui.autoResults = ejecutarAutoArmador(lastEvalMap); render(); }
    else if (t.id === "sim-auto-keep") { ui.autoKeepCurrent = !!t.checked; ui.autoResults = ejecutarAutoArmador(lastEvalMap); render(); }
    else if (t.id === "sim-import-json") { importarJSON(t.files && t.files[0]); t.value = ""; }
    else if (t.dataset && t.dataset.segaDone) {
      if (t.checked) state.segaHechas[t.dataset.segaDone] = true;
      else delete state.segaHechas[t.dataset.segaDone];
      guardarEstado();
      render();
    }
  });

  var obs = new MutationObserver(function () { render(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  render();
})();
