/* LexMind · Simula tu horario (js/simulador.js)
   - Vive directamente de los datos guardados en Mi Semestre (carrera, aprobadas y materias en curso).
   - Si no hay datos en Mi Semestre, solicita configurarlos primero ahí.
   - Funciona con las 6 carreras Plan 2024 de la FCA UACH, 3 planes independientes (Plan A/B/C),
     Auto-armador, Prioridad SEGA, impresión limpia con portada LexMind sin cortes,
     Exportar a calendario (.ics) y Compartir por WhatsApp. */
(function () {
  if (document.body.dataset.page !== "simulador") return;

  var rootEl = document.getElementById("sim-root");
  var D = window.LEX;
  var O = window.LEX_OFERTA;
  var S = window.LEX_STORE;
  var ICO = window.LEX_ICO || {
    chevR: "", chevL: "", chevD: "", ext: "", info: "i", copy: "", download: "", spark: "", edit: "", close: "×", share: "", print: ""
  };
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

  var state = S.load();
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
    autoGoal: "huecos",
    autoTarget: 6,
    autoKeepCurrent: true,
    autoResults: null
  };

  var getCareerCtx = function () {
    var career = D.getCareerById(state.careerId);
    var sems = career.semestresData || D.semestres || [];
    var mats = D.getCareerMaterias(career.id);
    var matByClave = {};
    mats.forEach(function (m) { matByClave[m.clave] = m; });
    var reglas = (O.reglasPorCarrera && O.reglasPorCarrera[career.id]) || (career.id === "fca-cp-2024" ? O.reglas : {});
    var totalPlanCreditos = career.creditos || mats.reduce(function (a, m) { return a + (m.creditos || 0); }, 0);
    var semestresConOferta = sems.filter(function (s) {
      return (s.materias || []).some(function (row) { return !!(O.grupos[row[0]] && O.grupos[row[0]].length); });
    }).map(function (s) { return s.n; });

    var hijosDirectos = {};
    mats.forEach(function (m) { hijosDirectos[m.clave] = []; });
    Object.keys(reglas).forEach(function (cl) {
      ((reglas[cl] && reglas[cl].req) || []).forEach(function (r) {
        if (hijosDirectos[r]) hijosDirectos[r].push(cl);
      });
    });

    var contarDesc = function (clave) {
      var vis = {}, stack = (hijosDirectos[clave] || []).slice();
      while (stack.length) {
        var cur = stack.pop();
        if (vis[cur]) continue;
        vis[cur] = true;
        (hijosDirectos[cur] || []).forEach(function (nx) { if (!vis[nx]) stack.push(nx); });
      }
      return Object.keys(vis);
    };
    var descendientesPorClave = {};
    mats.forEach(function (m) { descendientesPorClave[m.clave] = contarDesc(m.clave); });

    return {
      career: career,
      sems: sems,
      mats: mats,
      matByClave: matByClave,
      reglas: reglas,
      totalPlanCreditos: totalPlanCreditos,
      semestresConOferta: semestresConOferta,
      descendientesPorClave: descendientesPorClave
    };
  };

  /* Mapa efectivo de materias ya acreditadas (desde Mi Semestre + opcionalmente materias en curso) */
  var getEfectivasCursadas = function () {
    var map = Object.assign({}, state.cursadas || {});
    if (state.simContarEnCurso && state.miSemestre) {
      Object.keys(state.miSemestre).forEach(function (cl) { map[cl] = true; });
    }
    return map;
  };

  var guardarEstado = function () {
    state = S.save(state);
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

  var obtenerItemsPlan = function (plan, ctx) {
    var items = [];
    Object.keys(plan.seleccion).forEach(function (clave) {
      var gid = plan.seleccion[clave];
      var m = ctx.matByClave[clave];
      var g = buscarGrupo(clave, gid);
      if (m && g) items.push({ clave: clave, materia: m, grupo: g, colorIdx: 0 });
    });
    items.sort(function (a, b) { return a.clave.localeCompare(b.clave); });
    items.forEach(function (it, idx) { it.colorIdx = idx % PALETTE.length; });
    return items;
  };

  var detectarEmpalmeConPlan = function (plan, clave, grupo, ctx) {
    var items = obtenerItemsPlan(plan, ctx);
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

  var calcMetricasPlan = function (plan, ctx) {
    var items = obtenerItemsPlan(plan, ctx);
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

  var resumenHorarioGrupo = function (g) {
    var buckets = [];
    g.s.forEach(function (s) {
      var key = s[1] + "-" + s[2] + "-" + (s[3] || "");
      var found = null;
      for (var i = 0; i < buckets.length; i++) if (buckets[i].key === key) { found = buckets[i]; break; }
      if (!found) { found = { key: key, dias: [], ini: s[1], fin: s[2], salon: s[3] || "" }; buckets.push(found); }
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

  var calcAvance = function (ctx, efectivas) {
    var creditos = 0, count = 0;
    ctx.mats.forEach(function (m) {
      if (efectivas[m.clave]) {
        creditos += (m.creditos || 0);
        count++;
      }
    });
    var pct = ctx.totalPlanCreditos ? creditos / ctx.totalPlanCreditos : 0;
    return { creditos: creditos, count: count, pct: pct, pct100: Math.round(pct * 100) };
  };

  var evaluarMateria = function (m, avance, efectivas, ctx) {
    if (efectivas[m.clave]) {
      return { estado: "cursada", razones: [], grupos: O.grupos[m.clave] || [] };
    }
    var regla = ctx.reglas[m.clave] || { req: [] };
    var razones = [];
    if (!state.ignorarSeriacion) {
      (regla.req || []).forEach(function (reqClave) {
        if (!efectivas[reqClave]) {
          var rm = ctx.matByClave[reqClave];
          razones.push("Falta " + (rm ? rm.nombre : reqClave));
        }
      });
      if (regla.minPct && avance.pct < regla.minPct) {
        var reqCr = Math.ceil(ctx.totalPlanCreditos * regla.minPct);
        razones.push("Requiere " + Math.round(regla.minPct * 100) + "% cr. (" + reqCr + ")");
      }
    }
    var grupos = O.grupos[m.clave] || [];
    if (razones.length) return { estado: "bloqueada", razones: razones, grupos: grupos, nota: regla.nota || "" };
    return { estado: grupos.length ? "disponible" : "sin_oferta", razones: [], grupos: grupos, nota: regla.nota || "" };
  };

  /* ---------- Auto-armador ---------- */
  var ejecutarAutoArmador = function (evalMap, ctx) {
    var plan = state.planes[state.planActivo];
    var goal = ui.autoGoal;
    var targetN = Math.max(2, Math.min(8, parseInt(ui.autoTarget, 10) || 6));
    var maxCr = state.maxCreditos > 0 ? state.maxCreditos : 99;

    var baseSel = ui.autoKeepCurrent ? Object.assign({}, plan.seleccion) : {};
    var baseClaves = Object.keys(baseSel).filter(function (cl) { return !!(ctx.matByClave[cl] && buscarGrupo(cl, baseSel[cl])); });
    var baseCr = baseClaves.reduce(function (a, cl) { return a + ((ctx.matByClave[cl] && ctx.matByClave[cl].creditos) || 0); }, 0);

    var candidatas = ctx.mats.filter(function (m) {
      if (baseSel[m.clave]) return false;
      var ev = evalMap[m.clave];
      return ev && ev.estado === "disponible" && ev.grupos.length > 0;
    });
    candidatas.sort(function (a, b) {
      var sa = typeof a.semestre === "number" ? a.semestre : 99;
      var sb = typeof b.semestre === "number" ? b.semestre : 99;
      if (sa !== sb) return sa - sb;
      return (ctx.descendientesPorClave[b.clave] || []).length - (ctx.descendientesPorClave[a.clave] || []).length;
    });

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
        return rb - ra || ia - ib;
      });
      return { m: m, grupos: grps.slice(0, 6) };
    });

    var solutions = [], seenKeys = {}, nodes = 0, MAX_NODES = 18000;
    var evalSolution = function (selObj) {
      var tmpPlan = { id: -1, nombre: "Auto", seleccion: selObj };
      var met = calcMetricasPlan(tmpPlan, ctx);
      var sc = met.materias * 1000;
      var rating = met.ratingProm || 3.8;
      if (goal === "huecos") sc += -met.huecosMin * 4 + rating * 45;
      else if (goal === "rating") sc += rating * 220 - met.huecosMin * 1.2;
      else if (goal === "matutino") {
        var penM = 0;
        met.items.forEach(function (it) {
          var ini = it.grupo.s[0] ? it.grupo.s[0][1] : 720;
          penM += ini >= 13 * 60 ? 180 : (ini - 7 * 60) * 0.25;
        });
        sc += -penM - met.huecosMin * 2 + rating * 40;
      } else if (goal === "vespertino") {
        var penV = 0;
        met.items.forEach(function (it) {
          var ini = it.grupo.s[0] ? it.grupo.s[0][1] : 720;
          penV += ini < 13 * 60 ? 180 : Math.abs(ini - 16 * 60) * 0.15;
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
      for (var i = 0; i < curSess.length; i++) if (sesionesChocan(sCand, curSess[i])) return true;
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
        if (pickedCount > baseClaves.length || (pickedCount === baseClaves.length && pickedCount > 0)) recordSolution();
        return;
      }
      var entry = pool[idx], m = entry.m;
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
      if (pool.length - idx - 1 >= targetN - pickedCount || solutions.length < 3) bt(idx + 1, pickedCount, crSum);
    };

    bt(0, baseClaves.length, baseCr);
    solutions.sort(function (a, b) { return b.score - a.score; });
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

  /* ---------- Motor de prioridad GLOBAL SEGA ---------- */
  var calcularPrioridadGlobal = function (ctx) {
    var planesConDatos = state.planes.filter(function (pl) { return obtenerItemsPlan(pl, ctx).length > 0; });
    var totalPlanesActivos = planesConDatos.length;
    var mapa = {};

    state.planes.forEach(function (pl, pIdx) {
      obtenerItemsPlan(pl, ctx).forEach(function (it) {
        if (!mapa[it.clave]) mapa[it.clave] = { clave: it.clave, materia: it.materia, apariciones: [] };
        mapa[it.clave].apariciones.push({ planIdx: pIdx, planNombre: pl.nombre, grupo: it.grupo });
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
        return !detectarEmpalmeConPlan(planBase, clave, cand, ctx);
      });
      alternativasSinEmpalme.sort(function (a, b) { return (b.pr || 0) - (a.pr || 0); });
      if (!respaldosPlanes.length && alternativasSinEmpalme.length) respaldoAuto = alternativasSinEmpalme[0];
      var sinAlternativa = !respaldosPlanes.length && alternativasSinEmpalme.length === 0;

      var score = 0;
      var explicaciones = [];

      if (sinAlternativa) {
        score += 24;
        explicaciones.push("0 alternativas sin empalme en tu horario: si pierdes este grupo tendrías que rearmar otras materias.");
      } else if (respaldosPlanes.length === 0 && alternativasSinEmpalme.length === 1) {
        score += 10;
        explicaciones.push("Solo existe 1 alternativa libre de empalmes en la oferta actual.");
      }

      if (nGrupos <= 1) {
        score += 28;
        explicaciones.push("Es grupo único en la oferta de " + O.periodo + "; si se llena ya no hay otra opción.");
      } else if (nGrupos === 2) {
        score += 23;
        explicaciones.push("Solo existen 2 grupos disponibles en toda la facultad.");
      } else if (nGrupos <= 4) {
        score += 14;
        explicaciones.push("Tiene poca oferta (" + nGrupos + " grupos en total), conviene asegurarla temprano.");
      } else if (nGrupos <= 8) score += 7;
      else score += 2;

      var mejorRatingMat = todosGrupos.reduce(function (mx, x) { return typeof x.pr === "number" && x.pr > mx ? x.pr : mx; }, 0);
      if (typeof g.pr === "number") {
        var esTop = mejorRatingMat > 0 && g.pr >= mejorRatingMat - 0.05 && nGrupos > 1;
        if (g.pr >= 4.70 && (g.pt || 0) >= 80) {
          score += 20;
          explicaciones.push("Grupo con alta demanda histórica (promedio oficial " + g.pr.toFixed(2) + ", " + g.pt + " encuestas).");
        } else if (esTop) {
          score += 15;
          explicaciones.push("Grupo de mayor promedio oficial en esta materia (" + g.pr.toFixed(2) + "), suele llenarse rápido.");
        } else if (g.pr >= 4.55) score += 12;
        else if (g.pr >= 4.25) score += 7;
        else score += 3;
      } else score += 3;

      var desc = ctx.descendientesPorClave[clave] || [];
      if (desc.length >= 4) {
        score += 14;
        var ejemplo = ctx.matByClave[desc[0]] ? ctx.matByClave[desc[0]].nombre : desc[0];
        explicaciones.push("Cuello de botella: desbloquea " + desc.length + " materias futuras (iniciando con " + ejemplo + ").");
      } else if (desc.length >= 2) {
        score += 10;
        explicaciones.push("Seriación importante: abre paso a " + desc.length + " materias posteriores.");
      } else if (desc.length === 1) {
        score += 5;
        var dm = ctx.matByClave[desc[0]];
        explicaciones.push("Es prerrequisito directo de " + (dm ? dm.nombre : desc[0]) + ".");
      }

      var ini = g.s[0] ? g.s[0][1] : 0;
      if (ini >= 8 * 60 && ini <= 12 * 60) {
        score += 8;
        explicaciones.push("Su horario (" + fmtMin(ini) + ") cae en la franja matutina de mayor demanda.");
      } else if (ini === 7 * 60 || (ini >= 13 * 60 && ini < 17 * 60)) score += 5;
      else score += 2;

      var gruposDistintos = {};
      apar.forEach(function (a) { gruposDistintos[a.grupo.g] = true; });
      if (totalPlanesActivos >= 2 && apar.length === totalPlanesActivos) {
        score += Object.keys(gruposDistintos).length === 1 ? 6 : 3;
        if (Object.keys(gruposDistintos).length === 1) {
          explicaciones.push("Base fija de tu estrategia: repetiste el mismo grupo (" + g.g + ") en todos tus planes.");
        }
      } else if (apar.length >= 2) score += 4;

      if (!explicaciones.length) explicaciones.push("Tiene oferta amplia y alternativas disponibles; puedes inscribirla al final.");

      var finalScore = Math.min(100, score);
      var nivel = finalScore >= 62 ? "critica" : (finalScore >= 42 ? "alta" : "normal");
      var nivelLabel = finalScore >= 62 ? "Corretear primero" : (finalScore >= 42 ? "Prioridad alta" : "Prioridad normal");

      return {
        clave: clave, materia: m, principal: principal, apariciones: apar,
        score: finalScore, nivel: nivel, nivelLabel: nivelLabel, nGrupos: nGrupos,
        sinAlternativa: sinAlternativa, explicaciones: explicaciones,
        respaldosPlanes: respaldosPlanes, respaldoAuto: respaldoAuto
      };
    });

    lista.sort(function (a, b) {
      return b.score - a.score || (b.sinAlternativa ? 1 : 0) - (a.sinAlternativa ? 1 : 0) || a.nGrupos - b.nGrupos;
    });
    return { lista: lista, totalPlanesActivos: totalPlanesActivos };
  };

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

  /* ---------- Exportar a calendario (.ics) y Compartir por WhatsApp ---------- */
  var exportarICS = function (planIdx, ctx) {
    var plan = state.planes[planIdx];
    var met = calcMetricasPlan(plan, ctx);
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
        lines.push("DESCRIPTION:Docente: " + it.grupo.p + "\\nPeriodo: " + O.periodo);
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
    a.download = "LexMind-" + (ctx.career.siglas || "FCA") + "-" + plan.nombre.replace(/\s+/g, "-") + ".ics";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    mostrarToast("Horario exportado a calendario (.ics).");
  };

  var compartirPlanWhatsApp = function (planIdx, ctx) {
    var plan = state.planes[planIdx];
    var met = calcMetricasPlan(plan, ctx);
    if (!met.items.length) { mostrarToast("Agrega al menos una materia para compartir."); return; }
    var lines = [
      "*Simulador de horario · LexMind (FCA UACH)*",
      ctx.career.nombre + " · " + plan.nombre + " (" + met.materias + " mat. · " + met.creditos + " cr.)",
      ""
    ];
    met.items.forEach(function (it) {
      lines.push("• *" + it.materia.nombre + "* (" + it.clave + " · " + it.grupo.g + ")");
      lines.push("  " + it.grupo.p + " · " + resumenHorarioGrupo(it.grupo));
    });
    S.shareWhatsApp(lines.join("\n"));
  };

  var compartirSegaWhatsApp = function (globalData, ctx) {
    if (!globalData.lista.length) return;
    var lines = [
      "*Orden de prioridad SEGA · LexMind (FCA UACH)*",
      ctx.career.nombre + " · " + O.periodo,
      ""
    ];
    globalData.lista.forEach(function (p, i) {
      var g = p.principal.grupo;
      lines.push((i + 1) + ". *" + p.clave + " · " + g.g + "* — " + p.materia.nombre + " (" + shortProf(g.p) + ")");
    });
    S.shareWhatsApp(lines.join("\n"));
  };

  /* ---------- UI helpers ---------- */
  var ratingTag = function (g) {
    if (typeof g.pr !== "number") {
      return '<span class="sim-rate mute">' + (/asignar/i.test(g.p) ? "Por asignar" : "Sin eval.") + "</span>";
    }
    return '<span class="sim-rate neutral" title="Promedio oficial 2025 (' + (g.pe || 0) + ' encuestas)"><span>' + g.pr.toFixed(2) + "</span></span>";
  };

  var renderTopeSelect = function (idAttr) {
    return '<label class="sim-sel-field sim-tope-inline"><span>Tope:</span>' +
      '<select id="' + idAttr + '" data-max-cr-sel>' +
        '<option value="36"' + (state.maxCreditos === 36 ? " selected" : "") + '>36 cr.</option>' +
        '<option value="42"' + (state.maxCreditos === 42 ? " selected" : "") + '>42 cr.</option>' +
        '<option value="48"' + (state.maxCreditos === 48 ? " selected" : "") + '>48 cr.</option>' +
        '<option value="0"' + (state.maxCreditos === 0 ? " selected" : "") + '>Sin límite</option>' +
      "</select></label>";
  };

  var renderCalendarGrid = function (met, forPrint) {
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
    var rowPx = forPrint ? 34 : 54;
    var esOscuro = !forPrint && document.documentElement.dataset.theme === "dark";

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
          var heightPx = Math.max(forPrint ? 22 : 30, ((s[2] - s[1]) / 60) * rowPx - 4);
          var esVirt = /STV|TV/i.test(s[3] || "");
          var style = "top:" + topPx + "px;height:" + heightPx + "px;" +
            "--cb-bg:" + (esOscuro ? pal.dbg : pal.bg) + ";" +
            "--cb-bd:" + (esOscuro ? pal.dbd : pal.bd) + ";" +
            "--cb-tx:" + (esOscuro ? pal.dtx : pal.tx) + ";";
          var tag = forPrint ? "div" : "button";
          var extra = forPrint ? "" : ' type="button" data-focus-mat="' + esc(it.clave) + '"';
          blocks +=
            "<" + tag + ' class="sim-block' + (esVirt ? " virt" : "") + '" style="' + style + '"' + extra + ' title="' + esc(it.materia.nombre + " · " + it.grupo.p) + '">' +
              '<span class="sim-b-head"><strong>' + esc(it.clave) + "</strong><em>" + esc(it.grupo.g) + (s[3] ? " · " + esc(s[3]) : "") + "</em></span>" +
              '<span class="sim-b-name">' + esc(it.materia.nombre) + "</span>" +
              (heightPx >= (forPrint ? 30 : 46) ? '<span class="sim-b-prof">' + esc(shortProf(it.grupo.p)) + "</span>" : "") +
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

  var renderPrintSheets = function (ctx, metricasTodos, globalData) {
    var activos = state.planes.map(function (pl, idx) { return { pl: pl, m: metricasTodos[idx] }; }).filter(function (x) { return x.m.items.length > 0; });
    if (!activos.length) return "";

    var cover = S.buildPrintCover({
      badge: "SIMULADOR · ESTRATEGIA SEGA",
      kicker: ctx.career.nombre + " · Plan 2024 · FCA UACH",
      title: "Simulación de Horarios · " + O.periodo,
      subtitle: "Planes armados sin empalmes y orden recomendado de inscripción en SEGA generado con LexMind.",
      kpis: [
        { label: "Carrera", value: ctx.career.siglas || ctx.career.corto },
        { label: "Planes incluidos", value: String(activos.length) },
        { label: "Materias únicas", value: String(globalData.lista.length) },
        { label: "Ciclo base", value: O.periodoId }
      ],
      highlightsTitle: "Planes incluidos en este documento",
      highlights: activos.map(function (x) {
        return x.pl.nombre + ": " + x.m.materias + " materias · " + x.m.creditos + " créditos (" + x.m.rango + ")";
      })
    });

    var segaSheet = globalData.lista.length
      ? '<section class="lx-print-sheet" aria-hidden="true">' +
          '<div class="lx-ps-head"><h2>Orden de prioridad para inscripción en SEGA</h2><span>' + esc(ctx.career.siglas || ctx.career.corto) + " · " + globalData.lista.length + " materias</span></div>" +
          '<table class="lx-print-table"><thead><tr><th>#</th><th>Clave / Grupo</th><th>Materia y docente</th><th>Planes</th><th>Nota clave</th></tr></thead><tbody>' +
            globalData.lista.map(function (p, i) {
              var g = p.principal.grupo;
              return "<tr><td><strong>" + (i + 1) + "°</strong><br><small>" + p.score + " pts</small></td>" +
                "<td><strong>" + esc(p.clave) + "</strong><br>" + esc(g.g) + "</td>" +
                "<td><strong>" + esc(p.materia.nombre) + "</strong><br><small>" + esc(g.p) + " · " + esc(resumenHorarioGrupo(g)) + "</small></td>" +
                "<td>" + p.apariciones.map(function (a) { return esc(a.planNombre + ": " + a.grupo.g); }).join("<br>") + "</td>" +
                "<td><small>" + esc(p.explicaciones[0] || "") + "</small></td></tr>";
            }).join("") +
          "</tbody></table>" +
        "</section>"
      : "";

    var planSheets = activos.map(function (x) {
      return '<section class="lx-print-sheet" aria-hidden="true">' +
        '<div class="lx-ps-head"><h2>' + esc(x.pl.nombre) + " · " + esc(ctx.career.siglas || ctx.career.corto) + "</h2><span>" + x.m.materias + " materias · " + x.m.creditos + " créditos · " + esc(O.periodo) + "</span></div>" +
        renderCalendarGrid(x.m, true) +
        '<table class="lx-print-table compact-t"><thead><tr><th>Clave</th><th>Grupo</th><th>Materia</th><th>Docente</th><th>Horario</th></tr></thead><tbody>' +
          x.m.items.map(function (it) {
            return "<tr><td><strong>" + esc(it.clave) + "</strong></td><td>" + esc(it.grupo.g) + "</td><td>" + esc(it.materia.nombre) + "</td><td>" + esc(shortProf(it.grupo.p)) + "</td><td>" + esc(resumenHorarioGrupo(it.grupo)) + "</td></tr>";
          }).join("") +
        "</tbody></table>" +
      "</section>";
    }).join("");

    return cover + segaSheet + planSheets;
  };

  /* ---------- Render maestro ---------- */
  var lastCtx = null;
  var lastEvalMap = {};
  var lastGlobalData = null;

  var render = function () {
    state = S.load();
    var ctx = getCareerCtx();
    lastCtx = ctx;

    /* GATE: Si el alumno NO ha metido nada en Mi Semestre, debe hacerlo primero ahí */
    if (!S.hasMiSemestreData(state)) {
      rootEl.innerHTML =
        '<div class="sim-app">' +
          '<section class="card cr-empty sim-gate">' +
            '<span class="tag">Conectado a Mi Semestre</span>' +
            "<h2>Primero configura tus datos en Mi Semestre</h2>" +
            "<p>Para mantener todo ordenado y sin repetir pasos, el Simulador toma tu <strong>carrera</strong> y las <strong>materias que ya aprobaste</strong> directamente desde <strong>Mi Semestre</strong>. Registra ahí tu avance (o marca 1° ingreso) y regresa para armar tus horarios.</p>" +
            '<div class="row">' +
              '<a class="btn btn-primary btn-sm" href="mi-semestre.html?tab=avance">Registrar mis materias en Mi Semestre' + ICO.chevR + "</a>" +
              '<a class="btn btn-sm" href="mi-semestre.html?tab=inscribir">Cargar mi horario actual' + ICO.chevR + "</a>" +
            "</div>" +
          "</section>" +
        "</div>";
      return;
    }

    var efectivas = getEfectivasCursadas();
    var avance = calcAvance(ctx, efectivas);
    var nEnCurso = Object.keys(state.miSemestre || {}).length;
    var evalMap = {};
    var elegiblesCount = 0;
    ctx.mats.forEach(function (m) {
      var ev = evaluarMateria(m, avance, efectivas, ctx);
      evalMap[m.clave] = ev;
      if (ev.estado === "disponible") elegiblesCount++;
    });
    lastEvalMap = evalMap;

    var metricasTodos = state.planes.map(function (pl) { return calcMetricasPlan(pl, ctx); });
    var okPaso2 = metricasTodos.some(function (m) { return m.materias > 0; });
    if (state.tab === "prioridad" && !okPaso2) state.tab = "armar";

    var globalData = calcularPrioridadGlobal(ctx);
    lastGlobalData = globalData;

    /* Banner superior sincronizado con Mi Semestre */
    var syncBar =
      '<div class="sim-cycle' + (O.esReferencia ? " is-ref" : "") + '">' +
        '<div class="sim-cycle-l">' +
          '<span class="sim-dot ' + (O.esReferencia ? "ref" : "live") + '" aria-hidden="true"></span>' +
          "<p><strong>" + esc(ctx.career.corto || ctx.career.nombre) + "</strong> · Oferta base: <strong>" + esc(O.periodo) + "</strong> · Avance leído de Mi Semestre: <strong>" + avance.creditos + "/" + ctx.totalPlanCreditos + " cr. (" + avance.pct100 + "%)</strong>.</p>" +
        "</div>" +
        '<div class="sim-cycle-r">' +
          '<a class="sim-text-link" href="mi-semestre.html?tab=avance">Editar en Mi Semestre' + ICO.chevR + "</a>" +
          '<a class="sim-text-link" href="' + esc(O.fuentePdf) + '" target="_blank" rel="noopener noreferrer">PDF oferta' + ICO.ext + "</a>" +
        "</div>" +
      "</div>";

    var headerBar =
      '<section class="sim-top-bar card">' +
        '<div class="sim-steps" role="tablist" aria-label="Pasos del simulador">' +
          '<button type="button" role="tab" class="sim-tab' + (state.tab === "armar" ? " on" : "") + '" aria-selected="' + (state.tab === "armar") + '" data-tab="armar">' +
            '<span class="sim-step-n">1</span><span>Armar horarios</span><small>' + elegiblesCount + "</small>" +
          "</button>" +
          '<button type="button" role="tab" class="sim-tab' + (state.tab === "prioridad" ? " on" : "") + (!okPaso2 ? " locked" : "") + '" aria-selected="' + (state.tab === "prioridad") + '"' + (!okPaso2 ? ' disabled title="Primero arma al menos un horario"' : "") + ' data-tab="prioridad">' +
            '<span class="sim-step-n">2</span><span>Prioridad SEGA</span>' +
            (okPaso2 ? "<small>" + globalData.lista.length + "</small>" : '<small class="sim-lock">Bloqueado</small>') +
          "</button>" +
        "</div>" +
        '<div class="sim-rules-inline">' +
          (nEnCurso > 0
            ? '<label class="sim-check-inline" title="Considera las materias que estás llevando ahorita en Mi Semestre como aprobadas para simular tu próxima inscripción">' +
                '<input type="checkbox" id="sim-count-cur"' + (state.simContarEnCurso ? " checked" : "") + ">" +
                "<span>Contar mis " + nEnCurso + " en curso</span>" +
              "</label>"
            : "") +
          '<label class="sim-check-inline">' +
            '<input type="checkbox" id="sim-flex"' + (state.ignorarSeriacion ? " checked" : "") + ">" +
            "<span>Ignorar seriación</span>" +
          "</label>" +
        "</div>" +
      "</section>";

    var bodyHtml = "";
    if (state.tab === "armar") {
      var plan = state.planes[state.planActivo];
      var met = metricasTodos[state.planActivo];
      var otros = [0, 1, 2].filter(function (i) { return i !== state.planActivo; });
      var qTokens = norm(ui.q).split(/\s+/).filter(Boolean);
      var disponibles = [], sinOferta = [], bloqueadas = [];

      ctx.mats.forEach(function (m) {
        var ev = evalMap[m.clave];
        if (ev.estado === "cursada") return;
        if (ev.estado === "bloqueada") { bloqueadas.push({ m: m, ev: ev }); return; }
        if (ev.estado === "sin_oferta") { sinOferta.push({ m: m, ev: ev }); return; }
        if (ui.sem !== "all" && String(m.semestre) !== ui.sem) return;

        var gruposFilt = ev.grupos.filter(function (g) {
          if (ui.turno !== "all" && turnoGrupo(g) !== ui.turno) return false;
          if (ui.ocultarEmpalmes && plan.seleccion[m.clave] !== g.g && detectarEmpalmeConPlan(plan, m.clave, g, ctx)) return false;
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

      if (initProf && !ui.abierta && disponibles.length) {
        ui.abierta = disponibles[0].m.clave;
        initProf = "";
      }

      var bankHtml =
        '<section class="sim-bank-wrap card" aria-label="Banco de 3 horarios de simulación">' +
          '<div class="sim-bank">' +
            state.planes.map(function (pl, idx) {
              var m = metricasTodos[idx];
              var isOn = idx === state.planActivo;
              return (
                '<div class="sim-slot' + (isOn ? " active" : "") + '" data-pick-plan="' + idx + '" role="button" tabindex="0">' +
                  '<div class="sim-slot-top">' +
                    '<span class="sim-slot-dot" aria-hidden="true"></span>' +
                    "<strong>" + esc(pl.nombre) + "</strong>" +
                    '<button type="button" class="sim-icon-mini" data-rename-plan="' + idx + '" title="Renombrar" aria-label="Renombrar ' + esc(pl.nombre) + '">' + ICO.edit + "</button>" +
                  "</div>" +
                  '<div class="sim-slot-meta">' +
                    (m.materias ? "<span>" + m.materias + " mat. · " + m.creditos + " cr.</span>" : '<span class="mute">Sin materias aún</span>') +
                  "</div>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
          '<div class="sim-bank-foot">' +
            '<span class="sim-cache-note">Simulando en <strong>' + esc(plan.nombre) + "</strong> (independiente de Mi Semestre)</span>" +
            (met.materias
              ? '<div class="sim-bank-tools">' +
                  '<button type="button" class="sim-mini-link" data-apply-to-ms="' + state.planActivo + '">Pasar a Mi Semestre</button>' +
                  '<button type="button" class="sim-mini-link" data-clone-from="' + state.planActivo + '" data-clone-to="' + otros[0] + '">Copiar a ' + esc(state.planes[otros[0]].nombre) + "</button>" +
                  '<button type="button" class="sim-mini-link" data-clone-from="' + state.planActivo + '" data-clone-to="' + otros[1] + '">Copiar a ' + esc(state.planes[otros[1]].nombre) + "</button>" +
                  '<button type="button" class="sim-mini-link danger" data-clear-plan="' + state.planActivo + '">Vaciar</button>' +
                "</div>"
              : "") +
          "</div>" +
        "</section>";

      var catHtml = disponibles.length ? disponibles.map(function (entry) {
        var m = entry.m;
        var selGid = plan.seleccion[m.clave];
        var selG = selGid ? buscarGrupo(m.clave, selGid) : null;
        var open = ui.abierta === m.clave;
        var gruposHtml = "";
        if (open) {
          gruposHtml = '<div class="sim-glist">' + entry.grupos.map(function (g) {
            var esSel = selGid === g.g;
            var empalme = esSel ? null : detectarEmpalmeConPlan(plan, m.clave, g, ctx);
            var crResult = met.creditos + (selG ? 0 : m.creditos);
            var pasaCr = !esSel && state.maxCreditos > 0 && crResult > state.maxCreditos;
            var profHtml = g.dk
              ? '<a class="sim-gprof-lnk" href="evaluacion.html?q=' + encodeURIComponent(g.p) + '&from=simulador">' + esc(g.p) + "</a>"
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
                  (empalme ? " disabled" : "") + ' data-pick-grupo="' + esc(m.clave) + "|" + esc(g.g) + '">' + (esSel ? "Quitar" : "Elegir") + "</button>" +
              "</div>"
            );
          }).join("") + "</div>";
        }
        return (
          '<div class="sim-mcard' + (selG ? " picked" : "") + (open ? " open" : "") + '">' +
            '<div class="sim-mhead-wrap">' +
              '<button type="button" class="sim-mhead" data-open-mat="' + esc(m.clave) + '" aria-expanded="' + open + '">' +
                '<div class="sim-mhead-l">' +
                  '<div class="sim-mhead-row"><strong>' + esc(m.nombre) + '</strong><span class="sim-meta-inline">' + esc(m.clave) + " · " + m.creditos + " cr.</span></div>" +
                  (selG
                    ? '<small class="sim-picked-sub">✓ ' + esc(selG.g) + " · " + esc(shortProf(selG.p)) + " · " + esc(resumenHorarioGrupo(selG)) + "</small>"
                    : '<small class="sim-avail-sub">' + entry.grupos.length + (entry.grupos.length === 1 ? " grupo" : " grupos") + (entry.ev.grupos.length <= 2 ? ' · <span class="sim-scarcity-txt">pocos grupos</span>' : "") + "</small>") +
                "</div>" +
                '<span class="sim-chev" aria-hidden="true">' + ICO.chevD + "</span>" +
              "</button>" +
              '<a class="sim-mhead-info" href="materia.html?m=' + esc(m.slug) + '&from=simulador" title="Ficha de ' + esc(m.nombre) + '">' + ICO.info + "</a>" +
            "</div>" +
            gruposHtml +
          "</div>"
        );
      }).join("") : '<div class="sim-empty-list"><p>Sin materias con estos filtros.</p></div>';

      var autoPanelHtml = "";
      if (ui.autoOpen) {
        var resHtml = "";
        if (ui.autoResults) {
          resHtml = ui.autoResults.length
            ? '<div class="sim-auto-results">' + ui.autoResults.map(function (sol, idx) {
                var m = sol.met;
                return (
                  '<div class="sim-auto-card">' +
                    '<div class="sim-auto-card-head"><strong>Opción ' + (idx + 1) + '</strong><span class="tag ok">' + m.materias + " mat. · " + m.creditos + " cr.</span></div>" +
                    '<div class="sim-auto-metrics"><span>Huecos: ' + m.huecosHoras + " h</span><span>" + esc(m.rango) + "</span></div>" +
                    '<div class="sim-auto-chips">' + m.items.map(function (it) { return '<span class="sim-mini-chip">' + esc(it.clave) + " · " + esc(it.grupo.g) + "</span>"; }).join("") + "</div>" +
                    '<div class="sim-auto-save">' +
                      state.planes.map(function (pl, pIdx) {
                        return '<button type="button" class="btn btn-sm' + (pIdx === state.planActivo ? " btn-primary" : "") + '" data-apply-auto="' + idx + "|" + pIdx + '">Usar en ' + esc(pl.nombre) + "</button>";
                      }).join("") +
                    "</div>" +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="muted">No se encontraron combinaciones válidas con este criterio y tope de créditos.</p>';
        }
        autoPanelHtml =
          '<div class="sim-auto-panel">' +
            '<div class="sim-auto-head"><h3>' + ICO.spark + ' Auto-armador</h3><button type="button" class="ico-btn-ghost" data-act="toggle-auto" aria-label="Cerrar">' + ICO.close + "</button></div>" +
            '<div class="sim-auto-controls">' +
              '<label class="sim-sel-field"><span>Priorizar:</span><select id="sim-auto-goal">' +
                '<option value="huecos"' + (ui.autoGoal === "huecos" ? " selected" : "") + '>Menos huecos</option>' +
                '<option value="rating"' + (ui.autoGoal === "rating" ? " selected" : "") + '>Mayor promedio oficial</option>' +
                '<option value="matutino"' + (ui.autoGoal === "matutino" ? " selected" : "") + '>Franja matutina</option>' +
                '<option value="vespertino"' + (ui.autoGoal === "vespertino" ? " selected" : "") + '>Franja vespertina</option>' +
              "</select></label>" +
              '<label class="sim-sel-field"><span>Materias:</span><select id="sim-auto-target">' +
                [4, 5, 6, 7].map(function (n) { return '<option value="' + n + '"' + (ui.autoTarget === n ? " selected" : "") + ">" + n + " materias</option>"; }).join("") +
              "</select></label>" +
              '<label class="sim-check-inline"><input type="checkbox" id="sim-auto-keep"' + (ui.autoKeepCurrent ? " checked" : "") + "><span>Respetar elegidas</span></label>" +
              '<button type="button" class="btn btn-primary btn-sm" data-act="run-auto">' + ICO.spark + " Generar</button>" +
            "</div>" +
            resHtml +
          "</div>";
      }

      var selTableHtml = met.items.length
        ? '<div class="sim-sel-table-wrap"><table class="sim-table"><thead><tr><th>Materia</th><th>Grupo</th><th>Docente</th><th>Horario</th><th></th></tr></thead><tbody>' +
            met.items.map(function (it) {
              return "<tr><td><strong>" + esc(it.materia.nombre) + '</strong><small class="sim-td-sub">' + esc(it.clave) + " · " + it.materia.creditos + " cr.</small></td>" +
                '<td><span class="sim-gcode nowrap">' + esc(it.grupo.g) + "</span></td>" +
                "<td>" + esc(it.grupo.p) + "</td>" +
                '<td class="sim-td-sched">' + esc(resumenHorarioGrupo(it.grupo)) + "</td>" +
                '<td><button type="button" class="sim-rm-btn" data-remove-mat="' + esc(it.clave) + '" title="Quitar">' + ICO.close + "</button></td></tr>";
            }).join("") +
          "</tbody></table></div>"
        : "";

      var extrasCardHtml = (sinOferta.length || bloqueadas.length)
        ? '<section class="card sim-extras-card">' +
            (sinOferta.length
              ? '<details class="sim-extra-det"><summary><span>Desbloqueadas sin grupos presenciales en ' + esc(O.periodo) + " (" + sinOferta.length + ")</span>" + ICO.chevD + "</summary>" +
                  '<ul class="sim-extra-list">' + sinOferta.map(function (x) { return "<li><strong>" + esc(x.m.clave) + "</strong> · " + esc(x.m.nombre) + " <span>(" + esc(semLabel(x.m.semestre)) + ")</span></li>"; }).join("") + "</ul></details>"
              : "") +
            (bloqueadas.length
              ? '<details class="sim-extra-det"><summary><span>Bloqueadas por seriación o créditos (' + bloqueadas.length + ")</span>" + ICO.chevD + "</summary>" +
                  '<ul class="sim-extra-list">' + bloqueadas.map(function (x) { return "<li><strong>" + esc(x.m.clave) + "</strong> · " + esc(x.m.nombre) + " <span>— " + esc(x.ev.razones.join("; ")) + "</span></li>"; }).join("") + "</ul></details>"
              : "") +
          "</section>"
        : "";

      var overCr = state.maxCreditos > 0 && met.creditos > state.maxCreditos;

      bodyHtml =
        bankHtml +
        '<div class="sim-workspace">' +
          '<section class="card sim-catalog">' +
            '<div class="sim-cat-head"><h3>Materias disponibles (' + disponibles.length + ')</h3><a class="sim-mini-link" href="mi-semestre.html?tab=avance">Editar avance</a></div>' +
            '<div class="sim-filters">' +
              '<input type="search" id="sim-q" class="sim-input" placeholder="Buscar materia, clave o maestro…" value="' + esc(ui.q) + '">' +
              '<div class="sim-filter-row">' +
                '<select id="sim-sem" aria-label="Semestre"><option value="all">Semestre</option>' +
                  ctx.semestresConOferta.map(function (n) { return '<option value="' + esc(String(n)) + '"' + (ui.sem === String(n) ? " selected" : "") + ">" + esc(semLabel(n)) + "</option>"; }).join("") +
                "</select>" +
                '<select id="sim-turno" aria-label="Turno">' +
                  '<option value="all"' + (ui.turno === "all" ? " selected" : "") + '>Turno</option>' +
                  '<option value="manana"' + (ui.turno === "manana" ? " selected" : "") + '>Mañana</option>' +
                  '<option value="tarde"' + (ui.turno === "tarde" ? " selected" : "") + '>Tarde</option>' +
                  '<option value="noche"' + (ui.turno === "noche" ? " selected" : "") + '>Noche</option>' +
                "</select>" +
                '<select id="sim-orden" aria-label="Ordenar">' +
                  '<option value="rating"' + (ui.orden === "rating" ? " selected" : "") + '>Mayor prom.</option>' +
                  '<option value="temprano"' + (ui.orden === "temprano" ? " selected" : "") + '>Temprano</option>' +
                  '<option value="tarde"' + (ui.orden === "tarde" ? " selected" : "") + '>Tarde</option>' +
                "</select>" +
              "</div>" +
              '<label class="sim-check-inline"><input type="checkbox" id="sim-no-conflict"' + (ui.ocultarEmpalmes ? " checked" : "") + "><span>Ocultar grupos con empalme</span></label>" +
            "</div>" +
            '<div class="sim-cat-list">' + catHtml + "</div>" +
          "</section>" +
          '<section class="sim-board">' +
            '<div class="card sim-board-card">' +
              '<div class="sim-board-head">' +
                "<div><h2>" + esc(plan.nombre) + '</h2><p class="ed-sub">' + esc(ctx.career.siglas || ctx.career.corto) + " · " + esc(O.periodo) + "</p></div>" +
                '<div class="sim-board-actions">' +
                  renderTopeSelect("sim-max-cr-2") +
                  '<button type="button" class="btn btn-sm" data-act="toggle-auto">' + ICO.spark + " Auto-armar</button>" +
                  '<button type="button" class="btn btn-sm" data-act="print"' + (!met.items.length ? " disabled" : "") + ">" + ICO.print + "Imprimir</button>" +
                  '<button type="button" class="btn btn-sm" data-export-ics="' + state.planActivo + '"' + (!met.items.length ? " disabled" : "") + ">" + ICO.download + "Calendario</button>" +
                  '<button type="button" class="btn btn-sm" data-wa-plan="' + state.planActivo + '"' + (!met.items.length ? " disabled" : "") + ">" + ICO.share + "WhatsApp</button>" +
                  '<button type="button" class="btn btn-primary btn-sm" data-tab="prioridad"' + (!okPaso2 ? " disabled" : "") + ">Prioridad SEGA" + ICO.chevR + "</button>" +
                "</div>" +
              "</div>" +
              autoPanelHtml +
              '<div class="sim-kpis">' +
                '<div class="sim-kpi"><small>Materias</small><strong>' + met.materias + "</strong></div>" +
                '<div class="sim-kpi' + (overCr ? " warn" : "") + '"><small>Créditos</small><strong>' + met.creditos + (state.maxCreditos > 0 ? "/" + state.maxCreditos : "") + "</strong></div>" +
                '<div class="sim-kpi"><small>Rango</small><strong>' + esc(met.rango) + "</strong></div>" +
                '<div class="sim-kpi"><small>Huecos/sem</small><strong>' + met.huecosHoras + " h</strong></div>" +
              "</div>" +
              (overCr ? '<div class="sim-inline-warn">Superaste tu tope de ' + state.maxCreditos + " créditos.</div>" : "") +
              renderCalendarGrid(met, false) +
              selTableHtml +
            "</div>" +
          "</section>" +
        "</div>" +
        extrasCardHtml;
    } else {
      var lista = globalData.lista;
      var segaListHtml = lista.map(function (p, idx) {
        var g = p.principal.grupo;
        var doneKey = "global|" + p.clave;
        var done = !!state.segaHechas[doneKey];
        var planesTags = p.apariciones.map(function (a) { return '<span class="sim-plan-tag">' + esc(a.planNombre) + ": " + esc(a.grupo.g) + "</span>"; }).join("");
        var respaldoHtml = "";
        if (p.respaldosPlanes.length) {
          var firstAlt = p.respaldosPlanes[0].grupo;
          respaldoHtml =
            '<div class="sim-backup-row"><div class="sim-backup"><strong>Respaldo:</strong> ' +
              p.respaldosPlanes.map(function (r) { return "<span><b>" + esc(r.grupo.g) + "</b> · " + esc(shortProf(r.grupo.p)) + " <em>(" + esc(r.planNombre) + ")</em></span>"; }).join(" · ") +
            '</div><button type="button" class="btn btn-sm" data-copy="' + esc(firstAlt.g) + '">' + ICO.copy + "Copiar " + esc(firstAlt.g) + "</button></div>";
        } else if (p.respaldoAuto) {
          respaldoHtml =
            '<div class="sim-backup-row"><div class="sim-backup"><strong>Plan B sugerido sin empalme:</strong> Grupo <b>' + esc(p.respaldoAuto.g) + "</b> · " + esc(shortProf(p.respaldoAuto.p)) + " · " + esc(resumenHorarioGrupo(p.respaldoAuto)) +
            '</div><button type="button" class="btn btn-sm" data-copy="' + esc(p.respaldoAuto.g) + '">' + ICO.copy + "Copiar " + esc(p.respaldoAuto.g) + "</button></div>";
        } else {
          respaldoHtml = '<div class="sim-backup-row"><div class="sim-backup"><strong>0 alternativas sin empalme:</strong> asegúrala en los primeros segundos de SEGA.</div></div>';
        }
        return (
          '<article class="sim-prio-card ' + p.nivel + (done ? " done" : "") + '">' +
            '<div class="sim-prio-rank"><span class="sim-rank-num">' + (idx + 1) + '°</span><span class="sim-rank-score">' + p.score + ' pts</span><span class="sim-rank-lbl ' + p.nivel + '">' + esc(p.nivelLabel) + "</span></div>" +
            '<div class="sim-prio-main">' +
              '<div class="sim-prio-head"><h3>' + esc(p.materia.nombre) + '</h3><span class="sim-gcode nowrap">' + esc(p.clave) + " · " + esc(g.g) + "</span>" + ratingTag(g) + "</div>" +
              '<p class="sim-prio-prof"><strong>' + esc(g.p) + "</strong> · " + esc(resumenHorarioGrupo(g)) + "</p>" +
              '<div class="sim-plan-tags">' + planesTags + "</div>" +
              '<div class="sim-why-box"><small>Por qué ir por esta materia en este orden</small><ul class="sim-why-list">' +
                p.explicaciones.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
              "</ul></div>" +
              respaldoHtml +
            "</div>" +
            '<div class="sim-prio-side">' +
              '<button type="button" class="btn btn-primary btn-sm" data-copy="' + esc(g.g) + '">' + ICO.copy + "Copiar " + esc(g.g) + "</button>" +
              '<label class="sim-done-chk"><input type="checkbox" data-sega-done="' + esc(doneKey) + '"' + (done ? " checked" : "") + "><span>Inscrita</span></label>" +
            "</div>" +
          "</article>"
        );
      }).join("");

      bodyHtml =
        '<section class="card sim-prio-sec">' +
          '<div class="sim-prio-header">' +
            '<div class="sim-prio-top"><h2>Recomendación global para SEGA</h2><p class="ed-sub">Orden consolidado de tus planes guardados (' + lista.length + ' materias) en ' + esc(ctx.career.corto || ctx.career.nombre) + ".</p></div>" +
            '<div class="sim-global-actions">' +
              '<button type="button" class="chip' + (state.segaCompacto ? " on" : "") + '" data-act="toggle-compact" aria-pressed="' + (!!state.segaCompacto) + '">Vista compacta SEGA</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-act="print">' + ICO.print + "Imprimir / PDF</button>" +
              '<button type="button" class="btn btn-sm" data-act="wa-sega">' + ICO.share + "Compartir por WhatsApp</button>" +
            "</div>" +
          "</div>" +
          '<div class="sim-prio-list' + (state.segaCompacto ? " compact" : "") + '">' + segaListHtml + "</div>" +
        "</section>" +
        '<div class="sim-step-footer">' +
          '<button type="button" class="btn btn-sm" data-tab="armar">' + ICO.chevL + "Volver a editar horarios</button>" +
          '<span class="sim-step-hint">¿Ya quedaste inscrito? Puedes pasar tu plan definitivo a Mi Semestre con un clic.</span>' +
          '<button type="button" class="btn btn-primary btn-sm" data-apply-to-ms="' + state.planActivo + '">Pasar ' + esc(state.planes[state.planActivo].nombre) + " a Mi Semestre</button>" +
        "</div>";
    }

    var activeId = document.activeElement && document.activeElement.id;
    var selPos = activeId === "sim-q" ? document.activeElement.selectionStart : null;

    rootEl.innerHTML =
      renderPrintSheets(ctx, metricasTodos, globalData) +
      '<div class="sim-app no-print-sim-chrome">' +
        syncBar +
        headerBar +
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
      if (ui.autoOpen && !ui.autoResults && lastCtx) ui.autoResults = ejecutarAutoArmador(lastEvalMap, lastCtx);
      render();
      return;
    }
    if (btn.dataset.act === "run-auto" && lastCtx) {
      ui.autoResults = ejecutarAutoArmador(lastEvalMap, lastCtx);
      render();
      mostrarToast(ui.autoResults.length ? ui.autoResults.length + " combinaciones generadas." : "Sin combinaciones con esos filtros.");
      return;
    }
    if (btn.dataset.applyAuto) {
      var ap = btn.dataset.applyAuto.split("|");
      var sol = ui.autoResults && ui.autoResults[+ap[0]];
      var pIdx = +ap[1];
      if (sol && state.planes[pIdx]) {
        state.planes[pIdx].seleccion = Object.assign({}, sol.seleccion);
        state.planActivo = pIdx;
        ui.autoOpen = false;
        guardarEstado();
        render();
        mostrarToast("Horario guardado en " + state.planes[pIdx].nombre + ".");
      }
      return;
    }
    if (btn.dataset.applyToMs !== undefined) {
      var srcPlan = state.planes[parseInt(btn.dataset.applyToMs, 10)];
      if (srcPlan && Object.keys(srcPlan.seleccion).length) {
        var nextMs = {};
        Object.keys(srcPlan.seleccion).forEach(function (cl) { nextMs[cl] = { g: srcPlan.seleccion[cl] }; });
        state.miSemestre = nextMs;
        state.miSemestrePeriodoId = O.periodoId;
        state.miSemestrePeriodoLabel = O.periodo;
        guardarEstado();
        mostrarToast(srcPlan.nombre + " copiado a Mi Semestre.");
        render();
      }
      return;
    }
    if (btn.dataset.act === "toggle-compact") { state.segaCompacto = !state.segaCompacto; guardarEstado(); render(); return; }
    if (btn.dataset.act === "print") { window.print(); return; }
    if (btn.dataset.act === "wa-sega" && lastGlobalData && lastCtx) { compartirSegaWhatsApp(lastGlobalData, lastCtx); return; }
    if (btn.dataset.tab) { state.tab = btn.dataset.tab; guardarEstado(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (btn.dataset.pickPlan !== undefined) { state.planActivo = parseInt(btn.dataset.pickPlan, 10); guardarEstado(); render(); return; }
    if (btn.dataset.cloneFrom !== undefined) {
      var from = +btn.dataset.cloneFrom, to = +btn.dataset.cloneTo;
      state.planes[to].seleccion = JSON.parse(JSON.stringify(state.planes[from].seleccion));
      state.planActivo = to;
      guardarEstado();
      render();
      mostrarToast("Copiado a " + state.planes[to].nombre + ".");
      return;
    }
    if (btn.dataset.clearPlan !== undefined) {
      var cIdx = +btn.dataset.clearPlan;
      state.planes[cIdx].seleccion = {};
      guardarEstado();
      render();
      mostrarToast(state.planes[cIdx].nombre + " vaciado.");
      return;
    }
    if (btn.dataset.openMat) { ui.abierta = ui.abierta === btn.dataset.openMat ? null : btn.dataset.openMat; render(); return; }
    if (btn.dataset.focusMat) { ui.abierta = btn.dataset.focusMat; render(); return; }
    if (btn.dataset.pickGrupo && lastCtx) {
      var parts = btn.dataset.pickGrupo.split("|");
      var mClave = parts[0], gId = parts[1];
      var pl = state.planes[state.planActivo];
      if (pl.seleccion[mClave] === gId) {
        delete pl.seleccion[mClave];
        mostrarToast("Quitado de " + pl.nombre + ".");
      } else {
        var grp = buscarGrupo(mClave, gId);
        if (!grp) return;
        var emp = detectarEmpalmeConPlan(pl, mClave, grp, lastCtx);
        if (emp) { mostrarToast("Empalme con " + emp.conNombre + "."); return; }
        pl.seleccion[mClave] = gId;
        mostrarToast("Agregado " + mClave + " (" + gId + ").");
      }
      guardarEstado();
      render();
      return;
    }
    if (btn.dataset.removeMat) { delete state.planes[state.planActivo].seleccion[btn.dataset.removeMat]; guardarEstado(); render(); return; }
    if (btn.dataset.exportIcs !== undefined && lastCtx) { exportarICS(+btn.dataset.exportIcs, lastCtx); return; }
    if (btn.dataset.waPlan !== undefined && lastCtx) { compartirPlanWhatsApp(+btn.dataset.waPlan, lastCtx); return; }
    if (btn.dataset.copy) {
      var txt = btn.dataset.copy;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { mostrarToast("Copiado: " + txt); });
      else mostrarToast("Clave: " + txt);
    }
  });

  rootEl.addEventListener("input", function (e) {
    if (e.target && e.target.id === "sim-q") { ui.q = e.target.value; render(); }
  });

  rootEl.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.hasAttribute("data-max-cr-sel")) { state.maxCreditos = parseInt(t.value, 10) || 0; guardarEstado(); render(); }
    else if (t.id === "sim-flex") { state.ignorarSeriacion = !!t.checked; guardarEstado(); render(); }
    else if (t.id === "sim-count-cur") { state.simContarEnCurso = !!t.checked; guardarEstado(); render(); }
    else if (t.id === "sim-sem") { ui.sem = t.value; render(); }
    else if (t.id === "sim-turno") { ui.turno = t.value; render(); }
    else if (t.id === "sim-orden") { ui.orden = t.value; render(); }
    else if (t.id === "sim-no-conflict") { ui.ocultarEmpalmes = !!t.checked; render(); }
    else if (t.id === "sim-auto-goal" && lastCtx) { ui.autoGoal = t.value; ui.autoResults = ejecutarAutoArmador(lastEvalMap, lastCtx); render(); }
    else if (t.id === "sim-auto-target" && lastCtx) { ui.autoTarget = parseInt(t.value, 10) || 6; ui.autoResults = ejecutarAutoArmador(lastEvalMap, lastCtx); render(); }
    else if (t.id === "sim-auto-keep" && lastCtx) { ui.autoKeepCurrent = !!t.checked; ui.autoResults = ejecutarAutoArmador(lastEvalMap, lastCtx); render(); }
    else if (t.dataset && t.dataset.segaDone) {
      if (t.checked) state.segaHechas[t.dataset.segaDone] = true;
      else delete state.segaHechas[t.dataset.segaDone];
      guardarEstado();
      render();
    }
  });

  S.subscribe(render);
  var obs = new MutationObserver(function () { render(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  render();
})();
