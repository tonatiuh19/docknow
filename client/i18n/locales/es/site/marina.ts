/** Detalle de marina para huéspedes (/discover/:slug). */
export default {
  meta: {
    description_one:
      "Reserva en {{name}}, {{city}}. {{count}} amarre desde {{price}}/noche.",
    description_other:
      "Reserva en {{name}}, {{city}}. {{count}} amarres desde {{price}}/noche.",
    keywords: "{{name}}, marina en {{city}}, amarre para barco, renta de muelle",
  },
  shareText: "Mira {{name}} en DockNow",
  notFound: {
    title: "No encontramos esta marina",
    body: "Esta marina no existe o fue eliminada.",
    cta: "Explorar marinas",
  },
  unknownCity: "Ciudad desconocida",
  nav: {
    home: "Inicio de DockNow",
    back: "Volver",
    backTo: "Volver a {{name}}",
    share: "Compartir",
    save: "Guardar",
  },
  booking: {
    assignedByMarina: "Asignado por la marina",
    notApplicable: "N/D",
  },
  gallery: {
    morePhotos_one: "+{{count}} más",
    morePhotos_other: "+{{count}} más",
    showAll: "Ver todas las fotos",
    close: "Cerrar galería",
    previous: "Foto anterior",
    next: "Foto siguiente",
  },
  featured: "Destacada",
  reviews_one: "{{count}} reseña",
  reviews_other: "{{count}} reseñas",
  slips_one: "{{count}} amarre",
  slips_other: "{{count}} amarres",
  availableCount_one: "{{count}} disponible",
  availableCount_other: "{{count}} disponibles",
  nights_one: "{{count}} noche",
  nights_other: "{{count}} noches",
  about: "Sobre esta marina",
  availableServices: "Servicios disponibles",
  pricePerNight: "{{price}} / noche",
  services: {
    slip: {
      label: "Amarre en marina",
      description: "Reserva estándar de amarre en el muelle de la marina.",
    },
    dry_stack: {
      label: "Almacenaje en seco",
      description:
        "Almacenaje en seco con montacargas: tu barco se guarda en tierra y se bota cuando lo pidas.",
    },
    shipyard_maintenance: {
      label: "Mantenimiento en astillero",
      description:
        "Varada, pintura de fondo, servicio de motor y trabajos completos de astillero.",
    },
  },
  amenities: {
    title: "Lo que ofrece este lugar",
    showLess: "Ver menos",
    showAll_one: "Ver {{count}} servicio",
    showAll_other: "Ver los {{count}} servicios",
  },
  vessel: {
    title: "Requisitos de la embarcación",
    maxLength: "Eslora máxima",
    maxDraft: "Calado máximo",
  },
  whereYoullBe: "Dónde vas a estar",
  mapTitle: "Ubicación de la marina",
  mapUnavailable: "Mapa no disponible",
  widget: {
    fromPrice: "desde {{price}}",
    perNight: "/ noche",
    serviceType: "Tipo de servicio",
    fromPerNight: "desde {{price}} /noche",
    pricePerNightShort: "{{price}} /noche",
    selectDates: "Elige fechas",
    selectDatesAndSlip: "Elige fechas y amarre",
    selectYourDates: "Elige tus fechas",
    perFootNote:
      "La tarifa depende de la eslora de tu barco y de la duración de tu estancia. El precio final (+ IVA) se calcula después de elegir tu embarcación.",
    electricityNote: "La electricidad se cobra aparte a {{rate}}/kWh después de tu estancia.",
    priceTimesNights_one: "{{price}} × {{count}} noche",
    priceTimesNights_other: "{{price}} × {{count}} noches",
    serviceFee: "Tarifa de servicio",
    total: "Total",
    loading: "Cargando…",
    reserve: "Reservar",
    notChargedYet: "Todavía no se te hará ningún cargo",
    selectDatesHint: "Elige tus fechas arriba para ver el precio",
    chooseSlipHint: "Elige un amarre disponible arriba para continuar",
    selectServiceHint: "Elige un tipo de servicio arriba para empezar",
  },
  trust: {
    payments: "Pagos protegidos por DockNow Protection",
    cancellation: "Cancelación gratis dentro de las primeras 48 horas",
    verified: "Marina verificada por DockNow",
  },
  mobile: {
    fromPerNight: "Desde {{price}} / noche",
    checkAvailability: "Ver disponibilidad",
  },
};
