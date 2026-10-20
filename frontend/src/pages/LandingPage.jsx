import { ArrowDown, ArrowRight, BadgeCheck, FileCheck2, GitBranch, KeyRound, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'

const features = [
  { icon: FileCheck2, eyebrow: 'CLEAR RECORDS', title: 'Keep every document in reach.', body: 'Bring leases, applications, and important housing records together in one organized workspace.' },
  { icon: KeyRound, eyebrow: 'SIMPLE WORKFLOWS', title: 'Know what needs your attention.', body: 'Follow lease dates, application progress, resident requests, and payment status from one place.' },
  { icon: GitBranch, eyebrow: 'VERIFIABLE HISTORY', title: 'See how records change over time.', body: 'A traceable activity history makes it easier to review important updates and stay in sync.' },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7faf6] text-slate-900 transition-colors dark:bg-[#071d17] dark:text-slate-100">
      <div className="landing-pattern">
        <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-5 px-5 py-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="FairHousing Ledger home">
            <img src="/fairhousing-ledger-mark.png" alt="" className="h-11 w-11 rounded-xl object-cover shadow-sm" />
            <span className="text-base font-bold tracking-tight sm:text-lg">FairHousing <span className="text-emerald-700 dark:text-emerald-300">Ledger</span></span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex dark:text-slate-300" aria-label="Main navigation">
            <a href="#about" className="transition hover:text-emerald-800 dark:hover:text-emerald-300">About</a>
            <a href="#experience" className="transition hover:text-emerald-800 dark:hover:text-emerald-300">Experience</a>
            <a href="#how-it-works" className="transition hover:text-emerald-800 dark:hover:text-emerald-300">How it works</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/login" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-white/70 sm:inline-flex dark:text-emerald-200 dark:hover:bg-white/10">Sign in</Link>
            <Link to="/register" className="rounded-full bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#064e3b] transition hover:-translate-y-0.5 hover:bg-emerald-700 sm:px-5">Create account</Link>
            <ThemeToggle />
          </div>
        </header>

        <section id="about" className="mx-auto grid min-h-[650px] max-w-[1440px] items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:px-12 lg:pb-20 lg:pt-16">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-3 text-xs font-extrabold tracking-[.19em] text-emerald-800 dark:text-emerald-300"><span className="grid h-9 w-9 rotate-45 place-items-center rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100"><BadgeCheck size={18} className="-rotate-45" /></span> HOUSING, MADE MORE TRANSPARENT</div>
            <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-[-.055em] text-emerald-950 sm:text-6xl lg:text-7xl dark:text-white">A clearer way to move <span className="text-emerald-700 dark:text-emerald-300">forward.</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg dark:text-slate-300">A shared place for housing records, tasks, and updates—designed to make each step easier to understand for residents and housing teams.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-3 rounded-2xl bg-emerald-800 px-6 py-4 text-sm font-bold text-white shadow-[0_5px_0_#064e3b] transition hover:-translate-y-0.5 hover:bg-emerald-700">Start your journey <ArrowRight size={18} /></Link>
              <Link to="/login" className="rounded-2xl border-2 border-emerald-900/10 bg-white/75 px-6 py-4 text-sm font-bold text-emerald-950 transition hover:border-emerald-800/30 dark:border-white/15 dark:bg-white/5 dark:text-emerald-100">I already have an account</Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400"><ShieldCheck size={17} className="text-emerald-700 dark:text-emerald-300" /> Role-based workspaces <span className="text-emerald-300">·</span> Traceable records</div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px]" aria-label="FairHousing Ledger brand and platform highlights">
            <div className="absolute inset-4 rounded-full border border-emerald-900/10 dark:border-emerald-100/10" />
            <div className="absolute inset-12 rounded-full border border-emerald-900/10 dark:border-emerald-100/10" />
            <div className="absolute left-[10%] top-[15%] h-4 w-4 rounded-full bg-emerald-300 shadow-[0_0_0_10px_rgba(16,185,129,.10)]" />
            <div className="absolute bottom-[16%] right-[10%] h-3 w-3 rounded-full bg-lime-400 shadow-[0_0_0_9px_rgba(132,204,22,.12)]" />
            <div className="relative mx-auto my-8 w-[88%] overflow-hidden rounded-[2.5rem] border border-emerald-900/10 bg-white p-3 shadow-[0_28px_70px_rgba(6,78,59,.13)] sm:p-5 dark:border-white/10 dark:bg-white">
              <img src="/fairhousing-ledger-logo.png" alt="FairHousing Ledger — Transparent Housing. Verifiable Records. Fairer Decisions." className="block h-auto w-full rounded-[1.8rem]" />
            </div>
          </div>
        </section>
      </div>

      <section id="experience" className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><p className="text-xs font-extrabold tracking-[.2em] text-emerald-700 dark:text-emerald-300">ONE SPACE. EVERY STEP.</p><h2 className="mt-3 max-w-2xl text-4xl font-black tracking-[-.04em] text-emerald-950 sm:text-5xl dark:text-white">Make housing details easier to follow.</h2></div>
          <p className="max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300">Whether you’re managing a home or a portfolio, FairHousing Ledger keeps the next step close at hand.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, eyebrow, title, body }, index) => (
            <article key={eyebrow} className="feature-card group relative flex min-h-[290px] flex-col overflow-hidden rounded-[2rem] border-2 border-emerald-900/15 bg-white p-7 shadow-[0_7px_0_rgba(6,78,59,.10)] transition hover:-translate-y-1 hover:shadow-[0_12px_0_rgba(6,78,59,.12)] dark:border-emerald-100/15 dark:bg-slate-900">
              <span className="absolute -right-9 -top-10 h-36 w-36 rounded-full bg-emerald-50 dark:bg-emerald-950" />
              <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"><Icon size={24} /></span>
              <p className="relative mt-8 text-[11px] font-extrabold tracking-[.18em] text-emerald-700 dark:text-emerald-300">{eyebrow}</p>
              <h3 className="relative mt-2 max-w-sm text-2xl font-extrabold leading-tight tracking-tight text-emerald-950 dark:text-white">{title}</h3>
              <p className="relative mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
              <span className="relative mt-auto flex items-center gap-2 pt-6 text-xs font-bold text-emerald-800 dark:text-emerald-300"><span className="h-1 w-8 rounded-full bg-emerald-500" /> {index === 0 ? 'Stay organized' : index === 1 ? 'Keep moving' : 'Review with confidence'}</span>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-3 mb-12 rounded-[2.5rem] bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 px-6 py-14 text-white shadow-[0_10px_0_rgba(6,78,59,.18)] sm:mx-6 sm:px-10 lg:mx-10 lg:px-16 lg:py-16">
        <div className="mx-auto grid max-w-[1320px] gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <div><p className="text-xs font-extrabold tracking-[.2em] text-emerald-200">HOW IT WORKS</p><h2 className="mt-4 text-4xl font-black leading-tight tracking-[-.04em] sm:text-5xl">From first detail<br />to a clearer picture.</h2><p className="mt-5 max-w-lg text-sm leading-7 text-emerald-50/80">Bring the details together, keep the right people informed, and follow the history as your housing work moves forward.</p><Link to="/register" className="mt-7 inline-flex items-center gap-3 rounded-xl px-1 py-2 text-sm font-extrabold text-lime-200 hover:text-white">Explore FairHousing Ledger <ArrowRight size={17} /></Link></div>
          <div className="space-y-3">
            {[['01', 'Bring records together', 'Keep leases and housing documents organized.'], ['02', 'Choose your workspace', 'Residents and housing teams see the tasks for their role.'], ['03', 'Follow important updates', 'Review status and activity in one place.']].map(([number, title, detail]) => (
              <div key={number} className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/[.08] p-4 sm:p-5"><span className="text-xs font-extrabold text-emerald-200">{number}</span><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-emerald-800"><FileCheck2 size={21} /></span><span><strong className="block text-sm font-extrabold">{title}</strong><small className="mt-1 block text-xs leading-5 text-emerald-50/70">{detail}</small></span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-3 mb-10 rounded-[2.5rem] border-2 border-emerald-900/10 bg-white/80 px-5 py-16 text-center shadow-[0_8px_0_rgba(6,78,59,.08)] sm:mx-6 sm:px-10 lg:mx-10 dark:border-white/10 dark:bg-slate-900/80">
        <span className="mx-auto grid h-14 w-14 rotate-45 place-items-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"><BadgeCheck size={25} className="-rotate-45" /></span>
        <p className="mt-5 text-xs font-extrabold tracking-[.2em] text-emerald-700 dark:text-emerald-300">YOUR NEXT STEP STARTS HERE</p>
        <h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black leading-tight tracking-[-.04em] text-emerald-950 sm:text-5xl dark:text-white">Housing works better when the details are clear.</h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">Create a workspace to keep your records and housing tasks together.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><Link to="/register" className="inline-flex items-center gap-3 rounded-2xl bg-emerald-800 px-6 py-4 text-sm font-bold text-white shadow-[0_5px_0_#064e3b] hover:bg-emerald-700">Create your account <ArrowRight size={18} /></Link><Link to="/login" className="rounded-2xl border-2 border-emerald-900/10 px-6 py-4 text-sm font-bold text-emerald-900 hover:border-emerald-800/30 dark:border-white/15 dark:text-emerald-100">Sign in</Link></div>
      </section>

      <footer className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 pb-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12 dark:text-slate-400">
        <Link to="/" className="inline-flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200"><img src="/fairhousing-ledger-mark.png" alt="" className="h-8 w-8 rounded-lg object-cover" /> FairHousing Ledger <span className="font-normal text-slate-500 dark:text-slate-400">· Transparent housing. Verifiable records. Fairer decisions.</span></Link>
        <a href="#about" className="inline-flex items-center gap-2 hover:text-emerald-800 dark:hover:text-emerald-300">Back to top <ArrowDown size={14} className="rotate-180" /></a>
      </footer>
    </main>
  )
}
