/* Datos del sitio. Fuente del plan: uach.mx · Plan de Estudios Contador Público (2024).
   Por motivos legales y de derechos de autor, no se alojan PDFs de la UACH en el repositorio:
   todos los documentos oficiales redirigen a los servidores oficiales de la universidad. */
window.LEX = {
  /* Milisegundos que se muestra el esqueleto al abrir cada apartado (0 para quitarlo) */
  demora: 450,
  contacto: "contacto.lexmind@gmail.com",

  /* Genera dinámicamente la URL oficial de la carta descriptiva (cdn.uach.mx) */
  buildSubjectPdfUrl: function (career, subjectCode) {
    var faculty = String(career.faculty).trim().toLowerCase();
    var code = String(subjectCode).trim().toUpperCase();
    return "https://cdn.uach.mx/pe/" + career.planYear + "/" + faculty + "/" + career.uachCareerId + "/" + code + ".pdf";
  },

  carrera: {
    id: "fca-cp-2024",
    nombre: "Contador Público",
    grado: "Licenciatura",
    faculty: "fca",
    planYear: 2024,
    uachCareerId: "1325",
    plan: "Mapa curricular 2024",
    semestres: 9,
    creditos: 341,
    materias: 58,
    curriculumMapUrl: "https://uach.mx/assets/media/publications/2024/9/8130_licenciatura-como-contador-publico/fca-cp-2024.pdf",
    schedulesPageUrl: "https://uach.mx/fca/reingreso-de-licenciatura/",
    currentSchedulePdfUrl: "https://uach.mx/assets/media/publications/2023/6/5902_reingreso-de-licenciatura/Grupo_Reingreso_PRESENCIAL_A-D-26.pdf",
    currentScheduleLabel: "Semestre Ago–Dic 2026 (Presencial)"
  },

  /* Pregrado de la FCA (catálogo con IDs conocidos del Plan 2024). Solo Contador Público tiene plan y guías cargados. */
  carreras: [
    {
      id: "fca-cp-2024",
      nombre: "Contador Público",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Mapa curricular 2024",
      semestres: 9,
      modalidad: "Presencial y virtual",
      creditos: 341,
      materias: 58,
      uachCareerId: "1325",
      curriculumMapUrl: "https://uach.mx/assets/media/publications/2024/9/8130_licenciatura-como-contador-publico/fca-cp-2024.pdf",
      descripcion: "Forma profesionistas en contabilidad financiera, auditoría, impuestos, costos y control interno para la toma de decisiones en organizaciones públicas y privadas.",
      activa: true
    },
    {
      id: "fca-lae-2024",
      nombre: "Licenciatura en Administración de Empresas",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Plan 2024",
      semestres: 9,
      modalidad: "Presencial y virtual",
      creditos: 341,
      materias: null,
      uachCareerId: "1326",
      descripcion: "Enfocada en la dirección estratégica, gestión del talento humano, mercadotecnia, operaciones y emprendimiento para impulsar el crecimiento organizacional."
    },
    {
      id: "fca-laf-2024",
      nombre: "Licenciatura en Administración Financiera",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Plan 2024",
      semestres: 9,
      modalidad: "Presencial",
      creditos: null,
      materias: null,
      descripcion: "Orientada al análisis de inversiones, mercados financieros, planeación financiera corporativa, evaluación de proyectos y gestión de riesgos económicos."
    },
    {
      id: "fca-lagp-2024",
      nombre: "Licenciatura en Administración y Gestión Pública",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Plan 2024",
      semestres: 9,
      modalidad: "Presencial",
      creditos: null,
      materias: null,
      descripcion: "Prepara especialistas en políticas públicas, presupuesto gubernamental, transparencia, rendición de cuentas y administración de instituciones del sector público."
    },
    {
      id: "fca-in-2024",
      nombre: "Licenciatura en Inteligencia de Negocios",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Plan 2024",
      semestres: 9,
      modalidad: "Presencial",
      creditos: null,
      materias: null,
      uachCareerId: "1322",
      descripcion: "Integra análisis de datos, bases de datos, visualización, transformación digital e inteligencia artificial aplicada a la estrategia y toma de decisiones empresariales."
    },
    {
      id: "fca-ni-2024",
      nombre: "Licenciatura en Negocios Internacionales",
      faculty: "fca",
      grado: "Licenciatura",
      planYear: 2024,
      plan: "Plan 2024",
      semestres: 9,
      modalidad: "Presencial",
      creditos: null,
      materias: null,
      uachCareerId: "1351",
      descripcion: "Enfocada en comercio exterior, logística internacional, marco aduanero, finanzas globales y negociación para operar empresas en mercados multiculturales."
    }
  ],

  /* Evaluación docente oficial (enlaces directos a Transparencia UACH) */
  evaluacion: {
    fuente: "Sistema Integral de Evaluación a la Docencia por Competencias, UACH",
    unidad: "Facultad de Contaduría y Administración",
    periodos: [
      { id: "ej", nombre: "Enero – Junio 2025", ciclo: "2025-SEM-ENE/JUN", impresion: "24 de noviembre de 2025", pdf: "https://transparencia.uach.mx/evaluaciondoc/conta/ene_jun_2025.pdf" },
      { id: "ad", nombre: "Agosto – Diciembre 2025", ciclo: "2025-SEM-AGO/DIC", impresion: "27 de enero de 2026", pdf: "https://transparencia.uach.mx/evaluaciondoc/conta/ago_dic_2025.pdf" }
    ]
  },

  /* [clave, nombre, créditos] */
  semestres: [
    { n: 1, materias: [
      ["CD-24", "Cultura Digital", 5], ["EAC103", "Contabilidad I", 6], ["EAC104", "Administración", 6],
      ["EAC105", "Matemáticas", 6], ["EAC203", "Introducción al Derecho", 6], ["I101", "Inglés I", 5],
      ["IPP-24", "Identidades personal y profesional", 5]
    ]},
    { n: 2, materias: [
      ["CP216", "Derecho laboral", 6], ["EAC204", "Economía", 6],
      ["EAC205", "Herramientas digitales para el manejo de datos", 6], ["EAC213", "Contabilidad II", 6],
      ["ERS-24", "Ecologización y responsabilidad social", 5], ["I201", "Inglés II", 5],
      ["IIG-24", "Interculturalidades, inclusión y género", 5]
    ]},
    { n: 3, materias: [
      ["EAC301", "Mercadotecnia", 6], ["EAC305", "Lógica computacional", 6], ["EAC312", "Estadística", 6],
      ["EAC313", "Derecho mercantil", 6], ["EAC314", "Matemáticas financieras", 6],
      ["EAC316", "Principios de costos y producción", 6], ["I301", "Inglés III", 5]
    ]},
    { n: 4, materias: [
      ["CP404", "Seguridad social", 6], ["CP413", "Gestión avanzada de costos", 6],
      ["CP415", "Automatización y sistemas contables I", 6], ["EAC411", "Innovación y emprendimiento", 6],
      ["EAC412", "Administración de operaciones", 6], ["EAC414", "Desarrollo de habilidades gerenciales", 6],
      ["I401", "Inglés IV", 5]
    ]},
    { n: 5, materias: [
      ["CP501", "Normas de información financiera I", 6], ["CP502", "Gestión financiera", 6],
      ["CP503", "Derecho fiscal", 6], ["CP504", "Nómina integral", 6],
      ["CP515", "Automatización y sistemas contables II", 6], ["EAC517", "Lengua Extranjera I", 6]
    ]},
    { n: 6, materias: [
      ["CP604", "Diseño y evaluación de control interno", 7], ["CP611", "Normas de información financiera II", 7],
      ["CP612", "Análisis e interpretación de estados financieros", 5], ["CP613", "ISR personas morales", 7],
      ["CP615", "Planeación presupuestal", 7], ["EAC617", "Lengua Extranjera II", 5]
    ]},
    { n: 7, materias: [
      ["CP702", "Contabilidad gubernamental", 5], ["CP711", "Normas de información financiera III", 5],
      ["CP713", "ISR personas físicas", 7], ["CP714", "Fundamentos de auditoría", 7],
      ["CP715", "Contabilidad de sociedades", 7], ["EAC717", "Lengua Extranjera III", 5]
    ]},
    { n: 8, materias: [
      ["CP813", "Impuestos indirectos y tributación especializada", 5], ["CP814", "Auditoría intermedia", 7],
      ["EAC802", "Redacción y herramientas de investigación", 5], ["EAC811", "Desarrollo y creación de empresas", 5]
    ]},
    { n: 9, materias: [
      ["CP903", "Comercio exterior", 5], ["CP907", "Prácticas profesionales", 15], ["CP914", "Auditoría avanzada", 5]
    ]},
    { n: "Optativas", materias: [
      ["CPO808", "Costos para la toma de decisiones", 5], ["CPO902", "Planeación fiscal integral", 5],
      ["CPO903", "Auditoría gubernamental", 5], ["CPO904", "Sistemas ERP", 5],
      ["CPO906", "Normas internacionales de información financiera", 5]
    ]}
  ],

  /* Mapa de slug y disponibilidad de programa oficial en cdn.uach.mx (sin URLs hardcodeadas) */
  estructura: {
    "CD-24": { sem: "semestre-1", slug: "cultura-digital", pdf: true },
    "EAC103": { sem: "semestre-1", slug: "contabilidad-i", pdf: true },
    "EAC104": { sem: "semestre-1", slug: "administracion", pdf: true },
    "EAC105": { sem: "semestre-1", slug: "matematicas", pdf: true },
    "EAC203": { sem: "semestre-1", slug: "introduccion-al-derecho", pdf: true },
    "I101": { sem: "semestre-1", slug: "ingles-i", pdf: true },
    "IPP-24": { sem: "semestre-1", slug: "identidades-personal-y-profesional", pdf: true },
    "CP216": { sem: "semestre-2", slug: "derecho-laboral", pdf: true },
    "EAC204": { sem: "semestre-2", slug: "economia", pdf: true },
    "EAC205": { sem: "semestre-2", slug: "herramientas-digitales-para-el-manejo-de-datos", pdf: true },
    "EAC213": { sem: "semestre-2", slug: "contabilidad-ii", pdf: true },
    "ERS-24": { sem: "semestre-2", slug: "ecologizacion-y-responsabilidad-social", pdf: true },
    "I201": { sem: "semestre-2", slug: "ingles-ii", pdf: true },
    "IIG-24": { sem: "semestre-2", slug: "interculturalidades-inclusion-y-genero", pdf: true },
    "EAC301": { sem: "semestre-3", slug: "mercadotecnia", pdf: true },
    "EAC305": { sem: "semestre-3", slug: "logica-computacional", pdf: true },
    "EAC312": { sem: "semestre-3", slug: "estadistica", pdf: true },
    "EAC313": { sem: "semestre-3", slug: "derecho-mercantil", pdf: true },
    "EAC314": { sem: "semestre-3", slug: "matematicas-financieras", pdf: true },
    "EAC316": { sem: "semestre-3", slug: "principios-de-costos-y-produccion", pdf: true },
    "I301": { sem: "semestre-3", slug: "ingles-3", pdf: true },
    "CP404": { sem: "semestre-4", slug: "seguridad-social", pdf: true },
    "CP413": { sem: "semestre-4", slug: "gestion-avanzada-de-costos", pdf: true },
    "CP415": { sem: "semestre-4", slug: "automatizacion-y-sistemas-contables-i", pdf: true },
    "EAC411": { sem: "semestre-4", slug: "innovacion-y-emprendimiento", pdf: true },
    "EAC412": { sem: "semestre-4", slug: "administracion-de-operaciones", pdf: true },
    "EAC414": { sem: "semestre-4", slug: "desarrollo-de-habilidades-gerenciales", pdf: true },
    "I401": { sem: "semestre-4", slug: "ingles-iv", pdf: true },
    "CP501": { sem: "semestre-5", slug: "normas-de-informacion-financiera-i", pdf: true },
    "CP502": { sem: "semestre-5", slug: "gestion-financiera", pdf: true },
    "CP503": { sem: "semestre-5", slug: "derecho-fiscal", pdf: true },
    "CP504": { sem: "semestre-5", slug: "nomina-integral", pdf: true },
    "CP515": { sem: "semestre-5", slug: "automatizacion-y-sistemas-contables-ii", pdf: true },
    "EAC517": { sem: "semestre-5", slug: "lengua-extranjera-i", pdf: true },
    "CP604": { sem: "semestre-6", slug: "diseno-y-evaluacion-de-control-interno", pdf: true },
    "CP611": { sem: "semestre-6", slug: "normas-de-informacion-financiera-ii", pdf: true },
    "CP612": { sem: "semestre-6", slug: "analisis-e-interpretacion-de-estados-financieros", pdf: true },
    "CP613": { sem: "semestre-6", slug: "isr-personas-morales", pdf: true },
    "CP615": { sem: "semestre-6", slug: "planeacion-presupuestal", pdf: true },
    "EAC617": { sem: "semestre-6", slug: "lengua-extranjera-ii", pdf: true },
    "CP702": { sem: "semestre-7", slug: "contabilidad-gubernamental", pdf: true },
    "CP711": { sem: "semestre-7", slug: "normas-de-informacion-financiera-iii", pdf: true },
    "CP713": { sem: "semestre-7", slug: "isr-personas-fisicas", pdf: true },
    "CP714": { sem: "semestre-7", slug: "fundamentos-de-auditoria", pdf: true },
    "CP715": { sem: "semestre-7", slug: "contabilidad-de-sociedades", pdf: true },
    "EAC717": { sem: "semestre-7", slug: "lengua-extranjera-iii", pdf: true },
    "CP813": { sem: "semestre-8", slug: "impuestos-indirectos-y-tributacion-especializada", pdf: true },
    "CP814": { sem: "semestre-8", slug: "auditoria-intermedia", pdf: true },
    "EAC802": { sem: "semestre-8", slug: "redaccion-y-herramientas-de-investigacion", pdf: true },
    "EAC811": { sem: "semestre-8", slug: "desarrollo-y-creacion-de-empresas", pdf: true },
    "CP903": { sem: "semestre-9", slug: "comercio-exterior", pdf: true },
    "CP907": { sem: "semestre-9", slug: "practicas-profesionales", pdf: true },
    "CP914": { sem: "semestre-9", slug: "auditoria-avanzada", pdf: true },
    "CPO808": { sem: "optativas", slug: "costos-para-la-toma-de-decisiones", pdf: false },
    "CPO902": { sem: "optativas", slug: "planeacion-fiscal-integral", pdf: false },
    "CPO903": { sem: "optativas", slug: "auditoria-gubernamental", pdf: false },
    "CPO904": { sem: "optativas", slug: "sistemas-erp", pdf: false },
    "CPO906": { sem: "optativas", slug: "normas-internacionales-de-informacion-financiera", pdf: false }
  },

  /* Materias con guías interactivas propias publicadas (clave → datos) */
  activas: {
    EAC313: { slug: "derecho-mercantil", ruta: "guias/semestre-3/derecho-mercantil/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }],
              descripcion: "Introduce el marco jurídico mercantil que regula a las empresas y sus operaciones: desde los actos de comercio y las sociedades hasta los títulos de crédito y las operaciones bancarias. Busca que el estudiante aplique estas disposiciones en la práctica profesional.",
              competencias: [
                { t: "P1. Marco Legal de las Organizaciones", d: "Interpreta y aplica las disposiciones legales atribuibles a las organizaciones, tanto para su creación como para su operación, contribuyendo al logro de sus objetivos." },
                { t: "B5. Innovación y Emprendimiento Social", d: "Construye de forma colaborativa proyectos innovadores de emprendimiento social, considerando los avances científicos y tecnológicos." }
              ],
              unidades: ["Aspectos generales del derecho mercantil", "La empresa y los auxiliares mercantiles", "Generalidades y constitución de las sociedades mercantiles", "Sociedades mercantiles", "Sociedad anónima", "Fusión y disolución de sociedades mercantiles", "Contratos y obligaciones mercantiles", "Títulos de crédito: letra de cambio, pagaré y cheque", "El sistema financiero mexicano y la función bancaria", "Operaciones bancarias pasivas: el depósito bancario", "Operaciones de crédito bancarias activas: apertura de crédito, habilitación o avío y refaccionario", "Operaciones de crédito bancarias activas: crédito documentario y descuento", "Operaciones de crédito de doble efecto: cuenta corriente y reporto", "Servicios bancarios: el fideicomiso"],
              area: "derecho",
              recursos: [
                { t: "Código de Comercio", u: "https://www.diputados.gob.mx/LeyesBiblio/pdf/CCom.pdf" },
                { t: "Ley General de Sociedades Mercantiles", u: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LGSM.pdf" }
              ],
              foto: { id: "photo-1767972159871-b9f5d320be2b", autor: "Sasun Bughdaryan" } },
    I301:   { slug: "ingles-3", ruta: "guias/semestre-3/ingles-3/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }],
              descripcion: "Materia teórico-práctica basada en el Marco Común Europeo de Referencia. Busca alcanzar un nivel A2+/B1: comprender textos sencillos, expresarse en situaciones cotidianas y comunicarse en un entorno internacional.",
              competencias: [
                { t: "B1. Excelencia y Desarrollo Humano", d: "Desarrollo humano integral, identidades personales y profesionales, diversidad y equidad, pensamiento crítico, creativo y emprendedor." },
                { t: "B4. Transformación Digital", d: "Herramientas y habilidades digitales y éticas, colaboración digital, pensamiento crítico, creatividad e innovación digital y autodesarrollo profesional." }
              ],
              unidades: ["Unidad A: adjetivos comparativos y superlativos, as… as, futuro con will y going to", "Unidad B: pasado simple, verbos modales, voz pasiva, used to y would, presente perfecto, condicionales cero y primero"],
              area: "idiomas",
              foto: { id: "photo-1543109740-4bdb38fda756", autor: "Ivan Shilov" } },
    EAC414: { slug: "desarrollo-de-habilidades-gerenciales", ruta: "guias/semestre-4/desarrollo-de-habilidades-gerenciales/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }],
              descripcion: "Forma competencias de liderazgo, toma de decisiones, comunicación organizacional y resolución de conflictos para gestionar equipos y procesos en contextos reales, combinando teoría con dinámicas, análisis de casos y simulaciones.",
              competencias: [
                { t: "P4. Creatividad, Innovación y Gestión" },
                { t: "P5. Análisis del Entorno Económico" },
                { t: "B1. Excelencia y Desarrollo Humano" }
              ],
              unidades: ["Recursos humanos y habilidades personales", "Comunicación efectiva", "Liderazgo", "Toma de decisiones", "Manejo de conflictos y negociación", "Trabajo en equipo y colaboración", "Gestión del cambio positivo"],
              area: "gerencial",
              foto: { id: "photo-1517048676732-d65bc937f952", autor: "Dylan Gillis" } }
  }
};
