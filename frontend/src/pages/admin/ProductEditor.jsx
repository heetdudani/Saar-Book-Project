import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../../components/Icons.jsx'
import { api } from '../../api.js'
import { Badge, ErrorNote, Spinner } from '../../components/StoreBits.jsx'
import { AdminHead } from './AdminLayout.jsx'
import { setUnsaved, guardLink } from '../../unsaved.js'
import Select from '../../components/Select.jsx'
import { dialog } from '../../components/Dialog.jsx'

// Same rule as the server: lower case, words joined by dashes
// Same limits as the server
const TITLE_MAX = 80
const SLUG_MAX = 60
export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const EMPTY = {
  title: '', slug: '', shortDescription: '', description: '', category: '', audience: '', tags: [], features: [], thumbnail: '', screenshots: [],
  price: '', rating: '', reviewCount: '', validityMonths: '', reviews: [], status: 'DRAFT',
}
const CATEGORIES = ['Maths', 'English', 'Hindi', 'Science', 'General Knowledge', 'Art', 'Computers', 'Teacher tools']
const AUDIENCES = ['Pre-primary', 'Primary (Grades 1–5)', 'Middle school (Grades 6–8)', 'Teachers']

function Err({ e, k }) { return e?.fields?.[k] ? <em className="field-err" role="alert">{e.fields[k]}</em> : null }

/** Editable list of short text lines (features) */
function Lines({ value, onChange, placeholder, add = 'Add line' }) {
  return (
    <>
      {value.map((v, i) => (
        <div className="line-row" key={i}>
          <input value={v} placeholder={placeholder} aria-label={`${placeholder ? 'Feature' : 'Line'} ${i + 1}`} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
          <button type="button" className="icon-btn" aria-label="Remove" onClick={() => onChange(value.filter((_, k) => k !== i))}><Icon name="close" size={14} /></button>
        </div>
      ))}
      <button type="button" className="text-link" onClick={() => onChange([...value, ''])}><Icon name="plus" size={13} /> {add}</button>
    </>
  )
}

function TagInput({ value, onChange }) {
  const [t, setT] = useState('')
  const add = () => { const v = t.trim().replace(/^#/, ''); if (v && !value.includes(v)) onChange([...value, v]); setT('') }
  return (
    <div className="tag-input">
      {value.map((v) => <span key={v} className="tag-pill">#{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}>×</button></span>)}
      <input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } }} onBlur={add} placeholder="Type a tag and press Enter" aria-label="Add a tag" />
    </div>
  )
}

function Uploader({ multiple, onUploaded, children }) {
  const ref = useRef()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const pick = async (e) => {
    const files = [...e.target.files]
    if (!files.length) return
    const fd = new FormData()
    files.forEach((f) => fd.append('files', f))
    setBusy(true); setErr(null)
    try { const d = await api('/admin/upload', { method: 'POST', body: fd }); onUploaded(d.urls) } catch (ex) { setErr(ex.message) } finally { setBusy(false); e.target.value = '' }
  }
  return (
    <div>
      <button type="button" className="btn btn--outline btn--sm" onClick={() => ref.current.click()} disabled={busy}><Icon name="download" size={14} /> {busy ? 'Uploading…' : children}</button>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple={multiple} hidden onChange={pick} />
      {err && <p className="form-error">{err}</p>}
    </div>
  )
}

export default function ProductEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const nav = useNavigate()
  const [f, setF] = useState(isNew ? null : null)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)
  const [base, setBase] = useState(null) // last saved copy, to spot unsaved edits
  const [slugTouched, setSlugTouched] = useState(false)
  const dirty = !!f && !!base && JSON.stringify(f) !== JSON.stringify(base)

  // Warn before closing the tab and before leaving through admin links
  useEffect(() => {
    setUnsaved(dirty)
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => () => setUnsaved(false), [])

  useEffect(() => {
    setError(null)
    const start = (p) => { setF(p); setBase(p) }
    setSlugTouched(false)
    if (isNew) api('/admin/settings').then((s) => start({ ...EMPTY, validityMonths: s.defaultValidityMonths })).catch(() => start({ ...EMPTY, validityMonths: 3 }))
    else api(`/admin/products/${id}`).then((d) => start(d.product)).catch(setError)
  }, [id])
  if (!f) return error ? <ErrorNote error={error} /> : <Spinner />

  // Editing a field clears its red error straight away
  const clearErr = (...ks) => setError((e) => {
    if (!e?.fields || !ks.some((k) => e.fields[k])) return e
    const fields = { ...e.fields }; ks.forEach((k) => delete fields[k])
    const left = Object.keys(fields).length
    return left ? { ...e, message: e.message, status: e.status, code: e.code, fields } : null
  })
  const set = (k) => (v) => { setF((o) => ({ ...o, [k]: v?.target ? v.target.value : v })); setSaved(null); clearErr(k) }
  // A new product's URL slug follows the title until the admin edits the slug by hand
  const setTitle = (e) => {
    const title = e.target.value
    setF((o) => ({ ...o, title, ...(isNew && !slugTouched ? { slug: slugify(title).slice(0, SLUG_MAX).replace(/-+$/, '') } : {}) })); setSaved(null); clearErr('title', ...(isNew && !slugTouched && title ? ['slug'] : []))
  }
  const setSlug = (e) => {
    const v = e.target.value
    setSlugTouched(v !== '')
    setF((o) => ({ ...o, slug: v === '' && isNew ? slugify(o.title) : v.toLowerCase().replace(/\s+/g, '-') })); setSaved(null); clearErr('slug')
  }

  // status: keep current | 'PUBLISHED' | 'DRAFT' | 'HOLD'
  const save = async (status) => {
    setSaving(true); setError(null); setSaved(null)
    const body = {
      ...f, features: f.features.filter((x) => x.trim()), reviews: f.reviews.filter((r) => r.name && r.text),
      price: Number(f.price || 0), rating: Number(f.rating || 0), reviewCount: Number(f.reviewCount || 0), validityMonths: Number(f.validityMonths || 0),
    }
    if (isNew) body.publish = status === 'PUBLISHED'
    else if (status) body.status = status
    try {
      const d = await api(isNew ? '/admin/products' : `/admin/products/${id}`, { method: isNew ? 'POST' : 'PUT', body })
      setF(d.product); setBase(d.product); setSaved(d.product.status)
      const st = d.product.status
      dialog.alert({
        tone: 'success', okText: 'OK',
        title: st === 'PUBLISHED' ? (status === 'PUBLISHED' ? 'Published' : 'Changes saved') : st === 'HOLD' ? 'Put on hold' : 'Draft saved',
        message: st === 'PUBLISHED' ? `“${d.product.title}” is live in the store.` : st === 'HOLD' ? `“${d.product.title}” is hidden from the store and not for sale.` : `“${d.product.title}” is saved as a draft and hidden from customers.`,
      })
      if (isNew) { setUnsaved(false); nav(`/admin/products/${d.product.id}`, { replace: true }) }
    } catch (e) { setError(e); window.scrollTo({ top: 0, behavior: 'smooth' }) } finally { setSaving(false) }
  }
  const nFields = error?.fields ? Object.keys(error.fields).length : 0

  return (
    <>
      <AdminHead title={isNew ? 'Add software' : f.title} text={isNew ? 'Save a draft any time. Publishing checks that every field is filled in.' : <>Status: <Badge status={f.status} /> · <Link to={`/software/${f.slug}`} target="_blank" className="text-link">Preview page <Icon name="eye" size={13} /></Link></>}>
      </AdminHead>

      {saved && <p className="form-ok" role="status"><Icon name="check" size={16} /> Saved — {saved === 'PUBLISHED' ? 'live in the store.' : saved === 'HOLD' ? 'on hold: hidden from the store and not for sale.' : 'draft, hidden from customers.'}</p>}
      {error && (nFields ? <div className="error-note" role="alert"><Icon name="close" size={18} /><div><strong>{error.message}</strong><p>{nFields} field{nFields > 1 ? 's need' : ' needs'} attention — see the red notes below.</p></div></div> : <ErrorNote error={error} />)}

      <div className="editor">
        <section className="panel">
          <h2>Basic details</h2>
          <div className="form-grid">
            <label className="field"><span>Title * <em>{f.title.length}/{TITLE_MAX}</em></span><input value={f.title} maxLength={TITLE_MAX} onChange={setTitle} placeholder="Maths Lab" /><Err e={error} k="title" /></label>
            <label className="field"><span>URL slug <em>{f.slug.length}/{SLUG_MAX} · {isNew && !slugTouched ? 'filled in from the title' : 'used in the page address'}</em></span><input value={f.slug} maxLength={SLUG_MAX} onChange={setSlug} onBlur={() => f.slug && setF((o) => ({ ...o, slug: slugify(o.slug) }))} placeholder="maths-lab" /><small className="slug-preview">/software/{f.slug || '…'}</small><Err e={error} k="slug" /></label>
            <div className="field"><span>Category *</span><Select creatable value={f.category} onChange={set('category')} options={CATEGORIES} placeholder="Choose or type a category" aria-label="Category" invalid={!!error?.fields?.category} /><Err e={error} k="category" /></div>
            <div className="field"><span>Intended audience *</span><Select creatable value={f.audience} onChange={set('audience')} options={AUDIENCES} placeholder="Choose or type who it is for" aria-label="Intended audience" invalid={!!error?.fields?.audience} /><Err e={error} k="audience" /></div>
            <label className="field field--full"><span>Short description * <em>{f.shortDescription.length}/180 — shown on the card</em></span><input value={f.shortDescription} maxLength={180} onChange={set('shortDescription')} /><Err e={error} k="shortDescription" /></label>
            <label className="field field--full"><span>Full description * <em>blank line between paragraphs</em></span><textarea rows="6" value={f.description} onChange={set('description')} /><Err e={error} k="description" /></label>
            <div className="field field--full"><span>Tags *</span><TagInput value={f.tags} onChange={set('tags')} /><Err e={error} k="tags" /></div>
            <div className="field field--full"><span>Key features *</span><Lines value={f.features} onChange={set('features')} placeholder="300+ animated lessons" add="Add feature" /><Err e={error} k="features" /></div>
          </div>
        </section>

        <section className="panel">
          <h2>Price, rating and licence</h2>
          <div className="form-grid form-grid--4">
            <label className="field"><span>Price per account (₹) *</span><input type="number" min="0" step="1" value={f.price} onChange={set('price')} /><Err e={error} k="price" /></label>
            <label className="field"><span>Licence duration (months) *</span><input type="number" min="1" max="36" value={f.validityMonths} onChange={set('validityMonths')} /><Err e={error} k="validityMonths" /></label>
            <label className="field"><span>Average rating (0–5)</span><input type="number" min="0" max="5" step="0.1" value={f.rating} onChange={set('rating')} /><Err e={error} k="rating" /></label>
            <label className="field"><span>Review count</span><input type="number" min="0" step="1" value={f.reviewCount} onChange={set('reviewCount')} /><Err e={error} k="reviewCount" /></label>
          </div>
          <p className="fine">Keys are valid for the licence duration from the moment they are issued. Changing it only affects keys issued later.</p>
        </section>

        <section className="panel">
          <h2>Images</h2>
          <div className="img-block">
            <div className="img-col">
              <h3>Thumbnail *</h3>
              {f.thumbnail ? <img className="img-prev" src={f.thumbnail} alt="Thumbnail preview" /> : <div className="img-prev img-prev--empty"><Icon name="image" size={28} /></div>}
              <div className="hero__btns"><Uploader onUploaded={(u) => set('thumbnail')(u[0])}>{f.thumbnail ? 'Replace' : 'Upload'}</Uploader>{f.thumbnail && <button type="button" className="text-link" onClick={() => set('thumbnail')('')}>Remove</button>}</div>
              <Err e={error} k="thumbnail" />
            </div>
            <div className="img-col">
              <h3>Screenshots *</h3>
              {!f.screenshots.length && <div className="uploader-empty"><Icon name="image" size={22} /><span>No screenshots yet</span></div>}
              {f.screenshots.length > 0 && (
                <ul className="shots">
                  {f.screenshots.map((s, i) => <li key={s}><img src={s} alt={`Screenshot ${i + 1}`} /><button type="button" className="icon-btn" aria-label="Remove screenshot" onClick={() => set('screenshots')(f.screenshots.filter((_, k) => k !== i))}><Icon name="close" size={14} /></button></li>)}
                </ul>
              )}
              <Uploader multiple onUploaded={(u) => set('screenshots')([...f.screenshots, ...u])}>Add screenshots</Uploader>
              <Err e={error} k="screenshots" />
            </div>
          </div>
          <p className="fine">PNG, JPG, WEBP or GIF up to 5 MB each.</p>
        </section>

        <section className="panel">
          <h2>Sample reviews <em className="fine">optional</em></h2>
          {f.reviews.map((r, i) => (
            <div className="review-row" key={i}>
              <input placeholder="Name" aria-label={`Review ${i + 1} name`} value={r.name} onChange={(e) => set('reviews')(f.reviews.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
              <Select size="sm" aria-label={`Review ${i + 1} rating`} value={String(r.rating)} onChange={(v) => set('reviews')(f.reviews.map((x, k) => (k === i ? { ...x, rating: Number(v) } : x)))} options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} ★` }))} />
              <textarea rows="2" placeholder="What they said" aria-label={`Review ${i + 1} text`} value={r.text} onChange={(e) => set('reviews')(f.reviews.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))} />
              <button type="button" className="icon-btn" aria-label="Remove review" onClick={() => set('reviews')(f.reviews.filter((_, k) => k !== i))}><Icon name="close" size={14} /></button>
            </div>
          ))}
          <button type="button" className="text-link" onClick={() => set('reviews')([...f.reviews, { name: '', rating: 5, text: '' }])}><Icon name="plus" size={13} /> Add review</button>
        </section>
      </div>

      {/* Actions: always at the bottom of the screen, coloured by what they do */}
      <div className="editor-actions" role="group" aria-label="Save or publish">
        <span className="editor-actions__state">{saving ? 'Saving…' : dirty ? <><span className="dot dot--amber" /> Unsaved changes</> : saved ? <><span className="dot dot--green" /> All changes saved</> : <>Status: <Badge status={f.status} /></>}</span>
        <Link to="/admin/products" className="btn btn--neutral" onClick={guardLink}><Icon name="arrowLeft" size={15} /> Back</Link>
        <button className="btn btn--blue" disabled={saving} onClick={() => save(isNew ? 'DRAFT' : undefined)}><Icon name="file" size={15} /> {saving ? 'Saving…' : isNew || f.status === 'DRAFT' ? 'Save draft' : 'Save changes'}</button>
        {f.status === 'PUBLISHED' && !isNew
          ? <button className="btn btn--amber-outline" disabled={saving} onClick={() => save('HOLD')}><Icon name="lock" size={15} /> Put on hold</button>
          : <button className="btn btn--green" disabled={saving} onClick={() => save('PUBLISHED')}><Icon name="check" size={15} strokeWidth={2.6} /> {isNew ? 'Publish' : f.status === 'HOLD' ? 'Republish' : 'Publish'}</button>}
      </div>
    </>
  )
}
