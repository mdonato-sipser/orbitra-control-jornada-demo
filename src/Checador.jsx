import React, { useState } from 'react'
import { KeyRound, ScanFace } from 'lucide-react'
import { eventLabels, shortLabels, dateKey } from './lib.js'
import { Clock, Avatar } from './views.jsx'

/* Terminal de entrada (kiosko): una sola cámara compartida para todo el equipo.
   En la demo eliges quién "se acerca" porque no hay reconocimiento real. */

export default function Checador({ people, records, validations, onStart }) {
  const [personId, setPersonId] = useState(people[0].id)
  const person = people.find(p => p.id === Number(personId)) || people[0]
  const count = records[`${person.id}_${dateKey()}`]?.events?.length || 0
  const done = count >= 4
  const ok = validations.filter(v => v.ok).length
  const bad = validations.length - ok

  return (
    <div className="two-col kiosk-grid">
      <section className="terminal" aria-labelledby="terminal-title">
        <h2 id="terminal-title" className="sr-only">Terminal de entrada</h2>
        <Clock />
        <p className="terminal-date">{new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</p>

        <label className="terminal-field">
          Persona que se acerca (solo demostración)
          <select value={personId} onChange={e => setPersonId(e.target.value)}>
            {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>

        <div className="terminal-person">
          <Avatar person={person} />
          <div>
            <b>{person.name}</b>
            <small>{done ? 'Ya cerró su jornada hoy' : `Siguiente: ${shortLabels[count].toLowerCase()}`}</small>
          </div>
        </div>

        <button className="btn btn-punch btn-light" disabled={done} onClick={() => onStart(person.id)}>
          <ScanFace size={22} />
          <span>{done ? 'Jornada cerrada' : `Registrar ${shortLabels[count].toLowerCase()}`}</span>
        </button>
      </section>

      <section className="card" aria-labelledby="log-title">
        <div className="card-row">
          <h3 id="log-title">Registros de esta sesión</h3>
          <span className="muted small">{ok} válidos · {bad} rechazados</span>
        </div>
        {validations.length ? (
          <ul className="list">
            {validations.slice(0, 8).map((v, i) => (
              <li key={i}>
                {v.snap ? <img className="thumb" src={v.snap} alt="" /> : <span className="thumb thumb-empty"><KeyRound size={16} /></span>}
                <div className="grow">
                  <b>{v.name}</b>
                  <small>{v.ok ? v.label : 'Intento rechazado'} · {v.method}{v.score ? ` · ${v.score}%` : ''}</small>
                </div>
                <span className="time">{v.time}</span>
                <span className={`chip ${v.ok ? 'chip-done' : 'chip-bad'}`}><i />{v.ok ? 'Válido' : 'Rechazado'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <ScanFace size={26} />
            <b>Aún no hay registros</b>
            <p>Elige a una persona y pulsa el botón para probar la terminal.</p>
          </div>
        )}
      </section>
    </div>
  )
}
