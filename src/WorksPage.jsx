import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FilterForm, Heading, LoadState, Metric, Records } from './AdminPages.jsx'
import { useQuery, useRecords } from './adminData.js'
import { formatDate, money } from './api.js'

const signedMoney = value => value < 0 ? `−${money(-value)}` : money(value)
const paymentLabels = { customer: 'Customer payment', commission: 'Agent commission', wage: 'Operator wages', expense: 'Expense payment' }
const summaryFields = [
  ['amount', 'Work amount'], ['commission', 'Agent commission'], ['expenses', 'Other expenses'],
  ['costs', 'Total work costs'], ['earned', 'Net work earnings'], ['received', 'Customer payments received'],
  ['customerPending', 'Customer pending'], ['paid', 'Costs paid'], ['expensesPending', 'Costs pending'],
  ['cashFlow', 'Actual net cash flow'],
]

function BusinessFilter() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const state = useQuery(`/admin/businesses?limit=20&page=${page}&q=${encodeURIComponent(search)}`)
  const businesses = state.data?.items ?? []
  const options = selected && !businesses.some(item => item._id === selected._id) ? [selected, ...businesses] : businesses

  return <div className="space-y-2">
    <label className="field-label">Find a business
      <input className="control" value={search} maxLength={100} onChange={event => { setSearch(event.target.value); setPage(1) }} />
    </label>
    <label className="field-label">Business
      <select className="control" name="businessId" value={selected?._id ?? ''} onChange={event => setSelected(options.find(item => item._id === event.target.value) ?? null)}>
        <option value="">All businesses</option>
        {options.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
      </select>
    </label>
    {state.loading && <p className="text-sm text-muted" role="status">Loading businesses…</p>}
    {state.error && <button type="button" className="button" onClick={state.refresh}>Retry business list</button>}
    <div className="flex gap-2">
      {page > 1 && <button type="button" className="button" disabled={state.loading} onClick={() => setPage(value => value - 1)}>Previous businesses</button>}
      {page * 20 < (state.data?.total ?? 0) && <button type="button" className="button" onClick={() => setPage(value => value + 1)}>More businesses</button>}
    </div>
  </div>
}

export function WorksPage() {
  const { state, onFilter, onPage } = useRecords('/admin/works')
  const [filterVersion, setFilterVersion] = useState(0)
  return <>
    <Heading title="Works" description="Review work records and outstanding balances across businesses." />
    <Link className="button mb-4" to="/harvesting">Harvesting reports</Link>
    <FilterForm label="Work, customer, or agent" onFilter={filters => {
      if (!Object.keys(filters).length) setFilterVersion(value => value + 1)
      onFilter(filters)
    }}>
      <BusinessFilter key={filterVersion} />
      <label className="field-label">Work type<select className="control" name="kind"><option value="">All work</option><option value="regular">Regular</option><option value="harvesting">Harvesting</option></select></label>
      <label className="field-label">Status
        <select className="control" name="status">
          <option value="">All statuses</option>
          <option value="notStarted">Not started</option>
          <option value="paused">Paused</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </label>
    </FilterForm>
    <LoadState state={state}>{data => <Records data={data} onPage={onPage} empty="No works match these filters." columns={[
      { label: 'Work', render: work => <Link className="font-semibold text-accent hover:underline" to={`/works/${work._id}`}>{work.name}</Link> },
      { label: 'Business', render: work => work.businessName ?? 'Unavailable' },
      { label: 'Customer', render: work => work.customer },
      { label: 'Status', render: work => <span className="capitalize">{work.status}</span> },
      { label: 'Work amount', render: work => money(work.summary.amount) },
      { label: 'Customer pending', render: work => money(work.summary.customerPending) },
      { label: 'Net earnings', render: work => signedMoney(work.summary.earned) },
    ]} />}</LoadState>
  </>
}

function History({ title, data, onPage, columns, empty }) {
  return <section className="space-y-3">
    <h2 className="text-lg font-bold">{title}</h2>
    <Records data={data} onPage={onPage} columns={columns} empty={empty} />
  </section>
}

export function WorkDetailsPage() {
  const { workId } = useParams()
  const [entryPage, setEntryPage] = useState(1)
  const [paymentPage, setPaymentPage] = useState(1)
  const state = useQuery(`/admin/works/${encodeURIComponent(workId)}?entryPage=${entryPage}&paymentPage=${paymentPage}`)
  return <>
    <Link className="button mb-5" to="/works">Back to works</Link>
    <LoadState state={state}>{work => <>
      <Heading title={work.name} description={`${work.businessName ?? 'Unknown business'} · ${work.customer}`} />
      <div className="space-y-5">
        <dl className="panel grid gap-4 p-5 sm:grid-cols-3">
          <div><dt className="text-muted">Status</dt><dd className="capitalize">{work.status}</dd></div>
          <div><dt className="text-muted">Start date</dt><dd>{formatDate(work.startDate)}</dd></div>
          <div><dt className="text-muted">Calculation type</dt><dd className="capitalize">{work.calculationType}</dd></div>
          {work.machine && <div><dt className="text-muted">Machine</dt><dd>{[work.machine.name, work.machine.registration, work.machine.type].filter(Boolean).join(" / ")}</dd></div>}
          {!!work.operator && <div><dt className="text-muted">Operator</dt><dd>{work.operator}</dd></div>}
          {!!work.mobile && <div><dt className="text-muted">Customer mobile</dt><dd>{work.mobile}</dd></div>}
          {!!work.location && <div><dt className="text-muted">Location</dt><dd>{work.location}</dd></div>}
          {!!work.agent && <div><dt className="text-muted">Agent</dt><dd>{work.agent}</dd></div>}
          {!!work.notes && <div><dt className="text-muted">Notes</dt><dd>{work.notes}</dd></div>}
        </dl>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {work.calculationType !== 'fixed' && <Metric label="Working units" value={work.summary.units} />}
          {summaryFields.map(([key, label]) => <Metric key={key} label={label} value={signedMoney(work.summary[key])} highlight={key === 'earned'} />)}
        </div>
        {work.invoice && <Link className="button" to={`/works/${work._id}/bill`}>View and print bill</Link>}
        <History title="Daily entries" data={{ items: work.entries, page: entryPage, total: work.entryTotal, limit: work.historyLimit }} onPage={setEntryPage} empty="No daily entries yet." columns={[
          { label: 'Date', render: entry => formatDate(entry.date) },
          { label: 'Units', render: entry => work.calculationType === 'fixed' ? '—' : entry.minutes != null ? Math.floor(entry.minutes / 60) + "h " + entry.minutes % 60 + "m" : entry.units / 10000 },
          ...(work.kind === 'harvesting' ? [{ label: 'Timing', render: entry => entry.startedAt ? [entry.startedAt, entry.endedAt].map(value => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })).join(' / ') : 'Direct duration' }, { label: 'Operator / agent', render: entry => [entry.operator, entry.agent].filter(Boolean).join(' / ') }] : []),
          { label: 'Rate', render: entry => money(entry.rate) },
          { label: 'Work amount', render: entry => money(entry.amount) },
          { label: 'Commission', render: entry => money(entry.commission) },
          { label: 'Expenses', render: entry => entry.expenses.map(expense => `${expense.categoryName} ${money(expense.amount)}`).join(', ') || '—' },
          { label: 'Notes', render: entry => entry.notes || '—' },
        ]} />
        <History title="Payment history" data={{ items: work.payments, page: paymentPage, total: work.paymentTotal, limit: work.historyLimit }} onPage={setPaymentPage} empty="No payments recorded yet." columns={[
          { label: 'Date', render: payment => formatDate(payment.date) },
          { label: 'Type', render: payment => paymentLabels[payment.kind] },
          ...(work.kind === 'harvesting' ? [{ label: 'Drawer', render: payment => payment.drawerName ?? payment.method ?? 'Unknown' }] : []),
          { label: 'Amount', render: payment => money(payment.amount) },
          { label: 'Status', render: payment => payment.reversedAt ? 'Reversed' : 'Recorded' },
          { label: 'Notes', render: payment => payment.reversalReason || payment.note || '—' },
        ]} />
      </div>
    </>}</LoadState>
  </>
}
