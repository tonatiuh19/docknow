export default {
  mcp: {
    consentTitle: "Conectar asistente de IA",
    consentSubtitle:
      "Cursor o Claude quiere acceder a los datos de tu flota de marinas en DockNow.",
    consentAs: "Sesión iniciada como {{name}} ({{email}})",
    you: "Tú",
    permFleet: "Ver marinas, slips y ocupación de tu flota",
    permReports: "Ejecutar reportes de host y analítica de visitantes",
    permBookings: "Leer reservas, pagos y resúmenes de clientes",
    permWrites:
      "Proponer cambios de estado de reserva, fechas bloqueadas o correos (requiere confirmación)",
    permNotify:
      "Enviar bugs o sugerencias de producto a alex@docknow.com (requiere confirmación)",
    permPlatformElevated:
      "Modo plataforma: lecturas/escrituras cross-marina, tickets de soporte, activación de marinas y roles de host (requiere confirmación)",
    permPlatformPii:
      "El modo plataforma puede mostrar email y teléfono de huéspedes en reservas y soporte — trátelo como confidencial",
    consentNote:
      "Puedes revocar el acceso desde el panel Preguntar IA → Conexiones MCP. Escrituras y correos no corren sin CONFIRM explícito. Las marinas solo-directorio no desbloquean el modo plataforma.",
    permEmail: "Enviar correos a huéspedes vía DockNow (requiere confirmación)",
    allow: "Permitir",
    deny: "Denegar",
    invalidRequest: "Este enlace de consentimiento no tiene parámetros OAuth válidos.",
  },
  ask: {
    loadingStatus: "Comprobando disponibilidad de IA…",
    disabled:
      "Host AI está desactivado. Configura ADMIN_AI_ENABLED=1 en el servidor.",
    notProvisioned:
      "La clave Ask de Anthropic no está configurada. Define ADMIN_AI_ASK_API_KEY en el servidor (independiente de MCP).",
    invalidKey:
      "Anthropic rechazó la API key de Ask. Reemplaza ADMIN_AI_ASK_API_KEY con una clave válida de console.anthropic.com.",
    billing: "Anthropic rechazó la solicitud por facturación. Revisa el plan de la API key.",
    modelConfig: "El modelo de Anthropic configurado no es válido.",
    chatHeading: "Asistente de marina",
    edgeTag: "Preguntar IA",
    openPanel: "Abrir chat",
    closePanel: "Cerrar chat",
    panelHint: "Preguntas de flota — disponible en todas las pantallas de admin",
    emptyTitle: "Pregunta sobre tu flota",
    emptyBody:
      "Prueba “reservas por marina últimos 30 días” o “compara ocupación entre mis marinas”.",
    placeholder: "Pregunta sobre reservas, ocupación, pagos…",
    send: "Enviar",
    clear: "Limpiar",
    thinking: "Pensando…",
    toolsUsed: "Herramientas: {{tools}}",
    connectionsTitle: "Apps de IA conectadas",
    cursorHint:
      "Conecta Cursor con .cursor/mcp.json apuntando a https://www.docknow.com/api/mcp y Allow en la pantalla de consentimiento.",
    noConnections: "Aún no hay clientes MCP conectados.",
    revoke: "Revocar",
  },
} as const;
