import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Heading, LoadState } from './AdminPages.jsx'
import { useQuery } from './adminData.js'

export function HarvestingBillPage() {
  const { workId } = useParams()
  const [language, setLanguage] = useState('en')
  const [ready, setReady] = useState(false)
  const frame = useRef(null)
  const state = useQuery('/admin/works/' + encodeURIComponent(workId) + '/invoice?language=' + language)
  return <>
    <Link className="button mb-4" to={'/works/' + workId}>Back to work</Link>
    <Heading title="Harvesting bill" />
    <label className="field-label">Language<select className="control" value={language} onChange={event => {
      setReady(false)
      setLanguage(event.target.value)
    }}>
      <option value="en">English</option>
      <option value="te">Telugu</option>
    </select></label>
    <LoadState state={state}>{data => <>
      <button type="button" className="button my-4" disabled={!ready} onClick={() => frame.current?.contentWindow?.print()}>
        Print or save as PDF
      </button>
      <iframe ref={frame} title="Bill preview" onLoad={() => setReady(true)} srcDoc={data.html}
        className="h-[75vh] w-full border border-border bg-white" />
    </>}</LoadState>
  </>
}
