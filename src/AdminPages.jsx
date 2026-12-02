import { lazy, Suspense, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Activity, Building2, CircleDollarSign, ReceiptText, Search, TrendingDown, TrendingUp, User, Users } from 'lucide-react'
import { errorMessage, formatDate, money } from './api.js'

const Comparison = lazy(() => import('./Comparison.jsx'))

function FinanceChart({ summary }) {
  return <Suspense fallback={<div className="panel p-5" role="status">Loading chart…</div>}>
    <Comparison summary={summary} />
  </Suspense>
}

function useQuery(path) {
  const request = useOutletContext()
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    request(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setState({ path, revision, data })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ path, revision, error: errorMessage(error) })
    })
    return () => controller.abort()
  }, [path, request, revision])
  const current = state.path === path && state.revision === revision
  return { ...(current ? state : { loading: true }), refresh: () => setRevision(value => value + 1) }
}

function Heading({ title, description, children }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight text-text">{title}</h1>
      <p className="mt-1.5 text-muted">{description}</p>
    </div>
    {children}
  </header>
}

function LoadState({ state, children }) {
  if (state.loading) return <div className="panel space-y-3 p-6" role="status"><span className="sr-only">Loading</span><div className="h-3 w-40 rounded-full bg-elevated motion-safe:animate-pulse" /><div className="h-9 max-w-md rounded-lg bg-elevated motion-safe:animate-pulse" /></div>
  if (state.error) return <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
    <p className="notice" role="alert">{state.error}</p>
    <button className="button" onClick={state.refresh}>Try again</button>
  </div>
  return children(state.data)
}

function Metric({ label, value, icon: Icon, tone = 'text-text', highlight = false }) {
  return <div className={"panel p-5 " + (highlight ? "metric-highlight" : "")}>
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm font-semibold text-muted">{label}</p>
      {Icon && <span className="grid size-10 place-items-center rounded-full bg-tint text-accent"><Icon size={19} aria-hidden="true" /></span>}
    </div>
    <p className={'mt-3 break-words text-2xl font-bold tabular-nums tracking-tight ' + tone}>{value}</p>
  </div>
}

function TableIdentity({ icon: Icon, title }) {
  return <div className="flex items-center gap-3">
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tint text-accent">
      <Icon size={17} aria-hidden="true" />
    </span>
    <strong>{title}</strong>
  </div>
}

function FinanceMetrics({ summary }) {
  return <div className="grid gap-4 sm:grid-cols-3">
    <Metric label="Income" value={money(summary.income)} icon={TrendingUp} tone="text-income" />
    <Metric label="Expenses" value={money(summary.expense)} icon={TrendingDown} tone="text-expense" />
    <Metric label="Profit" value={money(summary.profit)} icon={CircleDollarSign} highlight />
  </div>
}

export function DashboardPage() {
  const state = useQuery('/admin/stats?period=month')
  return <>
    <Heading title="Dashboard" description="Platform activity and this month’s financial totals." />
    <LoadState state={state}>{data => <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Registered users" value={data.users} icon={Users} />
        <Metric label="Active users" value={data.activeUsers} icon={Activity} />
        <Metric label="Businesses" value={data.businesses} icon={Building2} />
        <Metric label="Ledger entries" value={data.transactions} icon={CircleDollarSign} />
      </div>
      <FinanceMetrics summary={data.summary} />
      <FinanceChart summary={data.summary} />
    </div>}</LoadState>
  </>
}

export function ReportPage() {
  const [period, setPeriod] = useState('month')
  const state = useQuery('/admin/stats?period=' + period)
  return <>
    <Heading title="Reports" description="Income, expenses, and profit across all businesses.">
      <div aria-label="Report period" role="group" className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
        {['week', 'month', 'year'].map(value => <button key={value} type="button"
          aria-pressed={value === period} onClick={() => setPeriod(value)}
          className="min-h-11 rounded-lg px-4 text-sm font-semibold capitalize text-muted hover:bg-elevated aria-pressed:bg-tint aria-pressed:text-accent">
          {value}
        </button>)}
      </div>
    </Heading>
    <LoadState state={state}>{({ summary }) => <div className="space-y-5">
      <FinanceMetrics summary={summary} />
      <FinanceChart summary={summary} />
    </div>}</LoadState>
  </>
}

function asQuery(filters, page) {
  const query = new URLSearchParams({ page: String(page), limit: '20' })
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim()) query.set(key, value.trim())
  }
  return '?' + query.toString()
}

function FilterForm({ onFilter, label, children }) {
  return <form className="panel mb-4 flex flex-wrap items-end gap-3 p-4" onSubmit={event => {
    event.preventDefault()
    onFilter(Object.fromEntries(new FormData(event.currentTarget)))
  }} onReset={() => onFilter({})}>
    <label className="field-label min-w-48 flex-1">{label}
      <input className="control" type="search" name="q" maxLength={100} />
    </label>
    {children}
    <button className="button primary"><Search size={16} aria-hidden="true" /> Search</button>
    <button className="button" type="reset">Clear</button>
  </form>
}

function Records({ data, columns, onPage, empty }) {
  return <section className="panel overflow-hidden">
    {!data.items.length ? <p className="p-6 text-muted">{empty}</p> :
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-left">
          <thead><tr>{columns.map(column => <th key={column.label} scope="col" className="table-head">{column.label}</th>)}</tr></thead>
          <tbody>
            {data.items.map(item => <tr key={item._id} className="table-row">
              {columns.map(column => <td key={column.label} className="table-cell">{column.render(item)}</td>)}
            </tr>)}
          </tbody>
        </table>
      </div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
      <span className="text-sm text-muted">{data.total ? 'Page ' + data.page + ' · ' + data.total + ' results' : '0 results'}</span>
      <div className="flex gap-2">
        <button className="button" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>Previous</button>
        <button className="button" disabled={data.page * data.limit >= data.total} onClick={() => onPage(data.page + 1)}>Next</button>
      </div>
    </div>
  </section>
}

function useRecords(path) {
  const [selection, setSelection] = useState({ page: 1, filters: {} })
  const state = useQuery(path + asQuery(selection.filters, selection.page))
  return {
    state,
    onFilter: filters => setSelection({ page: 1, filters }),
    onPage: page => setSelection(current => ({ ...current, page })),
  }
}

function Status({ active }) {
  return <span className={'inline-flex rounded-full px-2.5 py-1 text-sm font-semibold ' +
    (active ? 'bg-income-tint text-income' : 'bg-expense-tint text-expense')}>
    {active ? 'Active' : 'Blocked'}
  </span>
}

export function UserPage() {
  const { state, onFilter, onPage } = useRecords('/admin/users')
  const request = useOutletContext()
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [issued, setIssued] = useState(null)

  async function apply() {
    setBusy(true)
    setFailure('')
    try {
      const path = '/admin/users/' + editing._id
      if (editing.resetPassword) {
        const reset = await request(path + '/password-reset', { method: 'POST' })
        setIssued({ ...reset, name: editing.name })
      } else {
        await request(path + '/block', { method: 'PATCH', data: { blocked: editing.isActive } })
        state.refresh()
      }
      setEditing(null)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <>
    <Heading title="Users" description="Find accounts and manage access to Business Manager." />
    <FilterForm label="Name or phone number" onFilter={onFilter} />
    {issued && <div className="panel mb-4 space-y-3 p-4" role="status">
      <p>Reset code for <strong>{issued.name}</strong>. Share it privately with the verified user before {new Date(issued.expiresAt).toLocaleTimeString()}.</p>
      <input className="control font-mono" aria-label="Reset code" readOnly value={issued.code} onFocus={event => event.target.select()} />
      <button className="button" onClick={() => setIssued(null)}>Dismiss</button>
    </div>}
    {editing && <div className="panel mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <p>{editing.resetPassword ? 'Issue a password reset code for' : editing.isActive ? 'Block' : 'Unblock'} <strong>{editing.name}</strong>?</p>
      {editing.resetPassword && <p className="text-muted">Confirm only after verifying the user’s identity. A new code replaces the previous one.</p>}
      {failure && <p className="notice" role="alert">{failure}</p>}
      <div className="flex gap-2">
        <button className="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
        <button className="button primary" disabled={busy} onClick={apply}>{busy ? 'Saving…' : 'Confirm'}</button>
      </div>
    </div>}
    <LoadState state={state}>{data => <Records data={data} onPage={onPage} empty="No users match this search." columns={[
      { label: 'Name', render: user => <TableIdentity icon={User} title={user.name} /> },
      { label: 'Phone', render: user => user.phone },
      { label: 'Role', render: user => user.role === 'admin' ? 'Administrator' : 'User' },
      { label: 'Status', render: user => <Status active={user.isActive} /> },
      { label: 'Actions', render: user => user.role === 'user' ? <div className="flex flex-wrap gap-2">
        <button className="button" disabled={busy}
          onClick={() => { setFailure(''); setEditing(user) }}>{user.isActive ? 'Block' : 'Unblock'}</button>
        {user.isActive && <button className="button" disabled={busy}
          onClick={() => { setFailure(''); setIssued(null); setEditing({ ...user, resetPassword: true }) }}>Reset password</button>}
      </div> : '—' },
    ]} />}</LoadState>
  </>
}

export function BusinessPage() {
  const { state, onFilter, onPage } = useRecords('/admin/businesses')
  return <>
    <Heading title="Businesses" description="Browse businesses and their account owners." />
    <FilterForm label="Business name" onFilter={onFilter} />
    <LoadState state={state}>{data => <Records data={data} onPage={onPage} empty="No businesses match this search." columns={[
      { label: 'Business', render: business => <TableIdentity icon={Building2} title={business.name} /> },
      { label: 'Owner', render: business => business.ownerId?.name ?? 'Unavailable' },
      { label: 'Owner phone', render: business => business.ownerId?.phone ?? '—' },
      { label: 'Created', render: business => formatDate(business.createdAt) },
    ]} />}</LoadState>
  </>
}

export function TransactionPage() {
  const { state, onFilter, onPage } = useRecords('/admin/transactions')
  const kind = { income: 'Income', expense: 'Expense', transfer: 'Transfer' }
  return <>
    <Heading title="Transactions" description="Search the platform ledger across businesses." />
    <FilterForm label="Business name or entry note" onFilter={onFilter}>
      <label className="field-label">Type<select className="control" name="type">
        <option value="">All types</option>
        {Object.entries(kind).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="field-label">From<input className="control" type="date" name="from" /></label>
      <label className="field-label">To<input className="control" type="date" name="to" /></label>
    </FilterForm>
    <LoadState state={state}>{data => <Records data={data} onPage={onPage} empty="No transactions match these filters." columns={[
      { label: 'Date', render: entry => formatDate(entry.date) },
      { label: 'Business', render: entry => <TableIdentity icon={ReceiptText} title={entry.businessName} /> },
      { label: 'Type', render: entry => <span className={entry.type === 'income' ? 'text-income' : entry.type === 'expense' ? 'text-expense' : 'text-accent'}>
        {kind[entry.type]}
      </span> },
      { label: 'Note', render: entry => <span className="block max-w-72 truncate" title={entry.note}>{entry.note || '—'}</span> },
      { label: 'Amount', render: entry => <strong className={'tabular-nums ' + (entry.type === 'income' ? 'text-income' : entry.type === 'expense' ? 'text-expense' : 'text-text')}>
        {entry.type === 'income' ? '+' : entry.type === 'expense' ? '−' : ''}{money(entry.amount)}
      </strong> },
    ]} />}</LoadState>
  </>
}
