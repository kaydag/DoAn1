import { cropGeometry } from '../lib/cropGeometry'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { usePhoto } from './useProfileDetails'
import type { PhotoKind, Crop } from '../services/profileService'


const centered = { x: 0.5, y: 0.5, zoom: 1 }
const clamp = (n: number) => Math.max(0, Math.min(1, n))

type ImageProps = { src: string; kind: PhotoKind; crop?: Crop | null; alt: string }

export function FramedPhoto({ src, kind, crop, alt }: ImageProps) {
  const [aspect, setAspect] = useState(0)
  const frame = cropGeometry(kind, aspect || 1, crop ?? centered)
  const style: CSSProperties = {
    position: 'absolute', maxWidth: 'none', maxHeight: 'none', borderRadius: 0,
    width: frame.width * 100 + '%', height: frame.height * 100 + '%',
    left: frame.left * 100 + '%', top: frame.top * 100 + '%',
    visibility: aspect ? 'visible' : 'hidden', pointerEvents: 'none',
  }
  return <img src={src} alt={alt} style={style} draggable={false}
    onLoad={e => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
}

export type EditPhoto = { kind: PhotoKind; file?: File; url?: string; crop?: Crop | null }

export default function PhotoEditor({ edit, cancel, apply }: {
  edit: EditPhoto
  cancel: () => void
  apply: (crop: Crop) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null)
  const preview = usePhoto(edit.file ?? null)
  const src = preview || edit.url
  const [crop, setCrop] = useState(edit.crop ?? centered)
  const [aspect, setAspect] = useState(0)
  const [failed, setFailed] = useState(false)
  const [original, setOriginal] = useState(false)
  const kind = edit.kind
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog ref={dialog} className="gh-editor" aria-labelledby="photo-title" onCancel={cancel}>
      <h2 id="photo-title">Adjust {kind}</h2>
      <p>Drag to reposition or use the sliders below.</p>
      {failed ? <p role="alert">Could not open this image. Choose another file.</p> : src && (
        <>
          <img src={src} alt="Original photo" hidden={!original} className="gh-original"
            onLoad={e => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
            onError={() => setFailed(true)} />
          {!original && <div className={'gh-frame gh-frame-' + kind}
            onPointerDown={e => {
              if (!aspect) return
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY, start: crop }
            }}
            onLostPointerCapture={() => { drag.current = null }}
            onPointerMove={e => {
              if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
              const { start, x, y } = drag.current
              const frame = cropGeometry(kind, aspect, start)
              const box = e.currentTarget.getBoundingClientRect()
              setCrop({
                zoom: start.zoom,
                x: frame.width > 1 ? clamp(start.x - (e.clientX - x) / ((frame.width - 1) * box.width)) : start.x,
                y: frame.height > 1 ? clamp(start.y - (e.clientY - y) / ((frame.height - 1) * box.height)) : start.y,
              })
            }}>
            <FramedPhoto src={src} alt="Crop preview" kind={kind} crop={crop} />
          </div>}
          <button type="button" onClick={() => setOriginal(!original)}>{original ? 'Show crop' : 'View original'}</button>
          {!original && (['zoom', 'x', 'y'] as const).map(key => (
            <label key={key}>
              {{ zoom: 'Zoom', x: 'Horizontal', y: 'Vertical' }[key]}
              <input type="range" min={key === 'zoom' ? 1 : 0} max={key === 'zoom' ? 4 : 1} step="0.01"
                value={crop[key]} onChange={e => setCrop({ ...crop, [key]: Number(e.target.value) })} />
            </label>
          ))}
        </>
      )}
      <div className="gh-photo-actions">
        <button type="button" onClick={() => { setCrop(centered); setOriginal(false) }}>Reset</button>
        <button type="button" onClick={cancel}>Cancel</button>
        <button type="button" className="gh-save" disabled={failed || !aspect || original} onClick={() => apply(crop)}>Apply</button>
      </div>
    </dialog>
  )
}
