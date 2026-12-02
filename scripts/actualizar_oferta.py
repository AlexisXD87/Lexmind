#!/usr/bin/env python3
"""
Actualizador de oferta horaria para el simulador de LexMind (FCA UACH · Contador Público Plan 2024).

Uso cuando la FCA publique el PDF de un nuevo semestre (por ejemplo Enero-Junio 2027):
  python scripts/actualizar_oferta.py --pdf "ruta/al/Grupo_Reingreso_PRESENCIAL_E-J-27.pdf" \
      --periodo "Enero–Junio 2027" \
      --periodo-id "2027-EJ" \
      --url "https://uach.mx/assets/media/publications/.../Grupo_Reingreso_PRESENCIAL_E-J-27.pdf" \
      --vigente

También puede descargar el PDF directo desde --url si no pasas --pdf.
Requisitos: pip install pymupdf
"""
import argparse
import json
import os
import re
import tempfile
import unicodedata
import urllib.request
from datetime import date

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Reglas oficiales de seriación y créditos del Plan 2024 de Contador Público (FCA UACH).
# Se mantienen independientes del semestre porque pertenecen al mapa curricular 2024.
REGLAS_CP_2024 = {
    # Semestre 1
    "CD-24":  {"req": []},
    "EAC103": {"req": []},
    "EAC104": {"req": []},
    "EAC105": {"req": []},
    "EAC203": {"req": []},
    "I101":   {"req": []},
    "IPP-24": {"req": []},
    # Semestre 2
    "CP216":  {"req": ["EAC203"]},
    "EAC204": {"req": []},
    "EAC205": {"req": []},
    "EAC213": {"req": ["EAC103"]},
    "ERS-24": {"req": []},
    "I201":   {"req": ["I101"]},
    "IIG-24": {"req": []},
    # Semestre 3
    "EAC301": {"req": []},
    "EAC305": {"req": []},
    "EAC312": {"req": ["EAC105", "EAC205"]},
    "EAC313": {"req": ["EAC203"]},
    "EAC314": {"req": ["EAC105"]},
    "EAC316": {"req": ["EAC213"]},
    "I301":   {"req": ["I201"]},
    # Semestre 4
    "CP404":  {"req": []},
    "CP413":  {"req": ["EAC316"]},
    "CP415":  {"req": ["EAC103"]},
    "EAC411": {"req": ["EAC301"]},
    "EAC412": {"req": ["EAC312"]},
    "EAC414": {"req": ["EAC104"]},
    "I401":   {"req": ["I301"]},
    # Semestre 5
    "CP501":  {"req": []},
    "CP502":  {"req": ["EAC316"]},
    "CP503":  {"req": []},
    "CP504":  {"req": ["CP216"]},
    "CP515":  {"req": ["CP415"]},
    "EAC517": {"req": ["I401"]},
    # Semestre 6
    "CP604":  {"req": []},
    "CP611":  {"req": ["CP501"]},
    "CP612":  {"req": ["CP502"]},
    "CP613":  {"req": ["CP503"]},
    "CP615":  {"req": ["EAC316"]},
    "EAC617": {"req": ["EAC517"]},
    # Semestre 7
    "CP702":  {"req": []},
    "CP711":  {"req": ["CP611"]},
    "CP713":  {"req": ["CP613"]},
    "CP714":  {"req": ["CP604"]},
    "CP715":  {"req": ["EAC313"]},
    "EAC717": {"req": ["EAC617"]},
    # Semestre 8
    "CP813":  {"req": ["CP713"]},
    "CP814":  {"req": ["CP714"], "nota": "Secuencia sugerida tras Fundamentos de auditoría"},
    "EAC802": {"req": []},
    "EAC811": {"req": ["CP612"]},
    # Semestre 9
    "CP903":  {"req": []},
    "CP907":  {"req": [], "minPct": 0.70, "nota": "Requiere al menos 70% de créditos cursados (reglamento FCA)"},
    "CP914":  {"req": ["CP814"], "nota": "Secuencia sugerida tras Auditoría intermedia"},
    # Optativas (etapa terminal 8°-9°)
    "CPO808": {"req": [], "minPct": 0.60, "nota": "Optativa de etapa terminal (sugerido 60% de créditos)"},
    "CPO902": {"req": [], "minPct": 0.60, "nota": "Optativa de etapa terminal (sugerido 60% de créditos)"},
    "CPO903": {"req": [], "minPct": 0.60, "nota": "Optativa de etapa terminal (sugerido 60% de créditos)"},
    "CPO904": {"req": [], "minPct": 0.60, "nota": "Optativa de etapa terminal (sugerido 60% de créditos)"},
    "CPO906": {"req": [], "minPct": 0.60, "nota": "Optativa de etapa terminal (sugerido 60% de créditos)"},
}


def fix_mojibake(s):
    if not s:
        return ""
    s = s.replace("\n", " ").strip()
    if "Ã" in s or "Â" in s:
        try:
            s = s.encode("cp1252").decode("utf-8")
        except Exception:
            try:
                s = s.encode("latin-1").decode("utf-8")
            except Exception:
                pass
    return re.sub(r"\s+", " ", s).strip()


def norm(s):
    s = unicodedata.normalize("NFD", s.upper())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[^A-Z0-9\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def title_es(name):
    if not name:
        return ""
    if "POR ASIGNAR" in name.upper():
        return "Maestro por asignar"
    minor = {"DE", "DEL", "LA", "LAS", "LOS", "Y", "E"}
    words = name.strip().split()
    out = []
    for idx, w in enumerate(words):
        u = w.upper()
        if idx > 0 and u in minor:
            out.append(u.lower())
        else:
            out.append(w[0].upper() + w[1:].lower() if len(w) > 1 else w.upper())
    return " ".join(out)


def parse_time(t):
    m = re.match(r"^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$", t.strip())
    if not m:
        return None
    h1, m1, h2, m2 = map(int, m.groups())
    return (h1 * 60 + m1, h2 * 60 + m2)


def load_docentes():
    path = os.path.join(ROOT, "js", "docentes.js")
    with open(path, encoding="utf-8") as f:
        txt = f.read()
    arr = json.loads(re.search(r"window\.DOC\s*=\s*(\{.*\});", txt, re.S).group(1))["d"]
    return {norm(d[1]): d for d in arr}


def match_docente(raw_name, doc_by_norm):
    if not raw_name or "POR ASIGNAR" in raw_name.upper():
        return None
    n = norm(raw_name)
    n_dedup = re.sub(r"^([A-Z])\1", r"\1", n)
    for cand in (n, n_dedup):
        if cand in doc_by_norm:
            return doc_by_norm[cand]
    if len(n) >= 24:
        for dn, d in doc_by_norm.items():
            if dn.startswith(n) or n.startswith(dn):
                return d
    toks = set(n_dedup.split())
    best, best_sc = None, 0.0
    for dn, d in doc_by_norm.items():
        dtoks = set(dn.split())
        sc = len(toks & dtoks) / max(1, len(toks | dtoks))
        if sc > best_sc:
            best_sc = sc
            best = d
    return best if best_sc >= 0.8 else None


def load_claves_todas():
    path = os.path.join(ROOT, "js", "data.js")
    with open(path, encoding="utf-8") as f:
        djs = f.read()
    # Claves en estructura (todas las carreras, únicas) + semestres
    claves = set(re.findall(r'\["([A-Z0-9-]+)","[^"]+",\d+\]', djs))
    claves.update(re.findall(r'\["([A-Z0-9-]+)",\s*"[^"]+",\s*\d+\]', djs))
    return sorted(claves)


def load_reglas_por_carrera():
    cache_path = os.path.join(ROOT, "scripts", "carreras_cache.json")
    reglas_por_carrera = {"fca-cp-2024": REGLAS_CP_2024}
    if os.path.exists(cache_path):
        with open(cache_path, encoding="utf-8") as f:
            cache = json.load(f)
        for cid, rmap in (cache.get("reglasPorCarrera") or {}).items():
            if cid == "fca-cp-2024":
                reglas_por_carrera[cid] = REGLAS_CP_2024
            else:
                reglas_por_carrera[cid] = rmap
    return reglas_por_carrera


def extract_grupos(pdf_path, claves_cp_set, doc_by_norm):
    doc = pymupdf.open(pdf_path)
    grouped = {}
    day_cols = [(0, 4, 5), (1, 6, 7), (2, 8, 9), (3, 10, 11), (4, 12, 13), (5, 14, 15)]

    for page in doc:
        tabs = page.find_tables()
        for t in tabs.tables:
            for r in t.extract():
                if not r or not r[0]:
                    continue
                clave = fix_mojibake(r[0])
                if clave not in claves_cp_set:
                    continue
                cleaned = [fix_mojibake(c) for c in r]
                grupo = cleaned[2]
                raw_prof = cleaned[3]
                if not grupo:
                    continue
                key = (clave, grupo)
                if key not in grouped:
                    dmatch = match_docente(raw_prof, doc_by_norm)
                    if dmatch:
                        prof_name = dmatch[1]
                        dk = dmatch[0]
                        if dmatch[4] is not None:
                            pr, pe = dmatch[4], dmatch[5]
                        else:
                            pr, pe = dmatch[2], dmatch[3]
                        total_enc = (dmatch[3] or 0) + (dmatch[5] or 0)
                    else:
                        prof_name = title_es(raw_prof)
                        dk, pr, pe, total_enc = None, None, None, 0
                    grouped[key] = {
                        "g": grupo,
                        "p": prof_name,
                        "dk": dk,
                        "pr": pr,
                        "pe": pe,
                        "pt": total_enc,
                        "s": [],
                    }
                entry = grouped[key]
                for d_idx, t_col, s_col in day_cols:
                    t_val = cleaned[t_col] if t_col < len(cleaned) else ""
                    s_val = cleaned[s_col] if s_col < len(cleaned) else ""
                    if not t_val:
                        continue
                    parsed = parse_time(t_val)
                    if not parsed:
                        continue
                    sess = [d_idx, parsed[0], parsed[1], s_val]
                    if sess not in entry["s"]:
                        entry["s"].append(sess)

    grupos_by_clave = {}
    stats = {"evaluados": 0, "sin_eval": 0, "por_asignar": 0}
    for (clave, _grupo), item in grouped.items():
        if not item["s"]:
            continue
        item["s"].sort(key=lambda x: (x[0], x[1], x[2]))
        if item["dk"]:
            stats["evaluados"] += 1
        elif "asignar" in item["p"].lower():
            stats["por_asignar"] += 1
        else:
            stats["sin_eval"] += 1
        rec = {"g": item["g"], "p": item["p"], "s": item["s"]}
        if item["dk"]:
            rec["dk"] = item["dk"]
            rec["pr"] = item["pr"]
            rec["pe"] = item["pe"]
            rec["pt"] = item["pt"]
        grupos_by_clave.setdefault(clave, []).append(rec)

    for clave in grupos_by_clave:
        grupos_by_clave[clave].sort(key=lambda x: (x["s"][0][1], x["g"]))
    return grupos_by_clave, stats


def main():
    ap = argparse.ArgumentParser(description="Actualiza js/oferta-horarios.js desde el PDF oficial de reingreso FCA UACH.")
    ap.add_argument("--pdf", help="Ruta local al PDF de horarios de la FCA UACH.")
    ap.add_argument("--url", default="https://uach.mx/assets/media/publications/2023/6/5902_reingreso-de-licenciatura/Grupo_Reingreso_PRESENCIAL_A-D-26.pdf", help="URL oficial del PDF en uach.mx.")
    ap.add_argument("--periodo", default="Agosto–Diciembre 2026", help="Nombre visible del semestre del PDF.")
    ap.add_argument("--periodo-id", default="2026-AD", help="Identificador único del ciclo (ej. 2026-AD, 2027-EJ).")
    ap.add_argument("--modalidad", default="Presencial", help="Modalidad del PDF (Presencial / Virtual).")
    ap.add_argument("--siguiente", default="Enero–Junio 2027", help="Próximo ciclo esperado si el PDF actual es de referencia.")
    ap.add_argument("--vigente", action="store_true", help="Marca esta oferta como el ciclo vigente (quita aviso de semestre anterior).")
    args = ap.parse_args()

    tmp_pdf = None
    pdf_path = args.pdf
    if not pdf_path:
        fd, tmp_pdf = tempfile.mkstemp(suffix=".pdf")
        os.close(fd)
        print(f"Descargando PDF desde {args.url} ...")
        req = urllib.request.Request(args.url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=30) as resp, open(tmp_pdf, "wb") as out:
            out.write(resp.read())
        pdf_path = tmp_pdf

    try:
        claves_todas = load_claves_todas()
        doc_by_norm = load_docentes()
        grupos_by_clave, stats = extract_grupos(pdf_path, set(claves_todas), doc_by_norm)
    finally:
        if tmp_pdf and os.path.exists(tmp_pdf):
            os.remove(tmp_pdf)

    total_grupos = sum(len(v) for v in grupos_by_clave.values())
    es_ref = not args.vigente
    reglas_por_carrera = load_reglas_por_carrera()

    payload = {
        "periodo": args.periodo,
        "periodoId": args.periodo_id,
        "modalidad": args.modalidad,
        "esReferencia": es_ref,
        "siguientePeriodo": "" if args.vigente else args.siguiente,
        "actualizado": date.today().isoformat(),
        "carreraId": "fca-cp-2024",
        "fuentePdf": args.url,
        "portalReingreso": "https://uach.mx/fca/reingreso-de-licenciatura/",
        "resumenOferta": f"{len(grupos_by_clave)} materias ofertadas · {total_grupos} grupos (6 carreras FCA)",
        "maxCreditosDefault": 42,
        "minCreditosSugerido": 18,
        "reglas": REGLAS_CP_2024,
        "reglasPorCarrera": reglas_por_carrera,
        "grupos": grupos_by_clave,
    }

    out_path = os.path.join(ROOT, "js", "oferta-horarios.js")
    header = (
        f"/* Oferta académica indexada del PDF oficial de reingreso FCA UACH ({args.periodo}, {args.modalidad})\n"
        f"   y reglas de seriación / créditos del Plan 2024 de Contador Público.\n"
        f"   Generado con scripts/actualizar_oferta.py el {payload['actualizado']}.\n"
        f"   Por motivos legales, no se aloja el PDF oficial; se enlaza directamente a uach.mx. */\n"
        f"window.LEX_OFERTA = "
    )
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(header + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")

    print(f"OK -> {out_path}")
    print(f"Periodo: {args.periodo} ({args.periodo_id}) | Referencia: {es_ref}")
    print(f"Materias: {len(grupos_by_clave)} | Grupos: {total_grupos} | Evaluados: {stats['evaluados']} | Sin eval: {stats['sin_eval']} | Por asignar: {stats['por_asignar']}")


if __name__ == "__main__":
    main()
