import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom'
import { BarChart3, BriefcaseBusiness, Building2, Eye, EyeOff, LayoutDashboard, LockKeyhole, LogOut, PanelLeftClose, PanelLeftOpen, Phone, ReceiptText, Users, Wallet } from 'lucide-react'
import { BusinessPage, DashboardPage, ReportPage, TransactionPage, UserPage } from './AdminPages.jsx'
import { api, errorMessage, tokenKey } from './api.js'
import { HarvestingBillPage } from './HarvestingBillPage.jsx'
import { HarvestingReportPage } from './HarvestingReportPage.jsx'
import { WorkDetailsPage, WorksPage } from './WorksPage.jsx'

const links = [
  ['/', 'Dashboard', LayoutDashboard],
  ['/users', 'Users', Users],
  ['/businesses', 'Businesses', Building2],
  ['/transactions', 'Transactions', ReceiptText],
  ['/reports', 'Reports', BarChart3],
  ['/works', 'Works', BriefcaseBusiness],
]

function Brand({ compact = false }) {
  return <div className="flex items-center gap-3">
    <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-indigo-600 text-white"><Wallet size={20} aria-hidden="true" /></span>
    <span className={"font-bold tracking-tight text-text " + (compact ? "lg:hidden" : "")}>Business Manager</span>
  </div>
}

function Login({ onSignIn, error: sessionError, appearance }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState(sessionError)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', { phone: fields.get('phone'), password: fields.get('password') })
      if (data.data.user.role !== 'admin') {
        setError('This account does not have administrator access.')
        return
      }
      onSignIn(data.data)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return <main className="welcome grid min-h-screen place-items-center p-6">
    <section className="w-full max-w-md space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><Brand /><Appearance {...appearance} /></div>
      <div className="panel p-7 sm:p-9">
        <div className="mb-5 grid size-11 place-items-center rounded-xl bg-tint text-accent"><LockKeyhole size={20} aria-hidden="true" /></div>
        <h1 className="text-3xl font-extrabold tracking-tight text-text">Admin sign in</h1>
        <p className="mt-2 text-muted">Use your administrator account to open the control panel.</p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="field-label">Phone number<span className="relative"><Phone size={17} aria-hidden="true" className="absolute top-3.5 left-3 text-muted" /><input className="control pl-10" name="phone" type="tel" autoComplete="username" required /></span></label>
          <label className="field-label">Password<span className="relative"><LockKeyhole size={17} aria-hidden="true" className="absolute top-3.5 left-3 text-muted" /><input className="control px-10" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required /><button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          {error && <p className="notice" role="alert">{error}</p>}
          <button className="button primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </section>
  </main>
}

function Layout({ user, onSignOut, request, appearance }) {
  const [collapsed, setCollapsed] = useState(false)
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose
  return <div className={"min-h-screen lg:grid " + (collapsed ? "lg:grid-cols-[80px_minmax(0,1fr)]" : "lg:grid-cols-[244px_minmax(0,1fr)]")}>
    <aside className="flex flex-col gap-7 border-b border-line bg-surface px-5 py-6 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
      <Brand compact={collapsed} />
      <nav id="admin-navigation" aria-label="Administration" className="flex flex-wrap gap-1 lg:flex-col">
        {links.map(([path, label, Icon]) => <NavLink key={path} to={path} end={path === '/'}
          aria-label={label} title={label} className={({ isActive }) => 'nav-link' + (isActive ? ' current' : '') + (collapsed ? ' justify-center' : '')}>
          <Icon size={18} aria-hidden="true" /><span className={collapsed ? "lg:hidden" : undefined}>{label}</span>
        </NavLink>)}
      </nav>
    </aside>
    <div className="min-w-0">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-2 md:px-9">
        <div className="flex items-center gap-3"><button className="button hidden lg:inline-flex" type="button" aria-controls="admin-navigation" aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(value => !value)}><Toggle size={18} /></button><span className="text-sm font-semibold text-muted">Administration</span></div>
        <div className="flex min-w-0 items-center gap-3">
          <Appearance {...appearance} />
          <span className="hidden sm:grid size-9 shrink-0 place-items-center rounded-full bg-tint text-sm font-bold text-accent" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-text">{user.name}</div>
            <div className="hidden truncate text-sm text-muted sm:block">Platform administrator</div>
          </div>
          <button className="button shrink-0" onClick={onSignOut}><LogOut size={16} aria-hidden="true" />Sign out</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1440px] min-w-0 px-5 py-8 md:px-9">
        <Outlet context={request} />
      </main>
    </div>
  </div>
}

function AdminApp() {
  const appearance = useAppearance()
  const [session, setSession] = useState(() => ({ token: sessionStorage.getItem(tokenKey), user: null }))
  const [restore, setRestore] = useState(0)
  const token = session.token
  const user = session.user

  const signOut = useCallback((message = '') => {
    sessionStorage.removeItem(tokenKey)
    setSession({ token: null, user: null, message: typeof message === 'string' ? message : '' })
  }, [])

  useEffect(() => {
    if (!token || user) return
    const controller = new AbortController()
    api.get('/auth/me', { signal: controller.signal, headers: { Authorization: 'Bearer ' + token } }).then(({ data }) => {
      if (controller.signal.aborted) return
      if (data.data.role === 'admin') setSession({ token, user: data.data })
      else signOut('This account does not have administrator access.')
    }).catch(error => {
      if (controller.signal.aborted) return
      if (error.response?.status === 401) signOut('Your session expired. Sign in again.')
      else setSession({ token, user: null, unavailable: errorMessage(error), attempt: restore })
    })
    return () => controller.abort()
  }, [token, user, restore, signOut])

  function signIn(result) {
    sessionStorage.setItem(tokenKey, result.token)
    setSession(result)
  }

  const request = useCallback(async (path, config = {}) => {
    try {
      const { data } = await api.request({
        url: path, ...config, headers: { ...config.headers, Authorization: 'Bearer ' + token },
      })
      return data.data
    } catch (error) {
      if ([401, 403].includes(error.response?.status)) signOut('Your administrator session can no longer be used.')
      throw error
    }
  }, [token, signOut])

  if (token && !user) {
    return <main className="grid min-h-screen place-items-center p-6">
      {session.unavailable && session.attempt === restore ? <section className="panel max-w-lg space-y-4 p-6">
        <h1 className="text-xl font-bold">Could not restore your session</h1>
        <p className="notice" role="alert">{session.unavailable}</p>
        <div className="flex gap-2">
          <button className="button primary" onClick={() => setRestore(value => value + 1)}>Try again</button>
          <button className="button" onClick={signOut}>Sign out</button>
        </div>
      </section> : <p role="status">Checking administrator session…</p>}
    </main>
  }

  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login key={session.message} onSignIn={signIn} error={session.message} appearance={appearance} />} />
    {user ? <Route element={<Layout user={user} onSignOut={signOut} request={request} appearance={appearance} />}>
      <Route index element={<DashboardPage />} />
      <Route path="users" element={<UserPage />} />
      <Route path="businesses" element={<BusinessPage />} />
      <Route path="transactions" element={<TransactionPage />} />
      <Route path="reports" element={<ReportPage />} />
      <Route path="works/:workId/bill" element={<HarvestingBillPage />} />
      <Route path="harvesting" element={<HarvestingReportPage />} />
      <Route path="works" element={<WorksPage />} />
      <Route path="works/:workId" element={<WorkDetailsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route> : <Route path="*" element={<Navigate to="/login" replace />} />}
  </Routes>
}

export default function App() {
  return <BrowserRouter><AdminApp /></BrowserRouter>
}

const preferenceKey = 'bm-admin.appearance'
const modes = ['system', 'light', 'dark']

function useAppearance() {
  const [preference, setPreference] = useState(() => {
    try {
      const saved = localStorage.getItem(preferenceKey)
      if (modes.includes(saved)) return saved
    } catch { /* Storage may be disabled. */ }
    return 'system'
  })
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const sync = () => { document.documentElement.dataset.theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [preference])
  function choose(value) {
    setPreference(value)
    try { localStorage.setItem(preferenceKey, value) } catch { /* Keep the current appearance. */ }
  }
  return { preference, choose }
}

function Appearance({ preference, choose }) {
  return <select className="control w-auto" aria-label="Appearance" value={preference} onChange={event => choose(event.target.value)}>
    <option value="system">System default</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </select>
}
