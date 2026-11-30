/* Datos del sitio. Fuente del plan: uach.mx · Plan de Estudios Contador Público (2024).
   Para activar una materia o agregar un parcial, edita solo el bloque "activas". */
window.LEX = {
  carrera: {
    nombre: "Contador Público",
    grado: "Licenciatura",
    plan: "Mapa curricular 2024",
    semestres: 9,
    creditos: 341,
    materias: 58,
    pdf: "assets/fca-cp-2024.pdf"
  },

  /* Pregrado de la FCA. Solo Contador Público tiene plan y guías cargados. */
  carreras: [
    { nombre: "Contador Público", activa: true },
    { nombre: "Licenciatura en Administración de Empresas" },
    { nombre: "Licenciatura en Administración Financiera" },
    { nombre: "Licenciatura en Administración y Gestión Pública" },
    { nombre: "Licenciatura en Inteligencia de Negocios" },
    { nombre: "Licenciatura en Negocios Internacionales" }
  ],

  /* Evaluación docente oficial (PDF indexados; los archivos van en assets/evaluacion-docente/) */
  evaluacion: {
    fuente: "Sistema Integral de Evaluación a la Docencia por Competencias, UACH",
    unidad: "Facultad de Contaduría y Administración",
    periodos: [
      { id: "ej", nombre: "Enero – Junio 2025", ciclo: "2025-SEM-ENE/JUN", impresion: "24 de noviembre de 2025", pdf: "assets/evaluacion-docente/ene_jun_2025.pdf" },
      { id: "ad", nombre: "Agosto – Diciembre 2025", ciclo: "2025-SEM-AGO/DIC", impresion: "27 de enero de 2026", pdf: "assets/evaluacion-docente/ago_dic_2025.pdf" }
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

  /* Materias con guías publicadas (clave → datos) */
  activas: {
    EAC313: { slug: "derecho-mercantil", ruta: "guias/semestre-3/derecho-mercantil/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }], programa: "programa/EAC313.pdf",
              descripcion: "Introduce el marco jurídico mercantil que regula a las empresas y sus operaciones: desde los actos de comercio y las sociedades hasta los títulos de crédito y las operaciones bancarias. Busca que el estudiante aplique estas disposiciones en la práctica profesional.",
              competencias: [
                { t: "P1. Marco Legal de las Organizaciones", d: "Interpreta y aplica las disposiciones legales atribuibles a las organizaciones, tanto para su creación como para su operación, contribuyendo al logro de sus objetivos." },
                { t: "B5. Innovación y Emprendimiento Social", d: "Construye de forma colaborativa proyectos innovadores de emprendimiento social, considerando los avances científicos y tecnológicos." }
              ],
              unidades: ["Aspectos generales del derecho mercantil", "La empresa y los auxiliares mercantiles", "Generalidades y constitución de las sociedades mercantiles", "Sociedades mercantiles", "Sociedad anónima", "Fusión y disolución de sociedades mercantiles", "Contratos y obligaciones mercantiles", "Títulos de crédito: letra de cambio, pagaré y cheque", "El sistema financiero mexicano y la función bancaria", "Operaciones bancarias pasivas: el depósito bancario", "Operaciones de crédito bancarias activas: apertura de crédito, habilitación o avío y refaccionario", "Operaciones de crédito bancarias activas: crédito documentario y descuento", "Operaciones de crédito de doble efecto: cuenta corriente y reporto", "Servicios bancarios: el fideicomiso"],
              foto: { id: "photo-1767972159871-b9f5d320be2b", autor: "Sasun Bughdaryan" } },
    I301:   { slug: "ingles-3", ruta: "guias/semestre-3/ingles-3/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }], programa: "programa/I301.pdf",
              descripcion: "Materia teórico-práctica basada en el Marco Común Europeo de Referencia. Busca alcanzar un nivel A2+/B1: comprender textos sencillos, expresarse en situaciones cotidianas y comunicarse en un entorno internacional.",
              competencias: [
                { t: "Excelencia y Desarrollo Humano", d: "Desarrollo humano integral, identidades personales y profesionales, diversidad y equidad, pensamiento crítico, creativo y emprendedor." },
                { t: "Transformación Digital", d: "Herramientas y habilidades digitales y éticas, colaboración digital, pensamiento crítico, creatividad e innovación digital y autodesarrollo profesional." }
              ],
              unidades: ["Unidad A: adjetivos comparativos y superlativos, as… as, futuro con will y going to", "Unidad B: pasado simple, verbos modales, voz pasiva, used to y would, presente perfecto, condicionales cero y primero"],
              foto: { id: "photo-1543109740-4bdb38fda756", autor: "Ivan Shilov" } },
    EAC414: { slug: "desarrollo-de-habilidades-gerenciales", ruta: "guias/semestre-4/desarrollo-de-habilidades-gerenciales/",
              guias: [{ nombre: "Parcial 1", carpeta: "parcial-1" }], programa: "programa/EAC414.pdf",
              descripcion: "Forma competencias de liderazgo, toma de decisiones, comunicación organizacional y resolución de conflictos para gestionar equipos y procesos en contextos reales, combinando teoría con dinámicas, análisis de casos y simulaciones.",
              competencias: [
                { t: "P4. Creatividad, Innovación y Gestión" },
                { t: "P5. Análisis del Entorno Económico" },
                { t: "B1. Excelencia y Desarrollo Humano" }
              ],
              unidades: ["Recursos humanos y habilidades personales", "Comunicación efectiva", "Liderazgo", "Toma de decisiones", "Manejo de conflictos y negociación", "Trabajo en equipo y colaboración", "Gestión del cambio positivo"],
              foto: { id: "photo-1517048676732-d65bc937f952", autor: "Dylan Gillis" } }
  }
};
