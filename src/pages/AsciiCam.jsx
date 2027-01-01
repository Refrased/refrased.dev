import { useEffect, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'

// Dense-to-sparse ramp tuned for monospace rendering
const RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$'

export default function AsciiCam() {
  const canvasRef = useRef(null)
  const videoRef = useRef(null)
  const imgRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(0)
  const st = useRef({ on: false, src: null, cols: 160, style: 'color', invert: false, contrast: 1.15 })
  const [cols, setCols] = useState(160)
  const [style, setStyle] = useState('color')
  const [invert, setInvert] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [recording, setRecording] = useState(false)
  const recRef = useRef(null)
  const [status, setStatus] = useState('Pick a video to start. Eyes close-ups look best.')
  const [running, setRunning] = useState(false)

  useEffect(() => { st.current.cols = cols }, [cols])
  useEffect(() => { st.current.style = style }, [style])
  useEffect(() => { st.current.invert = invert }, [invert])
  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = speed }, [speed])
  useEffect(() => () => stop(), [])

  function stop() {
    st.current.on = false
    cancelAnimationFrame(rafRef.current)
    videoRef.current?.pause()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setRunning(false)
  }

  function draw() {
    const s = st.current
    if (!s.on) return
    rafRef.current = requestAnimationFrame(draw)
    const isImg = s.src === 'image'
    const src = isImg ? imgRef.current : videoRef.current
    const sw = isImg ? src?.naturalWidth : src?.videoWidth
    const sh = isImg ? src?.naturalHeight : src?.videoHeight
    if (!sw || !sh || (!isImg && src.readyState < 2)) return

    const colsN = s.cols
    // Character cells are ~0.55 as wide as tall; correct for it so faces aren't stretched
    const rows = Math.max(10, Math.round(colsN * (sh / sw) * 0.55))

    const off = draw.off || (draw.off = document.createElement('canvas'))
    off.width = colsN; off.height = rows
    const ox = off.getContext('2d', { willReadFrequently: true })
    ox.drawImage(src, 0, 0, colsN, rows)
    const d = ox.getImageData(0, 0, colsN, rows).data

    const cv = canvasRef.current
    if (!cv) return
    const FONT = 14
    const x = cv.getContext('2d')
    x.font = `bold ${FONT}px "Courier New", monospace`
    const cw = x.measureText('M').width
    const ch = FONT * 1.0
    const wantW = Math.ceil(colsN * cw)
    const wantH = Math.ceil(rows * ch)
    if (cv.width !== wantW || cv.height !== wantH) { cv.width = wantW; cv.height = wantH }
    x.font = `bold ${FONT}px "Courier New", monospace`
    x.textBaseline = 'top'
    x.fillStyle = '#050506'
    x.fillRect(0, 0, cv.width, cv.height)

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < colsN; i++) {
        const k = (j * colsN + i) * 4
        let r = d[k], g = d[k + 1], b = d[k + 2]
        // contrast + saturation lift so colour mode actually pops
        const avg = (r + g + b) / 3
        r = Math.max(0, Math.min(255, avg + (r - avg) * 1.45))
        g = Math.max(0, Math.min(255, avg + (g - avg) * 1.45))
        b = Math.max(0, Math.min(255, avg + (b - avg) * 1.45))
        let lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        lum = Math.pow(lum, 0.62) // gamma: lift shadows, keep detail in dark areas
        lum = Math.max(0, Math.min(1, (lum - 0.5) * s.contrast + 0.5))
        if (s.invert) lum = 1 - lum
        if (s.style === 'blocks') {
          x.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
          x.fillRect(i * cw, j * ch, cw, ch)
          continue
        }
        const c = RAMP[Math.min(RAMP.length - 1, Math.floor(lum * RAMP.length))]
        if (c === ' ') continue
        x.fillStyle = s.style === 'color' ? `rgb(${r | 0},${g | 0},${b | 0})` : '#f5f2ec'
        x.fillText(c, i * cw, j * ch)
      }
    }
  }

  function start(src, label) {
    st.current.src = src
    st.current.on = true
    setRunning(true)
    setStatus(label)
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(draw)
  }

  function onFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    stop()
    if (/\.hei[cf]$/i.test(f.name)) {
      setStatus('HEIC files do not play in most browsers — convert to JPG/PNG, or use an MP4/MOV video.')
      return
    }
    if (f.type.startsWith('image/')) {
      const img = new Image()
      img.onload = () => { imgRef.current = img; start('image', 'Showing: ' + f.name) }
      img.onerror = () => setStatus('Could not read that image — try JPG/PNG/WebP.')
      img.src = URL.createObjectURL(f)
      return
    }
    const v = videoRef.current
    v.srcObject = null
    v.src = URL.createObjectURL(f)
    v.oncanplay = () => start('video', 'Playing: ' + f.name)
    v.onerror = () => setStatus('Could not play that file — MP4/MOV/WebM work best.')
    v.play().catch(() => {})
  }

  async function startCam() {
    try {
      stop()
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      streamRef.current = stream
      const v = videoRef.current
      v.src = ''
      v.srcObject = stream
      await v.play()
      start('video', 'Webcam live — smile for the pixels.')
    } catch (err) {
      setStatus('Webcam blocked: ' + err.message)
    }
  }

  function toggleRecord() {
    if (recRef.current) { recRef.current.stop(); return }
    const stream = canvasRef.current.captureStream(30)
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 })
    const chunks = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      recRef.current = null
      setRecording(false)
      const a = document.createElement('a')
      a.download = 'ascii-cam.webm'
      a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }))
      a.click()
      setStatus('Saved ascii-cam.webm')
    }
    recRef.current = rec
    rec.start()
    setRecording(true)
    setStatus('Recording… click Stop recording to save the video.')
  }

  function download() {
    const a = document.createElement('a')
    a.download = 'ascii-cam.png'
    a.href = canvasRef.current.toDataURL('image/png')
    a.click()
  }

  const btn = 'inline-flex min-h-11 items-center justify-center rounded-full font-medium px-6 py-3 cursor-pointer transition-colors text-sm'
  const btnPrimary = 'inline-flex min-h-[52px] items-center justify-center rounded-full font-semibold px-8 py-4 cursor-pointer transition-colors text-base bg-[#f5f2ec] text-[#0a0a0b] hover:[background:var(--acc)]'
  return (
    <PageShell title={<>ASCII <Serif>Cam</Serif></>}
      lede="Drop a video or use your webcam and watch it become animated pixels. Everything runs locally in your browser — nothing is uploaded.">
      <video ref={videoRef} muted loop playsInline className="hidden" />
      <div className="mt-12 mx-auto max-w-4xl rounded-3xl border border-white/10 p-6 sm:p-10 bg-gradient-to-br from-white/[0.04] to-transparent text-center">
        <p className="mb-6 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">1 · Add a video or webcam&nbsp;&nbsp;→&nbsp;&nbsp;2 · Tweak&nbsp;&nbsp;→&nbsp;&nbsp;3 · Save</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <label className={btnPrimary}>
            Upload video / image
            <input type="file" accept="video/*,image/*" onChange={onFile} className="hidden" />
          </label>
          <button onClick={startCam} className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>Use webcam</button>
          {running && <button onClick={toggleRecord} className={`${btn} ${recording ? 'bg-red-500 text-white' : 'border border-white/20 hover:[border-color:var(--acc)]'}`}>{recording ? '● Stop recording' : 'Record video'}</button>}
          {running && <button onClick={download} className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>Save PNG</button>}
          {running && <button onClick={stop} className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>Stop</button>}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-[#8e8b84]">
          <label className="flex min-h-11 items-center gap-3">Detail
            <input type="range" min="60" max="260" value={cols} onChange={(e) => setCols(+e.target.value)} className="h-11 cursor-pointer accent-[var(--acc)]" />
            <span className="w-10 text-left font-mono tabular-nums">{cols}</span>
          </label>
          <label className="flex min-h-11 items-center gap-3">Style
            <select value={style} onChange={(e) => setStyle(e.target.value)}
              className="min-h-11 cursor-pointer bg-[#101012] border border-white/15 rounded-full px-4 py-2 text-[#f5f2ec] outline-none">
              <option value="color">Colour pixels</option>
              <option value="mono">Mono ASCII</option>
              <option value="blocks">Blocks</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-3">Speed
            <input type="range" min="0.25" max="2" step="0.25" value={speed} onChange={(e) => setSpeed(+e.target.value)} className="h-11 cursor-pointer accent-[var(--acc)]" />
            <span className="w-10 text-left font-mono tabular-nums">{speed}×</span>
          </label>
          <label className="flex min-h-11 items-center gap-2.5 px-2 cursor-pointer">
            <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} className="h-5 w-5 accent-[var(--acc)]" />
            Invert
          </label>
        </div>
        <div className="flex justify-center">
          <canvas ref={canvasRef} width="880" height="300"
            className={`max-w-full h-auto rounded-2xl border border-white/10 bg-[#050506] mt-7 ${running ? 'block' : 'hidden'}`} />
        </div>
        <div className="mt-5 font-mono text-sm text-[#8e8b84]" role="status" aria-live="polite">{status}</div>
      </div>
      <div className="mt-8 mx-auto max-w-4xl text-center">
        <div className="font-mono text-xs tracking-[0.3em] text-[#8e8b84]">TAKE IT OFFLINE — FREE FOREVER</div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <a href="https://github.com/Refrased/ascii-cam/releases/latest/download/AsciiCamSetup.exe" className={btnPrimary}>Download for Windows (.exe) ↓</a>
          <a href="https://github.com/Refrased/ascii-cam/releases/latest/download/ascii-cam.zip" className={`${btn} border border-white/20 text-[#c9c6bf] hover:text-[#f5f2ec] hover:[border-color:var(--acc)]`}>Download .zip (any OS)</a>
          <a href="https://github.com/Refrased/ascii-cam" target="_blank" rel="noreferrer" className={`${btn} border border-white/20 text-[#c9c6bf] hover:text-[#f5f2ec] hover:[border-color:var(--acc)]`}>★ Star on GitHub</a>
        </div>
        <div className="mt-3 text-xs text-[#8e8b84]">Single HTML file, works offline. Webcam needs https/localhost — upload works anywhere.</div>
      </div>
    </PageShell>
  )
}
