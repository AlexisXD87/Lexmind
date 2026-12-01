#!/usr/bin/env python3
"""
Extractor y validador de cartas descriptivas (programas detallados) de la FCA UACH.
Usa extracción por celdas reales de tablas (PyMuPDF find_tables) en lugar de cortes
por coordenadas X fijas, evitando palabras mutiladas y fugas entre columnas.

Uso:
  python scripts/extraer_programas.py --claves EAC313 EAC103 EAC414 EAC411 EAC316
  python scripts/extraer_programas.py --validar
"""
import argparse
import json
import os
import re
import urllib.request

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROGRAMAS_JS = os.path.join(ROOT, "js", "programas.js")
PERFILES_JS = os.path.join(ROOT, "js", "perfiles.js")

HEADER_STOP_WORDS = (
    "DOMINIOS",
    "OBJETOS DE ESTUDIO",
    "RESULTADOS DE APRENDIZAJE",
    "RESULTADOS",
    "METODOLOGÍA",
    "METODOLOGIA",
    "EVIDENCIAS",
    "EVIDENCIAS DE DESEMPEÑO",
    "CRONOGRAMA",
    "EVALUACIÓN",
    "EVALUACION",
)

HEADER_NOISE_PATTERNS = [
    r"^\(?\s*Contenidos\s+necesarios\s+para\s+desarrollar.*?\)\s*",
    r"^\(?\s*(?:Estrategias,\s*secuencias|secuencias,\s*recursos|didácticos,\s*secuencias)[^)]*\)\s*",
    r"^(?:DOMINIOS|OBJETOS\s+DE\s+ESTUDIO|RESULTADOS\s+DE\s+APRENDIZAJE|METODOLOG[ÍI]A|EVIDENCIAS(?:\s+DE\s+DESEMPEÑO)?)\s*",
]


def clean_ws(text):
    if not text:
        return ""
    text = text.replace("\r", "\n").replace("\xa0", " ")
    # Fix hyphenated line breaks inside words: "mercan-\ntiles" -> "mercantiles"
    text = re.sub(r"([a-záéíóúñüA-ZÁÉÍÓÚÑÜ])-\s*\n\s*([a-záéíóúñü])", r"\1\2", text)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in text.split("\n")]
    return "\n".join(ln for ln in lines if ln)


def strip_header_noise(text):
    s = text.strip()
    for pat in HEADER_NOISE_PATTERNS:
        s = re.sub(pat, "", s, flags=re.I | re.S).strip()
    return s


def join_wrapped_lines(lines):
    """Join lines that are visual wraps of the same sentence/item."""
    out = []
    for ln in lines:
        ln = re.sub(r"\s+", " ", ln).strip()
        if not ln:
            continue
        if not out:
            out.append(ln)
            continue
        # Start new item if bullet, numbered subtema, or NIVEL/competency code
        if re.match(r"^(?:[-•●▪◦*]|\d+(?:\.\d+)*\.?-?\s+|NIVEL\s+\d|Nivel\s+\d|[A-Z]\d+\.\d+\.?)\s*", ln):
            out.append(ln)
        elif re.search(r"[.:;!?]$", out[-1]) and re.match(r"^[A-ZÁÉÍÓÚÑ]", ln):
            # Could still be continuation if previous ended with "Art." or "No." or "p.e."
            if re.search(r"\b(?:Art|No|Núm|Inc|Fracc|Dr|Dra|Lic|C\.P|M\.A|Cap)\.$", out[-1], re.I):
                out[-1] = out[-1] + " " + ln
            else:
                out.append(ln)
        else:
            out[-1] = out[-1] + " " + ln
    return out


def parse_objeto_cell(raw_text):
    """Parse column 2 (OBJETOS DE ESTUDIO) into (has_new_obj, titulo, temas_list)."""
    txt = clean_ws(raw_text)
    if not txt:
        return False, "", []
    lines = [ln.strip() for ln in txt.split("\n") if ln.strip()]
    # Remove pure header lines
    lines = [ln for ln in lines if not re.match(r"^(?:OBJETOS?\s+DE\s+ESTUDIO|\(Contenidos\s+necesarios.*?\))$", ln, re.I)]
    if not lines:
        return False, "", []

    # Detect "Objeto de estudio N" (or "Unidad N" / "Tema N") at start
    first = lines[0]
    m_obj = re.match(r"^(?:Objeto\s+de\s+estudio|Unidad|M[oó]dulo)\s*(?:\d+|[IVX]+)?\.?\s*[:.-]?\s*(.*)$", first, re.I)
    if not m_obj:
        # Continuation lines for previous object
        return False, "", parse_subtemas(lines)

    title_parts = []
    rest_start = 1
    if m_obj.group(1).strip():
        title_parts.append(m_obj.group(1).strip())

    # Accumulate title lines until first subtema pattern (e.g. "1.-", "1.1", "2.1", "a)", "Unidad")
    while rest_start < len(lines):
        ln = lines[rest_start]
        if re.match(r"^(?:\d+\.\d+|\d+\s*[.)-]\s*[-–]?|[a-z]\)|•|-)\s*", ln):
            break
        # Don't swallow too many lines if title already exists and line looks like a separate topic
        if title_parts and len(" ".join(title_parts)) > 110 and re.match(r"^[A-ZÁÉÍÓÚÑ]", ln):
            break
        title_parts.append(ln)
        rest_start += 1

    titulo = re.sub(r"\s+", " ", " ".join(title_parts)).strip(" .:-")
    temas = parse_subtemas(lines[rest_start:])
    return True, titulo, temas


def parse_subtemas(lines):
    """Merge wrapped subtema lines into clean subtema strings."""
    out = []
    for ln in lines:
        ln = re.sub(r"\s+", " ", ln).strip()
        if not ln:
            continue
        # Remove leading bullet noise
        is_new = bool(re.match(r"^(?:\d+\.\d+(?:\.\d+)*\.?-?|\d+\s*[.)-]\s*[-–]?|[•●▪◦-])\s+", ln))
        if not out or is_new:
            out.append(ln)
        else:
            out[-1] = out[-1] + " " + ln
    # Clean stray trailing/leading spaces
    return [re.sub(r"\s+", " ", t).strip() for t in out if t.strip()]


def parse_cell_list(raw_text, is_resultados=False):
    txt = strip_header_noise(clean_ws(raw_text))
    if not txt:
        return []
    lines = [ln.strip() for ln in txt.split("\n") if ln.strip()]
    if is_resultados:
        # Merge lines into blocks starting at NIVEL N or bullet
        blocks = []
        for ln in lines:
            if not blocks or re.match(r"^(?:NIVEL|Nivel)\s*\d", ln):
                blocks.append(ln)
            else:
                blocks[-1] = blocks[-1] + " " + ln
        return [re.sub(r"\s+", " ", b).strip() for b in blocks if b.strip()]
    return join_wrapped_lines(lines)


def classify_5col_row(row):
    """Map an arbitrary table row (which may have merged/empty None cols) to the 5 semantic columns:
    [dominios, objeto, resultados, metodologia, evidencias].
    """
    non_none = [(i, c) for i, c in enumerate(row) if c is not None and str(c).strip()]
    if not non_none:
        return None
    # Check if header row
    joined_upper = " ".join(str(c).upper() for _, c in non_none)
    if "DOMINIOS" in joined_upper and ("OBJETOS DE ESTUDIO" in joined_upper or "RESULTADOS" in joined_upper):
        return "HEADER"
    if "SEMANAS" in joined_upper or "CRONOGRAMA" in joined_upper:
        return "STOP"

    ncols = len(row)
    if ncols == 5:
        return [row[0] or "", row[1] or "", row[2] or "", row[3] or "", row[4] or ""]

    # When ncols > 5 (e.g., 9 columns on page 2 of EAC313 due to header merging),
    # map cells by relative column position into 5 buckets.
    buckets = ["", "", "", "", ""]
    # Identify column indices proportionally
    for i, c in enumerate(row):
        if c is None or not str(c).strip():
            continue
        s = str(c).strip()
        # Heuristic override for clear semantic markers
        if re.match(r"^(?:Objeto\s+de\s+estudio|Unidad\s+\d)", s, re.I):
            bi = 1
        elif re.match(r"^(?:NIVEL|Nivel)\s*\d", s):
            bi = 2
        elif re.match(r"^[A-Z]\d+\.\d+", s):
            bi = 0
        else:
            # Positional mapping
            frac = i / max(1, ncols)
            if frac < 0.14:
                bi = 0
            elif frac < 0.34:
                bi = 1
            elif frac < 0.56:
                bi = 2
            elif frac < 0.72:
                bi = 3
            else:
                bi = 4
        buckets[bi] = (buckets[bi] + "\n" + s).strip() if buckets[bi] else s
    return buckets


def extract_objetos_from_pdf(pdf_bytes):
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    objetos = []
    in_objetos_section = False
    stopped = False

    for page in doc:
        if stopped:
            break
        tabs = page.find_tables()
        for t in tabs.tables:
            if stopped:
                break
            rows = t.extract()
            if not rows:
                continue
            ncols = len(rows[0])
            # Cronograma table has 17+ columns -> stop objetos section
            if ncols >= 12:
                if in_objetos_section:
                    stopped = True
                continue

            for r in rows:
                joined = " ".join(str(c or "") for c in r)
                if re.search(r"CRONOGRAMA\s+DEL\s+AVANCE|EVALUACI[ÓO]N\s+DE\s+LOS\s+APRENDIZAJES|FUENTES\s+DE\s+INFORMACI[ÓO]N", joined, re.I):
                    if in_objetos_section:
                        stopped = True
                        break
                    continue

                if re.search(r"\bDOMINIOS\b", joined, re.I) and re.search(r"OBJETOS?\s+DE\s+ESTUDIO", joined, re.I):
                    in_objetos_section = True
                    continue

                if not in_objetos_section:
                    # Sometimes page header repeats or starts directly with "Objeto de estudio"
                    if re.search(r"Objeto\s+de\s+estudio\s+1\b", joined, re.I):
                        in_objetos_section = True
                    else:
                        continue

                # Skip sub-header rows like [None, None, None, 'DE', None, ...] or ['(Contenidos...)']
                non_empty = [str(c).strip() for c in r if c and str(c).strip()]
                if not non_empty:
                    continue
                if all(re.match(r"^(?:DE|APRENDIZAJE|DESEMPEÑO|ESTRATEGIAS.*|\(.*\)|DOMINIOS|METODOLOG[ÍI]A|EVIDENCIAS|RESULTADOS)$", x, re.I) for x in non_empty):
                    continue

                cols = classify_5col_row(r)
                if cols in (None, "HEADER"):
                    continue
                if cols == "STOP":
                    stopped = True
                    break

                c_dom, c_obj, c_res, c_met, c_evi = cols
                is_new, titulo, temas = parse_objeto_cell(c_obj)
                doms = parse_cell_list(c_dom)
                ress = parse_cell_list(c_res, is_resultados=True)
                mets = parse_cell_list(c_met)
                evis = parse_cell_list(c_evi)

                if is_new and titulo:
                    objetos.append({
                        "titulo": titulo,
                        "temas": temas,
                        "dominios": doms,
                        "resultados": ress,
                        "metodologia": mets,
                        "evidencias": evis,
                    })
                elif objetos:
                    # Continuation row of the previous object across page break
                    prev = objetos[-1]
                    if temas:
                        # If first continuation line doesn't start with a number, append to previous tema
                        for ti_idx, tm in enumerate(temas):
                            if ti_idx == 0 and prev["temas"] and not re.match(r"^(?:\d+\.\d+|\d+\s*[.)-]|[•-])", tm):
                                prev["temas"][-1] = (prev["temas"][-1] + " " + tm).strip()
                            else:
                                prev["temas"].append(tm)
                    prev["dominios"].extend(doms)
                    prev["resultados"].extend(ress)
                    prev["metodologia"].extend(mets)
                    prev["evidencias"].extend(evis)

    return objetos


def validate_programas(prog, perf):
    """Validate all programs for clipped words, header leaks, empty objects, and count mismatches."""
    trunc_pat = re.compile(
        r"(?:^|\s)(?:VEL\s+\d|NALIZAR|ONOCER|vel\s+\d|entifica|stingue|tructura|ncionamiento|stema|exicano|didácticos,\s*secuencias|secuencias,\s*recursos)"
    )
    report = {}
    for code, p in prog.items():
        errs = []
        objs = p.get("objetos", [])
        if not objs:
            errs.append("Sin objetos de estudio")
        for oi, o in enumerate(objs, 1):
            t = (o.get("titulo") or "").strip()
            if not t or re.match(r"^(?:Objeto\s+de\s+estudio(?:\s+\d+)?|\(Contenidos.*)$", t, re.I):
                errs.append(f"Obj {oi}: título inválido '{t[:50]}'")
            for field in ("titulo", "temas", "dominios", "resultados", "metodologia", "evidencias"):
                vals = [o[field]] if isinstance(o.get(field), str) else (o.get(field) or [])
                for v in vals:
                    if trunc_pat.search(str(v)):
                        errs.append(f"Obj {oi} [{field}]: posible mutilación/fuga -> {str(v)[:70]}")
        pf_u = (perf.get(code) or {}).get("unidades", [])
        if pf_u and len(pf_u) != len(objs):
            errs.append(f"Desfase portada vs programa: perfiles={len(pf_u)} vs programas={len(objs)}")
        if errs:
            report[code] = errs
    return report


def load_js_json(path, var_pattern):
    with open(path, encoding="utf-8") as f:
        txt = f.read()
    m = re.search(var_pattern, txt, re.S)
    return txt[:m.start(1)], json.loads(m.group(1)), txt[m.end(1):]


def clean_known_leaks(prog, perf):
    """Merge split ghost 'Objeto de estudio' headers and strip leaked column-header fragments."""
    cleaned = []
    for code, p in prog.items():
        objs = p.get("objetos") or []
        new_objs = []
        changed = False
        i = 0
        while i < len(objs):
            o = objs[i]
            t = (o.get("titulo") or "").strip()
            # Drop leaked table-header pseudo-object like "(Contenidos necesarios para desarrollar...)"
            if re.match(r"^\(\s*Contenidos\s+necesarios", t, re.I) and not o.get("temas"):
                changed = True
                i += 1
                continue
            # Merge ghost "Objeto de estudio [N]" with empty temas into the immediately following real object
            if re.match(r"^Objeto\s+de\s+estudio(?:\s+\d+)?\.?$", t, re.I) and not o.get("temas") and i + 1 < len(objs):
                nxt = objs[i + 1]
                merged = {
                    "titulo": nxt.get("titulo", ""),
                    "temas": list(nxt.get("temas") or []),
                    "dominios": list(o.get("dominios") or []) + list(nxt.get("dominios") or []),
                    "resultados": list(o.get("resultados") or []) + list(nxt.get("resultados") or []),
                    "metodologia": list(o.get("metodologia") or []) + list(nxt.get("metodologia") or []),
                    "evidencias": list(o.get("evidencias") or []) + list(nxt.get("evidencias") or []),
                }
                new_objs.append(merged)
                changed = True
                i += 2
                continue
            # Strip leaked header fragments in metodologia/dominios/resultados
            for fld in ("dominios", "resultados", "metodologia", "evidencias"):
                vals = o.get(fld)
                if isinstance(vals, list):
                    nv = []
                    for v in vals:
                        v2 = re.sub(r"^(?:didácticos,\s*secuencias\s+didácticas[….]*\)|secuencias,\s*recursos\s+didácticos\))\s*", "", str(v), flags=re.I).strip()
                        if v2 != str(v):
                            changed = True
                        if v2:
                            nv.append(v2)
                    o[fld] = nv
            new_objs.append(o)
            i += 1
        if changed:
            p["objetos"] = new_objs
            if code in perf:
                perf[code]["unidades"] = [re.sub(r"^\d+\.\s*", "", o["titulo"]).strip() for o in new_objs]
            cleaned.append(code)
    return cleaned


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--claves", nargs="*", help="Claves a re-extraer desde cdn.uach.mx (ej. EAC313)")
    ap.add_argument("--limpiar-fugas", action="store_true", help="Limpia encabezados fugados y objetos fantasma divididos")
    ap.add_argument("--validar", action="store_true", help="Ejecuta validación automática sobre todas las materias")
    ap.add_argument("--aplicar", action="store_true", help="Guarda cambios en js/programas.js y js/perfiles.js")
    args = ap.parse_args()

    p_head, prog, p_tail = load_js_json(PROGRAMAS_JS, r"window\.LEX_PROGRAMAS\s*=\s*(\{.*\})\s*;?\s*$")
    f_head, perf, f_tail = load_js_json(PERFILES_JS, r"window\.LEX\.perfiles\s*=\s*(\{.*\})\s*;?\s*$")

    if args.claves:
        for code in args.claves:
            url = f"https://cdn.uach.mx/pe/2024/fca/1325/{code}.pdf"
            print(f"Descargando {code} desde {url} ...")
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            pdf_bytes = urllib.request.urlopen(req, timeout=30).read()
            objs = extract_objetos_from_pdf(pdf_bytes)
            print(f"  -> {code}: {len(objs)} objetos extraídos")
            for i, o in enumerate(objs, 1):
                print(f"     {i}. {o['titulo'][:65]} (temas={len(o['temas'])}, res={len(o['resultados'])})")
            if args.aplicar and code in prog and objs:
                prog[code]["objetos"] = objs
                if code in perf:
                    perf[code]["unidades"] = [o["titulo"] for o in objs]
                if code == "EAC313" and prog[code].get("cronograma"):
                    crono = [[f"Objeto de estudio {i} · {o['titulo']}", []] for i, o in enumerate(objs, 1)]
                    prog[code]["cronograma"] = crono
                    if code in perf:
                        perf[code]["cronograma"] = crono

    if args.limpiar_fugas:
        cleaned = clean_known_leaks(prog, perf)
        print(f"Limpieza estructural aplicada a {len(cleaned)} materias: {', '.join(cleaned)}")

    if args.aplicar and (args.claves or args.limpiar_fugas):
        with open(PROGRAMAS_JS, "w", encoding="utf-8") as f:
            f.write(p_head + json.dumps(prog, ensure_ascii=False, separators=(",", ":")) + p_tail)
        with open(PERFILES_JS, "w", encoding="utf-8") as f:
            f.write(f_head + json.dumps(perf, ensure_ascii=False, separators=(",", ":")) + f_tail)
        print("Guardado en js/programas.js y js/perfiles.js")

    if args.validar or not args.claves:
        rep = validate_programas(prog, perf)
        print(f"\nValidación sobre {len(prog)} programas: {len(rep)} con hallazgos.")
        for code, errs in rep.items():
            print(f"  [{code}] {len(errs)} hallazgos:")
            for e in errs[:6]:
                print("    -", e)


if __name__ == "__main__":
    main()
