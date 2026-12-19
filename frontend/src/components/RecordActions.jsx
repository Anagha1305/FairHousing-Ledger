import { Download, Printer } from 'lucide-react'

const printStyle = `
  body { font: 14px/1.5 system-ui, sans-serif; color: #173c34; margin: 36px; }
  h1 { font-size: 26px; margin: 0 0 4px; }
  .meta { color: #52645e; margin: 0 0 24px; }
  dl { display: grid; grid-template-columns: minmax(130px, 1fr) 3fr; gap: 0; }
  dt, dd { padding: 10px 0; margin: 0; border-bottom: 1px solid #dce4e0; overflow-wrap: anywhere; }
  dt { font-weight: 600; padding-right: 12px; }
  @media print { body { margin: 12mm; } }
`

function makeRecordDocument(title, reference, fields) {
  const doc = document.implementation.createHTMLDocument(title)
  const style = doc.createElement('style')
  style.textContent = printStyle
  doc.head.appendChild(style)
  const heading = doc.createElement('h1')
  heading.textContent = title
  const meta = doc.createElement('p')
  meta.className = 'meta'
  meta.textContent = `FairHousing Ledger · ${reference || 'Record copy'}`
  const details = doc.createElement('dl')
  for (const [label, value] of fields) {
    const term = doc.createElement('dt')
    const description = doc.createElement('dd')
    term.textContent = label
    description.textContent = value === null || value === undefined || value === '' ? '—' : String(value)
    details.append(term, description)
  }
  doc.body.append(heading, meta, details)
  return doc
}

export default function RecordActions({ title, reference, fields }) {
  const print = () => {
    const popup = window.open('', '_blank')
    if (!popup) {
      window.alert('Allow pop-ups to print this record, or download the copy instead.')
      return
    }
    const record = makeRecordDocument(title, reference, fields)
    popup.document.replaceChild(popup.document.importNode(record.documentElement, true), popup.document.documentElement)
    popup.focus()
    popup.setTimeout(() => popup.print(), 150)
  }

  const download = () => {
    const record = makeRecordDocument(title, reference, fields)
    const blob = new Blob(['<!doctype html>\n', record.documentElement.outerHTML], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${title}-${reference || 'record'}.html`.replace(/[^a-zA-Z0-9._-]/g, '-')
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <span className="inline-flex items-center gap-1 print:hidden">
    <button type="button" onClick={print} title={`Print ${title}`} aria-label={`Print ${title} ${reference || ''}`} className="rounded p-1.5 text-emerald-800 hover:bg-emerald-50"><Printer size={15}/></button>
    <button type="button" onClick={download} title={`Download ${title} as HTML`} aria-label={`Download ${title} ${reference || ''}`} className="rounded p-1.5 text-emerald-800 hover:bg-emerald-50"><Download size={15}/></button>
  </span>
}
