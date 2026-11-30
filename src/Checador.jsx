import React, { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, CircleAlert, KeyRound, ScanFace, ShieldCheck, X } from 'lucide-react'

/* Checador 2027 — SIMULACIÓN. No hay reconocimiento facial real.
   La cámara solo se muestra localmente; las miniaturas viven en memoria de la sesión. */

const LIMITS = { 2027: 46, 2028: 44, 2029: 42, 2030: 40 }
const CHALLENGES = ['Parpadea dos veces', 'Gira ligeramente la cabeza', 'Sonríe a la cámara']
const PHASE_TEXT = {
  idle: 'Listo para verificar',
  detect: 'Detectando rostro…',
  live: 'Prueba de vida',
  match: 'Comparando con plantilla…',
  ok: 'Identidad validada',
  fail: 'Rostro no reconocido'
}

function Title({ icon, title, subtitle }) {
  return (
    <div className="panel-title">
      <div className="panel-icon">{icon}</div>
      <div><h2>{title}</h2><p>{subtitle}</p></div>
    </div>
  )
}

export default function Checador({ people, nextLabelFor, weekMinutes, validations, onResult, formatDuration }) {
  const [personId, setPersonId] = useState(people[0].id)
  const [year, setYear] = useState(2027)
  const [cam, setCam] = useState(false)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState('idle')
  const [challenge, setChallenge] = useState('')
  const [score, setScore] = useState(0)
  const [showPin, setShowPin] = useState(false)
  const [pin, setPin] = useState('')
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const timers = useRef([])

  const next = nextLabelFor(Number(personId))
  const busy = ['detect', 'live', 'match'].includes(phase)
  const limit = LIMITS[year] * 60
  const worked = weekMinutes(Number(personId))
  const pct = Math.min(100, Math.round((worked / limit) * 100))
  const okCount = validations.filter(v => v.ok).length
  const failCount = validations.length - okCount

  useEffect(() => {
    if (cam && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [cam])

  useEffect(() => () => { clearTimers(); stopCam() }, [])

  function clearTimers() { timers.current.forEach(clearTimeout); timers.current = [] }
  function later(ms, fn) { timers.current.push(setTimeout(fn, ms)) }

  function stopCam() {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCam(false)
  }

  async function startCam() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Este navegador no permite usar la cámara o la conexión no es segura. Usa HTTPS o localhost.')
      return
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      setCam(true)
    } catch (e) {
      setError(e.name === 'NotAllowedError' ? 'No se concedió permiso para usar la cámara.' : 'No fue posible iniciar la cámara.')
    }
  }

  function capture() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return null
    const c = document.createElement('canvas')
    c.width = 160
    c.height = Math.round(160 * v.videoHeight / v.videoWidth)
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.6)
  }

  function verify(fail = false) {
    if (!next) return
    clearTimers()
    setChallenge(CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)])
    setPhase('detect')
    later(1200, () => setPhase('live'))
    later(3200, () => setPhase('match'))
    later(4500, () => {
      const s = fail ? 38 + Math.floor(Math.random() * 12) : 93 + Math.floor(Math.random() * 6)
      setScore(s)
      setPhase(fail ? 'fail' : 'ok')
      onResult({ personId: Number(personId), method: 'Facial (simulado)', score: s, ok: !fail, snap: capture() })
    })
  }

  function submitPin() {
    if (pin !== '1234') { setError('PIN incorrecto. En la demo el PIN es 1234.'); return }
    setError('')
    setPin('')
    setShowPin(false)
    setScore(0)
    setPhase('ok')
    onResult({ personId: Number(personId), method: 'PIN alterno', score: null, ok: true, snap: null })
  }

  const last = validations[0]

  return (
    <div className="grid-two">
      <div className="panel">
        <Title icon={<ScanFace />} title="Checador 2027" subtitle="Simulación de registro con validación facial." />

        <label className="ck-field">Colaborador que se registra
          <select value={personId} disabled={busy || people.length === 1} onChange={e => { setPersonId(e.target.value); setPhase('idle') }}>
            {people.map(p => <option key={p.id} value={p.id}>{p.name} — {p.area}</option>)}
          </select>
        </label>

        <div className={`camera-preview ${cam ? 'active' : ''} ck-${phase}`}>
          {cam ? <video ref={videoRef} autoPlay muted playsInline /> : (
            <div className="camera-placeholder">
              <Camera size={38} /><b>Cámara desactivada</b>
              <small>Actívala para simular el checador.</small>
            </div>
          )}
          {cam && <div className="camera-frame" />}
          {cam && busy && <div className="ck-scan" />}
          {cam && phase === 'live' && <div className="ck-challenge">{challenge}</div>}
        </div>

        <div className={`ck-status ck-s-${phase}`}>
          {phase === 'ok' && <CheckCircle2 size={16} />}
          {phase === 'fail' && <CircleAlert size={16} />}
          <b>{PHASE_TEXT[phase]}</b>
          {(phase === 'ok' && last?.score) && <span>Coincidencia {score}% · {last.label}</span>}
          {phase === 'fail' && <span>Coincidencia {score}% · no se registró el movimiento</span>}
        </div>
        {error && <p className="inline-error">{error}</p>}

        <div className="modal-actions">
          {!cam
            ? <button className="primary-btn" onClick={startCam}><Camera size={16} /> Activar cámara</button>
            : <>
                <button className="primary-btn" disabled={busy || !next} onClick={() => verify(false)}>
                  <ScanFace size={16} /> {next ? `Registrar ${next.toLowerCase()}` : 'Jornada completada'}
                </button>
                <button className="secondary-btn" disabled={busy || !next} onClick={() => verify(true)}>Simular rostro no reconocido</button>
                <button className="danger-btn" disabled={busy} onClick={() => { stopCam(); setPhase('idle') }}><X size={16} /> Detener</button>
              </>}
        </div>

        <div className="ck-alt">
          <button className="link-btn" onClick={() => setShowPin(!showPin)}><KeyRound size={14} /> Registrar sin cámara (PIN alterno)</button>
          {showPin && next && (
            <div className="ck-pin">
              <input value={pin} maxLength={4} inputMode="numeric" placeholder="PIN" onChange={e => setPin(e.target.value.replace(/\D/g, ''))} />
              <button className="secondary-btn" onClick={submitPin}>Registrar {next.toLowerCase()}</button>
            </div>
          )}
        </div>

        <div className="warning-note"><ShieldCheck size={16} /> Simulación: no se realiza reconocimiento facial real. La imagen no se envía a ningún servidor ni se guarda al recargar.</div>
      </div>

      <div className="stack">
        <div className="panel">
          <Title icon={<ShieldCheck />} title="Jornada semanal" subtitle="Tope máximo según el calendario de reducción." />
          <div className="chips ck-years">
            {Object.keys(LIMITS).map(y => (
              <button key={y} className={Number(y) === year ? 'active' : ''} onClick={() => setYear(Number(y))}>{y} · {LIMITS[y]} h</button>
            ))}
          </div>
          <div className="big-metric">{formatDuration(worked)}</div>
          <div className="progress"><i className={pct >= 90 ? 'ck-warn' : ''} style={{ width: `${pct}%` }} /></div>
          <div className="metric-foot">
            {pct >= 100 ? `Se alcanzó el tope de ${LIMITS[year]} h.` : `${pct}% de ${LIMITS[year]} h · faltan ${formatDuration(limit - worked)}.`} Cálculo ilustrativo, sin reglas de horas extra.
          </div>
        </div>

        <div className="panel">
          <Title icon={<CheckCircle2 />} title="Bitácora de validaciones" subtitle={`${okCount} validadas · ${failCount} rechazadas en esta sesión`} />
          {validations.length === 0 && <p className="body-copy">Aún no hay validaciones. Activa la cámara y registra un movimiento.</p>}
          <div className="ck-log">
            {validations.slice(0, 6).map((v, i) => (
              <div className="ck-row" key={i}>
                {v.snap ? <img src={v.snap} alt="" /> : <div className="ck-noimg"><KeyRound size={16} /></div>}
                <div><b>{v.name}</b><small>{v.ok ? v.label : 'Intento rechazado'} · {v.time} · {v.method}{v.score ? ` · ${v.score}%` : ''}</small></div>
                <span className={v.ok ? 'status-ok' : 'ck-bad'}>{v.ok ? 'Validado' : 'Rechazado'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
