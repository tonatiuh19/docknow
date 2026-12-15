/** Chat de soporte con IA (burbuja flotante + página /support), compartido por huéspedes y anfitriones. */
export default {
  launcher: {
    open: "Chatea con {{persona}} de DockNow",
    close: "Cerrar chat",
  },
  header: {
    title: "{{persona}} · DockNow",
    subtitle: "Asistente de IA · una persona puede intervenir cuando quieras",
    teamTitle: "Equipo de soporte de DockNow",
    teamSubtitle: "Una persona de nuestro equipo está en este chat",
    history: "Tus conversaciones",
    newChat: "Nueva conversación",
    expand: "Abrir en página completa",
    close: "Cerrar",
  },
  history: {
    title: "Tus conversaciones",
    empty: "Aún no tienes conversaciones",
    untitled: "Nueva conversación",
    status: {
      active: "Abierta",
      handed_off: "Con el equipo",
      closed: "Cerrada",
    },
  },
  empty: {
    greeting: "¡Hola! Soy {{persona}}.",
    greetingNamed: "¡Hola, {{name}}! Soy {{persona}}.",
    guestIntro:
      "Pregúntame lo que quieras sobre marinas, tus viajes o tu cuenta. Yo reviso los detalles por ti.",
    hostIntro:
      "Pregúntame lo que quieras sobre cómo operar tu marina en DockNow: configuración, tus números o algo que no funciona.",
    visitorHint: "Inicia sesión para que pueda revisar tus reservas.",
  },
  suggestions: {
    guest: {
      findMarina: {
        label: "Buscar una marina",
        prompt: "Ayúdame a encontrar una marina para mi barco.",
      },
      myBooking: {
        label: "Mi reserva",
        prompt: "¿Cuál es el estado de mi reserva?",
      },
      change: {
        label: "Cambiar o cancelar",
        prompt: "Necesito cambiar o cancelar una reserva.",
      },
      human: {
        label: "Hablar con una persona",
        prompt: "Me gustaría hablar con una persona del equipo de DockNow.",
      },
    },
    host: {
      setup: {
        label: "Configurar mi marina",
        prompt: "¿Qué debo configurar primero para que los huéspedes puedan reservar en mi marina?",
      },
      pricing: {
        label: "Precio por pie",
        prompt: "¿Cómo configuro tarifas por pie según la eslora?",
      },
      occupancy: {
        label: "Reservas de esta semana",
        prompt: "Dame un resumen rápido de las reservas de esta semana.",
      },
      human: {
        label: "Hablar con DockNow",
        prompt: "Me gustaría hablar con una persona del equipo de DockNow.",
      },
    },
  },
  status: {
    typing: "{{persona}} está escribiendo…",
    acting: "En eso estoy…",
  },
  tools: {
    default: "Revisando…",
    search_marinas: "Buscando marinas…",
    get_marina: "Leyendo los detalles de la marina…",
    check_availability: "Revisando disponibilidad…",
    get_policy: "Leyendo nuestras políticas…",
    list_my_bookings: "Revisando tus reservas…",
    get_booking: "Abriendo tu reserva…",
    list_my_boats: "Revisando tus barcos…",
    get_price_quote: "Calculando tu precio…",
    list_my_support_tickets: "Revisando tus tickets…",
    message_marina: "Preparando tu mensaje…",
    request_booking_cancellation: "Preparando la solicitud…",
    escalate_to_team: "Llamando al equipo…",
    list_marinas: "Revisando tus marinas…",
    marina_snapshot: "Revisando tu marina…",
    bookings_summary: "Sumando tus reservas…",
    list_bookings: "Revisando reservas…",
    dashboard_stats: "Leyendo tu panel…",
    query_report: "Generando el reporte…",
  },
  staff: {
    badge: "Equipo DockNow",
  },
  handoff: {
    title: "Una persona del equipo de DockNow se está encargando",
    body: "Ticket {{ticket}}. Te responderán aquí y por correo.",
    backToAssistant: "Volver con {{persona}}",
  },
  action: {
    messageTitle: "¿Enviar este mensaje a {{marina}}?",
    cancelTitle: "¿Pedir a la marina que cancele la reserva #{{id}}?",
    aboutBooking: "Sobre la reserva #{{id}}",
    dates: "{{from}} → {{to}}",
    total: "Total",
    reason: "Motivo",
    refundNote:
      "La marina revisa la solicitud. Cualquier reembolso sigue su política de cancelación.",
    confirm: "Confirmar",
    decline: "Ahora no",
    confirmed: "Listo",
    declined: "Cancelado",
    expired: "Expiró, pídelo de nuevo si aún lo necesitas",
    failed: "No se pudo completar",
    openConversation: "Abrir conversación",
  },
  composer: {
    label: "Mensaje",
    placeholder: "Escríbele a {{persona}}…",
    placeholderTeam: "Escribe al equipo de DockNow…",
    send: "Enviar",
    disclaimer:
      "{{persona}} es asistente de IA y puede equivocarse. Nunca compartas números de tarjeta aquí.",
  },
  signIn: "Iniciar sesión",
  errors: {
    support_chat_failed: "Algo salió mal. Inténtalo de nuevo.",
    support_ai_unavailable: "No puedo responder en este momento. Inténtalo de nuevo en un momento.",
    support_ai_busy: "Tenemos mucha demanda. Inténtalo de nuevo en un minuto.",
    support_ai_timeout: "Tardó demasiado. Intenta preguntarlo de forma más sencilla.",
    support_rate_limited: "Estás enviando mensajes muy rápido. Espera unos minutos.",
    support_chat_full: "Esta conversación está llena. Empieza una nueva con el botón +.",
    support_ai_disabled: "El chat de soporte no está disponible ahora. El centro de ayuda sigue abierto.",
    support_message_too_long: "El mensaje es demasiado largo. Acórtalo, por favor.",
    support_message_required: "Escribe un mensaje primero.",
    support_action_not_found: "Esa solicitud ya no está disponible.",
    support_chat_not_found: "No encontramos esa conversación.",
    session_expired: "Tu sesión expiró. Inicia sesión de nuevo.",
    support_identity_required: "Recarga la página e inténtalo de nuevo.",
    invalid_action_decision: "Algo salió mal. Inténtalo de nuevo.",
  },
  page: {
    metaTitle: "Soporte: chatea con DockNow",
    metaDescription:
      "Recibe ayuda con marinas, reservas, pagos y tu cuenta de DockNow en cualquier momento. Nuestra concierge con IA responde al instante y una persona del equipo interviene cuando hace falta.",
    eyebrow: "Soporte a cualquier hora",
    heading: "¿Cómo podemos ayudarte?",
    sub: "Chatea con {{persona}}, concierge con IA de DockNow: respuestas sobre tus reservas, marinas y políticas en segundos, y una persona del equipo puede intervenir cuando quieras.",
    faq: "Ver el centro de ayuda",
    backToAdmin: "Volver al panel de administración",
    points: {
      bookings: {
        title: "Tus reservas, al instante",
        body: "Estado, fechas, precios, documentos de llegada y FMM, directo de tu cuenta.",
      },
      marinas: {
        title: "Marinas y disponibilidad",
        body: "Encuentra un lugar, compara marinas y escribe a la marina sin salir del chat.",
      },
      team: {
        title: "Un equipo real detrás",
        body: "Cuando algo necesita a una persona, {{persona}} llama al equipo de DockNow. Te responden aquí y por correo.",
      },
      safe: {
        title: "Nada pasa sin ti",
        body: "Los mensajes y las solicitudes de cancelación solo se envían después de que tocas Confirmar.",
      },
    },
  },
};
