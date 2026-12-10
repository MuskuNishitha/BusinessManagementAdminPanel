import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { errorMessage } from './api.js'

export function useQuery(path) {
  const request = useOutletContext()
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!path) return;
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

function asQuery(filters, page) {
  const query = new URLSearchParams({ page: String(page), limit: '20' })
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim()) query.set(key, value.trim())
  }
  return '?' + query.toString()
}

export function useRecords(path) {
  const [selection, setSelection] = useState({ page: 1, filters: {} })
  const state = useQuery(path + asQuery(selection.filters, selection.page))
  return {
    state,
    onFilter: filters => setSelection({ page: 1, filters }),
    onPage: page => setSelection(current => ({ ...current, page })),
  }
}
