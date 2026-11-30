
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, AlarmClock, ArrowDownToLine, ArrowRight, CalendarDays,
  Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert,
  ClipboardCheck, Clock3, Download, FileClock, FileText, LayoutDashboard,
  ListChecks, LogOut, Menu, Search, Settings, ShieldCheck, Users, X,
  UserCheck, Fingerprint, ScanFace, RefreshCw, CalendarRange, Eye, LockKeyhole
} from 'lucide-react'
import Checador from './Checador.jsx'
import './styles.css'

/* =========================================================
   ORBITRA | CONTROL DE JORNADA V2
   Prototipo independiente. Datos ficticios. Sin producción.
========================================================= */

const STORAGE_KEY = 'orbitra-control-jornada-v2'

const demoPeople = [
  { id: 1, name: 'Andrea Torres', role: 'Analista de operaciones', area: 'Operaciones', initials: 'AT', schedule: '09:00–18:00' },
  { id: 2, name: 'Luis Herrera', role: 'Desarrollador', area: 'Desarrollo', initials: 'LH', schedule: '09:00–18:00' },
  { id: 3, name: 'Sofía Méndez', role: 'Especialista de infraestructura', area: 'Infraestructura', initials: 'SM', schedule: '08:00–17:00' },
  { id: 4, name: 'Diego Ramírez', role: 'Analista funcional', area: 'Operaciones', initials: 'DR', schedule: '09:00–18:00' },
  { id: 5, name: 'Valeria Cruz', role: 'Ejecutiva de cuenta', area: 'Comercial', initials: 'VC', schedule: '09:00–18:00' },
  { id: 6, name: 'Carlos Ramírez', role: 'Líder de desarrollo', area: 'Desarrollo', initials: 'CR', schedule: '09:00–18:00' },
  { id: 7, name: 'Mariana López', role: 'Analista de RH', area: 'Recursos Humanos', initials: 'ML', schedule: '09:00–18:00' }
]

const eventLabels = [
  'Entrada de jornada',
  'Salida a comer',
  'Regreso de comer',
  'Salida de jornada'
]

const initialIncidents = [
  {
    id: 'INC-0261',
    personId: 3,
    person: 'Sofía Méndez',
    area: 'Infraestructura',
    date: dateKeyOffset(-2),
    type: 'Omisión de registro',
    detail: 'No se registró la entrada por un problema de conexión.',
    status: 'Pendiente responsable',
    owner: 'Responsable de área',
    createdAt: new Date().toISOString(),
    history: []
  },
  {
    id: 'INC-0260',
    personId: 2,
    person: 'Luis Herrera',
    area: 'Desarrollo',
    date: dateKeyOffset(-3),
    type: 'Corrección de horario',
    detail: 'Solicita corregir la salida a comer.',
    status: 'Pendiente RH',
    owner: 'RH',
    createdAt: new Date().toISOString(),
    history: [
      { action: 'Autorizada por responsable', actor: 'Responsable de área', comment: 'Solicitud procedente.', at: new Date().toISOString() }
    ]
  },
  {
    id: 'INC-0259',
    personId: 1,
    person: 'Andrea Torres',
    area: 'Operaciones',
    date: dateKeyOffset(-4),
    type: 'Justificación',
    detail: 'Atención a una actividad externa.',
    status: 'Cerrada',
    owner: 'RH',
    createdAt: new Date().toISOString(),
    history: [
      { action: 'Autorizada por responsable', actor: 'Responsable de área', comment: 'Actividad autorizada.', at: new Date().toISOString() },
      { action: 'Validada y cerrada por RH', actor: 'RH', comment: 'Justificación validada.', at: new Date().toISOString() }
    ]
  }
]

const defaultIncidentTypes = [
  'Omisión de registro',
  'Corrección de horario',
  'Justificación',
  'Salida durante jornada'
]

const roleConfig = {
  Colaborador: {
    personId: 1,
    area: 'Operaciones',
    tabs: [
      ['Mi jornada', Clock3],
      ['Checador', ScanFace],
      ['Mi historial', CalendarDays],
      ['Mis incidencias', ClipboardCheck],
      ['Mi expediente', FileClock]
    ]
  },
  'Responsable de área': {
    personId: 6,
    area: 'Desarrollo',
    tabs: [
      ['Panel', LayoutDashboard],
      ['Equipo', Users],
      ['Incidencias', ClipboardCheck],
      ['Reportes', CalendarRange]
    ]
  },
  RH: {
    personId: 7,
    area: 'Recursos Humanos',
    tabs: [
      ['Panel', LayoutDashboard],
      ['Equipo', Users],
      ['Incidencias', ClipboardCheck],
      ['Reportes', CalendarRange],
      ['Checador', ScanFace],
      ['Biometría', Fingerprint],
      ['Configuración', Settings]
    ]
  },
  Administrador: {
    personId: 1,
    area: 'Todas',
    tabs: [
      ['Panel', LayoutDashboard],
      ['Mi jornada', Clock3],
      ['Checador', ScanFace],
      ['Mi historial', CalendarDays],
      ['Equipo', Users],
      ['Incidencias', ClipboardCheck],
      ['Reportes', CalendarRange],
      ['Checador', ScanFace],
      ['Biometría', Fingerprint],
      ['Configuración', Settings]
    ]
  }
}

/* -------------------- UTILIDADES -------------------- */

function dateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dateKeyOffset(offset) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return dateKey(d)
}

function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatDate(key, options = {}) {
  if (!key) return '—'
  return parseDateKey(key).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options
  })
}

function formatTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatDuration(minutes) {
  const safe = Math.max(0, Math.floor(minutes || 0))
  return `${Math.floor(safe / 60)} h ${String(safe % 60).padStart(2, '0')} min`
}

function getMinutesBetween(start, end) {
  if (!start || !end) return 0
  return Math.max(0, Math.floor((new Date(end) - new Date(start)) / 60000))
}

function getWorkedMinutes(record) {
  if (!record?.events?.length) return 0

  const events = record.events
  const start = events[0]?.at
  const end = events[3]?.at || null

  if (!start) return 0

  const effectiveEnd = end || new Date().toISOString()
  let minutes = getMinutesBetween(start, effectiveEnd)

  if (events[1] && events[2]) {
    minutes -= getMinutesBetween(events[1].at, events[2].at)
  }

  return Math.max(0, minutes)
}

function getRecordStatus(record) {
  const count = record?.events?.length || 0
  if (!count) return 'Sin iniciar'
  if (count === 1) return 'En jornada'
  if (count === 2) return 'Comida'
  if (count === 3) return 'En jornada'
  return 'Jornada cerrada'
}

function createSeedData() {
  const records = {}

  demoPeople.forEach(person => {
    for (let offset = 1; offset <= 12; offset++) {
      const key = dateKeyOffset(-offset)
      const start = new Date(`${key}T09:00:00`)
      const lunchOut = new Date(`${key}T14:00:00`)
      const lunchIn = new Date(`${key}T15:00:00`)
      const end = new Date(`${key}T18:00:00`)

      records[`${person.id}_${key}`] = {
        personId: person.id,
        date: key,
        events: [
          { label: eventLabels[0], at: start.toISOString() },
          { label: eventLabels[1], at: lunchOut.toISOString() },
          { label: eventLabels[2], at: lunchIn.toISOString() },
          { label: eventLabels[3], at: end.toISOString() }
        ],
        source: 'Prototipo web'
      }
    }
  })

  return records
}

function loadInitialState() {
  const fallback = {
    records: createSeedData(),
    incidents: initialIncidents,
    audit: [{
      action: 'Prototipo iniciado',
      actor: 'Sistema demo',
      at: new Date().toISOString()
    }],
    settings: {
      scheduleName: 'Jornada general',
      scheduleStart: '09:00',
      scheduleEnd: '18:00',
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
      records: parsed.records || fallback.records,
      incidents: parsed.incidents || fallback.incidents,
      audit: parsed.audit || fallback.audit,
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {})
      }
    }
  } catch {
    return fallback
  }
}

function downloadCsv(filename, rows) {
  const csv = rows
    .map(row => row.map(value => {
      const text = String(value ?? '').replaceAll('"', '""')
      return `"${text}"`
    }).join(';'))
    .join('\r\n')

  const blob = new Blob(['\ufeff' + csv], {
    type: 'text/csv;charset=utf-8'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* -------------------- APLICACIÓN -------------------- */

function App() {
  const [initial] = useState(loadInitialState)

  const [role, setRole] = useState('Colaborador')
  const [page, setPage] = useState('Mi jornada')
  const [personId, setPersonId] = useState(1)

  const [records, setRecords] = useState(initial.records)
  const [incidents, setIncidents] = useState(initial.incidents)
  const [audit, setAudit] = useState(initial.audit)
  const [settings, setSettings] = useState(initial.settings)

  const [notice, setNotice] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [search, setSearch] = useState('')
  const [selectedIncident, setSelectedIncident] = useState(null)
  const [decisionComment, setDecisionComment] = useState('')
  const [incidentType, setIncidentType] = useState(defaultIncidentTypes[0])
  const [incidentDetail, setIncidentDetail] = useState('')

  const [selectedDate, setSelectedDate] = useState(dateKey())
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [reportStart, setReportStart] = useState(dateKeyOffset(-7))
  const [reportEnd, setReportEnd] = useState(dateKey())
  const [reportArea, setReportArea] = useState('Todas')
  const [reportPerson, setReportPerson] = useState('Todos')
  const [reportType, setReportType] = useState('Asistencia por periodo')

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [biometricStatus, setBiometricStatus] = useState('Sin iniciar')
  const [validations, setValidations] = useState([])
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const todayKey = dateKey()
  const activePerson = demoPeople.find(p => p.id === personId) || demoPeople[0]
  const currentRecord = records[`${personId}_${todayKey}`] || {
    personId,
    date: todayKey,
    events: [],
    source: 'Prototipo web'
  }

  const currentEvents = currentRecord.events || []
  const nextEvent = currentEvents.length
  const workedMinutes = getWorkedMinutes(currentRecord)
  const progress = Math.min(100, Math.round((nextEvent / 4) * 100))

  const roleTabs = roleConfig[role].tabs
  const pendingCount = incidents.filter(i => i.status.startsWith('Pendiente')).length

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      records,
      incidents,
      audit,
      settings
    }))
  }, [records, incidents, audit, settings])

  useEffect(() => {
    if (role === 'Colaborador') {
      setPersonId(1)
      setPage('Mi jornada')
    } else if (role === 'Responsable de área') {
      setPersonId(6)
      setPage('Panel')
    } else if (role === 'RH') {
      setPersonId(7)
      setPage('Panel')
    } else {
      setPersonId(1)
      setPage('Panel')
    }
  }, [role])

  useEffect(() => {
    if (!roleTabs.some(([label]) => label === page)) {
      setPage(roleTabs[0][0])
    }
  }, [role, page, roleTabs])

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [cameraActive])

  useEffect(() => {
    return () => stopCamera()
  }, [])

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }

  function showNotice(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3200)
  }

  function addAudit(action, actor = role) {
    setAudit(previous => [{
      action,
      actor,
      at: new Date().toISOString()
    }, ...previous].slice(0, 250))
  }

  function getRecord(person, date) {
    return records[`${person}_${date}`] || {
      personId: person,
      date,
      events: [],
      source: 'Prototipo web'
    }
  }

  function registerEvent() {
    if (role !== 'Colaborador' && role !== 'Administrador') {
      showNotice('Este rol no tiene permiso para registrar movimientos personales.')
      return
    }

    const record = getRecord(personId, todayKey)
    const count = record.events.length

    if (count >= 4) {
      showNotice('La jornada ya está completada.')
      return
    }

    const event = {
      label: eventLabels[count],
      at: new Date().toISOString()
    }

    const updated = {
      ...record,
      events: [...record.events, event],
      source: 'Prototipo web'
    }

    setRecords(previous => ({
      ...previous,
      [`${personId}_${todayKey}`]: updated
    }))

    addAudit(`${activePerson.name}: ${event.label}`)
    setModal(null)
    showNotice(`${event.label} registrada correctamente.`)
  }

  function submitIncident() {
    if (!incidentDetail.trim()) {
      showNotice('Describe brevemente la incidencia para continuar.')
      return
    }

    const person = demoPeople.find(p => p.id === personId)
    const nextNumber = Math.max(
      262,
      ...incidents.map(i => Number(i.id.replace('INC-', '')) + 1)
    )

    const item = {
      id: `INC-${String(nextNumber).padStart(4, '0')}`,
      personId,
      person: person.name,
      area: person.area,
      date: todayKey,
      type: incidentType,
      detail: incidentDetail.trim(),
      status: 'Pendiente responsable',
      owner: 'Responsable de área',
      createdAt: new Date().toISOString(),
      history: []
    }

    setIncidents(previous => [item, ...previous])
    addAudit(`Incidencia creada: ${item.id}`)
    setIncidentDetail('')
    setModal(null)
    showNotice('Solicitud enviada al responsable de área.')
  }

  function decideIncident(item, approve) {
    if (!decisionComment.trim()) {
      showNotice('El comentario es obligatorio para dejar evidencia.')
      return
    }

    const comment = decisionComment.trim()
    const now = new Date().toISOString()

    let newStatus
    let newOwner
    let action

    if (role === 'Responsable de área') {
      if (item.status !== 'Pendiente responsable') {
        showNotice('Esta solicitud ya no está pendiente de autorización.')
        return
      }

      newStatus = approve ? 'Pendiente RH' : 'Rechazada'
      newOwner = approve ? 'RH' : 'Cerrada'
      action = approve ? 'Autorizada por responsable' : 'Rechazada por responsable'
    } else if (role === 'RH' || role === 'Administrador') {
      if (item.status !== 'Pendiente RH') {
        showNotice('RH solo puede validar solicitudes previamente autorizadas.')
        return
      }

      newStatus = approve ? 'Cerrada' : 'Rechazada'
      newOwner = 'Cerrada'
      action = approve ? 'Validada y cerrada por RH' : 'Rechazada por RH'
    } else {
      showNotice('No tienes permisos para procesar esta solicitud.')
      return
    }

    setIncidents(previous => previous.map(i => i.id === item.id ? {
      ...i,
      status: newStatus,
      owner: newOwner,
      history: [
        ...(i.history || []),
        { action, actor: role, comment, at: now }
      ]
    } : i))

    addAudit(`${action}: ${item.id} · ${comment}`)
    setSelectedIncident(null)
    setDecisionComment('')
    showNotice(approve
      ? (role === 'Responsable de área' ? 'Solicitud autorizada y enviada a RH.' : 'Incidencia validada y cerrada.')
      : 'Incidencia rechazada.')
  }

  function canReviewIncident(item) {
    if (role === 'Responsable de área') {
      return item.status === 'Pendiente responsable' &&
        item.area === roleConfig[role].area
    }
    if (role === 'RH' || role === 'Administrador') {
      return item.status === 'Pendiente RH'
    }
    return false
  }

  function visibleIncidents() {
    if (role === 'Colaborador') {
      return incidents.filter(i => i.personId === personId)
    }
    if (role === 'Responsable de área') {
      return incidents.filter(i => i.area === roleConfig[role].area)
    }
    return incidents
  }

  function visiblePeople() {
    if (role === 'Responsable de área') {
      return demoPeople.filter(p => p.area === roleConfig[role].area)
    }
    return demoPeople
  }

  function allRecords() {
    return Object.values(records).filter(r => r.events?.length)
  }

  function getReportData() {
    return allRecords().filter(record => {
      const person = demoPeople.find(p => p.id === record.personId)
      if (!person) return false
      if (record.date < reportStart || record.date > reportEnd) return false
      if (reportArea !== 'Todas' && person.area !== reportArea) return false
      if (reportPerson !== 'Todos' && String(person.id) !== reportPerson) return false
      if (role === 'Responsable de área' && person.area !== roleConfig[role].area) return false
      return true
    })
  }

  function exportReport() {
    const reportIncidents = visibleIncidents().filter(i =>
      i.date >= reportStart && i.date <= reportEnd &&
      (reportArea === 'Todas' || i.area === reportArea) &&
      (reportPerson === 'Todos' || String(i.personId) === reportPerson)
    )

    let rows

    if (reportType === 'Incidencias') {
      rows = [
        ['Folio', 'Colaborador', 'Área', 'Fecha', 'Tipo', 'Descripción', 'Estado', 'Responsable'],
        ...reportIncidents.map(i => [
          i.id, i.person, i.area, i.date, i.type, i.detail, i.status, i.owner
        ])
      ]
    } else if (reportType === 'Horas trabajadas') {
      rows = [
        ['Colaborador', 'Área', 'Fecha', 'Entrada', 'Salida a comer', 'Regreso de comer', 'Salida', 'Tiempo trabajado'],
        ...getReportData().map(r => {
          const p = demoPeople.find(x => x.id === r.personId)
          return [
            p.name, p.area, r.date,
            formatTime(r.events[0]?.at),
            formatTime(r.events[1]?.at),
            formatTime(r.events[2]?.at),
            formatTime(r.events[3]?.at),
            formatDuration(getWorkedMinutes(r))
          ]
        })
      ]
    } else {
      rows = [
        ['Colaborador', 'Área', 'Fecha', 'Entrada', 'Salida a comer', 'Regreso de comer', 'Salida', 'Estado'],
        ...getReportData().map(r => {
          const p = demoPeople.find(x => x.id === r.personId)
          return [
            p.name, p.area, r.date,
            formatTime(r.events[0]?.at),
            formatTime(r.events[1]?.at),
            formatTime(r.events[2]?.at),
            formatTime(r.events[3]?.at),
            getRecordStatus(r)
          ]
        })
      ]
    }

    downloadCsv('orbitra-reporte-jornada.csv', rows)
    showNotice('Reporte CSV generado.')
  }

  async function startCamera() {
    setCameraError('')
    setBiometricStatus('Solicitando acceso a cámara...')

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Este navegador no permite acceder a la cámara o la conexión no es segura. Utiliza HTTPS o localhost.')
      setBiometricStatus('No disponible')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false
      })

      streamRef.current = stream
      setCameraActive(true)
      setBiometricStatus('Cámara activa')
    } catch (error) {
      setCameraError(
        error.name === 'NotAllowedError'
          ? 'No se concedió permiso para utilizar la cámara.'
          : 'No fue posible iniciar la cámara. Verifica que no esté siendo utilizada por otra aplicación.'
      )
      setBiometricStatus('Sin acceso')
    }
  }

  function simulateBiometric() {
    if (!cameraActive) {
      showNotice('Primero debes activar la cámara.')
      return
    }

    setBiometricStatus('Validación demostrativa completada')
    addAudit('Prueba de flujo biométrico simulada')
    showNotice('Demostración completada. No se realizó reconocimiento facial real.')
  }

  function nextLabelFor(pid) {
    const c = getRecord(pid, todayKey).events.length
    return c >= 4 ? null : eventLabels[c]
  }

  function weeklyMinutes(pid) {
    const dow = (new Date().getDay() + 6) % 7
    let total = 0
    for (let i = 0; i <= dow; i++) total += getWorkedMinutes(records[`${pid}_${dateKeyOffset(-i)}`])
    return total
  }

  function registerFromChecador({ personId: pid, method, score, ok, snap }) {
    const person = demoPeople.find(p => p.id === pid)
    const key = `${pid}_${todayKey}`
    const count = getRecord(pid, todayKey).events.length
    const time = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })

    if (!ok) {
      setValidations(prev => [{ name: person.name, method, score, ok: false, snap, time }, ...prev])
      addAudit(`${person.name}: intento facial rechazado (simulado)`)
      showNotice('Validación rechazada. No se registró el movimiento.')
      return
    }
    if (count >= 4) return

    const event = { label: eventLabels[count], at: new Date().toISOString(), method, score }
    setRecords(prev => {
      const rec = prev[key] || { personId: pid, date: todayKey, events: [] }
      if (rec.events.length >= 4) return prev
      return { ...prev, [key]: { ...rec, events: [...rec.events, event], source: method } }
    })
    setValidations(prev => [{ name: person.name, label: event.label, method, score, ok: true, snap, time }, ...prev])
    addAudit(`${person.name}: ${event.label} (${method}${score ? `, ${score}%` : ''})`)
    showNotice(`${event.label} registrada para ${person.name}.`)
  }

  function changeRole(value) {
    stopCamera()
    setRole(value)
  }

  const currentPageDescription = pageDescription(page, role)
  const incidentsForView = visibleIncidents()
  const filteredPeople = visiblePeople().filter(p =>
    `${p.name} ${p.area} ${p.status || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">O</div>
          <div><b>orbitra</b><small>CONTROL DE JORNADA</small></div>
        </div>

        <div className="demo-tag"><span /> ENTORNO DEMOSTRATIVO</div>
        <div className="nav-caption">CONTROL DE JORNADA</div>

        <nav>
          {roleTabs.map(([label, Icon]) => (
            <button
              key={label}
              className={page === label ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setPage(label)
                setMenuOpen(false)
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === 'Incidencias' && pendingCount > 0 && <em>{pendingCount}</em>}
              {label === 'Mis incidencias' &&
                incidents.filter(i => i.personId === personId && i.status.startsWith('Pendiente')).length > 0 &&
                <em>{incidents.filter(i => i.personId === personId && i.status.startsWith('Pendiente')).length}</em>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure">
            <ShieldCheck size={17} />
            <span>Prototipo independiente<br /><small>Sin conexión a producción</small></span>
          </div>
          <div className="profile-mini">
            <div className="avatar">{activePerson.initials}</div>
            <div><b>{activePerson.name}</b><small>{role}</small></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-btn" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu size={20} />
          </button>

          <div className="crumb">Orbitra <span>/</span> <b>{page}</b></div>

          <div className="top-actions">
            <div className="role-switch">
              <span>Vista de</span>
              <select value={role} onChange={e => changeRole(e.target.value)}>
                <option>Colaborador</option>
                <option>Responsable de área</option>
                <option>RH</option>
                <option>Administrador</option>
              </select>
            </div>
            <div className="top-avatar">{activePerson.initials}</div>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {new Date().toLocaleDateString('es-MX', {
                  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                })}
              </div>
              <h1>{page === 'Mi jornada' ? 'Mi jornada' : page === 'Panel' ? 'Panel de control' : page}</h1>
              <p>{currentPageDescription}</p>
            </div>
            <div className="heading-actions"><span className="demo-pill"><span /> DEMO</span></div>
          </div>

          {page === 'Mi jornada' && (
            <section className="grid-two">
              <div className="panel journey-panel">
                <PanelTitle icon={<AlarmClock />} title="Registro de jornada" subtitle="Completa tus movimientos en orden." />

                <div className="journey-progress">
                  <div><b>Progreso de hoy</b><span>{nextEvent} de 4 registros</span></div>
                  <div className="progress"><i style={{ width: `${progress}%` }} /></div>
                </div>

                <div className="event-list">
                  {eventLabels.map((label, index) => (
                    <div className={`event-row ${index < nextEvent ? 'done' : index === nextEvent ? 'current' : ''}`} key={label}>
                      <div className="event-icon">
                        {index < nextEvent ? <Check size={17} /> : <span>{index + 1}</span>}
                      </div>
                      <div className="event-copy">
                        <b>{label}</b>
                        <small>{currentEvents[index] ? formatTime(currentEvents[index].at) : index === nextEvent ? 'Siguiente registro' : 'Pendiente'}</small>
                      </div>
                      {index < nextEvent && <span className="status-ok">Registrado</span>}
                    </div>
                  ))}
                </div>

                {nextEvent < 4 ? (
                  <button className="primary-btn wide" onClick={() => setModal('register')}>
                    Registrar {eventLabels[nextEvent].toLowerCase()} <ArrowRight size={17} />
                  </button>
                ) : (
                  <div className="success-banner">
                    <CheckCircle2 />
                    <div><b>Jornada completada</b><small>Los cuatro movimientos fueron registrados.</small></div>
                  </div>
                )}

                <div className="privacy-note">
                  <ShieldCheck size={16} />
                  Cada movimiento genera evidencia en el historial de la demostración.
                </div>
              </div>

              <div className="stack">
                <div className="panel metric-panel">
                  <PanelTitle icon={<Clock3 />} title="Tiempo trabajado" subtitle="Cálculo estimado de la jornada." />
                  <div className="big-metric">{formatDuration(workedMinutes)}</div>
                  <div className="metric-foot">El tiempo de comida se descuenta cuando existen ambos registros.</div>
                </div>

                <div className="panel">
                  <PanelTitle icon={<Camera />} title="Validación de identidad" subtitle="Demostración de acceso a cámara." />
                  <p className="body-copy">El prototipo permite probar el acceso a la cámara. No ejecuta reconocimiento facial real.</p>
                  <button className="secondary-btn wide" onClick={() => setPage('Biometría')}>
                    Consultar módulo biométrico <ArrowRight size={16} />
                  </button>
                </div>

                <div className="panel">
                  <PanelTitle icon={<FileText />} title="¿Necesitas corregir un registro?" subtitle="Envía una solicitud para revisión." />
                  <p className="body-copy">Solicita la corrección o justificación de un movimiento.</p>
                  <button className="secondary-btn wide" onClick={() => setModal('incident')}>
                    Solicitar corrección <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          )}

          {page === 'Mi historial' && (
            <HistoryView
              records={records}
              personId={personId}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              calendarMonth={calendarMonth}
              setCalendarMonth={setCalendarMonth}
              onExport={() => {
                const rows = [['Fecha', 'Movimiento', 'Hora', 'Origen']]
                Object.values(records)
                  .filter(r => r.personId === personId)
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .forEach(r => r.events.forEach(e => rows.push([
                    r.date, e.label, formatTime(e.at), r.source || 'Prototipo web'
                  ])))
                downloadCsv('orbitra-mi-historial.csv', rows)
              }}
            />
          )}

          {page === 'Mi expediente' && (
            <div className="grid-two">
              <div className="panel">
                <PanelTitle icon={<FileClock />} title="Expediente de colaborador" subtitle="Resumen de registros y trazabilidad." />
                <EmployeeCard person={activePerson} />
                <div className="detail-grid">
                  <Metric label="Registros hoy" value={`${currentEvents.length}/4`} />
                  <Metric label="Tiempo trabajado" value={formatDuration(workedMinutes)} />
                  <Metric label="Incidencias" value={incidents.filter(i => i.personId === personId).length} />
                  <Metric label="Historial" value="Disponible" />
                </div>
              </div>
              <div className="panel">
                <PanelTitle icon={<ShieldCheck />} title="Trazabilidad" subtitle="Acciones recientes de la sesión." />
                <AuditList audit={audit.filter(a => a.action.includes(activePerson.name) || a.actor === role).slice(0, 8)} />
              </div>
            </div>
          )}

          {page === 'Mis incidencias' && (
            <IncidentsView
              incidents={incidentsForView}
              role={role}
              onNew={() => setModal('incident')}
              onReview={setSelectedIncident}
              canReview={canReviewIncident}
            />
          )}

          {page === 'Panel' && (
            <Dashboard
              role={role}
              records={records}
              incidents={incidentsForView}
              setPage={setPage}
            />
          )}

          {page === 'Equipo' && (
            <div className="panel">
              <div className="panel-toolbar">
                <PanelTitle icon={<Users />} title="Asistencia del equipo" subtitle="Estado de jornada por colaborador." />
                <div className="search-box">
                  <Search size={16} />
                  <input placeholder="Buscar colaborador o área" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
              </div>
              <PeopleTable people={filteredPeople} records={records} />
            </div>
          )}

          {page === 'Incidencias' && (
            <IncidentsView
              incidents={incidentsForView}
              role={role}
              onNew={() => showNotice('Las incidencias nuevas se generan desde la vista del colaborador.')}
              onReview={setSelectedIncident}
              canReview={canReviewIncident}
            />
          )}

          {page === 'Reportes' && (
            <ReportsView
              role={role}
              reportStart={reportStart}
              setReportStart={setReportStart}
              reportEnd={reportEnd}
              setReportEnd={setReportEnd}
              reportArea={reportArea}
              setReportArea={setReportArea}
              reportPerson={reportPerson}
              setReportPerson={setReportPerson}
              reportType={reportType}
              setReportType={setReportType}
              people={visiblePeople()}
              onExport={exportReport}
              recordCount={getReportData().length}
              incidentCount={visibleIncidents().filter(i => i.date >= reportStart && i.date <= reportEnd).length}
            />
          )}

          {page === 'Checador' && (
            <Checador
              people={role === 'Colaborador' ? [activePerson] : demoPeople}
              nextLabelFor={nextLabelFor}
              weekMinutes={weeklyMinutes}
              validations={validations}
              onResult={registerFromChecador}
              formatDuration={formatDuration}
            />
          )}

          {page === 'Biometría' && (
            <BiometricView
              cameraActive={cameraActive}
              cameraError={cameraError}
              biometricStatus={biometricStatus}
              videoRef={videoRef}
              onStart={startCamera}
              onStop={() => {
                stopCamera()
                setBiometricStatus('Cámara detenida')
              }}
              onSimulate={simulateBiometric}
            />
          )}

          {page === 'Configuración' && (
            <SettingsView
              settings={settings}
              setSettings={setSettings}
              onSave={() => {
                addAudit('Configuración general actualizada')
                showNotice('Configuración guardada en la sesión demo.')
              }}
            />
          )}
        </div>

        <footer className="footer">
          <span>Orbitra | Control de Jornada</span>
          <span>Prototipo funcional · Datos simulados · No conectado a producción</span>
        </footer>
      </main>

      {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" />}

      {notice && <div className="toast"><CheckCircle2 size={18} />{notice}</div>}

      {modal === 'register' && (
        <Modal title="Confirmar movimiento" onClose={() => setModal(null)}>
          <p className="modal-lead">Estás por registrar el siguiente movimiento de tu jornada.</p>
          <div className="confirm-event">
            <div className="event-icon current"><Clock3 size={19} /></div>
            <div><b>{eventLabels[nextEvent]}</b><small>{formatTime(new Date().toISOString())} · Hora del dispositivo</small></div>
          </div>
          <div className="warning-note">
            <CircleAlert size={16} />
            En una implementación productiva, la hora deberá validarse y sellarse desde el servidor.
          </div>
          <div className="modal-actions">
            <button className="secondary-btn" onClick={() => setModal(null)}>Cancelar</button>
            <button className="primary-btn" onClick={registerEvent}>Confirmar registro</button>
          </div>
        </Modal>
      )}

      {modal === 'incident' && (
        <Modal title="Nueva solicitud de incidencia" onClose={() => setModal(null)}>
          <p className="modal-lead">La solicitud será enviada al responsable de área para su revisión.</p>
          <label className="field-label">Tipo de incidencia</label>
          <select className="field" value={incidentType} onChange={e => setIncidentType(e.target.value)}>
            {settings.incidentTypes.map(type => <option key={type}>{type}</option>)}
          </select>
          <label className="field-label">Descripción / justificación</label>
          <textarea
            className="field textarea"
            rows="4"
            placeholder="Describe qué ocurrió y qué registro requiere revisión..."
            value={incidentDetail}
            onChange={e => setIncidentDetail(e.target.value)}
          />
          <div className="modal-actions">
            <button className="secondary-btn" onClick={() => setModal(null)}>Cancelar</button>
            <button className="primary-btn" onClick={submitIncident}>Enviar solicitud</button>
          </div>
        </Modal>
      )}

      {selectedIncident && (
        <Modal title={`Revisión ${selectedIncident.id}`} onClose={() => {
          setSelectedIncident(null)
          setDecisionComment('')
        }}>
          <div className="incident-detail">
            <Status status={selectedIncident.status} />
            <h3>{selectedIncident.type}</h3>
            <p>{selectedIncident.detail}</p>
            <small>{selectedIncident.person} · {selectedIncident.area} · {formatDate(selectedIncident.date)}</small>
          </div>

          {selectedIncident.history?.length > 0 && (
            <div className="incident-history">
              <b>Historial de autorización</b>
              {selectedIncident.history.map((h, index) => (
                <div key={index}>
                  <strong>{h.action}</strong>
                  <small>{h.actor} · {formatTime(h.at)}</small>
                  <p>{h.comment}</p>
                </div>
              ))}
            </div>
          )}

          {canReviewIncident(selectedIncident) ? (
            <>
              <label className="field-label">Comentario de revisión (obligatorio)</label>
              <textarea
                className="field textarea"
                rows="3"
                value={decisionComment}
                onChange={e => setDecisionComment(e.target.value)}
                placeholder="Escribe el motivo de la decisión..."
              />
              <div className="modal-actions">
                <button className="danger-btn" onClick={() => decideIncident(selectedIncident, false)}>Rechazar</button>
                <button className="primary-btn" onClick={() => decideIncident(selectedIncident, true)}>
                  {role === 'Responsable de área' ? 'Autorizar a RH' : 'Validar y cerrar'}
                </button>
              </div>
            </>
          ) : (
            <div className="warning-note">Esta vista es de consulta o la incidencia no requiere acción para tu rol.</div>
          )}
        </Modal>
      )}
    </div>
  )
}

/* -------------------- COMPONENTES -------------------- */

function pageDescription(page, role) {
  const descriptions = {
    'Mi jornada': 'Registra tus movimientos de forma simple y conserva su trazabilidad.',
    'Mi historial': 'Consulta tus movimientos y revisa el detalle de cada día.',
    'Mi expediente': 'Consulta el resumen individual y el historial de actividad.',
    'Mis incidencias': 'Consulta tus solicitudes y su avance de autorización.',
    Panel: role === 'Responsable de área'
      ? 'Supervisa el estado de jornada y las solicitudes de tu equipo.'
      : 'Indicadores y seguimiento general del control de jornada.',
    Equipo: 'Supervisa el estado de jornada de las personas de tu equipo.',
    Incidencias: 'Autoriza, valida y da seguimiento a solicitudes de corrección.',
    Reportes: 'Consulta y exporta información de asistencia y tiempo trabajado.',
    Checador: 'Simula el registro de jornada con validación facial y consulta el tope semanal 2027.',
    Biometría: 'Consulta la arquitectura demostrativa de validación biométrica.',
    Configuración: 'Administra horarios de referencia y catálogos del prototipo.'
  }
  return descriptions[page] || ''
}

function PanelTitle({ icon, title, subtitle }) {
  return (
    <div className="panel-title">
      <div className="panel-icon">{icon}</div>
      <div><h2>{title}</h2><p>{subtitle}</p></div>
    </div>
  )
}

function Metric({ label, value }) {
  return <div className="mini-metric"><small>{label}</small><b>{value}</b></div>
}

function Status({ status }) {
  const cls = status?.includes('Pendiente')
    ? 'pending'
    : status === 'Rechazada'
      ? 'rejected'
      : 'closed'

  return <span className={`status ${cls}`}><i />{status}</span>
}

function EmptyRow({ text, cols }) {
  return <tr><td colSpan={cols} className="empty-cell">{text}</td></tr>
}

function EmployeeCard({ person }) {
  return (
    <div className="employee-card">
      <div className="avatar large">{person.initials}</div>
      <div>
        <h3>{person.name}</h3>
        <p>{person.area} · {person.role}</p>
        <span className="status-ok">Colaborador activo · Demo</span>
      </div>
    </div>
  )
}

function AuditList({ audit }) {
  return (
    <div className="audit-list">
      {audit.length ? audit.map((item, index) => (
        <div className="audit-row" key={index}>
          <div className="audit-dot" />
          <div><b>{item.action}</b><small>{item.actor} · {formatTime(item.at)}</small></div>
        </div>
      )) : <p className="body-copy">No hay movimientos en la bitácora.</p>}
    </div>
  )
}

function PeopleTable({ people, records }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Colaborador</th><th>Área</th><th>Horario</th><th>Estado actual</th><th>Tiempo trabajado</th></tr></thead>
        <tbody>
          {people.length ? people.map(person => {
            const record = records[`${person.id}_${dateKey()}`]
            const status = getRecordStatus(record)
            return (
              <tr key={person.id}>
                <td>
                  <div className="person-cell">
                    <div className="avatar">{person.initials}</div>
                    <div><b>{person.name}</b><small>{person.role}</small></div>
                  </div>
                </td>
                <td>{person.area}</td>
                <td>{person.schedule}</td>
                <td><Status status={status} /></td>
                <td>{formatDuration(getWorkedMinutes(record))}</td>
              </tr>
            )
          }) : <EmptyRow text="No se encontraron colaboradores." cols={5} />}
        </tbody>
      </table>
    </div>
  )
}

function Dashboard({ role, records, incidents, setPage }) {
  const todayRecords = Object.values(records).filter(r => r.date === dateKey() && r.events?.length)
  const openIncidents = incidents.filter(i => i.status.startsWith('Pendiente')).length
  const completed = todayRecords.filter(r => r.events.length === 4).length

  const isEmployee = role === 'Colaborador'

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label"><span>Personas con registro</span><Clock3 size={18} /></div>
          <b>{todayRecords.length}<small> / {demoPeople.length}</small></b>
          <p>Movimientos iniciados hoy</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><span>Jornadas completas</span><CheckCircle2 size={18} /></div>
          <b>{completed}</b>
          <p>Cuatro movimientos registrados</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><span>Incidencias abiertas</span><CircleAlert size={18} /></div>
          <b>{openIncidents}</b>
          <p>Requieren seguimiento</p>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><span>Personas en demo</span><Users size={18} /></div>
          <b>{role === 'Responsable de área' ? demoPeople.filter(p => p.area === 'Desarrollo').length : demoPeople.length}</b>
          <p>Datos completamente ficticios</p>
        </div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <PanelTitle
            icon={<Clock3 />}
            title={isEmployee ? 'Tu jornada de hoy' : 'Estado de jornada'}
            subtitle="Consulta los movimientos y su avance."
          />
          {isEmployee ? (
            <p className="body-copy">Consulta tu jornada para registrar el siguiente movimiento.</p>
          ) : (
            <div className="compact-events">
              {todayRecords.slice(0, 5).map(record => {
                const person = demoPeople.find(p => p.id === record.personId)
                return (
                  <div className="compact-event" key={record.personId}>
                    <div className="event-icon done"><Check size={15} /></div>
                    <div><b>{person?.name}</b><small>{getRecordStatus(record)}</small></div>
                    <span>{record.events.length}/4</span>
                  </div>
                )
              })}
              {!todayRecords.length && <p className="body-copy">Aún no hay movimientos registrados hoy.</p>}
            </div>
          )}
          <button className="secondary-btn" onClick={() => setPage(isEmployee ? 'Mi jornada' : 'Equipo')}>
            {isEmployee ? 'Ir a mi jornada' : 'Consultar equipo'} <ArrowRight size={16} />
          </button>
        </div>

        <div className="panel">
          <PanelTitle icon={<ClipboardCheck />} title="Incidencias recientes" subtitle="Solicitudes que requieren seguimiento." />
          <div className="recent-list">
            {incidents.slice(0, 4).map(item => (
              <div className="recent-item" key={item.id}>
                <div className="recent-icon"><FileText size={17} /></div>
                <div><b>{item.type}</b><small>{item.person} · {item.id}</small></div>
                <Status status={item.status} />
              </div>
            ))}
            {!incidents.length && <p className="body-copy">No hay incidencias registradas.</p>}
          </div>
          <button className="text-btn" onClick={() => setPage(isEmployee ? 'Mis incidencias' : 'Incidencias')}>
            Ver bandeja completa <ArrowRight size={15} />
          </button>
        </div>
      </div>

      <div className="process-strip">
        <div><span>01</span><b>Colaborador</b><small>Registra movimientos y solicita correcciones.</small></div>
        <ArrowRight />
        <div><span>02</span><b>Responsable de área</b><small>Revisa y autoriza o rechaza solicitudes.</small></div>
        <ArrowRight />
        <div><span>03</span><b>Recursos Humanos</b><small>Valida, cierra y conserva la trazabilidad.</small></div>
      </div>
    </>
  )
}

function HistoryView({
  records, personId, selectedDate, setSelectedDate,
  calendarMonth, setCalendarMonth, onExport
}) {
  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)
  const firstWeekday = monthStart.getDay()
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate()

  const monthRecords = Object.values(records).filter(r => r.personId === personId)
  const selectedRecord = records[`${personId}_${selectedDate}`]
  const days = []

  for (let i = 0; i < firstWeekday; i++) days.push(null)
  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day))
    days.push({ day, key, record: records[`${personId}_${key}`] })
  }

  return (
    <div className="grid-two">
      <div className="panel">
        <PanelTitle icon={<CalendarDays />} title="Calendario de asistencia" subtitle="Selecciona un día para consultar sus movimientos." />
        <div className="calendar-head">
          <button className="icon-btn" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}><ChevronLeft /></button>
          <b>{calendarMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</b>
          <button className="icon-btn" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}><ChevronRight /></button>
        </div>
        <div className="calendar-grid">
          {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => <b className="calendar-weekday" key={i}>{d}</b>)}
          {days.map((item, index) => item ? (
            <button
              key={item.key}
              className={`calendar-day ${selectedDate === item.key ? 'selected' : ''} ${item.record?.events?.length === 4 ? 'has-record' : ''}`}
              onClick={() => setSelectedDate(item.key)}
            >
              {item.day}
              {item.record?.events?.length > 0 && <i />}
            </button>
          ) : <span key={`empty-${index}`} />)}
        </div>
        <div className="calendar-legend"><span><i className="legend-dot" /> Día con registros</span><span><i className="legend-dot selected-dot" /> Día seleccionado</span></div>
        <div className="panel-footer">
          <span>{monthRecords.length} días con registros históricos</span>
          <button className="text-btn" onClick={onExport}><Download size={15} /> Exportar historial</button>
        </div>
      </div>

      <div className="panel">
        <PanelTitle icon={<FileClock />} title="Detalle del día" subtitle={formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
        {selectedRecord?.events?.length ? (
          <>
            <div className="event-list">
              {eventLabels.map((label, index) => (
                <div className={`event-row ${selectedRecord.events[index] ? 'done' : ''}`} key={label}>
                  <div className="event-icon">{selectedRecord.events[index] ? <Check size={17} /> : <span>{index + 1}</span>}</div>
                  <div className="event-copy"><b>{label}</b><small>{formatTime(selectedRecord.events[index]?.at)}</small></div>
                  {selectedRecord.events[index] && <span className="status-ok">Registrado</span>}
                </div>
              ))}
            </div>
            <div className="history-total">
              <small>Tiempo trabajado</small>
              <b>{formatDuration(getWorkedMinutes(selectedRecord))}</b>
            </div>
          </>
        ) : (
          <div className="empty-history">
            <CalendarDays size={28} />
            <b>Sin registros para este día</b>
            <p>Selecciona otra fecha del calendario.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function IncidentsView({ incidents, role, onNew, onReview, canReview }) {
  return (
    <div className="panel">
      <div className="panel-toolbar">
        <PanelTitle icon={<ClipboardCheck />} title="Bandeja de incidencias" subtitle="Seguimiento de solicitudes y autorizaciones." />
        {role === 'Colaborador' && <button className="primary-btn" onClick={onNew}>Nueva incidencia</button>}
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Folio</th><th>Colaborador</th><th>Tipo</th><th>Fecha</th><th>Estado</th><th>Responsable</th><th></th></tr></thead>
          <tbody>
            {incidents.length ? incidents.map(item => (
              <tr key={item.id}>
                <td><b>{item.id}</b></td>
                <td>{item.person}</td>
                <td>{item.type}</td>
                <td>{formatDate(item.date)}</td>
                <td><Status status={item.status} /></td>
                <td>{item.owner}</td>
                <td><button className="small-btn" onClick={() => onReview(item)}>{canReview(item) ? 'Revisar' : 'Consultar'}</button></td>
              </tr>
            )) : <EmptyRow text="No hay incidencias para mostrar." cols={7} />}
          </tbody>
        </table>
      </div>
      <div className="panel-footer"><span>{incidents.length} solicitudes en esta vista</span></div>
    </div>
  )
}

function ReportsView({
  role, reportStart, setReportStart, reportEnd, setReportEnd,
  reportArea, setReportArea, reportPerson, setReportPerson,
  reportType, setReportType, people, onExport, recordCount, incidentCount
}) {
  return (
    <div className="stack">
      <div className="panel">
        <PanelTitle icon={<CalendarRange />} title="Filtros del reporte" subtitle="Define el periodo y los criterios de consulta." />
        <div className="report-filters">
          <div><label className="field-label">Fecha inicial</label><input className="field" type="date" value={reportStart} onChange={e => setReportStart(e.target.value)} /></div>
          <div><label className="field-label">Fecha final</label><input className="field" type="date" value={reportEnd} onChange={e => setReportEnd(e.target.value)} /></div>
          <div>
            <label className="field-label">Área</label>
            <select className="field" value={reportArea} onChange={e => setReportArea(e.target.value)}>
              <option>Todas</option>
              {[...new Set(people.map(p => p.area))].map(area => <option key={area}>{area}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Colaborador</label>
            <select className="field" value={reportPerson} onChange={e => setReportPerson(e.target.value)}>
              <option value="Todos">Todos</option>
              {people.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
            </select>
          </div>
          <div className="report-type">
            <label className="field-label">Tipo de reporte</label>
            <select className="field" value={reportType} onChange={e => setReportType(e.target.value)}>
              <option>Asistencia por periodo</option>
              <option>Asistencia diaria</option>
              <option>Por colaborador</option>
              <option>Por área</option>
              <option>Incidencias</option>
              <option>Horas trabajadas</option>
            </select>
          </div>
        </div>
        <button className="primary-btn" onClick={onExport}><Download size={16} /> Exportar reporte CSV</button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label"><span>Registros de asistencia</span><Clock3 size={18} /></div><b>{recordCount}</b><p>Dentro del periodo seleccionado</p></div>
        <div className="kpi-card"><div className="kpi-label"><span>Incidencias</span><ClipboardCheck size={18} /></div><b>{incidentCount}</b><p>Solicitudes dentro del periodo</p></div>
      </div>

      <div className="panel">
        <PanelTitle icon={<FileText />} title="Contenido del reporte" subtitle="La exportación utilizará los filtros seleccionados." />
        <div className="report-preview">
          <div><CheckCircle2 /><span>Asistencia por periodo y diaria</span></div>
          <div><CheckCircle2 /><span>Consulta por colaborador o área</span></div>
          <div><CheckCircle2 /><span>Incidencias y estados de autorización</span></div>
          <div><CheckCircle2 /><span>Horas trabajadas con descuento de comida</span></div>
        </div>
        {reportStart > reportEnd && <p className="inline-error">La fecha inicial no puede ser posterior a la fecha final.</p>}
        {role === 'Responsable de área' && <p className="privacy-note"><LockKeyhole size={15} /> La información se limita al área asignada en esta demostración.</p>}
      </div>
    </div>
  )
}

function BiometricView({
  cameraActive, cameraError, biometricStatus,
  videoRef, onStart, onStop, onSimulate
}) {
  return (
    <div className="grid-two">
      <div className="panel">
        <PanelTitle icon={<Camera />} title="Prueba de cámara" subtitle="Vista previa local del dispositivo." />
        <div className={`camera-preview ${cameraActive ? 'active' : ''}`}>
          {cameraActive ? (
            <video ref={videoRef} autoPlay muted playsInline />
          ) : (
            <div className="camera-placeholder">
              <Camera size={38} />
              <b>Cámara desactivada</b>
              <small>Activa la cámara para iniciar la demostración.</small>
            </div>
          )}
          {cameraActive && <div className="camera-frame" />}
        </div>
        {cameraError && <p className="inline-error">{cameraError}</p>}
        <div className="camera-status"><span className={cameraActive ? 'online-dot' : 'offline-dot'} /> {biometricStatus}</div>
        <div className="modal-actions">
          {!cameraActive
            ? <button className="primary-btn" onClick={onStart}><Camera size={16} /> Activar cámara</button>
            : <>
                <button className="secondary-btn" onClick={onSimulate}><Fingerprint size={16} /> Simular validación</button>
                <button className="danger-btn" onClick={onStop}><X size={16} /> Detener cámara</button>
              </>}
        </div>
        <div className="warning-note"><ShieldCheck size={16} /> La imagen se muestra localmente. No se almacena ni se envía a un servidor.</div>
      </div>

      <div className="stack">
        <div className="panel">
          <PanelTitle icon={<Fingerprint />} title="Arquitectura conceptual" subtitle="Flujo de integración propuesto." />
          <div className="biometric-flow">
            <div><Camera /><span><b>1. Cámara</b><small>Captura local con permiso del usuario.</small></span></div>
            <ArrowDownToLine />
            <div><Fingerprint /><span><b>2. Motor biométrico externo</b><small>Servicio especializado de comparación.</small></span></div>
            <ArrowDownToLine />
            <div><UserCheck /><span><b>3. Validación</b><small>Resultado de coincidencia y reglas.</small></span></div>
            <ArrowDownToLine />
            <div><Clock3 /><span><b>4. Control de jornada</b><small>Registro y trazabilidad del evento.</small></span></div>
          </div>
        </div>

        <div className="panel">
          <PanelTitle icon={<ShieldCheck />} title="Consideraciones de seguridad" subtitle="Requisitos para una implementación real." />
          <div className="security-list">
            <div><CheckCircle2 /> Consentimiento y base legal documentados.</div>
            <div><CheckCircle2 /> Aviso de privacidad y finalidad del tratamiento.</div>
            <div><CheckCircle2 /> Cifrado y control de acceso.</div>
            <div><CheckCircle2 /> Retención y eliminación de datos biométricos.</div>
            <div><CheckCircle2 /> Auditoría y mecanismos contra suplantación.</div>
            <div><CheckCircle2 /> Alternativa de registro sin cámara.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SettingsView({ settings, setSettings, onSave }) {
  const [newType, setNewType] = useState('')

  function update(key, value) {
    setSettings(previous => ({ ...previous, [key]: value }))
  }

  function addType() {
    const value = newType.trim()
    if (!value || settings.incidentTypes.includes(value)) return
    update('incidentTypes', [...settings.incidentTypes, value])
    setNewType('')
  }

  return (
    <div className="grid-two">
      <div className="panel">
        <PanelTitle icon={<AlarmClock />} title="Horarios de referencia" subtitle="Valores ilustrativos para la presentación." />
        <label className="field-label">Nombre del horario</label>
        <input className="field" value={settings.scheduleName} onChange={e => update('scheduleName', e.target.value)} />
        <div className="form-two">
          <div><label className="field-label">Entrada</label><input className="field" type="time" value={settings.scheduleStart} onChange={e => update('scheduleStart', e.target.value)} /></div>
          <div><label className="field-label">Salida</label><input className="field" type="time" value={settings.scheduleEnd} onChange={e => update('scheduleEnd', e.target.value)} /></div>
        </div>
        <button className="primary-btn" onClick={onSave}>Guardar configuración</button>
      </div>

      <div className="panel">
        <PanelTitle icon={<ListChecks />} title="Tipos de incidencia" subtitle="Catálogo de solicitudes del prototipo." />
        <div className="chips">
          {settings.incidentTypes.map(type => (
            <span key={type}>{type}<button title="Eliminar tipo" onClick={() => update('incidentTypes', settings.incidentTypes.filter(t => t !== type))}><X size={12} /></button></span>
          ))}
        </div>
        <div className="add-type">
          <input className="field" value={newType} onChange={e => setNewType(e.target.value)} placeholder="Agregar tipo de incidencia" />
          <button className="secondary-btn" onClick={addType}>Agregar</button>
        </div>
        <div className="workflow">
          <b>Flujo de autorización</b>
          <div><span>1</span> Colaborador solicita</div>
          <div><span>2</span> Responsable de área autoriza o rechaza</div>
          <div><span>3</span> RH valida y cierra</div>
        </div>
      </div>

      <div className="panel span-two">
        <PanelTitle icon={<FileClock />} title="Bitácora de configuración" subtitle="Registro de acciones de esta sesión." />
        <p className="privacy-note"><ShieldCheck size={16} /> Los cambios se guardan en el almacenamiento local del navegador.</p>
      </div>
    </div>
  )
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose}><X size={19} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
