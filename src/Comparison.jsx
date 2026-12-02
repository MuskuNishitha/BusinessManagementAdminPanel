import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { money } from './api.js'

export default function Comparison({ summary }) {
  return <section className="panel p-5">
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-lg font-bold">Income vs. expenses</h2>
      <span className="text-sm text-muted">{summary.from} – {summary.to}</span>
    </div>
    {!summary.income && !summary.expense ? <p className="py-16 text-center text-muted">No income or expenses for this period.</p> :
      <div className="h-72 w-full" role="img" aria-label="Bar chart showing income and expenses by date">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={summary.buckets}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={value => value.slice(5)} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={{ stroke: "var(--line)" }} axisLine={{ stroke: "var(--line)" }} />
            <YAxis tickFormatter={value => '₹' + (value / 100).toLocaleString('en-IN', { notation: 'compact' })} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={{ stroke: "var(--line)" }} axisLine={{ stroke: "var(--line)" }} width={68} />
            <Tooltip cursor={{ fill: "var(--elevated)" }} contentStyle={{ backgroundColor: "var(--surface)", color: "var(--text)", borderColor: "var(--line)", borderRadius: 12 }} labelStyle={{ color: "var(--text)" }} formatter={value => money(Number(value))} />
            <Legend />
            <Bar dataKey="income" name="Income" fill="var(--income)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" name="Expense" fill="var(--expense)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>}
  </section>
}
