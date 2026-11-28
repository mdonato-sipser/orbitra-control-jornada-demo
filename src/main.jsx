import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, AlarmClock, ArrowDownToLine, ArrowRight, CalendarDays, Check,
  CheckCircle2, ChevronDown, CircleAlert, ClipboardCheck, Clock3, Download,
  FileClock, FileText, LayoutDashboard, ListChecks, LogOut, Menu, Search,
  Settings, ShieldCheck, Users, X
} from 'lucide-react'
import './styles.css'

const demoPeople = [
  { id: 1, name: 'Andrea Torres', role: 'Analista de operaciones', area: 'Operaciones', status: 'En jornada', schedule: '09:00–18:00', initials: 'AT' },
  { id: 2, name: 'Luis Herrera', role: 'Desarrollador', area: 'Desarrollo', status: 'Comida', schedule: '09:00–18:00', initials: 'LH' },
  { id: 3, name: 'Sofía Méndez', role: 'Especialista de infraestructura', area: 'Infraestructura', status: 'Pendiente de entrada', schedule: '08:00–17:00', initials: 'SM' },
  { id: 4, name: 'Diego Ramírez', role: 'Analista funcional', area: 'Operaciones', status: 'Jornada cerrada', schedule: '09:00–18:00', initials: 'DR' },
  { id: 5, name: 'Valeria Cruz', role: 'Ejecutiva de cuenta', area: 'Comercial', status: 'En jornada', schedule: '09:00–18:00', initials: 'VC' }
]
const initialIncidents = [
  { id: 'INC-0261', person: 'Sofía Méndez', date: '28 nov 2026', type: 'Omisión de registro', detail: 'No se registró la entrada por un problema de conexión.', status: 'Pendiente responsable', owner: 'Responsable de área' },
  { id: 'INC-0260', person: 'Luis Herrera', date: '27 nov 2026', type: 'Corrección de horario', detail: 'Solicita corregir la salida a comer.', status: 'Pendiente RH', owner: 'RH' },
  { id: 'INC-0259', person: 'Andrea Torres', date: '26 nov 2026', type: 'Justificación', detail: 'Atención a una actividad externa.', status: 'Cerrada', owner: 'RH' }
]
const nav = [
  ['Resumen', LayoutDashboard], ['Mi jornada', Clock3], ['Mi historial', CalendarDays],
  ['Equipo', Users], ['Incidencias', ClipboardCheck], ['Expediente', FileClock], ['Configuración', Settings]
]
const eventLabels = ['Entrada de jornada', 'Salida a comer', 'Regreso de comer', 'Salida de jornada']
const fmt = d => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
const today = new Date()
const dateLabel = today.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

function App() {
  const [role, setRole] = useState('Colaborador')
  const [page, setPage] = useState('Resumen')
  const [events, setEvents] = useState([])
  const [incidents, setIncidents] = useState(initialIncidents)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const [incidentType, setIncidentType] = useState('Omisión de registro')
  const [incidentDetail, setIncidentDetail] = useState('')
  const [search, setSearch] = useState('')
  const [decisionComment, setDecisionComment] = useState('')
  const [selectedIncident, setSelectedIncident] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scheduleName, setScheduleName] = useState('Jornada general')
  const [scheduleStart, setScheduleStart] = useState('09:00')
  const [scheduleEnd, setScheduleEnd] = useState('18:00')
  const [incidentTypes, setIncidentTypes] = useState(['Omisión de registro', 'Corrección de horario', 'Justificación', 'Salida durante jornada'])
  const [audit, setAudit] = useState([{ action: 'Prototipo iniciado', actor: 'Sistema demo', time: fmt(new Date()) }])

  const nextEvent = events.length
  const progress = Math.round((events.length / 4) * 100)
  const worked = useMemo(() => {
    if (events.length < 2) return '0 h 00 min'
    const start = new Date(events[0].at)
    const end = events.length === 4 ? new Date(events[3].at) : new Date()
    let mins = Math.max(0, Math.floor((end - start) / 60000))
    if (events.length >= 3) mins -= Math.max(0, Math.floor((new Date(events[2].at) - new Date(events[1].at)) / 60000))
    mins = Math.max(0, mins)
    return `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')} min`
  }, [events])

  function log(action) {
    setAudit(a => [{ action, actor: role, time: fmt(new Date()) }, ...a])
  }
  function showNotice(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3200)
  }
  function registerEvent() {
    if (nextEvent > 3) return
    const item = { label: eventLabels[nextEvent], at: new Date().toISOString() }
    setEvents(prev => [...prev, item])
    log(`Registro: ${item.label}`)
    setModal(null)
    showNotice(`${item.label} registrada correctamente`)
  }
  function submitIncident() {
    if (!incidentDetail.trim()) return showNotice('Describe brevemente la incidencia para continuar.')
    const item = { id: `INC-${String(262 + incidents.length).padStart(4, '0')}`, person: 'Andrea Torres', date: today.toLocaleDateString('es-MX'), type: incidentType, detail: incidentDetail, status: 'Pendiente responsable', owner: 'Responsable de área' }
    setIncidents(prev => [item, ...prev])
    log(`Incidencia creada: ${item.id}`)
    setIncidentDetail('')
    setModal(null)
    showNotice('Solicitud enviada al responsable de área.')
  }
  function decide(item, approve) {
    if (!decisionComment.trim()) return showNotice('Agrega un comentario para dejar evidencia de la decisión.')
    setIncidents(prev => prev.map(i => i.id === item.id ? { ...i, status: role === 'Responsable de área' && approve ? 'Pendiente RH' : approve ? 'Cerrada' : 'Rechazada', owner: role === 'Responsable de área' && approve ? 'RH' : role } : i))
    log(`${approve ? 'Autorizada / validada' : 'Rechazada'} ${item.id}: ${decisionComment}`)
    setSelectedIncident(null); setDecisionComment('')
    showNotice(approve ? (role === 'Responsable de área' ? 'Autorización enviada a RH.' : 'Incidencia validada y cerrada.') : 'Incidencia rechazada.')
  }
  function exportCsv() {
    const rows = [['Colaborador', 'Fecha', 'Evento', 'Hora'], ...events.map(e => ['Andrea Torres', today.toLocaleDateString('es-MX'), e.label, fmt(new Date(e.at))])]
    const csv = rows.map(r => r.map(v => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'orbitra-registros-demo.csv'; a.click(); URL.revokeObjectURL(url)
  }

  const filteredPeople = demoPeople.filter(p => `${p.name} ${p.area} ${p.status}`.toLowerCase().includes(search.toLowerCase()))
  const pending = incidents.filter(i => i.status.startsWith('Pendiente'))
  const myNextLabel = eventLabels[nextEvent]
  const canApprove = role === 'Responsable de área' || role === 'RH' || role === 'Administrador'

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark">O</div><div><b>orbitra</b><small>CONTROL DE JORNADA</small></div></div>
      <div className="demo-tag"><span /> ENTORNO DEMOSTRATIVO</div>
      <div className="nav-caption">ESPACIO DE TRABAJO</div>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={page === label ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(label); setMenuOpen(false) }}><Icon size={18}/><span>{label}</span>{label === 'Incidencias' && pending.length > 0 && <em>{pending.length}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span>Prototipo independiente<br/><small>Sin conexión a producción</small></span></div><div className="profile-mini"><div className="avatar">AT</div><div><b>Andrea Torres</b><small>Cuenta de demostración</small></div></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20}/></button>
        <div className="crumb">Orbitra <span>/</span> <b>{page}</b></div>
        <div className="top-actions"><div className="role-switch"><span>Vista de</span><select value={role} onChange={e => {setRole(e.target.value); setPage(e.target.value === 'Colaborador' ? 'Mi jornada' : 'Resumen')}}><option>Colaborador</option><option>Responsable de área</option><option>RH</option><option>Administrador</option></select><ChevronDown size={14}/></div><div className="top-avatar">AT</div></div>
      </header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow">{dateLabel}</div><h1>{page === 'Resumen' ? (role === 'Colaborador' ? 'Hola, Andrea' : 'Panel de control') : page}</h1><p>{pageDescription(page, role)}</p></div><div className="heading-actions"><span className="demo-pill"><span/> DEMO</span></div></div>

        {page === 'Resumen' && <Dashboard role={role} events={events} incidents={incidents} worked={worked} setPage={setPage}/>}
        {page === 'Mi jornada' && <section className="grid-two">
          <div className="panel journey-panel"><PanelTitle icon={<AlarmClock/>} title="Registro de jornada" subtitle="Completa tus movimientos en orden."/><div className="journey-progress"><div><b>Progreso de hoy</b><span>{events.length} de 4 registros</span></div><div className="progress"><i style={{width: `${progress}%`}}/></div></div>
            <div className="event-list">{eventLabels.map((label, i) => <div className={`event-row ${i < events.length ? 'done' : i === nextEvent ? 'current' : ''}`} key={label}><div className="event-icon">{i < events.length ? <Check size={17}/> : <span>{i+1}</span>}</div><div className="event-copy"><b>{label}</b><small>{events[i] ? fmt(new Date(events[i].at)) : i === nextEvent ? 'Siguiente registro' : 'Pendiente'}</small></div>{i < events.length && <span className="status-ok">Registrado</span>}</div>)}</div>
            {nextEvent < 4 ? <button className="primary-btn wide" onClick={() => setModal('register')}>Registrar {myNextLabel.toLowerCase()} <ArrowRight size={17}/></button> : <div className="success-banner"><CheckCircle2/><div><b>Jornada completada</b><small>Los cuatro movimientos fueron registrados.</small></div></div>}
            <div className="privacy-note"><ShieldCheck size={16}/> Cada movimiento genera una evidencia en el historial de la demostración.</div>
          </div>
          <div className="stack"><div className="panel metric-panel"><PanelTitle icon={<Clock3/>} title="Tiempo trabajado" subtitle="Cálculo estimado de la sesión demo."/><div className="big-metric">{worked}</div><div className="metric-foot">Tiempo de comida excluido cuando existen ambos registros.</div></div>
            <div className="panel"><PanelTitle icon={<FileText/>} title="¿Necesitas corregir un registro?" subtitle="Envía una solicitud para revisión."/><p className="body-copy">Si omitiste un movimiento o necesitas justificar una situación, registra una incidencia para que siga el flujo de autorización.</p><button className="secondary-btn wide" onClick={() => setModal('incident')}>Solicitar corrección <ArrowRight size={16}/></button></div></div>
        </section>}

        {page === 'Mi historial' && <div className="panel"><PanelTitle icon={<CalendarDays/>} title="Historial de jornada" subtitle="Consulta los movimientos registrados en esta sesión."/><div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Movimiento</th><th>Hora</th><th>Origen</th></tr></thead><tbody>{events.length ? events.map((e,i)=><tr key={i}><td>{today.toLocaleDateString('es-MX')}</td><td>{e.label}</td><td><b>{fmt(new Date(e.at))}</b></td><td><span className="source-tag">Prototipo web</span></td></tr>) : <EmptyRow text="Aún no hay movimientos registrados en esta sesión." cols={4}/>}</tbody></table></div><div className="panel-footer"><span>{events.length} movimientos registrados</span><button className="text-btn" onClick={exportCsv}><Download size={15}/> Exportar CSV</button></div></div>}

        {page === 'Equipo' && <div className="panel"><div className="panel-toolbar"><PanelTitle icon={<Users/>} title="Asistencia del equipo" subtitle="Vista ilustrativa del estado de jornada por colaborador."/><div className="search-box"><Search size={16}/><input placeholder="Buscar colaborador o área" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><PeopleTable people={filteredPeople}/></div>}

        {page === 'Incidencias' && <div className="panel"><div className="panel-toolbar"><PanelTitle icon={<ClipboardCheck/>} title="Bandeja de incidencias" subtitle="Seguimiento de solicitudes y autorizaciones."/><button className="primary-btn" onClick={()=>setModal('incident')}>Nueva incidencia</button></div><div className="table-wrap"><table><thead><tr><th>Folio</th><th>Colaborador</th><th>Tipo</th><th>Fecha</th><th>Estado</th><th></th></tr></thead><tbody>{incidents.map(i=><tr key={i.id}><td><b>{i.id}</b></td><td>{i.person}</td><td>{i.type}</td><td>{i.date}</td><td><Status status={i.status}/></td><td><button className="small-btn" onClick={()=>setSelectedIncident(i)}>Revisar</button></td></tr>)}</tbody></table></div></div>}

        {page === 'Expediente' && <div className="grid-two"><div className="panel"><PanelTitle icon={<FileClock/>} title="Expediente de colaborador" subtitle="Resumen de registros y trazabilidad."/><div className="employee-card"><div className="avatar large">AT</div><div><h3>Andrea Torres</h3><p>Operaciones · Analista de operaciones</p><span className="status-ok">Colaborador activo · Demo</span></div></div><div className="detail-grid"><Metric label="Registros hoy" value={`${events.length}/4`}/><Metric label="Tiempo trabajado" value={worked}/><Metric label="Incidencias" value="1 demo"/><Metric label="Historial" value="Disponible"/></div></div><div className="panel"><PanelTitle icon={<ShieldCheck/>} title="Trazabilidad" subtitle="Eventos generados en esta sesión."/><AuditList audit={audit.slice(0,7)}/></div></div>}

        {page === 'Configuración' && <div className="grid-two"><div className="panel"><PanelTitle icon={<AlarmClock/>} title="Horarios de referencia" subtitle="Valores ilustrativos, editables para la presentación."/><label className="field-label">Nombre del horario</label><input className="field" value={scheduleName} onChange={e=>setScheduleName(e.target.value)}/><div className="form-two"><div><label className="field-label">Entrada</label><input className="field" type="time" value={scheduleStart} onChange={e=>setScheduleStart(e.target.value)}/></div><div><label className="field-label">Salida</label><input className="field" type="time" value={scheduleEnd} onChange={e=>setScheduleEnd(e.target.value)}/></div></div><button className="primary-btn" onClick={()=>{log(`Configuración de horario actualizada: ${scheduleName}`);showNotice('Horario actualizado en la sesión demo.')}}>Guardar configuración</button></div><div className="panel"><PanelTitle icon={<ListChecks/>} title="Tipos de incidencia" subtitle="Catálogo de solicitudes disponible en el prototipo."/><div className="chips">{incidentTypes.map(t=><span key={t}>{t}</span>)}</div><div className="add-type"><input className="field" id="new-type" placeholder="Agregar tipo de incidencia"/><button className="secondary-btn" onClick={()=>{const el=document.getElementById('new-type');if(el.value.trim()){setIncidentTypes(v=>[...v,el.value.trim()]);el.value='';showNotice('Tipo agregado a la sesión demo.')}}}>Agregar</button></div><div className="workflow"><b>Flujo de autorización</b><div><span>1</span> Colaborador solicita</div><div><span>2</span> Responsable de área autoriza o rechaza</div><div><span>3</span> RH valida y cierra</div></div></div><div className="panel span-two"><PanelTitle icon={<FileClock/>} title="Bitácora de configuración" subtitle="Registro de acciones de esta sesión."/><AuditList audit={audit}/></div></div>}
      </div>
      <footer className="footer"><span>Orbitra | Control de Jornada</span><span>Prototipo funcional · Datos simulados · No conectado a producción</span></footer>
    </main>

    {menuOpen && <button className="scrim" onClick={()=>setMenuOpen(false)} aria-label="Cerrar menú"/>}
    {notice && <div className="toast"><CheckCircle2 size={18}/>{notice}</div>}
    {modal === 'register' && <Modal title="Confirmar movimiento" onClose={()=>setModal(null)}><p className="modal-lead">Estás por registrar el siguiente movimiento de tu jornada.</p><div className="confirm-event"><div className="event-icon current"><Clock3 size={19}/></div><div><b>{myNextLabel}</b><small>{fmt(new Date())} · Hora del dispositivo</small></div></div><div className="warning-note"><CircleAlert size={16}/> En una implementación productiva, la hora deberá validarse y sellarse desde el servidor.</div><div className="modal-actions"><button className="secondary-btn" onClick={()=>setModal(null)}>Cancelar</button><button className="primary-btn" onClick={registerEvent}>Confirmar registro</button></div></Modal>}
    {modal === 'incident' && <Modal title="Nueva solicitud de incidencia" onClose={()=>setModal(null)}><p className="modal-lead">La solicitud será enviada al responsable de área para su revisión.</p><label className="field-label">Tipo de incidencia</label><select className="field" value={incidentType} onChange={e=>setIncidentType(e.target.value)}>{incidentTypes.map(t=><option key={t}>{t}</option>)}</select><label className="field-label">Descripción / justificación</label><textarea className="field textarea" rows="4" placeholder="Describe qué ocurrió y qué registro requiere revisión..." value={incidentDetail} onChange={e=>setIncidentDetail(e.target.value)}/><div className="modal-actions"><button className="secondary-btn" onClick={()=>setModal(null)}>Cancelar</button><button className="primary-btn" onClick={submitIncident}>Enviar solicitud</button></div></Modal>}
    {selectedIncident && <Modal title={`Revisión ${selectedIncident.id}`} onClose={()=>setSelectedIncident(null)}><div className="incident-detail"><Status status={selectedIncident.status}/><h3>{selectedIncident.type}</h3><p>{selectedIncident.detail}</p><small>{selectedIncident.person} · {selectedIncident.date}</small></div>{canApprove && selectedIncident.status.startsWith('Pendiente') ? <><label className="field-label">Comentario de revisión (obligatorio)</label><textarea className="field textarea" rows="3" value={decisionComment} onChange={e=>setDecisionComment(e.target.value)} placeholder="Escribe el motivo de la decisión..."/><div className="modal-actions"><button className="danger-btn" onClick={()=>decide(selectedIncident,false)}>Rechazar</button><button className="primary-btn" onClick={()=>decide(selectedIncident,true)}>{role === 'Responsable de área' ? 'Autorizar a RH' : 'Validar y cerrar'}</button></div></> : <div className="warning-note">Esta vista es de consulta o la incidencia ya no requiere acción.</div>}</Modal>}
  </div>
}

function pageDescription(page, role) {
  const descriptions = {
    Resumen: role === 'Colaborador' ? 'Aquí puedes consultar tu jornada y el estado de tus registros.' : 'Indicadores y seguimiento general del control de jornada.',
    'Mi jornada': 'Registra tus movimientos de forma simple y conserva su trazabilidad.',
    'Mi historial': 'Consulta el detalle de tus movimientos y descarga la evidencia.',
    Equipo: 'Supervisa el estado de jornada de las personas de tu equipo.',
    Incidencias: 'Autoriza, valida y da seguimiento a solicitudes de corrección.',
    Expediente: 'Consulta el resumen individual y el historial de actividad.',
    Configuración: 'Administra horarios de referencia, incidencias y flujo de autorización.'
  }
  return descriptions[page]
}
function PanelTitle({icon,title,subtitle}) { return <div className="panel-title"><div className="panel-icon">{icon}</div><div><h2>{title}</h2><p>{subtitle}</p></div></div> }
function Metric({label,value}) { return <div className="mini-metric"><small>{label}</small><b>{value}</b></div> }
function Status({status}) { const cls = status.includes('Pendiente') ? 'pending' : status === 'Rechazada' ? 'rejected' : 'closed'; return <span className={`status ${cls}`}><i/>{status}</span> }
function EmptyRow({text,cols}) { return <tr><td colSpan={cols} className="empty-cell">{text}</td></tr> }
function PeopleTable({people}) { return <div className="table-wrap"><table><thead><tr><th>Colaborador</th><th>Área</th><th>Horario</th><th>Estado actual</th></tr></thead><tbody>{people.map(p=><tr key={p.id}><td><div className="person-cell"><div className="avatar">{p.initials}</div><div><b>{p.name}</b><small>{p.role}</small></div></div></td><td>{p.area}</td><td>{p.schedule}</td><td><Status status={p.status}/></td></tr>)}</tbody></table></div> }
function AuditList({audit}) { return <div className="audit-list">{audit.map((a,i)=><div className="audit-row" key={i}><div className="audit-dot"/><div><b>{a.action}</b><small>{a.actor} · {a.time}</small></div></div>)}</div> }
function Dashboard({role,events,incidents,worked,setPage}) {
  const isEmployee = role === 'Colaborador'
  return <><div className="kpi-grid"><div className="kpi-card"><div className="kpi-label"><span>Registros completados</span><Clock3 size={18}/></div><b>{events.length}<small> / 4</small></b><p>Movimientos de hoy</p></div><div className="kpi-card"><div className="kpi-label"><span>Tiempo trabajado</span><Activity size={18}/></div><b>{worked}</b><p>Estimación de la sesión</p></div><div className="kpi-card"><div className="kpi-label"><span>Incidencias abiertas</span><CircleAlert size={18}/></div><b>{incidents.filter(i=>i.status.startsWith('Pendiente')).length}</b><p>Requieren seguimiento</p></div><div className="kpi-card"><div className="kpi-label"><span>Personas en demo</span><Users size={18}/></div><b>{demoPeople.length}</b><p>Datos completamente ficticios</p></div></div>
    <div className="grid-two"><div className="panel"><PanelTitle icon={<Clock3/>} title={isEmployee?'Tu jornada de hoy':'Flujo de registro diario'} subtitle={isEmployee?'Continúa con el siguiente movimiento.':'Cuatro movimientos que conforman el registro de jornada.'}/><div className="compact-events">{eventLabels.map((e,i)=><div key={e} className="compact-event"><div className={`event-icon ${i<events.length?'done':''}`}>{i<events.length?<Check size={15}/>:i+1}</div><div><b>{e}</b><small>{events[i]?fmt(new Date(events[i].at)):'Pendiente de registro'}</small></div><span>{i<events.length?'Listo':'—'}</span></div>)}</div><button className="secondary-btn" onClick={()=>setPage(isEmployee?'Mi jornada':'Equipo')}>{isEmployee?'Ir a mi jornada':'Consultar equipo'} <ArrowRight size={16}/></button></div>
      <div className="panel"><PanelTitle icon={<ClipboardCheck/>} title="Incidencias recientes" subtitle="Solicitudes de ejemplo para mostrar el proceso."/><div className="recent-list">{incidents.slice(0,3).map(i=><div className="recent-item" key={i.id}><div className="recent-icon"><FileText size={17}/></div><div><b>{i.type}</b><small>{i.person} · {i.id}</small></div><Status status={i.status}/></div>)}</div><button className="text-btn" onClick={()=>setPage('Incidencias')}>Ver bandeja completa <ArrowRight size={15}/></button></div></div>
    <div className="process-strip"><div><span>01</span><b>Colaborador</b><small>Registra sus movimientos y solicita correcciones.</small></div><ArrowRight/><div><span>02</span><b>Responsable de área</b><small>Revisa y autoriza o rechaza las solicitudes.</small></div><ArrowRight/><div><span>03</span><b>Recursos Humanos</b><small>Valida, cierra y conserva la trazabilidad.</small></div></div>
  </>
}
function Modal({title,children,onClose}) { return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>{children}</div></div> }

createRoot(document.getElementById('root')).render(<App />)
