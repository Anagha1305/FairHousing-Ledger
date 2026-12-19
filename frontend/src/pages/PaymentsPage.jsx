import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Check, CircleAlert, CreditCard, RefreshCw } from 'lucide-react'
import { paymentService } from '../services/housingServices'
import { useAuth } from '../context/AuthContext'
import RecordActions from '../components/RecordActions'

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0)
const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export default function PaymentsPage() {
  const { user } = useAuth()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { const { data } = await paymentService.list(); setPayments(data) }
    catch (e) { setError(e.response?.data?.detail || 'Payment schedule could not be loaded. Confirm the API is running and sign in again.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])
  const totals = useMemo(() => payments.reduce((acc, payment) => {
    const status = payment.status === 'Overdue' ? 'Overdue' : payment.status
    if (status === 'Paid') { acc.paid += payment.amount; acc.paidCount += 1 }
    else { acc.due += payment.amount; if (status === 'Overdue') acc.overdue += payment.amount }
    return acc
  }, { paid: 0, due: 0, overdue: 0, paidCount: 0 }), [payments])
  const changeStatus = async (payment) => {
    setSaving(payment.payment_id); setError('')
    try { await paymentService.updateStatus(payment.payment_id, payment.status === 'Paid' ? 'Pending' : 'Paid'); await load() }
    catch (e) { setError(e.response?.data?.detail || 'Could not update payment status.') }
    finally { setSaving('') }
  }
  const canRecord = ['ADMIN', 'MANAGER', 'LANDLORD', 'TENANT'].includes(user?.role)
  return <div className="mx-auto max-w-7xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-emerald-800">Rent operations</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Payment tracking</h2><p className="mt-1 text-sm text-slate-500">Upcoming installments are generated from active lease terms and kept with their payment history.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><RefreshCw size={15}/> Refresh schedule</button></div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Summary title="Scheduled this cycle" value={payments.length} icon={CalendarClock} hint="Installments generated from leases"/><Summary title="Awaiting payment" value={money(totals.due)} icon={ArrowDownLeft} hint="Pending installments"/><Summary title="Overdue" value={money(totals.overdue)} icon={CircleAlert} hint="Past the scheduled due date" warn/><Summary title="Received" value={money(totals.paid)} icon={ArrowUpRight} hint={`${totals.paidCount} payments recorded`}/></div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h3 className="text-sm font-semibold text-slate-900">Installment schedule</h3><p className="mt-1 text-xs text-slate-500">Three billing periods are prepared automatically for each active lease.</p></div><CreditCard className="text-slate-400" size={19}/></div>{loading ? <div className="p-10 text-center text-sm text-slate-500">Loading payment schedule…</div> : payments.length === 0 ? <div className="p-12 text-center"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-500"><CreditCard size={19}/></div><p className="mt-3 text-sm font-semibold text-slate-800">No installments yet</p><p className="mt-1 text-xs text-slate-500">Create an active lease to automatically prepare its rent schedule.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-[.12em] text-slate-500"><tr><th className="px-5 py-3 font-semibold">Due date</th><th className="px-5 py-3 font-semibold">Payment reference</th><th className="px-5 py-3 font-semibold">Lease</th><th className="px-5 py-3 font-semibold">Amount</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 text-right font-semibold">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{payments.map((payment) => <tr key={payment.payment_id} className="hover:bg-slate-50/70"><td className="px-5 py-4 text-sm text-slate-700">{dateLabel(payment.due_date)}</td><td className="px-5 py-4 font-mono text-xs text-slate-500">{payment.payment_id}</td><td className="px-5 py-4 text-sm font-medium text-slate-800">{payment.lease_id}</td><td className="px-5 py-4 text-sm font-semibold text-slate-900">{money(payment.amount)}</td><td className="px-5 py-4"><Status status={payment.status}/></td><td className="px-5 py-4 text-right"><RecordActions title={payment.status === 'Paid' ? 'Payment record' : 'Rent installment'} reference={payment.payment_id} fields={[
  ['Payment reference', payment.payment_id], ['Lease ID', payment.lease_id], ['Due date', payment.due_date],
  ['Amount', payment.amount], ['Status', payment.status], ['Recorded paid at', payment.paid_at],
]}/>{canRecord && <button disabled={saving === payment.payment_id} onClick={() => changeStatus(payment)} className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${payment.status === 'Paid' ? 'border border-slate-200 text-slate-600 hover:bg-white' : 'bg-emerald-900 text-white hover:bg-emerald-800'}`}>{saving === payment.payment_id ? 'Saving…' : payment.status === 'Paid' ? 'Undo receipt' : 'Record payment'}</button>}</td></tr>)}</tbody></table></div>}</section>
  </div>
}

function Summary({ title, value, hint, icon: Icon, warn = false }) { return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-slate-500">{title}</p><span className={`grid h-9 w-9 place-items-center rounded-xl ${warn ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-800'}`}><Icon size={17}/></span></div><p className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div> }
function Status({ status }) { const style = status === 'Paid' ? 'bg-emerald-50 text-emerald-800' : status === 'Overdue' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'; return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${style}`}>{status === 'Paid' && <Check size={12}/ >}{status}</span> }
