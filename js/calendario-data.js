/* LexMind · Calendario escolar UACH (js/calendario-data.js)
   Fechas de referencia de los ciclos escolares 2026-2027 (UACH / FCA).
   Verifica siempre cambios o convocatorias particulares en uach.mx y SEGA. */
window.LEX_CALENDARIO = {
  fuenteUrl: "https://uach.mx/calendario/",
  segaUrl: "https://sega.uach.mx/",
  actualizado: "2026-12-01",
  categorias: [
    { id: "clases", nombre: "Clases y cierre" },
    { id: "inscripciones", nombre: "Inscripciones SEGA" },
    { id: "parciales", nombre: "Parciales" },
    { id: "bajas", nombre: "Altas y bajas" },
    { id: "ordinarios", nombre: "Ordinarios y finales" },
    { id: "inhabiles", nombre: "Días inhábiles y vacaciones" },
    { id: "tramites", nombre: "Trámites y becas" }
  ],
  ciclos: [
    {
      id: "2026-AD",
      nombre: "Agosto – Diciembre 2026",
      eventos: [
        {
          id: "ad26-inscripciones",
          inicio: "2026-07-29",
          fin: "2026-08-04",
          titulo: "Inscripciones y reinscripciones SEGA",
          categoria: "inscripciones",
          descripcion: "Inscripción de horarios por orden de promedio y semestre a través de SEGA.",
          importante: true
        },
        {
          id: "ad26-altas-bajas",
          inicio: "2026-08-03",
          fin: "2026-09-04",
          titulo: "Periodo de altas y bajas de materias",
          categoria: "bajas",
          descripcion: "Ajustes de carga académica vía SEGA o coordinación de facultad.",
          importante: false
        },
        {
          id: "ad26-inicio-clases",
          inicio: "2026-08-10",
          titulo: "Inicio de clases (Ago–Dic 2026)",
          categoria: "clases",
          descripcion: "Arranque oficial de cursos presenciales y virtuales del ciclo Agosto–Diciembre 2026.",
          importante: true
        },
        {
          id: "ad26-bajas-sega",
          inicio: "2026-08-10",
          fin: "2026-08-21",
          titulo: "Solicitud de baja de materias en SEGA",
          categoria: "bajas",
          descripcion: "Ventana para solicitar baja de asignaturas sin afectación al promedio.",
          importante: false
        },
        {
          id: "ad26-becas",
          inicio: "2026-08-17",
          fin: "2026-10-16",
          titulo: "Solicitud de becas (ciclo Ene–Jun 2027)",
          categoria: "tramites",
          descripcion: "Recepción de solicitudes de beca académica, socioeconómica y deportiva.",
          importante: false
        },
        {
          id: "ad26-inhabil-sep16",
          inicio: "2026-09-16",
          titulo: "Día inhábil · Independencia de México",
          categoria: "inhabiles",
          descripcion: "Suspensión oficial de clases y actividades administrativas.",
          importante: false
        },
        {
          id: "ad26-baja-semestre",
          inicio: "2026-09-18",
          titulo: "Fecha límite para baja de semestre",
          categoria: "bajas",
          descripcion: "Último día oficial para tramitar baja temporal del semestre en curso.",
          importante: true
        },
        {
          id: "ad26-parcial-1",
          inicio: "2026-09-20",
          fin: "2026-10-03",
          titulo: "1er Parcial · Evaluación y captura en SEGA",
          categoria: "parciales",
          descripcion: "Periodo de exámenes del primer parcial y registro de calificaciones.",
          importante: true
        },
        {
          id: "ad26-demanda",
          inicio: "2026-11-03",
          fin: "2026-11-13",
          titulo: "Demanda de materias (Ene–Jun 2027)",
          categoria: "inscripciones",
          descripcion: "Registro de proyección de materias en SEGA para el próximo semestre.",
          importante: true
        },
        {
          id: "ad26-eval-docente",
          inicio: "2026-11-03",
          fin: "2026-11-27",
          titulo: "Evaluación a la Docencia en SEGA",
          categoria: "tramites",
          descripcion: "Encuesta obligatoria en SEGA para consultar calificaciones y reinscribirte.",
          importante: true
        },
        {
          id: "ad26-parcial-2",
          inicio: "2026-11-08",
          fin: "2026-11-21",
          titulo: "2do Parcial · Evaluación y captura en SEGA",
          categoria: "parciales",
          descripcion: "Periodo de evaluaciones del segundo parcial en facultad.",
          importante: true
        },
        {
          id: "ad26-inhabil-nov16",
          inicio: "2026-11-16",
          titulo: "Día inhábil · Revolución Mexicana",
          categoria: "inhabiles",
          descripcion: "Suspensión oficial de clases en conmemoración del 20 de noviembre.",
          importante: false
        },
        {
          id: "ad26-fin-cursos",
          inicio: "2026-11-27",
          titulo: "Fin de cursos (Ago–Dic 2026)",
          categoria: "clases",
          descripcion: "Último día de clases regulares del semestre.",
          importante: true
        },
        {
          id: "ad26-ordinarios",
          inicio: "2026-12-01",
          fin: "2026-12-18",
          titulo: "Exámenes ordinarios y no ordinarios",
          categoria: "ordinarios",
          descripcion: "Aplicación de exámenes finales ordinarios, extraordinarios y a título.",
          importante: true
        },
        {
          id: "ad26-resultados-becas",
          inicio: "2026-12-04",
          titulo: "Publicación de resultados de becas",
          categoria: "tramites",
          descripcion: "Consulta del resolutivo de becas para el ciclo Enero–Junio 2027.",
          importante: false
        },
        {
          id: "ad26-inhabil-dic8",
          inicio: "2026-12-08",
          titulo: "Aniversario UACH (suspensión institucional)",
          categoria: "inhabiles",
          descripcion: "Conmemoración universitaria; confirma horarios de examen en tu facultad.",
          importante: false
        },
        {
          id: "ad26-vacaciones",
          inicio: "2026-12-21",
          fin: "2027-01-01",
          titulo: "Periodo vacacional de invierno",
          categoria: "inhabiles",
          descripcion: "Receso universitario decembrino (incluye 25 de diciembre y 1 de enero).",
          importante: true
        }
      ]
    },
    {
      id: "2027-EJ",
      nombre: "Enero – Junio 2027",
      eventos: [
        {
          id: "ej27-reinicio-admin",
          inicio: "2027-01-04",
          titulo: "Reanudación de actividades administrativas",
          categoria: "tramites",
          descripcion: "Regreso de oficinas administrativas y preparación de oferta de reingreso.",
          importante: false
        },
        {
          id: "ej27-inscripciones",
          inicio: "2027-01-13",
          fin: "2027-01-22",
          titulo: "Inscripciones y reinscripciones SEGA (est.)",
          categoria: "inscripciones",
          descripcion: "Ventana estimada de inscripción en SEGA previo al arranque de clases; confirma tu turno en portal FCA.",
          importante: true
        },
        {
          id: "ej27-inicio-clases",
          inicio: "2027-01-25",
          titulo: "Inicio de clases (Ene–Jun 2027)",
          categoria: "clases",
          descripcion: "Arranque oficial del semestre Enero–Junio 2027 en la UACH.",
          importante: true
        },
        {
          id: "ej27-inhabil-feb1",
          inicio: "2027-02-01",
          titulo: "Día inhábil · Constitución Mexicana",
          categoria: "inhabiles",
          descripcion: "Suspensión oficial de labores (primer lunes de febrero).",
          importante: false
        },
        {
          id: "ej27-altas-bajas",
          inicio: "2027-01-25",
          fin: "2027-02-12",
          titulo: "Altas y bajas de materias (est.)",
          categoria: "bajas",
          descripcion: "Periodo de ajustes de horario tras el arranque de semestre.",
          importante: true
        },
        {
          id: "ej27-baja-semestre",
          inicio: "2027-03-05",
          titulo: "Fecha límite baja de semestre (est.)",
          categoria: "bajas",
          descripcion: "Límite aproximado de baja temporal; validar fecha exacta en calendario oficial.",
          importante: false
        },
        {
          id: "ej27-parcial-1",
          inicio: "2027-03-08",
          fin: "2027-03-19",
          titulo: "1er Parcial · Evaluaciones (est.)",
          categoria: "parciales",
          descripcion: "Primera ventana de exámenes parciales del semestre.",
          importante: true
        },
        {
          id: "ej27-inhabil-mar15",
          inicio: "2027-03-15",
          titulo: "Día inhábil · Natalicio de Benito Juárez",
          categoria: "inhabiles",
          descripcion: "Suspensión oficial de labores (tercer lunes de marzo).",
          importante: false
        },
        {
          id: "ej27-semana-santa",
          inicio: "2027-03-22",
          fin: "2027-04-02",
          titulo: "Receso vacacional de primavera (Semana Santa)",
          categoria: "inhabiles",
          descripcion: "Periodo vacacional de primavera en la UACH.",
          importante: true
        },
        {
          id: "ej27-inhabil-may1",
          inicio: "2027-05-01",
          titulo: "Día inhábil · Día del Trabajo",
          categoria: "inhabiles",
          descripcion: "Suspensión oficial de labores.",
          importante: false
        },
        {
          id: "ej27-parcial-2",
          inicio: "2027-05-03",
          fin: "2027-05-14",
          titulo: "2do Parcial y Evaluación docente (est.)",
          categoria: "parciales",
          descripcion: "Segundo parcial y periodo de evaluación docente en SEGA.",
          importante: true
        },
        {
          id: "ej27-fin-cursos",
          inicio: "2027-05-28",
          titulo: "Fin de cursos (est.)",
          categoria: "clases",
          descripcion: "Cierre estimado de clases regulares del semestre.",
          importante: true
        },
        {
          id: "ej27-ordinarios",
          inicio: "2027-06-01",
          fin: "2027-06-18",
          titulo: "Exámenes ordinarios y no ordinarios (est.)",
          categoria: "ordinarios",
          descripcion: "Periodo estimado de evaluaciones finales y cierre de ciclo.",
          importante: true
        }
      ]
    }
  ]
};
