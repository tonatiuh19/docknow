export default {
  metaTitle: "API para socios — DockNow para marinas y CRMs",
  metaDescription:
    "Integra la disponibilidad de marinas de DockNow en tu CRM o sistema de gestión de marinas. Solicita tokens de API de sandbox y producción por correo.",
  sections: {
    overview: "Resumen",
    authentication: "Autenticación",
    environments: "Entornos",
    requestAccess: "Solicitar acceso",
    conventions: "Convenciones",
    endpoints: "Endpoints",
    examples: "Ejemplos",
    errors: "Errores y límites",
  },
  params: {
    city: "Nombre exacto de la ciudad",
    state: "Código de estado o provincia",
    checkIn: "Fecha de llegada (YYYY-MM-DD)",
    checkOut: "Fecha de salida (YYYY-MM-DD)",
    searchTerm: "Búsqueda de texto libre en nombre, descripción y ciudad",
    minPrice: "Precio mínimo por día",
    maxPrice: "Precio máximo por día",
    businessTypeId: "Filtrar por ID de tipo de negocio",
    limit: "Tamaño de página (por defecto 20)",
    offset: "Desplazamiento de paginación (por defecto 0)",
    slug: "Slug de URL de la marina (p. ej. golden-gate-harbor)",
    marinaId: "ID de marina en DockNow",
    boatLength: "Largo requerido del amarre (metros)",
    boatWidth: "Ancho requerido del amarre (metros)",
    boatDraft: "Profundidad requerida del amarre (metros)",
    popularLimit: "Máximo de resultados (por defecto 8)",
  },
  endpointDocs: {
    search: {
      title: "Buscar marinas",
      description:
        "Busca y filtra marinas reservables por ubicación, fechas, amenidades, dimensiones de la embarcación y más. Usa checkIn/checkOut para limitar los resultados a lugares con disponibilidad en ese rango.",
    },
    filters: {
      title: "Metadatos de filtros",
      description:
        "Devuelve todas las opciones de filtro para construir interfaces de búsqueda: ubicaciones, tipos de amenidades, rango de precios, características de la marina y más.",
    },
    details: {
      title: "Detalles de la marina",
      description:
        "Perfil completo de la marina por slug de URL: resumen de amarres, imágenes, amenidades, precios de servicios e información de contacto.",
    },
    availability: {
      title: "Calendario de disponibilidad",
      description:
        "Fechas reservadas, fechas bloqueadas y amarres disponibles de una marina. Envía checkIn y checkOut juntos para calcular la disponibilidad de amarres para una estancia.",
    },
    slips: {
      title: "Amarres disponibles",
      description:
        "Amarres que se ajustan a las dimensiones de la embarcación solicitadas y están libres durante todo el rango de fechas.",
    },
    popular: {
      title: "Destinos populares",
      description:
        "Ciudades principales ordenadas por número de marinas y calificación promedio; útil para widgets de descubrimiento.",
    },
    health: {
      title: "Verificación de estado",
      description:
        "Verifica la disponibilidad y el tiempo activo de la API desde tu sistema de monitoreo.",
    },
  },
  returns: "Devuelve {{shape}}",
  copyCode: "Copiar código",
  copied: "Copiado",
  copy: "Copiar",
  mailSubject: "DockNow Partner API — Solicitud de token",
  mailBody:
    "Hola, equipo de integraciones de DockNow:\n\nMe gustaría solicitar acceso a la API para la integración de nuestra marina / CRM.\n\nNombre de la organización:\nNombre(s) de la(s) marina(s) en DockNow:\nNombre del contacto técnico:\nCorreo del contacto técnico:\nCaso de uso (sincronización de disponibilidad, widget de reservas, integración con PMS, etc.):\nVolumen estimado de llamadas a la API (por día):\n\nPor favor, emitan primero un token de sandbox (prueba). Solicitaremos el acceso a producción después de la UAT.\n\nGracias.",
  heroTitle: "API para socios",
  heroSubtitle:
    "Vende la disponibilidad de amarres de DockNow desde tu CRM, el sitio web de tu marina o tu sistema de gestión. El acceso es con token: solicita una clave de sandbox para probar y luego una de producción cuando estés listo para salir en vivo.",
  requestToken: "Solicitar token de API",
  browseEndpoints: "Ver endpoints",
  onThisPage: "En esta página",
  overviewP1:
    "La API para socios de DockNow permite a marinas y proveedores autorizados de CRM / PMS mostrar la disponibilidad de amarres en tiempo real y el catálogo de marinas en sus propios canales, mientras el inventario y las reservas siguen gestionándose en DockNow.",
  overviewP2:
    "Las integraciones típicas incluyen insertar la búsqueda en tu sitio web, sincronizar la disponibilidad con el CRM de la oficina de la marina y crear widgets de reserva personalizados que transfieren el pago a DockNow cuando el huésped está listo para pagar.",
  features: {
    tokenTitle: "Acceso con token",
    tokenText: "Claves de API por marina, limitadas solo a tus instalaciones.",
    restTitle: "REST + JSON",
    restText: "Endpoints HTTPS GET estándar con respuestas predecibles.",
    sandboxTitle: "Primero sandbox",
    sandboxText: "Prueba con datos de sandbox antes de salir a producción.",
  },
  authIntroBefore:
    "Cada solicitud de socio debe incluir tu token de API en el encabezado",
  authIntroAfter: ":",
  headerLabel: "Encabezado",
  authNote:
    "Los tokens se emiten por organización de marina. Un token solo devuelve datos de las marinas vinculadas a tu cuenta. No expongas tokens en código del navegador: llama a la API desde tu servidor o backend seguro.",
  bookingCreation: "La creación de reservas",
  bookingCreationNote:
    "(intenciones de pago, autenticación de huéspedes, confirmaciones) usa flujos JWT separados por usuario, documentados para apps de usuario final. Los tokens de socio son de lectura para catálogo y disponibilidad. Contáctanos si necesitas permisos de escritura o reservas.",
  env: {
    sandbox: "Sandbox",
    production: "Producción",
  },
  baseUrl: "URL base",
  tokenPrefix: "Prefijo del token",
  sandboxNote:
    "Los tokens de sandbox acceden a marinas de prueba y disponibilidad sintética. No se generan cargos ni reservas reales.",
  productionNote:
    "Los tokens de producción sirven inventario real. Solicítalo solo después de completar la UAT en sandbox y firmar el acuerdo de socio.",
  localDevBefore: "El desarrollo local en esta app usa",
  localDevAfter: "(mismas rutas, a través del proxy de Vite).",
  steps: {
    s1Title: "Escribe a integraciones",
    s1Body:
      "Envía una solicitud a {{email}} desde el dominio de tu marina o empresa. Incluye el nombre de la marina, el contacto técnico y el caso de uso de la integración.",
    s2Title: "Recibe tu token de sandbox",
    s2Body:
      "Generamos un token dn_test_ vinculado a los IDs de tu marina en 1–2 días hábiles. Úsalo con la URL base de sandbox.",
    s3Title: "Completa la UAT",
    s3Body:
      "Valida los endpoints de búsqueda, disponibilidad y amarres con tu CRM. Comparte cualquier problema con nuestro equipo de integraciones.",
    s4Title: "Token de producción",
    s4Body:
      "Tras la aprobación de la UAT y la aceptación de los términos de socio, emitimos un token dn_live_ para el entorno de producción.",
  },
  emailButton: "Escribir a {{email}}",
  conv: {
    jsonBefore: "Todas las respuestas son JSON con",
    jsonMiddle1: ". Si la solicitud tiene éxito, el contenido está en",
    jsonMiddle2: "; si falla,",
    jsonAfter: "contiene un mensaje legible.",
    dates: "Las fechas usan el formato de calendario ISO 8601:",
    dimensionsBefore: "Las dimensiones de embarcaciones y amarres están en",
    meters: "metros",
    acceptBefore: "Usa",
    acceptAfter: "en cada solicitud.",
  },
  successEnvelope: "Respuesta exitosa",
  partnerToken: "Token de socio",
  noAuth: "Sin autenticación",
  pathParameters: "Parámetros de ruta",
  queryParameters: "Parámetros de consulta",
  colName: "Nombre",
  colRequired: "Obligatorio",
  colDescription: "Descripción",
  yes: "Sí",
  no: "No",
  response: "Respuesta:",
  exampleCurl: "cURL — disponibilidad",
  exampleJs: "JavaScript — búsqueda de marinas",
  exampleResponse: "Ejemplo de respuesta de disponibilidad",
  errorsTitle: "Errores y límites de uso",
  colMeaning: "Significado",
  httpCodes: {
    c200: "Éxito",
    c400: "Parámetros inválidos o faltantes",
    c401: "Token de API faltante, inválido o revocado",
    c403: "Token válido pero sin autorización para esta marina",
    c404: "Recurso no encontrado",
    c429: "Límite de uso excedido: espera y vuelve a intentar",
    c500: "Error del servidor: reintenta con espera exponencial",
  },
  rateBefore: "Los tokens de producción están limitados a",
  rateProd: "120 solicitudes por minuto",
  rateMiddle:
    "por token de forma predeterminada. Los tokens de sandbox permiten",
  rateSandbox: "30 solicitudes por minuto",
  rateAfter:
    ". Contacta a integraciones si necesitas más capacidad para sincronizaciones masivas.",
  ctaTitle: "¿Listo para integrarte?",
  ctaBody:
    "Escríbenos para recibir tu token de sandbox y el mapeo de IDs de tu marina. Nuestro equipo ayuda a marinas y proveedores de CRM a salir en vivo con la disponibilidad de DockNow.",
} as const;
