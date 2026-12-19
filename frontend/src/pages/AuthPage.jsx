import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, FileCheck2, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { formatApiError } from '../utils/formatApiError'
import ThemeToggle from '../components/ThemeToggle'

export default function AuthPage({ register = false }) {
  const { user, login, register: createAccount } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '', role: 'TENANT' })
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  if (user) return <Navigate to="/dashboard" replace />

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (register && form.password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    setSaving(true)
    try {
      if (register) await createAccount(form)
      else await login({ username: form.username, password: form.password })
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail, 'We could not complete that request. Check your details and try again.'))
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'mt-2 w-full rounded-xl border border-emerald-900/15 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-400/10'

  return (
    <main className="min-h-screen bg-[#f5f8f4] p-3 text-slate-900 transition-colors sm:p-5 lg:p-7 dark:bg-[#071d17] dark:text-slate-100">
      <div className="fixed right-5 top-5 z-20 sm:right-8 sm:top-8"><ThemeToggle /></div>
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-[1500px] overflow-hidden rounded-[2rem] border border-emerald-900/10 bg-white shadow-[0_24px_90px_rgba(6,78,59,.12)] sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[.92fr_1.08fr] dark:border-white/10 dark:bg-slate-950">
        <aside className="auth-panel relative flex min-h-[340px] flex-col overflow-hidden p-7 text-white sm:p-10 lg:min-h-full lg:p-12">
          <div className="auth-orbit auth-orbit-one" />
          <div className="auth-orbit auth-orbit-two" />
          <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"><ArrowLeft size={15} /> Back to FairHousing Ledger</Link>

          <div className="relative z-10 mx-auto my-7 w-40 shrink-0 rounded-2xl bg-white p-2 shadow-[0_18px_50px_rgba(3,35,26,.25)] sm:w-48 lg:my-8 lg:w-[280px]">
            <img src="/fairhousing-ledger-logo.png" alt="FairHousing Ledger — Transparent Housing. Verifiable Records. Fairer Decisions." className="block w-full rounded-xl" />
          </div>

          <div className="relative z-10 mt-auto max-w-xl shrink-0 pt-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold tracking-[.18em] text-emerald-100"><ShieldCheck size={14} /> A CLEARER HOUSING EXPERIENCE</div>
            <h1 className="text-4xl font-black leading-[1.04] tracking-[-.045em] sm:text-5xl">{register ? <>Every record opens<br /><span className="text-lime-200">a clearer path.</span></> : <>Welcome back to<br /><span className="text-lime-200">your workspace.</span></>}</h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-emerald-50/80">{register ? 'Create an account to keep your housing records, tasks, and updates together.' : 'Sign in to pick up where you left off and see the records and tasks that matter to you.'}</p>
            <div className="mt-8 hidden items-center gap-3 text-xs font-semibold text-emerald-50/80 sm:flex"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-emerald-900"><FileCheck2 size={18} /></span> Transparent housing. Verifiable records. Fairer decisions.</div>
          </div>
        </aside>

        <section className="relative flex items-center justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="w-full max-w-[520px]">
            <p className="text-xs font-extrabold tracking-[.2em] text-emerald-700 dark:text-emerald-300">{register ? 'START YOUR WORKSPACE' : 'WELCOME BACK'}</p>
            <h2 className="mt-3 text-4xl font-black tracking-[-.04em] text-emerald-950 dark:text-white">{register ? 'Create your account' : 'Sign in to continue'}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{register ? 'A few details to get your housing workspace ready.' : 'Enter your account details to open your workspace.'}</p>

            <form onSubmit={submit} className="mt-8 space-y-4">
              {register && <>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Full name<input required value={form.full_name} onChange={update('full_name')} autoComplete="name" className={inputClass} placeholder="Your name" /></label>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Email address<input required type="email" value={form.email} onChange={update('email')} autoComplete="email" className={inputClass} placeholder="you@example.com" /></label>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">I am a<select value={form.role} onChange={update('role')} className={inputClass}><option value="TENANT">Tenant</option><option value="LANDLORD">Landlord</option></select></label>
              </>}
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Username<input required value={form.username} onChange={update('username')} autoComplete="username" minLength={3} maxLength={30} className={inputClass} placeholder="Your username" /></label>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Password<span className="relative mt-2 block"><input required type={showPassword ? 'text' : 'password'} value={form.password} onChange={update('password')} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} className={`${inputClass} mt-0 pr-16`} placeholder={register ? 'At least 8 characters' : 'Enter your password'} /><button type="button" onClick={() => setShowPassword(value => !value)} className="absolute inset-y-0 right-4 text-xs font-bold text-emerald-800 hover:text-emerald-600 dark:text-emerald-300" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
              {register && <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Confirm password<input required type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} className={inputClass} placeholder="Enter your password again" /></label>}
              {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">{error}</p>}
              <button disabled={saving} className="mt-2 inline-flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-800 px-5 py-4 text-sm font-extrabold text-white shadow-[0_5px_0_#064e3b] transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:opacity-60">{saving ? 'Please wait…' : register ? 'Create account' : 'Sign in'} {!saving && <ArrowRight size={17} />}</button>
            </form>
            <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">{register ? 'Already have an account?' : 'New to FairHousing Ledger?'} <Link className="font-bold text-emerald-800 hover:text-emerald-600 dark:text-emerald-300" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
          </div>
        </section>
      </div>
    </main>
  )
}
