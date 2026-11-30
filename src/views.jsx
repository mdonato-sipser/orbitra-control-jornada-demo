import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert,
  Clock3, Download, FileText, KeyRound, Plus, ScanFace, Search, ShieldCheck, X
} from 'lucide-react'
import {
  WEEK_LIMITS, demoPeople, eventLabels, shortLabels, dateKey, dateKeyOffset,
  formatDate, formatTime, formatDuration, getWorkedMinutes, getRecordStatus,
  lastSevenDays, weekMinutes, downloadCsv
} from './lib.js'

/* =============== Piezas pequeñas =============== */

export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function Clock({ seconds = true }) {
  const now = useNow(1000)
  const d = new Date(now)
  const hm = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })
  return (
    <div className="clock" aria-label={`Hora actual ${hm}`}>
      {hm}{seconds && <small>{String(d.getSeconds()).padStart(2, '0')}</small>}
    </div>
  )
}

export function Avatar({ person, size = 'md' }) {
  return <span className={`avatar avatar-${size}`} aria-hidden="true">{person.initials}</span>
}

export function Status({ status }) {
  const tone = {
    'Sin iniciar': 'idle', 'En jornada': 'live', 'En comida': 'lunch', 'Jornada cerrada': 'done',
    Cerrada: 'done', Rechazada: 'bad'
  }[status] || (status?.startsWith('Pendiente') ? 'wait' : 'idle')
  return <span className={`chip chip-${tone}`}><i />{status}</span>
}

export function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="sheet-backdrop" onMouseDown={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <header className="sheet-head">
          <div><h2>{title}</h2></div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

function Empty({ icon, title, text }) {
  return (
    <div className="empty">
      {icon}
      <b>{title}</b>
      {text && <p>{text}</p>}
    </div>
  )
}

function methodShort(method) {
  if (!method) return 'Manual'
  return method.startsWith('Facial') ? 'Rostro' : method.startsWith('PIN') ? 'PIN' : method
}

/* =============== Mi jornada =============== */

export function MyDay({ person, record, records, settings, onPunch, onIncident }) {
  useNow(30000)
  const events = record?.events || []
  const next = events.length
  const worked = getWorkedMinutes(record)
  const status = getRecordStatus(record)
  const days = lastSevenDays(records, person.id)
  const total = days.reduce((s, d) => s + d.minutes, 0)
  const cap = WEEK_LIMITS[settings.weekYear] * 60
  const pct = Math.min(100, Math.round((total / cap) * 100))
  const maxBar = 600

  return (
    <div className="day-grid">
      <div className="stack">
      <section className="card punch" aria-labelledby="punch-title">
        <div className="punch-head">
          <div>
            <h2 id="punch-title" className="sr-only">Registro de hoy</h2>
            <Clock />
            <div className="punch-date">
              {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
          </div>
          <Status status={status} />
        </div>

        <ol className="steps">
          {eventLabels.map((label, i) => (
            <li key={label} className={i < next ? 'done' : i === next ? 'current' : ''}>
              <span className="dot">{i < next ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
              <div>
                <b>{shortLabels[i]}</b>
                <small>
                  {events[i]
                    ? `${formatTime(events[i].at)} · ${methodShort(events[i].method)}`
                    : i === next ? 'Siguiente' : 'Pendiente'}
                </small>
              </div>
            </li>
          ))}
        </ol>

        {next < 4 ? (
          <>
            <button className="btn btn-punch" onClick={onPunch}>
              <ScanFace size={22} />
              <span>Registrar {shortLabels[next].toLowerCase()}</span>
            </button>
            <p className="hint">Se abre la cámara para verificar tu rostro. Si prefieres, puedes usar tu PIN.</p>
          </>
        ) : (
          <div className="closed-banner">
            <CheckCircle2 size={20} />
            <div><b>Jornada cerrada</b><small>Trabajaste {formatDuration(worked)} hoy.</small></div>
          </div>
        )}
      </section>

        <button className="card link-card" onClick={onIncident}>
          <FileText size={20} />
          <div><b>¿Olvidaste registrar algo?</b><small>Pide una corrección a tu responsable.</small></div>
          <ArrowRight size={18} />
        </button>
      </div>

      <aside className="side">
        <section className="card" aria-labelledby="today-title">
          <h3 id="today-title">Hoy</h3>
          <div className="figure">{formatDuration(worked)}</div>
          <p className="muted small">Tiempo trabajado. La comida se descuenta cuando registras salida y regreso.</p>
        </section>

        <section className="card" aria-labelledby="week-title">
          <div className="card-row">
            <h3 id="week-title">Últimos 7 días</h3>
            <span className={`small ${pct >= 90 ? 'warn-text' : 'muted'}`}>{pct}% del tope</span>
          </div>
          <div className="bars" role="img" aria-label={`Horas por día, total ${formatDuration(total)} de ${WEEK_LIMITS[settings.weekYear]} horas`}>
            {days.map(d => (
              <div className={`bar ${d.today ? 'today' : ''}`} key={d.key} title={`${d.weekday}: ${formatDuration(d.minutes)}`}>
                <i style={{ height: `${Math.max(d.minutes ? 6 : 0, Math.round((d.minutes / maxBar) * 100))}%` }} />
                <span>{d.weekday}</span>
              </div>
            ))}
          </div>
          <div className="meter"><i className={pct >= 90 ? 'warn' : ''} style={{ width: `${pct}%` }} /></div>
          <p className="muted small">
            {formatDuration(total)} de {WEEK_LIMITS[settings.weekYear]} h, el máximo semanal en {settings.weekYear}.
          </p>
        </section>

      </aside>
    </div>
  )
}

/* =============== Resumen (responsable y RH) =============== */

export function Summary({ people, records, incidents, canReview, onReview, goTo, incidentsTab }) {
  const today = dateKey()
  const rows = people.map(p => ({ person: p, record: records[`${p.id}_${today}`] }))
  const withRecord = rows.filter(r => r.record?.events?.length).length
  const atLunch = rows.filter(r => getRecordStatus(r.record) === 'En comida').length
  const missing = rows.length - withRecord
  const toReview = incidents.filter(canReview)

  return (
    <div className="stack">
      <section className="stats card" aria-label="Resumen de hoy">
        <div><b>{withRecord}<small>/{rows.length}</small></b><span>con registro hoy</span></div>
        <div><b>{atLunch}</b><span>en comida</span></div>
        <div><b>{missing}</b><span>sin registro</span></div>
        <div className={toReview.length ? 'attn' : ''}><b>{toReview.length}</b><span>por atender</span></div>
      </section>

      <div className="two-col">
        <section className="card" aria-labelledby="todo-title">
          <div className="card-row">
            <h3 id="todo-title">Por atender</h3>
            <button className="link" onClick={() => goTo(incidentsTab)}>Ver todas <ArrowRight size={14} /></button>
          </div>
          {toReview.length ? (
            <ul className="list">
              {toReview.slice(0, 5).map(item => (
                <li key={item.id}>
                  <div className="grow"><b>{item.type}</b><small>{item.person} · {formatDate(item.date, { year: undefined })}</small></div>
                  <button className="btn btn-sm btn-primary" onClick={() => onReview(item)}>Revisar</button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={<CheckCircle2 size={26} />} title="Todo al día" text="No hay solicitudes esperando tu decisión." />
          )}
        </section>

        <section className="card" aria-labelledby="now-title">
          <div className="card-row">
            <h3 id="now-title">Equipo ahora</h3>
            <button className="link" onClick={() => goTo('Equipo')}>Ver equipo <ArrowRight size={14} /></button>
          </div>
          <ul className="list">
            {rows.slice(0, 6).map(({ person, record }) => (
              <li key={person.id}>
                <Avatar person={person} size="sm" />
                <div className="grow"><b>{person.name}</b><small>{record?.events?.[0] ? `Entrada ${formatTime(record.events[0].at)}` : person.schedule}</small></div>
                <Status status={getRecordStatus(record)} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

/* =============== Equipo =============== */

const TEAM_FILTERS = ['Todos', 'En jornada', 'En comida', 'Jornada cerrada', 'Sin iniciar']

export function Team({ people, records, settings }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Todos')
  const today = dateKey()
  const cap = WEEK_LIMITS[settings.weekYear] * 60

  const rows = people
    .map(p => ({ person: p, record: records[`${p.id}_${today}`] }))
    .filter(({ person, record }) =>
      (filter === 'Todos' || getRecordStatus(record) === filter) &&
      `${person.name} ${person.area} ${person.role}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <section className="card">
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input aria-label="Buscar colaborador" placeholder="Buscar por nombre o área" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="segmented" role="group" aria-label="Filtrar por estado">
          {TEAM_FILTERS.map(f => (
            <button key={f} className={filter === f ? 'on' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Colaborador</th><th>Estado</th><th>Entrada</th><th>Hoy</th><th>Últimos 7 días</th></tr>
          </thead>
          <tbody>
            {rows.length ? rows.map(({ person, record }) => {
              const wk = weekMinutes(records, person.id)
              const pct = Math.min(100, Math.round((wk / cap) * 100))
              return (
                <tr key={person.id}>
                  <td>
                    <div className="person"><Avatar person={person} size="sm" /><div><b>{person.name}</b><small>{person.area} · {person.schedule}</small></div></div>
                  </td>
                  <td><Status status={getRecordStatus(record)} /></td>
                  <td>{formatTime(record?.events?.[0]?.at)}</td>
                  <td>{formatDuration(getWorkedMinutes(record))}</td>
                  <td>
                    <div className="mini-meter"><div className="meter"><i className={pct >= 90 ? 'warn' : ''} style={{ width: `${pct}%` }} /></div><small>{formatDuration(wk)}</small></div>
                  </td>
                </tr>
              )
            }) : (
              <tr><td colSpan={5}><Empty icon={<Search size={24} />} title="Sin resultados" text="Cambia el filtro o la búsqueda." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* =============== Incidencias =============== */

const INCIDENT_FILTERS = ['Todas', 'Pendientes', 'Cerradas']

export function IncidentsView({ incidents, role, onNew, onReview, canReview }) {
  const [filter, setFilter] = useState('Todas')
  const shown = incidents.filter(i =>
    filter === 'Todas' ||
    (filter === 'Pendientes' ? i.status.startsWith('Pendiente') : !i.status.startsWith('Pendiente')))

  return (
    <section className="card">
      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Filtrar incidencias">
          {INCIDENT_FILTERS.map(f => (
            <button key={f} className={filter === f ? 'on' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
        {(role === 'Colaborador' || role === 'Administrador') && (
          <button className="btn btn-primary" onClick={onNew}><Plus size={16} /> Nueva solicitud</button>
        )}
      </div>

      {shown.length ? (
        <ul className="incident-list">
          {shown.map(item => (
            <li key={item.id}>
              <div className="grow">
                <b>{item.type}</b>
                <p>{item.detail}</p>
                <small>{item.id} · {item.person} · {formatDate(item.date)}</small>
              </div>
              <Status status={item.status} />
              <button className={`btn btn-sm ${canReview(item) ? 'btn-primary' : ''}`} onClick={() => onReview(item)}>
                {canReview(item) ? 'Revisar' : 'Ver detalle'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          icon={<FileText size={26} />}
          title="No hay solicitudes aquí"
          text={role === 'Colaborador' ? 'Si olvidaste registrar un movimiento, crea una solicitud.' : 'Cuando lleguen solicitudes aparecerán en esta lista.'}
        />
      )}
    </section>
  )
}

/* =============== Historial =============== */

export function HistoryView({ records, personId, onExport }) {
  const [selected, setSelected] = useState(dateKey())
  const [month, setMonth] = useState(new Date())

  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const lead = (first.getDay() + 6) % 7
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null)]
  for (let d = 1; d <= count; d++) {
    const key = dateKey(new Date(month.getFullYear(), month.getMonth(), d))
    cells.push({ d, key, has: records[`${personId}_${key}`]?.events?.length > 0 })
  }
  const record = records[`${personId}_${selected}`]

  return (
    <div className="two-col">
      <section className="card">
        <div className="card-row">
          <button className="icon-btn" aria-label="Mes anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={18} /></button>
          <h3 className="cap">{month.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</h3>
          <button className="icon-btn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={18} /></button>
        </div>
        <div className="calendar">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span className="wd" key={i}>{d}</span>)}
          {cells.map((c, i) => c
            ? <button key={c.key} className={`day ${selected === c.key ? 'sel' : ''} ${c.has ? 'has' : ''}`} aria-pressed={selected === c.key} onClick={() => setSelected(c.key)}>{c.d}</button>
            : <span key={`e${i}`} />)}
        </div>
        <div className="card-foot">
          <small className="muted">Un punto marca los días con registros.</small>
          <button className="link" onClick={onExport}><Download size={14} /> Exportar historial</button>
        </div>
      </section>

      <section className="card">
        <h3 className="cap">{formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long', year: undefined })}</h3>
        {record?.events?.length ? (
          <>
            <ul className="list">
              {eventLabels.map((label, i) => {
                const e = record.events[i]
                return (
                  <li key={label}>
                    <span className={`dot ${e ? 'done' : ''}`}>{e ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
                    <div className="grow"><b>{shortLabels[i]}</b><small>{e ? `${methodShort(e.method)}${e.score ? ` · ${e.score}%` : ''}` : 'Sin registro'}</small></div>
                    <span className="time">{formatTime(e?.at)}</span>
                  </li>
                )
              })}
            </ul>
            <div className="total"><span>Tiempo trabajado</span><b>{formatDuration(getWorkedMinutes(record))}</b></div>
          </>
        ) : (
          <Empty icon={<CalendarDays size={26} />} title="Sin registros ese día" text="Elige otro día del calendario." />
        )}
      </section>
    </div>
  )
}

/* =============== Reportes =============== */

const REPORT_TYPES = ['Asistencia por periodo', 'Horas trabajadas', 'Incidencias']

export function ReportsView({ role, records, incidents, people, areaLimit, onExported }) {
  const [start, setStart] = useState(dateKeyOffset(-7))
  const [end, setEnd] = useState(dateKey())
  const [area, setArea] = useState('Todas')
  const [person, setPerson] = useState('Todos')
  const [type, setType] = useState(REPORT_TYPES[0])

  const matchPerson = p => (area === 'Todas' || p.area === area) && (person === 'Todos' || String(p.id) === person)
  const rows = useMemo(() => Object.values(records)
    .filter(r => r.events?.length && r.date >= start && r.date <= end)
    .map(r => ({ r, p: demoPeople.find(x => x.id === r.personId) }))
    .filter(({ p }) => p && people.some(x => x.id === p.id) && matchPerson(p))
    .sort((a, b) => b.r.date.localeCompare(a.r.date)), [records, start, end, area, person, people])
  const incs = incidents.filter(i => i.date >= start && i.date <= end &&
    (area === 'Todas' || i.area === area) && (person === 'Todos' || String(i.personId) === person))
  const invalid = start > end

  function exportCsv() {
    if (invalid) return
    let out
    if (type === 'Incidencias') {
      out = [['Folio', 'Colaborador', 'Área', 'Fecha', 'Tipo', 'Descripción', 'Estado', 'Responsable'],
        ...incs.map(i => [i.id, i.person, i.area, i.date, i.type, i.detail, i.status, i.owner])]
    } else {
      out = [['Colaborador', 'Área', 'Fecha', 'Entrada', 'Salida a comer', 'Regreso', 'Salida', 'Tiempo trabajado', 'Método'],
        ...rows.map(({ r, p }) => [p.name, p.area, r.date, ...[0, 1, 2, 3].map(i => formatTime(r.events[i]?.at)),
          formatDuration(getWorkedMinutes(r)), methodShort(r.events[0]?.method)])]
    }
    downloadCsv('orbitra-reporte-jornada.csv', out)
    onExported()
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="filters">
          <label>Del<input className="field" type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
          <label>Al<input className="field" type="date" value={end} onChange={e => setEnd(e.target.value)} /></label>
          <label>Área
            <select className="field" value={area} onChange={e => setArea(e.target.value)}>
              <option>Todas</option>
              {[...new Set(people.map(p => p.area))].map(a => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label>Colaborador
            <select className="field" value={person} onChange={e => setPerson(e.target.value)}>
              <option>Todos</option>
              {people.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
            </select>
          </label>
          <label>Reporte
            <select className="field" value={type} onChange={e => setType(e.target.value)}>
              {REPORT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        {invalid && <p className="error">La fecha inicial no puede ser posterior a la final.</p>}
        {areaLimit && <p className="muted small"><ShieldCheck size={13} /> Solo ves información de {areaLimit}.</p>}
      </section>

      <section className="card">
        <div className="card-row">
          <h3>{type === 'Incidencias' ? `${incs.length} incidencias` : `${rows.length} registros`} en el periodo</h3>
          <button className="btn btn-primary" disabled={invalid} onClick={exportCsv}><Download size={16} /> Descargar CSV</button>
        </div>
        <div className="table-wrap">
          {type === 'Incidencias' ? (
            <table>
              <thead><tr><th>Folio</th><th>Colaborador</th><th>Tipo</th><th>Fecha</th><th>Estado</th></tr></thead>
              <tbody>
                {incs.slice(0, 8).map(i => <tr key={i.id}><td>{i.id}</td><td>{i.person}</td><td>{i.type}</td><td>{formatDate(i.date)}</td><td><Status status={i.status} /></td></tr>)}
                {!incs.length && <tr><td colSpan={5}><Empty icon={<FileText size={24} />} title="Sin incidencias" text="Prueba con otro periodo." /></td></tr>}
              </tbody>
            </table>
          ) : (
            <table>
              <thead><tr><th>Colaborador</th><th>Fecha</th><th>Entrada</th><th>Salida</th><th>Tiempo</th><th>Método</th></tr></thead>
              <tbody>
                {rows.slice(0, 8).map(({ r, p }) => (
                  <tr key={`${p.id}${r.date}`}><td>{p.name}</td><td>{formatDate(r.date)}</td><td>{formatTime(r.events[0]?.at)}</td><td>{formatTime(r.events[3]?.at)}</td><td>{formatDuration(getWorkedMinutes(r))}</td><td>{methodShort(r.events[0]?.method)}</td></tr>
                ))}
                {!rows.length && <tr><td colSpan={6}><Empty icon={<Clock3 size={24} />} title="Sin registros" text="Prueba con otro periodo o filtro." /></td></tr>}
              </tbody>
            </table>
          )}
        </div>
        {(type === 'Incidencias' ? incs.length : rows.length) > 8 && <p className="muted small">Se muestran 8 filas. El CSV incluye todas.</p>}
      </section>
    </div>
  )
}

/* =============== Ajustes =============== */

const SETTINGS_TABS = ['Jornada', 'Biometría y privacidad', 'Bitácora']

function Switch({ checked, onChange, label }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}><i /></button>
  )
}

export function SettingsView({ settings, setSettings, consents, setConsents, audit, log }) {
  const [tab, setTab] = useState(SETTINGS_TABS[0])
  const [newType, setNewType] = useState('')

  function update(key, value, note) {
    setSettings(prev => ({ ...prev, [key]: value }))
    if (note) log(note)
  }
  function addType() {
    const v = newType.trim()
    if (!v || settings.incidentTypes.includes(v)) return
    update('incidentTypes', [...settings.incidentTypes, v], `Tipo de incidencia agregado: ${v}`)
    setNewType('')
  }

  return (
    <div className="stack">
      <div className="subtabs" role="tablist">
        {SETTINGS_TABS.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Jornada' && (
        <div className="two-col">
          <section className="card">
            <h3>Horario de referencia</h3>
            <label className="field-label">Nombre</label>
            <input className="field" value={settings.scheduleName} onChange={e => update('scheduleName', e.target.value)} />
            <div className="form-two">
              <div><label className="field-label">Entrada</label><input className="field" type="time" value={settings.scheduleStart} onChange={e => update('scheduleStart', e.target.value)} /></div>
              <div><label className="field-label">Salida</label><input className="field" type="time" value={settings.scheduleEnd} onChange={e => update('scheduleEnd', e.target.value)} /></div>
            </div>
            <label className="field-label">Máximo semanal según el año</label>
            <div className="segmented" role="group" aria-label="Año">
              {Object.keys(WEEK_LIMITS).map(y => (
                <button key={y} className={Number(y) === settings.weekYear ? 'on' : ''} aria-pressed={Number(y) === settings.weekYear} onClick={() => update('weekYear', Number(y), `Año de referencia: ${y}`)}>{y}</button>
              ))}
            </div>
            <p className="muted small">En {settings.weekYear} el máximo es de {WEEK_LIMITS[settings.weekYear]} horas a la semana. El módulo lo usa como referencia y no calcula horas extra.</p>
          </section>

          <section className="card">
            <h3>Tipos de incidencia</h3>
            <div className="tags">
              {settings.incidentTypes.map(t => (
                <span key={t}>{t}<button aria-label={`Quitar ${t}`} onClick={() => update('incidentTypes', settings.incidentTypes.filter(x => x !== t), `Tipo de incidencia quitado: ${t}`)}><X size={12} /></button></span>
              ))}
            </div>
            <div className="add-row">
              <input className="field" aria-label="Nuevo tipo" value={newType} onChange={e => setNewType(e.target.value)} onKeyDown={e => e.key === 'Enter' && addType()} placeholder="Nuevo tipo de incidencia" />
              <button className="btn" onClick={addType}>Agregar</button>
            </div>
            <h3 className="mt">Quién autoriza</h3>
            <ol className="flow-list">
              <li>La persona solicita la corrección.</li>
              <li>Su responsable de área la autoriza o la rechaza.</li>
              <li>RH la valida y la cierra.</li>
            </ol>
          </section>
        </div>
      )}

      {tab === 'Biometría y privacidad' && (
        <div className="two-col">
          <section className="card">
            <h3>Cómo se registra la jornada</h3>
            <div className="setting-row">
              <div><b>Verificación facial</b><small>Usa la cámara para confirmar quién registra.</small></div>
              <Switch label="Verificación facial" checked={settings.faceEnabled} onChange={v => update('faceEnabled', v, `Verificación facial ${v ? 'activada' : 'desactivada'}`)} />
            </div>
            <div className="setting-row">
              <div><b>PIN alterno</b><small>Para quien no use la cámara o no haya dado su consentimiento.</small></div>
              <Switch label="PIN alterno" checked={settings.pinEnabled} onChange={v => update('pinEnabled', v, `PIN alterno ${v ? 'activado' : 'desactivado'}`)} />
            </div>
            {!settings.faceEnabled && !settings.pinEnabled && <p className="error">Activa al menos un método para que la gente pueda registrar.</p>}
            <div className="setting-col">
              <div className="card-row"><b>Coincidencia mínima</b><span className="figure-sm">{settings.threshold}%</span></div>
              <input type="range" min="80" max="99" value={settings.threshold} aria-label="Coincidencia mínima" onChange={e => update('threshold', Number(e.target.value))} onMouseUp={() => log(`Coincidencia mínima: ${settings.threshold}%`)} />
              <small className="muted">Más alto reduce suplantaciones y aumenta los rechazos. En la demo cambia los porcentajes simulados.</small>
            </div>
          </section>

          <section className="card">
            <h3>Consentimiento por persona</h3>
            <ul className="list">
              {demoPeople.map(p => (
                <li key={p.id}>
                  <Avatar person={p} size="sm" />
                  <div className="grow"><b>{p.name}</b><small>{consents[p.id] ? 'Consentimiento otorgado' : 'Pendiente: solo puede usar PIN'}</small></div>
                  <Switch label={`Consentimiento de ${p.name}`} checked={!!consents[p.id]} onChange={v => { setConsents(prev => ({ ...prev, [p.id]: v })); log(`Consentimiento de ${p.name}: ${v ? 'otorgado' : 'retirado'}`) }} />
                </li>
              ))}
            </ul>
          </section>

          <section className="card span-2">
            <h3>Cómo funcionaría con un servicio real</h3>
            <ol className="pipeline">
              <li><b>Cámara</b><small>Captura local con permiso de la persona.</small></li>
              <li><b>Motor biométrico</b><small>Servicio externo que compara contra la plantilla.</small></li>
              <li><b>Validación</b><small>Resultado, umbral y prueba de vida.</small></li>
              <li><b>Registro</b><small>Evento con hora de servidor y bitácora.</small></li>
            </ol>
            <ul className="checks">
              <li><CheckCircle2 size={16} /> Consentimiento y base legal documentados.</li>
              <li><CheckCircle2 size={16} /> Aviso de privacidad con finalidad y retención.</li>
              <li><CheckCircle2 size={16} /> Cifrado, control de acceso y eliminación de plantillas.</li>
              <li><CheckCircle2 size={16} /> Protección contra suplantación y auditoría.</li>
              <li><CheckCircle2 size={16} /> Alternativa de registro sin cámara.</li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'Bitácora' && (
        <section className="card">
          <h3>Bitácora de esta sesión</h3>
          <ul className="list">
            {audit.slice(0, 40).map((a, i) => (
              <li key={i}><div className="grow"><b>{a.action}</b><small>{a.actor}</small></div><span className="time">{formatTime(a.at)}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
