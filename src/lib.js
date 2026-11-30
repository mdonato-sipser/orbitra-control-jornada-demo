/* Datos y utilidades del módulo Control de jornada (datos ficticios). */

export const STORAGE_KEY = 'orbitra-control-jornada-v3'

export const WEEK_LIMITS = { 2027: 46, 2028: 44, 2029: 42, 2030: 40 }

export const demoPeople = [
  { id: 1, name: 'Andrea Torres', role: 'Analista de operaciones', area: 'Operaciones', initials: 'AT', schedule: '09:00–18:00' },
  { id: 2, name: 'Luis Herrera', role: 'Desarrollador', area: 'Desarrollo', initials: 'LH', schedule: '09:00–18:00' },
  { id: 3, name: 'Sofía Méndez', role: 'Especialista de infraestructura', area: 'Infraestructura', initials: 'SM', schedule: '08:00–17:00' },
  { id: 4, name: 'Diego Ramírez', role: 'Analista funcional', area: 'Operaciones', initials: 'DR', schedule: '09:00–18:00' },
  { id: 5, name: 'Valeria Cruz', role: 'Ejecutiva de cuenta', area: 'Comercial', initials: 'VC', schedule: '09:00–18:00' },
  { id: 6, name: 'Carlos Ramírez', role: 'Líder de desarrollo', area: 'Desarrollo', initials: 'CR', schedule: '09:00–18:00' },
  { id: 7, name: 'Mariana López', role: 'Analista de RH', area: 'Recursos Humanos', initials: 'ML', schedule: '09:00–18:00' }
]

export const eventLabels = ['Entrada de jornada', 'Salida a comer', 'Regreso de comer', 'Salida de jornada']
export const shortLabels = ['Entrada', 'Salida a comer', 'Regreso', 'Salida']

export const defaultIncidentTypes = [
  'Omisión de registro',
  'Corrección de horario',
  'Justificación',
  'Salida durante jornada'
]

export const DEMO_PIN = '1234'

/* ---------- Fechas ---------- */

export function dateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dateKeyOffset(offset) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return dateKey(d)
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDate(key, options = {}) {
  if (!key) return '—'
  return parseDateKey(key).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', ...options
  })
}

export function formatTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function formatDuration(minutes) {
  const safe = Math.max(0, Math.floor(minutes || 0))
  return `${Math.floor(safe / 60)} h ${String(safe % 60).padStart(2, '0')} min`
}

export function getMinutesBetween(start, end) {
  if (!start || !end) return 0
  return Math.max(0, Math.floor((new Date(end) - new Date(start)) / 60000))
}

/* ---------- Cálculos de jornada ---------- */

export function getWorkedMinutes(record) {
  if (!record?.events?.length) return 0
  const events = record.events
  const start = events[0]?.at
  if (!start) return 0
  const end = events[3]?.at || new Date().toISOString()
  let minutes = getMinutesBetween(start, end)
  if (events[1]) {
    const back = events[2]?.at || (events[3] ? events[1].at : new Date().toISOString())
    minutes -= getMinutesBetween(events[1].at, back)
  }
  return Math.max(0, minutes)
}

export function getRecordStatus(record) {
  const count = record?.events?.length || 0
  if (!count) return 'Sin iniciar'
  if (count === 1 || count === 3) return 'En jornada'
  if (count === 2) return 'En comida'
  return 'Jornada cerrada'
}

/** Últimos 7 días (incluye hoy), del más antiguo al más reciente. */
export function lastSevenDays(records, personId) {
  const days = []
  for (let offset = 6; offset >= 0; offset--) {
    const key = dateKeyOffset(-offset)
    const record = records[`${personId}_${key}`]
    days.push({
      key,
      weekday: parseDateKey(key).toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', ''),
      minutes: getWorkedMinutes(record),
      today: offset === 0
    })
  }
  return days
}

export function weekMinutes(records, personId) {
  return lastSevenDays(records, personId).reduce((sum, d) => sum + d.minutes, 0)
}

/* ---------- Datos semilla ---------- */

const initialIncidents = [
  {
    id: 'INC-0261', personId: 3, person: 'Sofía Méndez', area: 'Infraestructura',
    date: dateKeyOffset(-2), type: 'Omisión de registro',
    detail: 'No se registró la entrada por un problema de conexión.',
    status: 'Pendiente responsable', owner: 'Responsable de área',
    createdAt: new Date().toISOString(), history: []
  },
  {
    id: 'INC-0260', personId: 2, person: 'Luis Herrera', area: 'Desarrollo',
    date: dateKeyOffset(-3), type: 'Corrección de horario',
    detail: 'Solicita corregir la salida a comer.',
    status: 'Pendiente RH', owner: 'RH',
    createdAt: new Date().toISOString(),
    history: [{ action: 'Autorizada por responsable', actor: 'Responsable de área', comment: 'Solicitud procedente.', at: new Date().toISOString() }]
  },
  {
    id: 'INC-0259', personId: 1, person: 'Andrea Torres', area: 'Operaciones',
    date: dateKeyOffset(-4), type: 'Justificación',
    detail: 'Atención a una actividad externa.',
    status: 'Cerrada', owner: 'RH',
    createdAt: new Date().toISOString(),
    history: [
      { action: 'Autorizada por responsable', actor: 'Responsable de área', comment: 'Actividad autorizada.', at: new Date().toISOString() },
      { action: 'Validada y cerrada por RH', actor: 'RH', comment: 'Justificación validada.', at: new Date().toISOString() }
    ]
  }
]

function spread(a, b) { return (a * 31 + b * 17) % 13 }

function buildEvents(day, person, offset) {
  const startHour = Number(person.schedule.split('–')[0].split(':')[0])
  const h = spread(person.id, offset)
  const at = (hour, minutes) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime() + minutes * 60000
  const entry = at(startHour, h - 4)
  const lunchOut = at(startHour + 5, h % 7)
  const lunchIn = lunchOut + (58 + (h % 9)) * 60000
  const exit = entry + (9 * 60 + (h % 11) - 3) * 60000
  const facial = offset % 4 !== 0
  return [entry, lunchOut, lunchIn, exit].map((time, i) => ({
    label: eventLabels[i],
    at: new Date(time).toISOString(),
    method: facial ? 'Facial (simulado)' : 'PIN alterno',
    score: facial ? 94 + (h % 5) : null
  }))
}

export function createSeedData() {
  const records = {}
  demoPeople.forEach(person => {
    for (let offset = 1; offset <= 14; offset++) {
      const d = new Date()
      d.setDate(d.getDate() - offset)
      if (d.getDay() === 0 || d.getDay() === 6) continue
      const key = dateKey(d)
      records[`${person.id}_${key}`] = { personId: person.id, date: key, events: buildEvents(key, person, offset), source: 'Demo' }
    }
  })

  // Hoy: algunas personas ya registraron movimientos (solo los que ya ocurrieron).
  const today = dateKey()
  const now = Date.now()
  ;[2, 3, 4, 5].forEach(id => {
    const person = demoPeople.find(p => p.id === id)
    const events = buildEvents(today, person, id).filter(e => new Date(e.at).getTime() <= now)
    if (events.length) records[`${id}_${today}`] = { personId: id, date: today, events, source: 'Demo' }
  })
  return records
}

export function loadInitialState() {
  const fallback = {
    records: createSeedData(),
    incidents: initialIncidents,
    audit: [{ action: 'Módulo iniciado', actor: 'Sistema demo', at: new Date().toISOString() }],
    consents: { 1: true, 2: true, 3: true, 4: true, 5: false, 6: true, 7: true },
    settings: {
      scheduleName: 'Jornada general',
      scheduleStart: '09:00',
      scheduleEnd: '18:00',
      weekYear: 2027,
      faceEnabled: true,
      pinEnabled: true,
      threshold: 90,
      incidentTypes: defaultIncidentTypes
    }
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return fallback
    const parsed = JSON.parse(saved)
    return {
      ...fallback,
      ...parsed,
      consents: { ...fallback.consents, ...(parsed.consents || {}) },
      settings: { ...fallback.settings, ...(parsed.settings || {}) }
    }
  } catch {
    return fallback
  }
}

/* ---------- Exportación ---------- */

export function downloadCsv(filename, rows) {
  const csv = rows
    .map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(';'))
    .join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
