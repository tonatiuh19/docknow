export default {
  wizardTitle: "Concierge FMM para México",
  introEditing:
    "Actualiza los datos de la tripulación tal como aparecen en el pasaporte y luego vuelve a generar y descargar los documentos.",
  introDefault:
    "Llenamos tu FMM oficial con los datos de tu pasaporte. Una forma por persona. Tú la imprimes, la firmas y la presentas a tu llegada.",
  officialReady: "FMM oficial lista",
  steps: {
    scan: "Verificación inteligente (opcional)",
    crew: "Datos de la tripulación",
    vessel: "Embarcación y estancia",
    attest: "Declaración",
    download: "Descargar FMM oficial",
    kit: "Kit de llegada opcional",
  },
  status: {
    draft: "En proceso",
    payment_pending: "Esperando comprobante de pago",
    manifest_ready: "Manifiesto listo",
    submitted: "Enviada al INM",
    authorized: "Autorización recibida",
    fmm_ready: "FMM lista",
    expired: "Vencida",
  },
  travelPurpose: {
    turismo: "Turismo",
    tripulacion: "Tripulación",
    negocios: "Negocios",
    transito: "Tránsito",
    estudios: "Estudios",
    otro: "Otro",
  },
  scan: {
    heading:
      "Verificación inteligente (opcional): escanea tu pasaporte o una FMM ya llenada",
    body: "Sube un PDF con texto o un pasaporte con la zona MRZ visible. Las plantillas de FMM en blanco no se pueden leer. Puedes omitir este paso y capturar los datos manualmente.",
    fileLabel: "Archivo del pasaporte o de la FMM llenada",
    uploading: "Subiendo…",
    extracting: "Extrayendo datos…",
    skip: "Omitir escaneo: capturar la tripulación manualmente",
  },
  crew: {
    heading:
      "Datos de la tripulación para la FMM (tal como aparecen en el pasaporte)",
    firstName: "1. Nombre(s) *",
    lastName: "2. Apellido(s) *",
    nationality: "3. Nacionalidad *",
    dateOfBirth: "4. Fecha de nacimiento *",
    sex: "5. Sexo *",
    select: "Selecciona",
    male: "Masculino",
    female: "Femenino",
    passport: "6. No. de pasaporte *",
    residence: "7. País de residencia *",
    role: "Función a bordo",
    roles: { captain: "Capitán", crew: "Tripulante", passenger: "Pasajero" },
    hasImmigrationDoc:
      "Tengo una tarjeta o forma migratoria mexicana (campo 8)",
    immigrationNumber: "8. No. de tarjeta o forma migratoria *",
    remove: "Quitar tripulante",
    complete: "Tripulante completo",
    add: "Agregar tripulante",
    fillTestData: "Llenar datos de prueba (dev)",
    incompleteHint:
      "Completa todos los campos obligatorios de la tripulación (tal como en el pasaporte) para continuar.",
    continue: "Continuar a embarcación y estancia",
  },
  vessel: {
    heading: "Embarcación y estancia en México (internación marítima)",
    entryLocked:
      "9. Vía de internación: Marítima (fija para llegadas a marina).",
    name: "10. Nombre de la embarcación *",
    registration: "11. Matrícula *",
    arrivalDate: "Fecha de llegada *",
    portOfEntry: "Puerto de entrada",
    destinationCity: "12. Ciudad de destino *",
    destinationState: "12. Entidad federativa *",
    stayAddress: "13. Domicilio en México *",
    travelPurpose: "Tipo de viaje *",
    travelPurposePlaceholder: "Selecciona el tipo de viaje",
    incompleteHint:
      "Llena la embarcación, el destino, el domicilio y el tipo de viaje para continuar.",
    continue: "Continuar a la declaración",
  },
  attest: {
    heading: "Declaración legal",
    text: "Declaro bajo protesta de decir verdad que toda la información que proporcioné es correcta y completa, y conozco las consecuencias de hacer declaraciones falsas ante las autoridades. Autorizo a DockNow a prellenar la FMM oficial de México con esta información para mi uso. Entiendo que DockNow no sustituye al INM y que los sellos y las decisiones sobre la estancia corresponden únicamente a las autoridades migratorias mexicanas.",
    agree: "Acepto y declaro que la información es verdadera.",
    privacyBefore:
      "Privacidad: los datos del pasaporte y de la FMM se guardan durante el ciclo de esta reserva y después se eliminan o anonimizan. Consulta nuestro",
    privacyLink: "Aviso de privacidad",
    incompleteHint:
      "Acepta la declaración legal para continuar a las descargas.",
    continue: "Continuar a descargar la FMM oficial",
  },
  download: {
    body_one:
      "Descarga un PDF oficial de la FMM ({{count}} persona). La línea de firma queda en blanco: firma después de imprimir. Los recuadros de sellos quedan vacíos para el INM.",
    body_other:
      "Descarga un PDF oficial de la FMM de varias páginas ({{count}} personas). La línea de firma queda en blanco: firma después de imprimir. Los recuadros de sellos quedan vacíos para el INM.",
    incompleteHint:
      "Completa la tripulación, la embarcación y la declaración antes de descargar.",
  },
  kit: {
    heading: "Kit de llegada opcional (complétalo antes de llegar)",
    emailHeading:
      "Envía el kit por correo al INM (tú lo envías; la marina puede ayudarte)",
    emailBody:
      "Adjunta el PDF de la FMM, el manifiesto opcional y el comprobante de Banjercito. Envíalo a:",
    ready:
      "Tus documentos de llegada están listos. Descárgalos cuando quieras o actualiza la tripulación para volver a generarlos.",
    viewPack: "Ver paquete de descarga",
  },
  packet: {
    title: "Documentos de llegada listos",
    body: "Tus datos de la FMM ya están guardados. Descarga las formas o actualiza los datos de la tripulación para generar documentos nuevos.",
    vessel: "Embarcación",
    noRegistration: "Sin matrícula",
    crew: "Tripulación",
    people_one: "{{count}} persona",
    people_other: "{{count}} personas",
    downloads: "Descargas",
    pages_one: "{{count}} página",
    pages_other: "{{count}} páginas",
    emailHeading: "Envía el kit por correo al INM",
    emailBody:
      "Adjunta el PDF de la FMM (y, si quieres, el manifiesto o el comprobante). Tú lo envías; la marina puede ayudarte.",
    backToReservations: "Volver a reservas",
    update: "Actualizar tripulación y volver a generar",
  },
  downloadPdf: "Descargar PDF oficial de la FMM",
  downloadManifest: "Descargar manifiesto del INM (.xls)",
  manifestFile: "Manifiesto: {{filename}}",
  payBanjercito: "Pagar el derecho migratorio en Banjercito (opcional)",
} as const;
