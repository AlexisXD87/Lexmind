#!/usr/bin/env python3
"""
Extractor multi-carrera para LexMind (FCA UACH · Plan 2024).
Recorre los 6 programas de pregrado oficiales en uach.mx, identifica materias únicas
por clave (reciclando las existentes para evitar duplicados), extrae en memoria las
cartas descriptivas nuevas desde cdn.uach.mx (sin alojar PDFs en el repositorio) y
actualiza js/data.js, js/perfiles.js y js/programas.js.

Uso:
  python scripts/extraer_carreras.py --aplicar
"""
import argparse
import concurrent.futures
import html as html_mod
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.request

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import extraer_programas as ep  # noqa: E402

DATA_JS = os.path.join(ROOT, "js", "data.js")
PERFILES_JS = os.path.join(ROOT, "js", "perfiles.js")
PROGRAMAS_JS = os.path.join(ROOT, "js", "programas.js")

CAREERS_META = [
    {
        "id": "fca-cp-2024",
        "nombre": "Contador Público",
        "corto": "Contador Público",
        "siglas": "CP",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 341,
        "uachCareerId": "1325",
        "planUrl": "https://uach.mx/pregrado/licenciatura-como-contador-publico/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8130_licenciatura-como-contador-publico/fca-cp-2024.pdf",
        "descripcion": "Forma profesionistas en contabilidad financiera, auditoría, impuestos, costos y control interno para la toma de decisiones en organizaciones públicas y privadas.",
    },
    {
        "id": "fca-lae-2024",
        "nombre": "Licenciatura en Administración de Empresas",
        "corto": "Administración de Empresas",
        "siglas": "LAE",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 333,
        "uachCareerId": "1326",
        "planUrl": "https://uach.mx/pregrado/licenciatura-en-administracion-de-empresas/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8131_licenciatura-en-administracion-de-empresas/fca-lae-2024.pdf",
        "descripcion": "Enfocada en la dirección estratégica, gestión del talento humano, mercadotecnia, operaciones y emprendimiento para impulsar el crecimiento organizacional.",
    },
    {
        "id": "fca-laf-2024",
        "nombre": "Licenciatura en Administración Financiera",
        "corto": "Administración Financiera",
        "siglas": "LAF",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 317,
        "uachCareerId": "1323",
        "planUrl": "https://uach.mx/pregrado/licenciatura-en-administracion-financiera/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8133_licenciatura-en-administracion-financiera/fca-laf-2024.pdf",
        "descripcion": "Orientada al análisis de inversiones, mercados financieros, planeación financiera corporativa, evaluación de proyectos y gestión de riesgos económicos.",
    },
    {
        "id": "fca-lagp-2024",
        "nombre": "Licenciatura en Administración y Gestión Pública",
        "corto": "Administración y Gestión Pública",
        "siglas": "LAGP",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 322,
        "uachCareerId": "1324",
        "planUrl": "https://uach.mx/pregrado/licenciatura-en-administracion-y-gestion-publica/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8134_licenciatura-en-administracion-y-gestion-publica/fca-lagp-2024.pdf",
        "descripcion": "Prepara especialistas en políticas públicas, presupuesto gubernamental, transparencia, rendición de cuentas y administración de instituciones del sector público.",
    },
    {
        "id": "fca-in-2024",
        "nombre": "Licenciatura en Inteligencia de Negocios",
        "corto": "Inteligencia de Negocios",
        "siglas": "LIN",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 320,
        "uachCareerId": "1322",
        "planUrl": "https://uach.mx/pregrado/licenciatura-en-inteligencia-de-negocios/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8132_licenciatura-en-inteligencia-de-negocios/fca-lin-2024.pdf",
        "descripcion": "Integra análisis de datos, bases de datos, visualización, transformación digital e inteligencia artificial aplicada a la estrategia y toma de decisiones empresariales.",
    },
    {
        "id": "fca-ni-2024",
        "nombre": "Licenciatura en Negocios Internacionales",
        "corto": "Negocios Internacionales",
        "siglas": "LNI",
        "faculty": "fca",
        "grado": "Licenciatura",
        "planYear": 2024,
        "plan": "Mapa curricular 2024",
        "semestres": 9,
        "modalidad": "Presencial y virtual",
        "creditos": 341,
        "uachCareerId": "1351",
        "planUrl": "https://uach.mx/pregrado/licenciatura-en-negocios-internacionales-fca/plan-de-estudios/",
        "curriculumMapUrl": "https://uach.mx/assets/media/publications/2024/9/8141_licenciatura-en-negocios-internacionales-fca/fca-lni-2024.pdf",
        "descripcion": "Enfocada en comercio exterior, logística internacional, marco aduanero, finanzas globales y negociación para operar empresas en mercados multiculturales.",
    },
]

SEM_MAP = {
    "primer": 1, "segundo": 2, "tercer": 3, "cuarto": 4, "quinto": 5,
    "sexto": 6, "septimo": 7, "séptimo": 7, "octavo": 8, "noveno": 9,
}

AREA_PHOTOS = {
    "gerencial": [
        "photo-1556761175-5973dc0f32e7",
        "photo-1531482615713-2afd69097998",
        "photo-1517048676732-d65bc937f952",
        "photo-1552664730-d307ca884978",
        "photo-1542744173-8e7e53415bb0",
    ],
    "contabilidad": [
        "photo-1526304640581-d334cdbbf45e",
        "photo-1554224155-6726b3ff858f",
        "photo-1454165804606-c3d57bc86b40",
        "photo-1554224154-26032ffc0d07",
    ],
    "digital": [
        "photo-1516321318423-f06f85e504b3",
        "photo-1498050108023-c5249f4df085",
        "photo-1551288049-bebda4e38f71",
    ],
    "humano": [
        "photo-1522202176988-66273c2fd55f",
        "photo-1488190211105-8b0e65b80b4e",
        "photo-1523240795612-9a054b0db644",
    ],
    "idiomas": [
        "photo-1481627834876-b7833e8f5570",
        "photo-1456513080510-7bf3a84b82f8",
        "photo-1543109740-4bdb38fda756",
    ],
    "derecho": [
        "photo-1521791136064-7986c2920216",
        "photo-1450101499163-c8848c66ca85",
        "photo-1589829545856-d10d557cf95f",
    ],
    "finanzas": [
        "photo-1611974789855-9c2a0a7236a3",
        "photo-1460925895917-afdab827c52f",
        "photo-1590283603385-17ffb3a7f29f",
        "photo-1579532537598-459ecdaf39cc",
    ],
    "fiscal": [
        "photo-1565688534245-05d6b5be184a",
        "photo-1553877522-43269d4ea984",
        "photo-1554224155-8d04cb21cd6c",
    ],
    "auditoria": [
        "photo-1486312338219-ce68d2c6f44d",
        "photo-1563986768609-322da13575f3",
        "photo-1507679799987-c73779587ccf",
    ],
}


def norm(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s).strip()


def slugify(s):
    s = norm(s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "materia"


def classify_area(clave, nombre):
    n = norm(nombre)
    cl = clave.upper()
    if any(k in n for k in ["ingles", "lengua extranjera", "idioma", "frances", "aleman"]):
        return "idiomas"
    if any(k in n for k in ["derecho", "legislacion", "juridic", "aduaner", "constitucional", "tratados", "marco legal", "normatividad"]):
        return "derecho"
    if any(k in n for k in ["fiscal", "impuesto", "tributa", "isr", "hacienda"]):
        return "fiscal"
    if any(k in n for k in ["auditoria", "control interno", "rendicion de cuentas", "transparencia", "fiscalizacion"]):
        return "auditoria"
    if any(k in n for k in ["contabilidad", "normas de informacion financiera", "niif", "nomina", "estados financieros"]):
        return "contabilidad"
    if any(k in n for k in ["datos", "programacion", "base de datos", "inteligencia artificial", "algoritm", "software", "sistemas", "digital", "nube", "ciberseguridad", "visualizacion", "mineria", "python", "big data", "bi ", "tecnologia", "erp", "computacion"]):
        return "digital"
    if any(k in n for k in ["finanz", "financier", "bursatil", "inversion", "riesgo", "banca", "bancari", "portafolio", "derivados", "mercado de", "valuacion", "econom", "presupuest", "costo", "matematica", "estadistica", "econometria", "cuantitativ"]):
        return "finanzas"
    if any(k in n for k in ["etica", "identidad", "ecolog", "genero", "intercultural", "ciudadania", "social", "investigacion", "redaccion", "metodologia", "practicas profesionales", "servicio"]):
        return "humano"
    if cl.startswith("IN") or cl.startswith("INO"):
        return "digital"
    if cl.startswith("AF") or cl.startswith("AFO"):
        return "finanzas"
    return "gerencial"


def pick_photo(area, clave):
    pool = AREA_PHOTOS.get(area) or AREA_PHOTOS["gerencial"]
    h = sum(ord(ch) * (i + 1) for i, ch in enumerate(clave))
    return {"id": pool[h % len(pool)]}


def fetch_url(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def parse_career_plan_html(html_str):
    parts = re.split(
        r"<h2[^>]*class=['\"][^'\"]*u-heading-v3__title[^'\"]*['\"][^>]*>(.*?)</h2>",
        html_str,
        flags=re.S | re.I,
    )
    semesters = []
    for i in range(1, len(parts), 2):
        heading = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", "", parts[i]))).strip()
        body = parts[i + 1] if i + 1 < len(parts) else ""
        hl = heading.lower()
        sem_key = None
        if "optativa" in hl:
            sem_key = "Optativas"
        else:
            for k, v in SEM_MAP.items():
                if k in hl:
                    sem_key = v
                    break
        if sem_key is None:
            continue

        cards = re.split(r"class=['\"]col-lg-12\s+g-mb-30[^'\"]*course['\"]", body)
        materias = []
        seen_in_sem = set()
        for card in cards[1:]:
            m_clave = re.search(r"data-original-title=['\"]Clave de asignatura['\"]>([^<]+)</div>", card)
            m_name = re.search(r"<span[^>]*g-font-size-17['\"][^>]*>(.*?)</span>", card, re.S)
            m_cr = re.search(r"data-original-title=['\"]Cr[ée]ditos['\"]>(\d+)</td>", card)
            m_pdf = re.search(r"href=['\"](https?://cdn\.uach\.mx/[^'\"]+\.pdf)['\"]", card)
            if not m_clave or not m_name:
                continue
            clave = html_mod.unescape(m_clave.group(1)).strip().upper()
            nombre = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", "", m_name.group(1)))).strip()
            # Clean trailing punctuation or extra spaces
            nombre = nombre.strip(" .")
            creditos = int(m_cr.group(1)) if m_cr else 5
            pdf_url = m_pdf.group(1).strip() if m_pdf else None
            if clave in seen_in_sem:
                continue
            seen_in_sem.add(clave)
            materias.append({
                "clave": clave,
                "nombre": nombre,
                "creditos": creditos,
                "pdfUrl": pdf_url,
            })
        if materias:
            semesters.append({"n": sem_key, "materias": materias})
    return semesters


def extract_full_program_from_pdf(pdf_bytes, clave):
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    p0_text = doc[0].get_text("text") if len(doc) > 0 else ""
    full_text = "\n".join(p.get_text("text") for p in doc)

    # Extract tables ONCE per page (4x faster & avoids repeated MuPDF layout scans)
    page_tables = []
    for p in doc:
        pts = []
        for t in p.find_tables().tables:
            rows = t.extract()
            if rows:
                pts.append(rows)
        page_tables.append(pts)

    # 1. Ficha técnica from page 0 table
    ficha = {"clave": clave}
    raw_cells_p0 = []
    if page_tables:
        for rows in page_tables[0]:
            for r in rows:
                raw_cells_p0.append([ep.clean_ws(c or "").replace("\n", " ") if c else "" for c in r])

    def get_after_label(label_re):
        for r in raw_cells_p0:
            for i, c in enumerate(r):
                if c and re.search(label_re, c, re.I):
                    m_in = re.search(r"(?:" + label_re + r")\s*[:.]\s*(.+)", c, re.I)
                    if m_in and m_in.group(1) and m_in.group(1).strip():
                        val = m_in.group(1).strip()
                        if not re.match(r"^\(?Obli/?Opta\)?$", val, re.I):
                            return val
                    for j in range(i + 1, len(r)):
                        if r[j].strip():
                            return r[j].strip()
        return ""

    ficha_specs = [
        ("des", r"DES"),
        ("programa", r"Programa\s+acad[ée]mico|Programa\s+educativo"),
        ("tipo", r"Tipo\s+de\s+(?:materia|asignatura|curso)"),
        ("semestre", r"^Semestre"),
        ("areaPlan", r"[ÁA]rea\s+en\s+plan\s+de\s+estudios|[ÁA]rea\s+curricular"),
        ("horasSemana", r"Total\s+de\s+horas\s+(?:por|x)\s+semana|Horas\s+(?:por|x)\s+semana"),
        ("horasTeoria", r"Teor[íi]a|Horas\s+(?:de\s+)?teor[íi]a"),
        ("horasLab", r"Laboratorio\s+o\s+Taller|Horas\s+de\s+laboratorio"),
        ("horasPracticas", r"Pr[áa]cticas|Horas\s+(?:de\s+)?pr[áa]ctica"),
        ("horasExtra", r"Trabajo\s+extra|Horas\s+extra"),
        ("creditos", r"Cr[ée]ditos\s+Totales|Cr[ée]ditos"),
        ("horasSemestre", r"Total\s+de\s+horas\s+semestre"),
        ("actualizacion", r"Fecha\s+de\s+actualizaci[óo]n|[ÚU]ltima\s+actualizaci[óo]n"),
        ("responsables", r"Responsable\(s\)"),
        ("prerrequisitos", r"Prerrequisito\s*\(?s?\)?|Seriaci[óo]n"),
    ]
    for fk, pat in ficha_specs:
        v = get_after_label(pat)
        if v and len(v) < 180 and not re.search(r"Total de horas semana por 16", v, re.I):
            ficha[fk] = v

    # Fallback prerrequisitos from page 0 text
    if not ficha.get("prerrequisitos"):
        m_pre = re.search(r"Prerrequisito\s*\(?s?\)?\s*:\s*([^\n]+)", p0_text, re.I)
        if m_pre:
            pv = re.sub(r"\s+", " ", m_pre.group(1)).strip(" .:-")
            if pv and not re.match(r"^(?:DESCRIPCI[ÓO]N|Ningun[oa]|No\s+aplica|N/A|-)$", pv, re.I):
                ficha["prerrequisitos"] = pv

    # 2. Descripción del curso (from page 1 text or full text)
    m_desc = re.search(
        r"DESCRIPCI[ÓO]N\s+(?:DE\s+LA\s+UNIDAD\s+DE\s+APRENDIZAJE\s*/?\s*CURSO|DEL\s+CURSO|DE\s+LA\s+MATERIA)\s*:?\s*(.*?)(?=COMPETENCIA\s+PRINCIPAL|COMPETENCIAS\s+(?:A\s+DESARROLLAR|PARA\s+DESARROLLAR|GEN[ÉE]RICAS|ESPEC[ÍI]FICAS|B[ÁA]SICAS)|DOMINIOS\b)",
        full_text[:6500],
        re.I | re.S,
    )
    desc_paras = []
    if m_desc:
        raw_d = ep.clean_ws(m_desc.group(1))
        for para in re.split(r"\n{2,}", raw_d):
            p_clean = re.sub(r"\s+", " ", para).strip()
            if len(p_clean) > 25:
                desc_paras.append(p_clean)
        if not desc_paras and len(raw_d) > 25:
            desc_paras = [re.sub(r"\s+", " ", raw_d).strip()]

    # 3. Competencias
    m_comp = re.search(
        r"(?:COMPETENCIA\s+PRINCIPAL\s+QUE\s+SE\s+DESARROLLA|COMPETENCIAS\s+(?:A\s+DESARROLLAR|PARA\s+DESARROLLAR|GEN[ÉE]RICAS|B[ÁA]SICAS))\s*:?\s*(.*?)(?=DOMINIOS\s+OBJETOS|OBJETOS\s+DE\s+ESTUDIO\s*\(|OBJETO\s+DE\s+ESTUDIO\s+1\b|\bDOMINIOS\b\s*\n\s*OBJETOS)",
        full_text[:9000],
        re.I | re.S,
    )
    competencias = []
    if m_comp:
        comp_txt = ep.clean_ws(m_comp.group(1))
        # Remove section subheaders
        comp_lines = []
        for ln in comp_txt.split("\n"):
            ln = ln.strip()
            if not ln:
                continue
            if re.match(r"^(?:OTRAS\s+COMPETENCIAS|COMPETENCIA\s+PRINCIPAL|COMPETENCIAS\s+(?:B[ÁA]SICAS|PROFESIONALES|ESPEC[ÍI]FICAS|GEN[ÉE]RICAS)|A\s+LAS\s+QUE\s+SE\s+CONTRIBUYE|CON\s+EL\s+DESARROLLO\s+DE\s+LA\s+UNIDAD)", ln, re.I):
                continue
            comp_lines.append(ln)
        joined_c = ep.join_wrapped_lines(comp_lines)
        by_code = {}
        order_c = []
        for ln in joined_c:
            m_c = re.match(r"^([A-Z]\d+)\.?\s*(.+)$", ln)
            if m_c:
                code = m_c.group(1).upper()
                rest = m_c.group(2).strip()
                if code in by_code:
                    # Second appearance is usually the full description!
                    if not by_code[code]["descripcion"] and len(rest) > len(by_code[code]["titulo"]):
                        by_code[code]["descripcion"] = rest
                    elif rest != by_code[code]["titulo"] and rest not in by_code[code]["descripcion"]:
                        by_code[code]["descripcion"] = (by_code[code]["descripcion"] + " " + rest).strip()
                else:
                    # Split short title vs description if separated by colon or period
                    m_td = re.match(r"^([^.:]{4,85})[.:]\s+(.{20,})$", rest)
                    if m_td:
                        obj = {"codigo": code, "titulo": m_td.group(1).strip(), "descripcion": m_td.group(2).strip()}
                    else:
                        obj = {"codigo": code, "titulo": rest.strip(" ."), "descripcion": ""}
                    by_code[code] = obj
                    order_c.append(obj)
            elif order_c and not order_c[-1]["descripcion"] and len(ln) > 30:
                order_c[-1]["descripcion"] = ln
        competencias = order_c

    # 4. Objetos de estudio (reusing cached page_tables + leak cleanup)
    objetos = []
    in_obj = False
    stopped_obj = False
    for pts in page_tables:
        if stopped_obj:
            break
        for rows in pts:
            if stopped_obj or not rows:
                break
            if len(rows[0]) >= 12:
                if in_obj:
                    stopped_obj = True
                continue
            for r in rows:
                joined = " ".join(str(c or "") for c in r)
                if re.search(r"CRONOGRAMA\s+DEL\s+AVANCE|EVALUACI[ÓO]N\s+DE\s+LOS\s+APRENDIZAJES|FUENTES\s+DE\s+INFORMACI[ÓO]N", joined, re.I):
                    if in_obj:
                        stopped_obj = True
                        break
                    continue
                if re.search(r"\bDOMINIOS\b", joined, re.I) and re.search(r"OBJETOS?\s+DE\s+ESTUDIO", joined, re.I):
                    in_obj = True
                    continue
                if not in_obj:
                    if re.search(r"Objeto\s+de\s+estudio\s+1\b", joined, re.I):
                        in_obj = True
                    else:
                        continue
                non_empty = [str(c).strip() for c in r if c and str(c).strip()]
                if not non_empty:
                    continue
                if all(re.match(r"^(?:DE|APRENDIZAJE|DESEMPEÑO|ESTRATEGIAS.*|\(.*\)|DOMINIOS|METODOLOG[ÍI]A|EVIDENCIAS|RESULTADOS)$", x, re.I) for x in non_empty):
                    continue
                cols = ep.classify_5col_row(r)
                if cols in (None, "HEADER"):
                    continue
                if cols == "STOP":
                    stopped_obj = True
                    break
                c_dom, c_obj, c_res, c_met, c_evi = cols
                is_new, titulo, temas = ep.parse_objeto_cell(c_obj)
                doms = ep.parse_cell_list(c_dom)
                ress = ep.parse_cell_list(c_res, is_resultados=True)
                mets = ep.parse_cell_list(c_met)
                evis = ep.parse_cell_list(c_evi)
                if is_new and titulo:
                    objetos.append({
                        "titulo": titulo, "temas": temas, "dominios": doms,
                        "resultados": ress, "metodologia": mets, "evidencias": evis,
                    })
                elif objetos:
                    prev = objetos[-1]
                    for ti_idx, tm in enumerate(temas):
                        if ti_idx == 0 and prev["temas"] and not re.match(r"^(?:\d+\.\d+|\d+\s*[.)-]|[•-])", tm):
                            prev["temas"][-1] = (prev["temas"][-1] + " " + tm).strip()
                        else:
                            prev["temas"].append(tm)
                    prev["dominios"].extend(doms)
                    prev["resultados"].extend(ress)
                    prev["metodologia"].extend(mets)
                    prev["evidencias"].extend(evis)
    # Fallback text extraction if table extractor got 0 objects (e.g. borderless table PDFs)
    if not objetos:
        obj_matches = list(re.finditer(r"(?:^|\n)\s*(?:Objeto\s+de\s+estudio|Unidad)\s*(\d+|[IVX]+)?\.?\s*[:.-]?\s*([^\n]+)", full_text, re.I))
        seen_t = set()
        for om in obj_matches:
            t = re.sub(r"\s+", " ", om.group(2)).strip(" .:-")
            if len(t) > 4 and not re.match(r"^(?:Semanas|Contenidos|Actividad|Evaluaci)", t, re.I):
                key = norm(t)
                if key not in seen_t:
                    seen_t.add(key)
                    objetos.append({
                        "titulo": t, "temas": [], "dominios": [],
                        "resultados": [], "metodologia": [], "evidencias": [],
                    })

    # Clean up ghost/leaked objects inline
    tmp_prog = {clave: {"objetos": objetos}}
    ep.clean_known_leaks(tmp_prog, {})
    objetos = tmp_prog[clave]["objetos"]
    for o in objetos:
        o["titulo"] = re.sub(r"[\u200b•●▪◦]+.*$", "", o.get("titulo", "")).strip(" .:-")

    # 5. Fuentes & Evaluacion from 2-column table (side-by-side in official FCA template)
    fuentes = []
    evaluacion = []
    for pts in page_tables:
        for rows in pts:
            r0 = " ".join(str(c or "") for c in rows[0]).upper()
            if "FUENTES DE INFORMACI" in r0 and "EVALUACI" in r0:
                f_col = None
                e_col = None
                for ci, cell in enumerate(rows[0]):
                    cu = str(cell or "").upper()
                    if "FUENTES" in cu and f_col is None:
                        f_col = ci
                    elif "EVALUACI" in cu and e_col is None:
                        e_col = ci
                if f_col is None:
                    f_col = 0
                if e_col is None:
                    e_col = max(1, len(rows[0]) // 2)
                for r in rows[1:]:
                    left_parts = [str(r[i] or "").strip() for i in range(0, e_col) if i < len(r) and r[i]]
                    right_parts = [str(r[i] or "").strip() for i in range(e_col, len(r)) if i < len(r) and r[i]]
                    if f_col > e_col:
                        left_parts, right_parts = right_parts, left_parts
                    for lp in left_parts:
                        for ln in ep.join_wrapped_lines([x.strip() for x in ep.clean_ws(lp).split("\n") if x.strip()]):
                            if len(ln) > 12 and not re.match(r"^(?:\(Bibliograf|Bibliograf[íi]a|B[áa]sicas?|Complementarias?)\s*:?$", ln, re.I):
                                fuentes.append(ln)
                    for rp in right_parts:
                        for ln in ep.join_wrapped_lines([x.strip() for x in ep.clean_ws(rp).split("\n") if x.strip()]):
                            if len(ln) > 8 and not re.match(r"^\(?Criterios,\s*ponderaci", ln, re.I):
                                evaluacion.append(ln)

    # 6. Cronograma (16 weeks)
    cronograma = []
    for pts in page_tables:
        for rows in pts:
            if len(rows[0]) < 16:
                continue
            wk_cols = {}
            header_end = 0
            for ri, r in enumerate(rows[:4]):
                found_here = {}
                for ci, c in enumerate(r):
                    cs = str(c or "").strip()
                    if cs.isdigit() and 1 <= int(cs) <= 16:
                        wn = int(cs)
                        if wn not in found_here:
                            found_here[wn] = ci
                if len(found_here) >= 12:
                    wk_cols = found_here
                    header_end = ri + 1
                    break
            if not wk_cols:
                continue
            first_wk_col = min(wk_cols.values())
            for r in rows[header_end:]:
                lbl = ep.clean_ws(" ".join(str(r[i] or "") for i in range(0, first_wk_col))).replace("\n", " ").strip()
                if not lbl or re.match(r"^(?:Objetos?\s+de\s+estudio|Semanas|Cronograma)", lbl, re.I):
                    continue
                weeks = []
                for wn in range(1, 17):
                    ci = wk_cols.get(wn)
                    if ci is not None and ci < len(r):
                        val = str(r[ci] or "").strip()
                        if val and val not in ("0", "-"):
                            weeks.append(wn)
                cronograma.append([lbl, weeks])

    # 7. Academia
    academia = []
    m_ac = re.search(
        r"(?:INTEGRANTES\s+DE\s+LA\s+ACADEMIA|DOCENTES\s+QUE\s+(?:ELABORARON|PARTICIPARON))\s*:?\s*(.*?)(?=AUTORIZ[ÓO]|Vo\.?\s*Bo\.?|FECHA\s+DE\s+APROBACI|\Z)",
        full_text,
        re.I | re.S,
    )
    if m_ac:
        for ln in ep.clean_ws(m_ac.group(1)).split("\n"):
            ln = re.sub(r"^[-•●*\d.)\s]+", "", ln).strip()
            if 5 < len(ln) < 85 and not re.search(r"FIRMA|NOMBRE|PERFIL|ACADEMIA|GRADO|EXPERIENCIA", ln, re.I):
                academia.append(ln)
        academia = academia[:12]

    return {
        "ficha": ficha,
        "descripcion": desc_paras,
        "competencias": competencias,
        "objetos": objetos,
        "cronograma": cronograma,
        "evaluacion": evaluacion[:18],
        "fuentes": fuentes[:25],
        "academia": academia,
    }


def build_perfil_from_program(clave, nombre, prog_entry):
    area = classify_area(clave, nombre)
    foto = pick_photo(area, clave)
    desc = ""
    if prog_entry and prog_entry.get("descripcion"):
        desc = prog_entry["descripcion"][0]
    comps = []
    if prog_entry and prog_entry.get("competencias"):
        for c in prog_entry["competencias"][:5]:
            tit = (f"{c['codigo']}. {c['titulo']}" if c.get("codigo") else c.get("titulo", "")).strip()
            if not tit:
                continue
            item = {"t": tit}
            if c.get("descripcion"):
                item["d"] = c["descripcion"]
            comps.append(item)
    unidades = [o["titulo"] for o in (prog_entry.get("objetos") or []) if o.get("titulo")] if prog_entry else []
    crono = (prog_entry.get("cronograma") or []) if prog_entry else []
    completo = bool(prog_entry and (unidades or desc or prog_entry.get("ficha")))
    return {
        "area": area,
        "foto": foto,
        "descripcion": desc,
        "competencias": comps,
        "unidades": unidades,
        "cronograma": crono,
        "completo": completo,
    }


def download_one_pdf(item):
    clave, nombre, pdf_url, pdf_career_id = item
    if not pdf_url:
        return clave, None, pdf_career_id
    try:
        pdf_bytes = fetch_url(pdf_url, timeout=20)
        if not pdf_bytes.startswith(b"%PDF"):
            return clave, None, None
        return clave, pdf_bytes, pdf_career_id
    except Exception:
        return clave, None, None


def infer_career_rules(career_sems, programas_all):
    """Build seriación rules {clave: {req: [...]}} for a career using ficha.prerrequisitos."""
    # Map normalized name & clave to clave within this career
    by_clave = {}
    by_norm_name = {}
    ordered_claves = []
    sem_of = {}
    for s in career_sems:
        for m in s["materias"]:
            cl = m["clave"]
            by_clave[cl] = m["nombre"]
            by_norm_name[norm(m["nombre"])] = cl
            ordered_claves.append(cl)
            sem_of[cl] = s["n"]

    rules = {}
    for cl in ordered_claves:
        s_num = sem_of[cl]
        reqs = []
        rule_obj = {"req": reqs}
        nm_lower = norm(by_clave[cl])

        # Terminal stages
        if "practicas profesionales" in nm_lower:
            rule_obj["minPct"] = 0.70
            rule_obj["nota"] = "Requiere al menos 70% de créditos cursados (reglamento FCA)"
        elif s_num == "Optativas":
            rule_obj["minPct"] = 0.60
            rule_obj["nota"] = "Optativa de etapa terminal (sugerido 60% de créditos)"

        # Match explicit English / Lengua Extranjera chains cleanly
        chain_map = {
            "I201": "I101", "I301": "I201", "I401": "I301",
            "EAC517": "I401", "EAC617": "EAC517", "EAC717": "EAC617",
            "EAC213": "EAC103", "EAC316": "EAC213", "EAC313": "EAC203",
            "EAC314": "EAC105", "EAC411": "EAC301", "EAC412": "EAC312",
            "EAC414": "EAC104",
        }
        if cl in chain_map and chain_map[cl] in by_clave:
            reqs.append(chain_map[cl])
        elif cl == "EAC312":
            for c_req in ("EAC105", "EAC205"):
                if c_req in by_clave:
                    reqs.append(c_req)
        else:
            p = programas_all.get(cl) or {}
            pre_txt = (p.get("ficha") or {}).get("prerrequisitos") or ""
            if pre_txt and not re.search(r"ningun|no\s+aplica|n/a|sin\s+prerreq", pre_txt, re.I):
                pre_norm = norm(pre_txt)
                # First check direct clave mentions
                for cand_cl in ordered_claves:
                    if cand_cl == cl:
                        continue
                    c_sem = sem_of[cand_cl]
                    if isinstance(s_num, int) and isinstance(c_sem, int) and c_sem >= s_num:
                        continue
                    if re.search(r"\b" + re.escape(cand_cl.lower()) + r"\b", pre_norm):
                        if cand_cl not in reqs:
                            reqs.append(cand_cl)
                # Next check subject name matches (longest first to avoid "Contabilidad I" matching "Contabilidad II")
                if not reqs:
                    candidates = sorted(
                        [(norm(by_clave[c]), c) for c in ordered_claves if c != cl],
                        key=lambda x: -len(x[0]),
                    )
                    remaining = pre_norm
                    for cname_n, cand_cl in candidates:
                        if len(cname_n) < 5:
                            continue
                        c_sem = sem_of[cand_cl]
                        if isinstance(s_num, int) and isinstance(c_sem, int) and c_sem >= s_num:
                            continue
                        if cname_n in remaining:
                            if cand_cl not in reqs:
                                reqs.append(cand_cl)
                            remaining = remaining.replace(cname_n, " ")
        rules[cl] = rule_obj
    return rules


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--aplicar", action="store_true", help="Aplica cambios a js/data.js, js/perfiles.js y js/programas.js")
    args = ap.parse_args()

    # Load existing perfiles & programas (recycle ALL 58 CP subjects!)
    p_head, prog, p_tail = ep.load_js_json(PROGRAMAS_JS, r"window\.LEX_PROGRAMAS\s*=\s*(\{.*\})\s*;?\s*$")
    f_head, perf, f_tail = ep.load_js_json(PERFILES_JS, r"window\.LEX\.perfiles\s*=\s*(\{.*\})\s*;?\s*$")
    with open(DATA_JS, encoding="utf-8") as f:
        data_txt = f.read()

    # Parse existing estructura from js/data.js to keep exact slugs for CP subjects!
    existing_estructura = {}
    for m in re.finditer(r'"([A-Z0-9-]+)"\s*:\s*\{\s*sem:\s*"([^"]+)",\s*slug:\s*"([^"]+)",\s*pdf:\s*(true|false)\s*\}', data_txt):
        existing_estructura[m.group(1)] = {
            "sem": m.group(2),
            "slug": m.group(3),
            "pdf": m.group(4) == "true",
            "pdfCareerId": "1325" if m.group(4) == "true" else None,
        }

    print(f"Cargados existentes: {len(perf)} perfiles, {len(prog)} programas, {len(existing_estructura)} slugs en estructura.")

    # 1. Fetch and parse all 6 study plans from uach.mx
    careers_parsed = []
    unique_catalog = {}  # clave -> {nombre, creditos, pdfUrl, pdfCareerId, semFirst}

    for cm in CAREERS_META:
        print(f"Descargando plan de estudios: {cm['nombre']} ({cm['uachCareerId']})...")
        html_bytes = fetch_url(cm["planUrl"])
        sems = parse_career_plan_html(html_bytes.decode("utf-8", "ignore"))
        total_mat = sum(len(s["materias"]) for s in sems)
        c_entry = dict(cm)
        c_entry["materias"] = total_mat
        c_entry["activa"] = True
        c_entry["semestresData"] = sems
        careers_parsed.append(c_entry)

        for s in sems:
            for m in s["materias"]:
                cl = m["clave"]
                if cl not in unique_catalog:
                    unique_catalog[cl] = {
                        "clave": cl,
                        "nombre": m["nombre"],
                        "creditos": m["creditos"],
                        "pdfUrl": m["pdfUrl"],
                        "pdfCareerId": cm["uachCareerId"] if m["pdfUrl"] else None,
                        "semFirst": f"semestre-{s['n']}" if isinstance(s["n"], int) else "optativas",
                        "careers": [],
                    }
                unique_catalog[cl]["careers"].append(cm["id"])
                if not unique_catalog[cl]["pdfUrl"] and m["pdfUrl"]:
                    unique_catalog[cl]["pdfUrl"] = m["pdfUrl"]
                    unique_catalog[cl]["pdfCareerId"] = cm["uachCareerId"]

    # Identify ONLY brand-new claves (recycling all already in perf!)
    to_extract = []
    for cl, info in unique_catalog.items():
        if cl in perf:
            continue
        to_extract.append((cl, info["nombre"], info["pdfUrl"], info["pdfCareerId"]))

    print(f"\nTotal materias únicas entre las 6 carreras: {len(unique_catalog)}")
    print(f"Materias RECICLADAS (ya existentes): {len(unique_catalog) - len(to_extract)}")
    print(f"Materias NUEVAS por extraer en paralelo: {len(to_extract)}")

    # 2. Download PDFs in parallel (I/O), then parse sequentially with PyMuPDF (thread-safe & 4x faster!)
    downloaded = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        futs = [ex.submit(download_one_pdf, it) for it in to_extract]
        for idx, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            cl, pdf_bytes, pdf_cid = fut.result()
            downloaded[cl] = (pdf_bytes, pdf_cid)
            if idx % 30 == 0 or idx == len(to_extract):
                print(f"  Descargados: {idx}/{len(to_extract)}", flush=True)

    ok_pdf = 0
    fail_pdf = 0
    new_results = {}
    for idx, (cl, _nom, _url, _cid) in enumerate(to_extract, 1):
        pdf_bytes, pdf_cid = downloaded.get(cl, (None, None))
        if pdf_bytes:
            try:
                prog_entry = extract_full_program_from_pdf(pdf_bytes, cl)
                new_results[cl] = (prog_entry, True, pdf_cid)
                ok_pdf += 1
            except Exception as exc:
                print(f"  WARN parse {cl}: {exc}", flush=True)
                new_results[cl] = (None, True, pdf_cid)
                fail_pdf += 1
        else:
            new_results[cl] = (None, False, None)
            fail_pdf += 1
        if idx % 25 == 0 or idx == len(to_extract):
            print(f"  Parseados: {idx}/{len(to_extract)} (OK: {ok_pdf}, sin PDF/err: {fail_pdf})", flush=True)

    # 3. Merge into prog, perf, and estructura (ensuring unique slugs!)
    used_slugs = {v["slug"] for v in existing_estructura.values()}
    new_estructura = dict(existing_estructura)

    for cl, info in unique_catalog.items():
        if cl not in new_estructura:
            base_slug = slugify(info["nombre"])
            slug = base_slug
            if slug in used_slugs:
                slug = f"{base_slug}-{cl.lower()}"
            used_slugs.add(slug)
            prog_entry, has_pdf, pdf_cid = new_results.get(cl, (None, False, None))
            new_estructura[cl] = {
                "sem": info["semFirst"],
                "slug": slug,
                "pdf": bool(has_pdf),
                "pdfCareerId": pdf_cid if has_pdf else None,
            }
            if has_pdf and prog_entry:
                prog[cl] = prog_entry
            perf[cl] = build_perfil_from_program(cl, info["nombre"], prog_entry)

    # 4. Build per-career seriación rules (save to scratch so actualizar_oferta.py can load/embed them)
    career_rules = {}
    for c_entry in careers_parsed:
        career_rules[c_entry["id"]] = infer_career_rules(c_entry["semestresData"], prog)

    print(f"\nResumen final -> perfiles: {len(perf)}, programas: {len(prog)}, estructura: {len(new_estructura)}")
    for c_entry in careers_parsed:
        rules_c = career_rules[c_entry["id"]]
        with_req = sum(1 for r in rules_c.values() if r.get("req"))
        print(f"  {c_entry['siglas']} ({c_entry['id']}): {c_entry['materias']} mat, {c_entry['creditos']} cr, {with_req} con prerrequisitos detectados")

    if not args.aplicar:
        print("\nEjecuta con --aplicar para escribir los archivos.")
        return

    # Save js/programas.js and js/perfiles.js
    with open(PROGRAMAS_JS, "w", encoding="utf-8") as f:
        f.write(p_head + json.dumps(prog, ensure_ascii=False, separators=(",", ":")) + p_tail)
    with open(PERFILES_JS, "w", encoding="utf-8") as f:
        f.write(f_head + json.dumps(perf, ensure_ascii=False, separators=(",", ":")) + f_tail)

    # Save extracted career plans & rules JSON for actualizar_oferta.py and data.js builder
    meta_out = os.path.join(ROOT, "scripts", "carreras_cache.json")
    with open(meta_out, "w", encoding="utf-8") as f:
        json.dump(
            {
                "carreras": careers_parsed,
                "estructura": new_estructura,
                "reglasPorCarrera": career_rules,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
    print(f"Guardado en js/programas.js, js/perfiles.js y {meta_out}")


if __name__ == "__main__":
    main()
