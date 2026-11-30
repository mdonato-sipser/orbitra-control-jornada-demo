import React, { useEffect, useRef, useState } from 'react'
import { Camera, Check, CircleAlert, KeyRound, ShieldCheck, X } from 'lucide-react'
import { DEMO_PIN, formatTime } from './lib.js'

/* Verificación de identidad con cámara — SIMULACIÓN.
   No hay reconocimiento facial real: el resultado lo decide el prototipo.
   La imagen se muestra localmente y solo se guarda una miniatura en memoria de la sesión. */

const CHALLENGES = ['Parpadea dos veces', 'Gira un poco la cabeza', 'Sonríe a la cámara']

function firstStage(settings, consent) {
  if (!settings.faceEnabled) return 'pin'
  return consent ? 'ready' : 'consent'
}

export default function Verify({ person, label, settings, consent, onConsent, onResult, onClose, kiosk = false }) {
  const [stage, setStage] = useState(() => firstStage(settings, consent))
  const [cam, setCam] = useState('idle') // idle | starting | on | off
  const [camMessage, setCamMessage] = useState('')
  const [challenge, setChallenge] = useState('')
  const [score, setScore] = useState(null)
  const [doneAt, setDoneAt] = useState(null)
  const [method, setMethod] = useState('')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')

  const streamRef = useRef(null)
  const timers = useRef([])
  const resultRef = useRef(onResult)
  resultRef.current = onResult
  const videoEl = useRef(null)

  const scanning = ['detect', 'live', 'match'].includes(stage)
  const showCamera = ['ready', 'detect', 'live', 'match', 'ok', 'fail'].includes(stage) && method !== 'PIN alterno'

  function later(ms, fn) { timers.current.push(setTimeout(fn, ms)) }
  function clearTimers() { timers.current.forEach(clearTimeout); timers.current = [] }
  function stopStream() {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
  }

  useEffect(() => () => { clearTimers(); stopStream() }, [])

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !scanning) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scanning, onClose])

  useEffect(() => {
    if (stage === 'ready' && cam === 'idle') startCamera()
  }, [stage, cam])

  async function startCamera() {
    setCam('starting')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam('off')
      setCamMessage('Este navegador no permite usar la cámara aquí. Continúa con la simulación o usa tu PIN.')
      return
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      setCam('on')
    } catch (error) {
      setCam('off')
      setCamMessage(error.name === 'NotAllowedError'
        ? 'No diste permiso para usar la cámara. Puedes continuar con la simulación o usar tu PIN.'
        : 'No se pudo iniciar la cámara. Revisa que otra app no la esté usando.')
    }
  }

  function attachVideo(el) {
    videoEl.current = el
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current
      el.play().catch(() => {})
    }
  }

  function capture() {
    const v = videoEl.current
    if (!v || !v.videoWidth) return null
    const canvas = document.createElement('canvas')
    canvas.width = 120
    canvas.height = Math.round(120 * v.videoHeight / v.videoWidth)
    canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.6)
  }

  function verify(forceFail = false) {
    clearTimers()
    setChallenge(CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)])
    setStage('detect')
    later(1100, () => setStage('live'))
    later(3000, () => setStage('match'))
    later(4200, () => {
      const t = settings.threshold
      const s = forceFail
        ? Math.max(20, t - 8 - Math.floor(Math.random() * 25))
        : Math.min(99, t + 1 + Math.floor(Math.random() * (99 - t + 1)))
      setScore(s)
      setMethod('Facial (simulado)')
      setDoneAt(new Date().toISOString())
      resultRef.current({ ok: !forceFail, method: 'Facial (simulado)', score: s, snap: capture() })
      setStage(forceFail ? 'fail' : 'ok')
      if (!forceFail) later(2600, onClose)
    })
  }

  function submitPin() {
    if (pin !== DEMO_PIN) {
      setPinError(`PIN incorrecto. En la demo el PIN es ${DEMO_PIN}.`)
      return
    }
    stopStream()
    setMethod('PIN alterno')
    setDoneAt(new Date().toISOString())
    setScore(null)
    resultRef.current({ ok: true, method: 'PIN alterno', score: null, snap: null })
    setStage('ok')
    later(2600, onClose)
  }

  function goPin() {
    clearTimers()
    stopStream()
    setCam('idle')
    setPinError('')
    setStage('pin')
  }

  function retry() {
    setStage('ready')
  }

  const captions = {
    ready: 'Centra tu rostro en el óvalo.',
    detect: 'Buscando rostro…',
    live: challenge,
    match: 'Comparando con tu plantilla…',
    ok: `Listo, ${label.toLowerCase()} a las ${formatTime(doneAt)}.`,
    fail: 'No pudimos reconocerte.'
  }

  return (
    <div className="sheet-backdrop" onMouseDown={() => { if (!scanning) onClose() }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Registrar ${label}`} onMouseDown={e => e.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <h2>{kiosk ? 'Terminal de registro' : `Registrar ${label.toLowerCase()}`}</h2>
            <p>{kiosk ? `Registro de ${person.name}: ${label.toLowerCase()}` : person.name}</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>
        </header>

        {stage === 'consent' && (
          <div className="sheet-body">
            <div className="consent-icon"><ShieldCheck size={22} /></div>
            <h3>Antes de usar tu rostro</h3>
            <p className="muted">Para registrar tu jornada con la cámara necesitamos tu consentimiento expreso. Es una condición de privacidad, no un trámite.</p>
            <ul className="consent-list">
              <li>Se compara tu rostro con una plantilla cifrada; la imagen no se guarda.</li>
              <li>La plantilla se elimina cuando termina tu relación laboral.</li>
              <li>Puedes retirar tu consentimiento y registrar con PIN cuando quieras.</li>
            </ul>
            <div className="sheet-actions">
              {settings.pinEnabled && <button className="btn" onClick={goPin}>Prefiero usar PIN</button>}
              <button className="btn btn-primary" onClick={() => { onConsent(); setStage('ready') }}>Acepto y continuar</button>
            </div>
            <p className="fineprint">Texto ilustrativo para la demostración. El aviso real debe revisarlo el área legal.</p>
          </div>
        )}

        {showCamera && (
          <div className="sheet-body">
            <div className={`viewfinder vf-${stage}`}>
              {cam === 'on'
                ? <video ref={attachVideo} autoPlay muted playsInline />
                : <div className="vf-empty">
                    <Camera size={30} />
                    <span>{cam === 'starting' ? 'Iniciando cámara…' : 'Sin cámara'}</span>
                  </div>}
              <div className="oval">
                {scanning && <div className="scanline" />}
                {stage === 'ok' && <div className="oval-check"><Check size={44} strokeWidth={3} /></div>}
              </div>
            </div>

            <div className={`caption cap-${stage}`} role="status" aria-live="polite">
              <b>{captions[stage]}</b>
              {stage === 'ok' && <span>{score ? `Coincidencia ${score}%.` : ''} {kiosk ? `${person.name}, tu registro quedó guardado.` : 'Tu registro quedó guardado.'}</span>}
              {stage === 'fail' && <span>Coincidencia {score}%. No se registró el movimiento.</span>}
              {stage === 'ready' && cam === 'off' && <span className="warn"><CircleAlert size={14} /> {camMessage}</span>}
            </div>

            <div className="sheet-actions">
              {stage === 'ready' && (
                <>
                  {settings.pinEnabled && <button className="btn" onClick={goPin}><KeyRound size={16} /> Usar PIN</button>}
                  <button className="btn btn-primary" disabled={cam === 'starting'} onClick={() => verify(false)}>
                    {cam === 'off' ? 'Simular verificación' : 'Verificar rostro'}
                  </button>
                </>
              )}
              {scanning && <button className="btn" disabled>Verificando…</button>}
              {stage === 'fail' && (
                <>
                  {settings.pinEnabled && <button className="btn" onClick={goPin}><KeyRound size={16} /> Usar PIN</button>}
                  <button className="btn btn-primary" onClick={retry}>Intentar de nuevo</button>
                </>
              )}
              {stage === 'ok' && <button className="btn btn-primary" onClick={onClose}>Listo</button>}
            </div>

            {stage === 'ready' && (
              <details className="demo-opts">
                <summary>Opciones de demostración</summary>
                <button className="btn btn-quiet" onClick={() => verify(true)}>Simular rostro no reconocido</button>
              </details>
            )}
            <p className="fineprint"><ShieldCheck size={13} /> Simulación: no hay reconocimiento facial real. La imagen no sale de este dispositivo.</p>
          </div>
        )}

        {stage === 'pin' && (
          <div className="sheet-body">
            <div className="consent-icon"><KeyRound size={22} /></div>
            <h3>Registro con PIN</h3>
            <p className="muted">Es la alternativa para quien no use la cámara o no haya dado su consentimiento.</p>
            <label className="field-label" htmlFor="pin">PIN de 4 dígitos</label>
            <input
              id="pin" className="field pin-input" value={pin} inputMode="numeric" maxLength={4} autoFocus
              onChange={e => { setPin(e.target.value.replace(/\D/g, '')); setPinError('') }}
              onKeyDown={e => { if (e.key === 'Enter') submitPin() }}
            />
            {pinError && <p className="error">{pinError}</p>}
            <p className="fineprint">PIN de la demostración: {DEMO_PIN}</p>
            <div className="sheet-actions">
              {settings.faceEnabled && consent && <button className="btn" onClick={() => { setPin(''); setStage('ready') }}>Volver a la cámara</button>}
              <button className="btn btn-primary" disabled={pin.length < 4} onClick={submitPin}>Registrar {label.toLowerCase()}</button>
            </div>
          </div>
        )}

        {stage === 'ok' && method === 'PIN alterno' && (
          <div className="sheet-body">
            <div className="done-mark"><Check size={36} strokeWidth={3} /></div>
            <h3>Listo, {label.toLowerCase()} a las {formatTime(doneAt)}</h3>
            <p className="muted">Se guardó con PIN alterno. Tu registro quedó en el historial.</p>
            <div className="sheet-actions"><button className="btn btn-primary" onClick={onClose}>Listo</button></div>
          </div>
        )}
      </div>
    </div>
  )
}
