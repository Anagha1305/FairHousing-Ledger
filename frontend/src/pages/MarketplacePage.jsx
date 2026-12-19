import { useCallback, useEffect, useState } from 'react'
import { Building2, MapPin, Search, Store, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { applicationService, leaseService, propertyService, purchaseTransactionService, tenantService } from '../services/housingServices'

export default function MarketplacePage() {
  const { user } = useAuth()
  const [properties, setProperties] = useState([])
  const [allProperties, setAllProperties] = useState([])
  const [brokers, setBrokers] = useState([])
  const [leases, setLeases] = useState([])
  const [tenant, setTenant] = useState(null)
  const [requests, setRequests] = useState([])
  const [exitRequests, setExitRequests] = useState([])
  const [sales, setSales] = useState([])
  const [paymentRefs, setPaymentRefs] = useState({})
  const [moveOutDate, setMoveOutDate] = useState(new Date().toISOString().slice(0, 10))
  const [moveOutReason, setMoveOutReason] = useState('')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState('')
  const [leaving, setLeaving] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const results = await Promise.all([propertyService.marketplace(), tenantService.getMe()])
    const record = results[1].data
    const [leaseResult, requestResult, exitResult, salesResult] = await Promise.all([
      leaseService.list({ tenant_id: record.tenant_id }),
      applicationService.list({ tenant_id: record.tenant_id }),
      leaseService.listExitRequests(),
      purchaseTransactionService.list(),
    ])
    setTenant(record); setProperties((results[0].data || []).filter(p => p.status === 'Active')); setAllProperties(results[0].data || []); setBrokers((results[0].data || []).filter(p => p.broker_code).map(p => ({ broker_code: p.broker_code, name: p.broker_name, email: p.broker_email, phone: p.broker_phone }))); setLeases(leaseResult.data || []); setRequests(requestResult.data || []); setExitRequests(exitResult.data || []); setSales(salesResult.data || [])
  }, [])
  useEffect(() => { load().catch(e => setError(e?.response?.data?.detail || 'Could not load properties.')) }, [load])

  const requestProperty = async property => {
    const kind = property.listing_type === 'Rent' ? 'Rent' : 'Buy'
    setBusy(property.property_id); setError(''); setNotice('')
    try {
      await applicationService.create({ application_id: 'APP-' + Date.now(), tenant_id: tenant.tenant_id, property_id: property.property_id, request_type: kind, application_date: new Date().toISOString().slice(0, 10), status: 'Submitted' })
      setNotice((kind === 'Rent' ? 'Rental' : 'Purchase') + ' request sent for ' + property.address + '.')
      await load()
    } catch (e) { setError(e?.response?.data?.detail || 'Could not send your request.') }
    setBusy('')
  }

  const leaveProperty = async () => {
    if (!leaving) return
    setBusy(leaving.lease_id); setError(''); setNotice('')
    try {
      await leaseService.requestExit(leaving.lease_id, { requested_move_out_date: moveOutDate, reason: moveOutReason })
      setNotice('Your move-out request was sent to the landlord for review.')
      setLeaving(null); setMoveOutReason(''); await load()
    } catch (e) { setError(e?.response?.data?.detail || 'Could not close this lease.') }
    setBusy('')
  }

  const submitPaymentReference = async id => {
    setBusy(id); setError(''); setNotice('')
    try {
      await purchaseTransactionService.submitPaymentReference(id, paymentRefs[id] || '')
      setPaymentRefs(current => ({ ...current, [id]: '' }))
      setNotice('Payment reference sent to the landlord for review.')
      await load()
    } catch (e) { setError(e?.response?.data?.detail || 'Could not submit the payment reference.') }
    setBusy('')
  }

  const active = leases.filter(l => ['active', 'move-out approved'].includes(String(l.status).toLowerCase()))
  const shown = properties.filter(p => (p.address + ' ' + p.city + ' ' + p.state + ' ' + p.property_type + ' ' + (p.broker_name || '')).toLowerCase().includes(search.toLowerCase()))
  const requested = (id, kind) => requests.some(a => a.property_id === id && a.request_type === kind && !['Rejected', 'Withdrawn'].includes(a.status))

  return <div className="mx-auto max-w-7xl space-y-7">
    <header className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 px-7 py-8 text-white shadow-lg sm:px-10"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-emerald-200"><Store size={15}/> Housing marketplace</div><h1 className="mt-3 text-3xl font-semibold tracking-tight">Find your next home</h1><p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100/80">Browse available homes, see the broker assigned to each property, and request to rent or buy.</p><p className="mt-5 text-sm text-emerald-50">Welcome, {user?.full_name || user?.username}</p></header>
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}{error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    {active.length > 0 && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-semibold text-slate-900">Your current home</h2><p className="mt-1 text-sm text-slate-600">Move-out requests go to the landlord for approval.</p><div className="mt-4 grid gap-3 md:grid-cols-2">{active.map(l => { const p = allProperties.find(item => item.property_id === l.property_id); const broker = brokers.find(item => item.broker_code === (l.broker_code || p?.broker_code)); const requestState = exitRequests.find(r => r.lease_id === l.lease_id && ['Pending', 'Approved'].includes(r.status)); const pending = !!requestState; return <div key={l.lease_id} className="rounded-xl border border-amber-200 bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-slate-900">{p?.address || l.property_id}</p><p className="mt-1 text-xs text-slate-500">Lease {l.lease_id} · Ends {l.end_date || '—'}</p>{broker && <div className="mt-2 text-xs text-emerald-800"><p>Broker: {broker.name}</p>{broker.phone && <p>{broker.phone}</p>}{broker.email && <p>{broker.email}</p>}</div>}</div>{pending ? <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{requestState.status === 'Approved' ? 'Move-out approved' : 'Move-out pending'}</span> : leaving?.lease_id !== l.lease_id && <button onClick={() => setLeaving(l)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">Request to leave</button>}</div>{leaving?.lease_id === l.lease_id && !pending && <div className="mt-4 space-y-3 border-t pt-3"><label className="block text-xs font-medium text-slate-600">Requested move-out date<input type="date" min={new Date().toISOString().slice(0, 10)} value={moveOutDate} onChange={e => setMoveOutDate(e.target.value)} className="mt-1 block rounded-lg border px-3 py-2 text-sm"/></label><label className="block text-xs font-medium text-slate-600">Reason (optional)<textarea value={moveOutReason} onChange={e => setMoveOutReason(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label><div className="flex justify-end gap-2"><button onClick={() => setLeaving(null)} className="rounded-lg border px-3 py-2 text-xs font-semibold">Cancel</button><button onClick={leaveProperty} disabled={!!busy} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Send request</button></div></div>}</div> })}</div></section>}
    {sales.length > 0 && <section className="rounded-2xl border border-blue-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Purchase requests</h2><p className="mt-1 text-sm text-slate-500">Payment is arranged outside this app. Submit your payment reference after paying the seller.</p><div className="mt-4 grid gap-3 md:grid-cols-2">{sales.map(tx => { const prop = allProperties.find(p => p.property_id === tx.property_id); return <div key={tx.transaction_id} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex justify-between gap-3"><div><p className="font-semibold text-slate-900">{prop?.address || tx.property_id}</p><p className="mt-1 text-sm text-slate-600">Sale price: ${Number(tx.sale_price).toLocaleString()}</p></div><span className="h-fit rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">{tx.status}</span></div>{tx.status === 'Payment Due' && <div className="mt-3 flex gap-2"><input value={paymentRefs[tx.transaction_id] || ''} onChange={e => setPaymentRefs({ ...paymentRefs, [tx.transaction_id]: e.target.value })} placeholder="Payment reference" className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"/><button onClick={() => submitPaymentReference(tx.transaction_id)} disabled={!!busy || !paymentRefs[tx.transaction_id]?.trim()} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Submit</button></div>}</div> })}</div></section>}
    <section><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold text-slate-900">Available properties</h2><p className="mt-1 text-sm text-slate-500">Your assigned broker is listed on each property.</p></div><label className="relative block w-full sm:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search location or broker" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"/></label></div>
      {!properties.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><Building2 size={25} className="mx-auto text-slate-300"/><h3 className="mt-3 font-semibold text-slate-800">No active listings yet</h3><p className="mt-1 text-sm text-slate-500">New rental and sale listings will appear here.</p></div> : shown.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No properties match your search.</p> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map(p => { const kind = p.listing_type === 'Rent' ? 'Rent' : 'Buy'; const done = requested(p.property_id, kind); return <article key={p.property_id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex h-24 items-end justify-between bg-gradient-to-br from-teal-50 to-emerald-100 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-emerald-800"><Building2 size={20}/></span><span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-800">{kind === 'Rent' ? 'For rent' : 'For sale'}</span></div><div className="p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{p.address}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13}/>{p.city}, {p.state}</p></div><span className="rounded-lg bg-slate-50 px-2 py-1 text-[10px] text-slate-600">{p.property_type}</span></div><div className="mt-3 font-semibold text-slate-900">{kind === 'Rent' ? (p.monthly_rent_price ? '$' + Number(p.monthly_rent_price).toLocaleString() + ' / month' : 'Rent price on request') : (p.sale_price ? '$' + Number(p.sale_price).toLocaleString() : 'Sale price on request')}</div><div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-slate-500"><UserRound size={15}/></span><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Property broker</p><p className="text-sm font-medium text-slate-800">{p.broker_name || 'Broker not assigned'}</p>{p.broker_phone && <p className="text-xs text-slate-600">{p.broker_phone}</p>}{p.broker_email && <p className="truncate text-xs text-slate-600">{p.broker_email}</p>}</div></div><button onClick={() => requestProperty(p)} disabled={!!busy || done} className="mt-4 w-full rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-300">{busy === p.property_id ? 'Sending…' : done ? 'Request sent' : kind === 'Rent' ? 'Request to rent' : 'Request to buy'}</button></div></article> })}</div>}
    </section>
  </div>
}
