import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CheckCircle2 } from 'lucide-react'
import './styles.css'
import {
  STORAGE_KEY, demoPeople, eventLabels, shortLabels, dateKey, formatDate, formatTime,
  loadInitialState, downloadCsv
} from './lib.js'
import Verify from './Verify.jsx'
import Checador from './Checador.jsx'
import {
  Modal, Status, MyDay, Summary, Team, IncidentsView, HistoryView, ReportsView, SettingsView
} from './views.jsx'

/* =========================================================
   ORBITRA | CONTROL DE JORNADA
   Módulo demostrativo. Datos ficticios. Sin conexión a producción.
   Pensado para incrustarse en una plataforma con su propio menú:
   la navegación interna es por tabs, sin barra lateral.
========================================================= */

const ROLES = {
  Colaborador: { personId: 1, area: 'Operaciones', tabs: ['Mi jornada', 'Historial', 'Incidencias'] },
  'Responsable de área': { personId: 6, area: 'Desarrollo', tabs: ['Resumen', 'Equipo', 'Incidencias', 'Reportes'] },
  RH: { personId: 7, area: 'Recursos Humanos', tabs: ['Resumen', 'Equipo', 'Incidencias', 'Reportes', 'Terminal', 'Ajustes'] },
  Administrador: { personId: 1, area: 'Todas', tabs: ['Resumen', 'Mi jornada', 'Equipo', 'Incidencias', 'Reportes', 'Terminal', 'Ajustes'] }
}

function App() {
  const [initial] = useState(loadInitialState)
  const [role, setRole] = useState('Colaborador')
  const [tab, setTab] = useState('Mi jornada')

  const [records, setRecords] = useState(initial.records)
  const [incidents, setIncidents] = useState(initial.incidents)
  const [audit, setAudit] = useState(initial.audit)
  const [settings, setSettings] = useState(initial.settings)
  const [consents, setConsents] = useState(initial.consents)
  const [validations, setValidations] = useState([])

  const [verify, setVerify] = useState(null) // { personId, kiosk }
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const [incidentType, setIncidentType] = useState('')
  const [incidentDetail, setIncidentDetail] = useState('')
  const [selectedIncident, setSelectedIncident] = useState(null)
  const [decisionComment, setDecisionComment] = useState('')

  const todayKey = dateKey()
  const config = ROLES[role]
  const personId = config.personId
  const activePerson = demoPeople.find(p => p.id === personId)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ records, incidents, audit, settings, consents }))
    } catch { /* almacenamiento no disponible */ }
  }, [records, incidents, audit, settings, consents])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 3400)
    return () => clearTimeout(id)
  }, [notice])

  function openVerify(pid, kiosk) {
    const count = records[`${pid}_${todayKey}`]?.events?.length || 0
    if (count >= 4) return
    setVerify({ personId: pid, kiosk, label: shortLabels[count] })
  }

  function changeRole(value) {
    setVerify(null)
    setRole(value)
    setTab(ROLES[value].tabs[0])
  }

  function addAudit(action, actor = role) {
    setAudit(prev => [{ action, actor, at: new Date().toISOString() }, ...prev].slice(0, 250))
  }

  /* ---------- Registro de jornada ---------- */

  function handleVerifyResult(pid, result) {
    const person = demoPeople.find(p => p.id === pid)
    const key = `${pid}_${todayKey}`
    const count = records[key]?.events?.length || 0
    const time = formatTime(new Date().toISOString())
    const { ok, method, score, snap } = result

    if (!ok) {
      setValidations(prev => [{ name: person.name, method, score, ok: false, snap, time }, ...prev])
      addAudit(`${person.name}: intento facial rechazado (simulado)`)
      return
    }
    if (count >= 4) return

    const event = { label: eventLabels[count], at: new Date().toISOString(), method, score }
    setRecords(prev => {
      const rec = prev[key] || { personId: pid, date: todayKey, events: [] }
      if (rec.events.length >= 4) return prev
      return { ...prev, [key]: { ...rec, events: [...rec.events, event], source: method } }
    })
    setValidations(prev => [{ name: person.name, label: shortLabels[count], method, score, ok: true, snap, time }, ...prev])
    addAudit(`${person.name}: ${event.label} (${method}${score ? `, ${score}%` : ''})`)
    setNotice(`Registrado: ${shortLabels[count].toLowerCase()} a las ${time}.`)
  }

  /* ---------- Incidencias ---------- */

  function openIncident(type) {
    setIncidentType(type || settings.incidentTypes[0])
    setIncidentDetail('')
    setModal('incident')
  }

  function submitIncident() {
    if (!incidentDetail.trim()) {
      setNotice('Cuéntanos qué pasó para poder enviar la solicitud.')
      return
    }
    const nextNumber = Math.max(262, ...incidents.map(i => Number(i.id.replace('INC-', '')) + 1))
    const item = {
      id: `INC-${String(nextNumber).padStart(4, '0')}`,
      personId, person: activePerson.name, area: activePerson.area, date: todayKey,
      type: incidentType, detail: incidentDetail.trim(),
      status: 'Pendiente responsable', owner: 'Responsable de área',
      createdAt: new Date().toISOString(), history: []
    }
    setIncidents(prev => [item, ...prev])
    addAudit(`Incidencia creada: ${item.id}`)
    setModal(null)
    setTab('Incidencias')
    setNotice('Solicitud enviada a tu responsable de área.')
  }

  function canReview(item) {
    if (role === 'Responsable de área') return item.status === 'Pendiente responsable' && item.area === config.area
    if (role === 'RH' || role === 'Administrador') return item.status === 'Pendiente RH'
    return false
  }

  function decideIncident(item, approve) {
    if (!decisionComment.trim()) {
      setNotice('Escribe un comentario: queda como evidencia de la decisión.')
      return
    }
    const comment = decisionComment.trim()
    let status, owner, action
    if (role === 'Responsable de área') {
      status = approve ? 'Pendiente RH' : 'Rechazada'
      owner = approve ? 'RH' : 'Cerrada'
      action = approve ? 'Autorizada por responsable' : 'Rechazada por responsable'
    } else {
      status = approve ? 'Cerrada' : 'Rechazada'
      owner = 'Cerrada'
      action = approve ? 'Validada y cerrada por RH' : 'Rechazada por RH'
    }
    setIncidents(prev => prev.map(i => i.id === item.id
      ? { ...i, status, owner, history: [...(i.history || []), { action, actor: role, comment, at: new Date().toISOString() }] }
      : i))
    addAudit(`${action}: ${item.id} · ${comment}`)
    setSelectedIncident(null)
    setDecisionComment('')
    setNotice(approve
      ? (role === 'Responsable de área' ? 'Autorizada. Pasa a RH para su validación.' : 'Validada y cerrada.')
      : 'Solicitud rechazada.')
  }

  function visibleIncidents() {
    if (role === 'Colaborador') return incidents.filter(i => i.personId === personId)
    if (role === 'Responsable de área') return incidents.filter(i => i.area === config.area)
    return incidents
  }

  function visiblePeople() {
    return role === 'Responsable de área' ? demoPeople.filter(p => p.area === config.area) : demoPeople
  }

  function exportHistory() {
    const rows = [['Fecha', 'Movimiento', 'Hora', 'Método']]
    Object.values(records)
      .filter(r => r.personId === personId)
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach(r => r.events.forEach(e => rows.push([r.date, e.label, formatTime(e.at), e.method || 'Manual'])))
    downloadCsv('orbitra-mi-historial.csv', rows)
    setNotice('Historial descargado.')
  }

  /* ---------- Render ---------- */

  const myIncidents = visibleIncidents()
  const badge = {
    Incidencias: role === 'Colaborador'
      ? myIncidents.filter(i => i.status.startsWith('Pendiente')).length
      : myIncidents.filter(canReview).length
  }
  const verifyPerson = verify && demoPeople.find(p => p.id === verify.personId)

  return (
    <>
    <div className="demo-bar">
      <div className="demo-bar-in">
        <span><i /> Demostración con datos ficticios</span>
        <label>
          Ver como
          <select value={role} onChange={e => changeRole(e.target.value)}>
            {Object.keys(ROLES).map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
      </div>
    </div>
    <div className="module">

      <header className="module-head">
        <h1>Control de jornada</h1>
        <p>{new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </header>

      <nav className="tabs" role="tablist" aria-label="Secciones de Control de jornada">
        {config.tabs.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t}
            {badge[t] > 0 && <em aria-label={`${badge[t]} pendientes`}>{badge[t]}</em>}
          </button>
        ))}
      </nav>

      <main className="module-body" role="tabpanel">
        {tab === 'Mi jornada' && (
          <MyDay
            person={activePerson}
            record={records[`${personId}_${todayKey}`]}
            records={records}
            settings={settings}
            onPunch={() => openVerify(personId, false)}
            onIncident={() => openIncident('Omisión de registro')}
          />
        )}

        {tab === 'Historial' && <HistoryView records={records} personId={personId} onExport={exportHistory} />}

        {tab === 'Resumen' && (
          <Summary
            people={visiblePeople()}
            records={records}
            incidents={myIncidents}
            canReview={canReview}
            onReview={setSelectedIncident}
            goTo={setTab}
            incidentsTab="Incidencias"
          />
        )}

        {tab === 'Equipo' && <Team people={visiblePeople()} records={records} settings={settings} />}

        {tab === 'Incidencias' && (
          <IncidentsView
            incidents={myIncidents}
            role={role}
            onNew={() => openIncident()}
            onReview={setSelectedIncident}
            canReview={canReview}
          />
        )}

        {tab === 'Reportes' && (
          <ReportsView
            role={role}
            records={records}
            incidents={myIncidents}
            people={visiblePeople()}
            areaLimit={role === 'Responsable de área' ? config.area : null}
            onExported={() => setNotice('Reporte descargado.')}
          />
        )}

        {tab === 'Terminal' && (
          <Checador
            people={demoPeople}
            records={records}
            validations={validations}
            onStart={pid => openVerify(pid, true)}
          />
        )}

        {tab === 'Ajustes' && (
          <SettingsView
            settings={settings}
            setSettings={setSettings}
            consents={consents}
            setConsents={setConsents}
            audit={audit}
            log={addAudit}
          />
        )}
      </main>

      {verify && verifyPerson && (
        <Verify
          key={verify.personId}
          person={verifyPerson}
          label={verify.label}
          settings={settings}
          consent={!!consents[verifyPerson.id]}
          onConsent={() => { setConsents(prev => ({ ...prev, [verifyPerson.id]: true })); addAudit(`Consentimiento otorgado: ${verifyPerson.name}`, verifyPerson.name) }}
          onResult={result => handleVerifyResult(verifyPerson.id, result)}
          onClose={() => setVerify(null)}
          kiosk={verify.kiosk}
        />
      )}

      {modal === 'incident' && (
        <Modal title="Solicitar una corrección" onClose={() => setModal(null)}>
          <p className="muted">Tu responsable de área la revisa primero y después RH la valida.</p>
          <label className="field-label" htmlFor="inc-type">Qué necesitas corregir</label>
          <select id="inc-type" className="field" value={incidentType} onChange={e => setIncidentType(e.target.value)}>
            {settings.incidentTypes.map(t => <option key={t}>{t}</option>)}
          </select>
          <label className="field-label" htmlFor="inc-detail">Qué pasó</label>
          <textarea id="inc-detail" className="field" rows="4" value={incidentDetail} onChange={e => setIncidentDetail(e.target.value)} placeholder="Por ejemplo: olvidé registrar mi regreso de comer a las 15:00." />
          <div className="sheet-actions">
            <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={submitIncident}>Enviar solicitud</button>
          </div>
        </Modal>
      )}

      {selectedIncident && (
        <Modal title={selectedIncident.type} onClose={() => { setSelectedIncident(null); setDecisionComment('') }}>
          <div className="incident-head">
            <Status status={selectedIncident.status} />
            <small>{selectedIncident.id} · {selectedIncident.person} · {selectedIncident.area} · {formatDate(selectedIncident.date)}</small>
          </div>
          <p>{selectedIncident.detail}</p>

          {selectedIncident.history?.length > 0 && (
            <ol className="timeline">
              {selectedIncident.history.map((h, i) => (
                <li key={i}><b>{h.action}</b><small>{h.actor} · {formatTime(h.at)}</small><p>{h.comment}</p></li>
              ))}
            </ol>
          )}

          {canReview(selectedIncident) ? (
            <>
              <label className="field-label" htmlFor="decision">Comentario de la decisión</label>
              <textarea id="decision" className="field" rows="3" value={decisionComment} onChange={e => setDecisionComment(e.target.value)} placeholder="Explica el motivo. Queda en el historial." />
              <div className="sheet-actions">
                <button className="btn btn-danger" onClick={() => decideIncident(selectedIncident, false)}>Rechazar</button>
                <button className="btn btn-primary" onClick={() => decideIncident(selectedIncident, true)}>
                  {role === 'Responsable de área' ? 'Autorizar y enviar a RH' : 'Validar y cerrar'}
                </button>
              </div>
            </>
          ) : (
            <p className="muted small">No necesitas hacer nada con esta solicitud.</p>
          )}
        </Modal>
      )}

      {notice && <div className="toast" role="status"><CheckCircle2 size={18} />{notice}</div>}
    </div>
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
