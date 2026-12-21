import React, { useState, useEffect, useCallback } from 'react'
import { Sparkles, RefreshCw, Search, CheckCircle2, Mail, Building2, X } from 'lucide-react'
import { ownerApi } from '../lib/api'

const STATUS_STYLES = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  invited: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archived: 'bg-slate-100 text-slate-600 border-slate-200'
}

export function EarlyAccessQueries() {
  const [requests, setRequests] = useState([])
  const [total, setTotal] = useState(0)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await ownerApi('early_access.list', {
        params: {
          status: statusFilter,
          search: search.trim() || undefined,
          limit: 50,
          offset: 0
        }
      })
      setRequests(res.requests || [])
      setTotal(res.total ?? 0)
    } catch (err) {
      setError(err?.message || 'Failed to load early access requests.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  async function handleUpdate(id, patch) {
    setSaving(true)
    setError('')
    try {
      await ownerApi('early_access.update_status', {
        method: 'POST',
        body: { id, ...patch }
      })
      await loadRequests()
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, ...patch, admin_notes: patch.adminNotes ?? prev.admin_notes } : null))
      }
    } catch (err) {
      setError(err?.message || 'Failed to update request.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-black/[0.06] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-bold text-slate-900">
              Early Access Requests ({total})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, company..."
                className="console-input !pl-8 !py-1.5 text-xs w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="console-input !py-1.5 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="invited">Invited</option>
              <option value="archived">Archived</option>
            </select>

            <button
              type="button"
              onClick={loadRequests}
              className="btn-secondary !py-1.5 !px-2.5 !text-xs inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="console-table w-full">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Company</th>
                <th>Plan & Stack</th>
                <th>Status</th>
                <th>Submitted</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-xs text-slate-400">
                    Loading early access requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-xs text-slate-400">
                    No early access requests yet. Submissions from the marketing site will appear here.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div className="text-xs font-semibold text-slate-900">{req.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {req.email}
                      </div>
                    </td>
                    <td>
                      <div className="text-xs text-slate-800 flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        {req.company}
                      </div>
                      <div className="text-[11px] text-slate-500">{req.company_size} employees</div>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono uppercase text-slate-700 font-semibold">
                        {req.requested_plan}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">{req.tools_used}</div>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${STATUS_STYLES[req.status] || STATUS_STYLES.new}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="text-xs text-slate-500 font-mono">
                      {new Date(req.created_at).toLocaleString()}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(req)
                          setNotes(req.admin_notes || '')
                        }}
                        className="btn-secondary !py-1 !px-2.5 !text-xs"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null)
          }}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200/80 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selected.name}</h3>
                <p className="text-xs text-slate-500">{selected.email} · {selected.company} ({selected.company_size})</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold uppercase text-slate-400">Requested Plan</div>
                <div className="font-semibold text-slate-900 uppercase mt-0.5">{selected.requested_plan}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold uppercase text-slate-400">Current Tooling</div>
                <div className="font-semibold text-slate-900 mt-0.5">{selected.tools_used}</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Security Headache / Query</div>
              <div className="text-slate-700 whitespace-pre-wrap">
                {selected.headache || 'No additional details provided.'}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="text-slate-600 font-medium block">Status</label>
              <select
                value={selected.status}
                disabled={saving}
                onChange={(e) => handleUpdate(selected.id, { status: e.target.value })}
                className="console-input w-full text-xs"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="invited">Invited</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-2 text-xs">
              <label className="text-slate-600 font-medium block">Internal Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add follow-up notes..."
                className="console-input w-full text-xs"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-500">
                Marketing opt-in: {selected.marketing_opt_in ? 'Yes' : 'No'}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleUpdate(selected.id, { adminNotes: notes })}
                className="btn-primary !text-xs !py-1.5 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
