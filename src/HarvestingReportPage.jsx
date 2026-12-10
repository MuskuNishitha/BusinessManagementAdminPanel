import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heading, LoadState, Metric, Records } from './AdminPages.jsx'
import { useQuery } from './adminData.js'
import { formatDate, money } from './api.js'

const signedMoney = value => value < 0 ? '-' + money(-value) : money(value)

const summaryLabels = {
  customers: 'Customers', minutes: 'Working time', revenue: 'Harvesting revenue',
  received: 'Payments collected', outstanding: 'Outstanding on listed works',
  commission: 'Agent commission earned', wages: 'Operator wages', expenses: 'Machine expenses', paidCosts: 'Costs paid',
  profit: 'Profit before other costs', cashFlow: 'Net cash flow',
}

export function HarvestingReportPage() {
  const businesses = useQuery('/admin/businesses?limit=25')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({})
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [expensePage, setExpensePage] = useState(1)
  const lookup = useQuery(search ? '/admin/businesses?limit=25&q=' + encodeURIComponent(search) : null)
  const selections = search ? lookup : businesses
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
  const report = filters.businessId ? '/admin/harvesting?' + query + '&page=' + page : null
  const reportState = useQuery(report)
  const expenses = new URLSearchParams(Object.entries({
    businessId: filters.businessId, machineId: filters.machineId, from: reportState.data?.from, to: reportState.data?.to,
  }).filter(([, value]) => value))
  const update = (key, value) => setForm(old => ({ ...old, [key]: value, ...(key === 'businessId' && { machineId: '' }) }))
  return <>
    <Heading title="Harvesting reports" />
    <form className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={event => {
      event.preventDefault()
      setFilters(form)
      setPage(1)
      setExpensePage(1)
    }}>
      <label className="field-label">Find a business<input className="control" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <label className="field-label">Business<select required className="control" value={form.businessId ?? ''} onChange={event => update('businessId', event.target.value)}>
        <option value="">Select a business</option>
        {form.businessId && !selections.data?.items.some(item => item._id === form.businessId) && <option value={form.businessId}>Selected business</option>}
        {selections.data?.items.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
      </select></label>
      <label className="field-label">Period<select className="control" value={form.period ?? 'day'} onChange={event => setForm(old => ({ ...old, period: event.target.value, from: '', to: '' }))}>
        <option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option><option value="custom">Custom</option>
      </select></label>
      {(form.period === 'custom' ? ['from', 'to'] : ['date']).map(key => <label className="field-label capitalize" key={key}>{key}
        <input className="control" type="date" value={form[key] ?? ''} onChange={event => update(key, event.target.value)} />
      </label>)}
      <ReportFilters state={reportState} form={form} filters={filters} update={update} />
      <button className="button" type="submit">Apply filters</button>
    </form>
    {report && <>
      <ReportResults state={reportState} onPage={setPage} />
      {reportState.data && <ExpenseResults path={'/admin/harvesting/expenses?' + expenses + '&page=' + expensePage} onPage={setExpensePage} />}
    </>}
  </>
}

function ReportFilters({ state, form, filters, update }) {
  return <>
    <label className="field-label">Machine<select className="control" value={form.machineId ?? ''} onChange={event => update('machineId', event.target.value)}>
      <option value="">All machines</option>
      {form.businessId === filters.businessId && state.data?.machines.map(machine => <option key={machine._id} value={machine._id}>{machine.name}</option>)}
    </select></label>
    {['customer', 'village', 'agent', 'operator'].map(key => <label className="field-label capitalize" key={key}>{key}
      <input className="control" value={form[key] ?? ''} onChange={event => update(key, event.target.value)} />
    </label>)}
    <label className="field-label">Work status<select className="control" value={form.status ?? ''} onChange={event => update('status', event.target.value)}>
      <option value="">All</option>
      {Object.entries({ notStarted: 'Not started', ongoing: 'In progress', paused: 'Paused', completed: 'Completed', cancelled: 'Cancelled' }).map(([key, label]) =>
        <option key={key} value={key}>{label}</option>)}
    </select></label>
    <label className="field-label">Payment status<select className="control" value={form.paymentStatus ?? ''} onChange={event => update('paymentStatus', event.target.value)}>
      <option value="">All</option>
      {Object.entries({ unpaid: 'Unpaid', partial: 'Partially paid', paid: 'Fully paid' }).map(([key, label]) =>
        <option key={key} value={key}>{label}</option>)}
    </select></label>
  </>
}

function ReportResults({ state, onPage }) {
  return <LoadState state={state}>{data => <>
    <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(summaryLabels).map(([key, label]) =>
        <Metric key={key} label={label} value={key === 'customers' ? data.summary[key] : key === 'minutes' ?
          Math.floor(data.summary.minutes / 60) + 'h ' + data.summary.minutes % 60 + 'm' : signedMoney(data.summary[key])} />)}
    </div>
    <Records data={data} onPage={onPage} empty="No matching customer works." columns={[
      { label: 'Customer', render: item => <Link className="font-semibold text-accent" to={'/works/' + item._id}>{item.customer}</Link> },
      { label: 'Machine', render: item => item.name },
      { label: 'Operator', render: item => item.operator },
      { label: 'Work date', render: item => formatDate(item.startDate) },
      { label: 'Work status', render: item => item.status },
      { label: 'Collected in period', render: item => money(item.reportReceived ?? item.summary.received) },
      { label: 'Current pending', render: item => money(item.reportOutstanding ?? item.summary.customerPending) },
    ]} />
    <h2 className="my-4 font-semibold">Machines</h2>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {data.machines.map(machine => <li key={machine._id} className="panel p-4">
        <strong>{machine.name}</strong>
        <p>{[machine.registration, machine.type, machine.operator].filter(Boolean).join(' · ')}</p>
        <p>{money(machine.rate)} / hour · {machine.active ? 'Active' : 'Inactive'}</p>
      </li>)}
    </ul>
  </>}</LoadState>
}

function ExpenseResults({ path, onPage }) {
  const state = useQuery(path)
  return <section className="my-5 space-y-3">
    <h2 className="font-semibold">Machine expense history</h2>
    <LoadState state={state}>{data => <Records data={data} onPage={onPage} empty="No machine expenses." columns={[
      { label: 'Date', render: item => formatDate(item.date) },
      { label: 'Category', render: item => item.categoryName ?? 'Expense' },
      { label: 'Note', render: item => item.note },
      { label: 'Paid', render: item => money(item.amount) },
    ]} />}</LoadState>
  </section>
}
