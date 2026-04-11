import { useState, useEffect, useCallback } from 'react'
import api from '../services/api'
import './AdminDashboard.css'

const TABS = ['Overview', 'Users', 'Events', 'System Events', 'Audit Logs', 'Sync Logs', 'OAuth Tokens']

const ACTION_COLORS = {
  USER_LOGIN: 'badge-create',
  USER_REGISTER: 'badge-update',
  EVENT_CREATE: 'badge-create',
  EVENT_UPDATE: 'badge-update',
  EVENT_DELETE: 'badge-delete',
  ADMIN_USER_ROLE_CHANGE: 'badge-update',
  ADMIN_USER_DELETE: 'badge-delete',
  ADMIN_EVENT_DELETE: 'badge-delete',
  ADMIN_SYSTEM_EVENT_CREATE: 'badge-create',
  ADMIN_SYSTEM_EVENT_UPDATE: 'badge-update',
  ADMIN_SYSTEM_EVENT_DELETE: 'badge-delete',
}

const StatusBadge = ({ status }) => {
  const map = {
    SUCCESS: 'badge-success', SYNCED: 'badge-success',
    FAILED: 'badge-failed', PENDING: 'badge-pending',
    ADMIN: 'badge-admin', USER: 'badge-user',
    CREATE: 'badge-create', UPDATE: 'badge-update', DELETE: 'badge-delete',
  }
  return <span className={`badge ${map[status] || 'badge-default'}`}>{status}</span>
}

const ActionBadge = ({ action }) => {
  return <span className={`badge ${ACTION_COLORS[action] || 'badge-default'}`}>{action}</span>
}

const formatDt = (v) => {
  if (!v) return '—'
  return new Date(v).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-info">
        <div className="stat-value">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}

function OverviewTab({ stats, activity }) {
  return (
    <div className="overview-tab">
      <div className="stats-grid">
        <StatCard icon="👥" label="Total Users" value={stats.totalUsers} color="blue" />
        <StatCard icon="🛡️" label="Admins" value={stats.adminUsers} color="purple" />
        <StatCard icon="📅" label="User Events" value={stats.totalEvents} color="teal" />
        <StatCard icon="🌐" label="System Events" value={stats.totalSystemEvents} color="green" />
        <StatCard icon="⏳" label="Pending Sync" value={stats.pendingEvents} color="orange" />
        <StatCard icon="✅" label="Synced Events" value={stats.syncedEvents} color="green" />
        <StatCard icon="📋" label="Audit Logs" value={stats.totalAuditLogs} color="gray" />
        <StatCard icon="⚠️" label="Failed Actions" value={stats.failedAuditLogs} color="red" />
      </div>

      <div className="overview-bottom">
        <div className="activity-panel">
          <h3 className="panel-title">⚡ Recent Activity</h3>
          <div className="activity-list">
            {activity.length === 0 ? (
              <div className="empty-msg">No activity yet</div>
            ) : activity.map((a, i) => (
              <div className="activity-item" key={i}>
                <span className="activity-dot" data-type={a.type}></span>
                <div className="activity-content">
                  <span className="activity-desc">{a.description}</span>
                  <span className="activity-actor">by {a.actor}</span>
                </div>
                <span className="activity-time">{formatDt(a.ts)}</span>
                {a.status && <StatusBadge status={a.status} />}
              </div>
            ))}
          </div>
        </div>

        <div className="sync-breakdown">
          <h3 className="panel-title">🔄 Event Sync Status</h3>
          <div className="donut-wrap">
            <div className="donut-legend">
              <div className="legend-item">
                <span className="legend-dot dot-synced"></span>
                <span>Synced</span>
                <strong>{stats.syncedEvents ?? 0}</strong>
              </div>
              <div className="legend-item">
                <span className="legend-dot dot-pending"></span>
                <span>Pending</span>
                <strong>{stats.pendingEvents ?? 0}</strong>
              </div>
              <div className="legend-item">
                <span className="legend-dot dot-failed"></span>
                <span>Failed</span>
                <strong>{stats.failedEvents ?? 0}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function UsersTab({ users, onRoleChange, onDelete }) {
  const [search, setSearch] = useState('')
  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )
  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <input className="search-input" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
        <span className="record-count">{filtered.length} users</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Google</th><th>Joined</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id}>
                <td className="td-id">#{u.id}</td>
                <td><strong>{u.name}</strong></td>
                <td className="td-email">{u.email}</td>
                <td><StatusBadge status={u.role} /></td>
                <td>{u.google_id ? <span className="google-badge">🔗 Google</span> : '—'}</td>
                <td className="td-date">{formatDt(u.created_at)}</td>
                <td>
                  <div className="action-row">
                    <button className="btn-role" onClick={() => onRoleChange(u.id, u.role === 'ADMIN' ? 'USER' : 'ADMIN')}>
                      {u.role === 'ADMIN' ? '⬇ Demote' : '⬆ Promote'}
                    </button>
                    <button className="btn-del" onClick={() => onDelete(u.id)}>🗑</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EventsTab({ events, onDelete }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const filtered = events.filter(e =>
    (statusFilter === 'ALL' || e.status === statusFilter) &&
    (e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.user_name?.toLowerCase().includes(search.toLowerCase()))
  )
  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <input className="search-input" placeholder="Search events or users..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="SYNCED">Synced</option>
          <option value="FAILED">Failed</option>
        </select>
        <span className="record-count">{filtered.length} events</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>Title</th><th>User</th><th>Start</th><th>End</th><th>Location</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filtered.map(e => (
              <tr key={e.id}>
                <td className="td-id">#{e.id}</td>
                <td><strong>{e.title}</strong><br /><small className="td-desc">{e.description}</small></td>
                <td><div className="user-cell"><strong>{e.user_name}</strong><small>{e.user_email}</small></div></td>
                <td className="td-date">{formatDt(e.start_time)}</td>
                <td className="td-date">{formatDt(e.end_time)}</td>
                <td>{e.location || '—'}</td>
                <td><StatusBadge status={e.status} /></td>
                <td><button className="btn-del" onClick={() => onDelete(e.id)}>🗑</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SystemEventsTab({ events, onRefresh }) {
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', start_time: '', end_time: '', location: '' })
  const [search, setSearch] = useState('')

  const filtered = events.filter(e => e.title.toLowerCase().includes(search.toLowerCase()))

  const resetForm = () => {
    setForm({ title: '', description: '', start_time: '', end_time: '', location: '' })
    setEditId(null)
    setShowForm(false)
  }

  const handleSubmit = async () => {
    try {
      if (editId) {
        await api.put(`/admin/system-events/${editId}`, form)
      } else {
        await api.post('/admin/system-events', form)
      }
      resetForm()
      onRefresh()
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving event')
    }
  }

  const handleEdit = (e) => {
    setEditId(e.id)
    setForm({
      title: e.title,
      description: e.description || '',
      start_time: e.start_time?.slice(0, 16) || '',
      end_time: e.end_time?.slice(0, 16) || '',
      location: e.location || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this system event?')) return
    await api.delete(`/admin/system-events/${id}`)
    onRefresh()
  }

  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <input className="search-input" placeholder="Search system events..." value={search} onChange={e => setSearch(e.target.value)} />
        <button className="btn-add" onClick={() => setShowForm(true)}>＋ New System Event</button>
        <span className="record-count">{filtered.length} events</span>
      </div>

      {showForm && (
        <div className="inline-form">
          <h4 className="form-title">{editId ? 'Edit System Event' : 'Create System Event'}</h4>
          <div className="form-grid">
            <input className="form-input" placeholder="Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input className="form-input" placeholder="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
            <input className="form-input" type="datetime-local" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} />
            <input className="form-input" type="datetime-local" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} />
            <textarea className="form-input form-textarea" placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-actions">
            <button className="btn-save" onClick={handleSubmit}>{editId ? 'Update' : 'Create'}</button>
            <button className="btn-cancel" onClick={resetForm}>Cancel</button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>Title</th><th>Start</th><th>End</th><th>Location</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filtered.map(e => (
              <tr key={e.id}>
                <td className="td-id">#{e.id}</td>
                <td><strong>{e.title}</strong><br /><small className="td-desc">{e.description}</small></td>
                <td className="td-date">{formatDt(e.start_time)}</td>
                <td className="td-date">{formatDt(e.end_time)}</td>
                <td>{e.location || '—'}</td>
                <td className="td-date">{formatDt(e.created_at)}</td>
                <td>
                  <div className="action-row">
                    <button className="btn-edit" onClick={() => handleEdit(e)}>✏️</button>
                    <button className="btn-del" onClick={() => handleDelete(e.id)}>🗑</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AuditLogsTab({ logs }) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  // Build unique action list from logs
  const uniqueActions = [...new Set(logs.map(l => l.action))].sort()

  const filtered = logs.filter(l =>
    (statusFilter === 'ALL' || l.status === statusFilter) &&
    (actionFilter === 'ALL' || l.action === actionFilter) &&
    (
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      (l.user_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.message || '').toLowerCase().includes(search.toLowerCase())
    )
  )

  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <input className="search-input" placeholder="Search user, action, message..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-select" value={actionFilter} onChange={e => setActionFilter(e.target.value)}>
          <option value="ALL">All Actions</option>
          {uniqueActions.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>
        <span className="record-count">{filtered.length} entries</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>User</th><th>Action</th><th>Table</th><th>Record</th><th>IP</th><th>Status</th><th>Message</th><th>Time</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-dim)' }}>No audit logs yet. Actions like login, register, create/edit/delete events will appear here.</td></tr>
            ) : filtered.map(l => (
              <tr key={l.id}>
                <td className="td-id">#{l.id}</td>
                <td>{l.user_name || <em style={{ color: 'var(--text-dim)' }}>System</em>}</td>
                <td><ActionBadge action={l.action} /></td>
                <td>{l.table_name || '—'}</td>
                <td>{l.record_id ? `#${l.record_id}` : '—'}</td>
                <td className="td-ip">{l.ip_address || '—'}</td>
                <td><StatusBadge status={l.status} /></td>
                <td className="td-msg">{l.message || '—'}</td>
                <td className="td-date">{formatDt(l.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SyncLogsTab({ logs }) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const filtered = logs.filter(l =>
    (statusFilter === 'ALL' || l.status === statusFilter) &&
    (actionFilter === 'ALL' || l.action === actionFilter) &&
    (
      (l.user_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.event_title || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.message || '').toLowerCase().includes(search.toLowerCase())
    )
  )

  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <input className="search-input" placeholder="Search user, event, message..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-select" value={actionFilter} onChange={e => setActionFilter(e.target.value)}>
          <option value="ALL">All Actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>
        <span className="record-count">{filtered.length} entries</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>User</th><th>Event</th><th>Action</th><th>Status</th><th>Message</th><th>Time</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-dim)' }}>No sync logs yet. Syncing events to Google Calendar will appear here.</td></tr>
            ) : filtered.map(l => (
              <tr key={l.id}>
                <td className="td-id">#{l.id}</td>
                <td>{l.user_name || <em style={{ color: 'var(--text-dim)' }}>Unknown</em>}</td>
                <td>{l.event_title || <em style={{ color: 'var(--text-dim)' }}>#{l.event_id}</em>}</td>
                <td><StatusBadge status={l.action} /></td>
                <td><StatusBadge status={l.status} /></td>
                <td className="td-msg">{l.message || '—'}</td>
                <td className="td-date">{formatDt(l.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OAuthTab({ tokens }) {
  return (
    <div className="tab-content">
      <div className="tab-toolbar">
        <span className="record-count">{tokens.length} connected accounts</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>User</th><th>Email</th><th>Access Token</th><th>Refresh Token</th><th>Expiry</th></tr>
          </thead>
          <tbody>
            {tokens.map(t => (
              <tr key={t.id}>
                <td className="td-id">#{t.id}</td>
                <td><strong>{t.name}</strong></td>
                <td className="td-email">{t.email}</td>
                <td>{t.has_access_token ? <span className="badge badge-success">✓ Present</span> : <span className="badge badge-failed">✗ Missing</span>}</td>
                <td>{t.has_refresh_token ? <span className="badge badge-success">✓ Present</span> : <span className="badge badge-failed">✗ Missing</span>}</td>
                <td className="td-date">
                  {t.expiry_date
                    ? <span className={new Date(t.expiry_date) < new Date() ? 'expired' : 'valid'}>
                        {new Date(t.expiry_date).toLocaleString()}
                      </span>
                    : '—'
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('Overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [stats, setStats] = useState({})
  const [activity, setActivity] = useState([])
  const [users, setUsers] = useState([])
  const [events, setEvents] = useState([])
  const [systemEvents, setSystemEvents] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [syncLogs, setSyncLogs] = useState([])
  const [oauthTokens, setOauthTokens] = useState([])

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [s, act, u, ev, sys, audit, sync, oauth] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/activity'),
        api.get('/admin/users'),
        api.get('/admin/events'),
        api.get('/admin/system-events'),
        api.get('/admin/audit-logs'),
        api.get('/admin/sync-logs'),
        api.get('/admin/oauth-tokens'),
      ])
      setStats(s.data)
      setActivity(act.data)
      setUsers(u.data)
      setEvents(ev.data)
      setSystemEvents(sys.data)
      setAuditLogs(audit.data)
      setSyncLogs(sync.data)
      setOauthTokens(oauth.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleUserRoleChange = async (id, newRole) => {
    if (!confirm(`Change user #${id} role to ${newRole}?`)) return
    try {
      await api.put(`/admin/users/${id}/role`, { role: newRole })
      fetchAll()
    } catch (err) { alert(err.response?.data?.message || 'Error') }
  }

  const handleUserDelete = async (id) => {
    if (!confirm(`Delete user #${id}? This cannot be undone.`)) return
    try {
      await api.delete(`/admin/users/${id}`)
      fetchAll()
    } catch (err) { alert(err.response?.data?.message || 'Error') }
  }

  const handleEventDelete = async (id) => {
    if (!confirm(`Delete event #${id}?`)) return
    try {
      await api.delete(`/admin/events/${id}`)
      fetchAll()
    } catch (err) { alert(err.response?.data?.message || 'Error') }
  }

  const TAB_ICONS = { 'Overview': '📊', 'Users': '👥', 'Events': '📅', 'System Events': '🌐', 'Audit Logs': '📋', 'Sync Logs': '🔄', 'OAuth Tokens': '🔑' }
  const TAB_SUBS = {
    'Overview': 'Platform-wide statistics and activity',
    'Users': 'Manage user accounts and roles',
    'Events': 'View and manage all user-created events',
    'System Events': 'Create and manage public system events',
    'Audit Logs': 'Full audit trail — logins, registrations, event changes',
    'OAuth Tokens': 'Google OAuth connection status per user',
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">⚙️</span>
          <div>
            <div className="brand-name">Admin Panel</div>
            <div className="brand-sub">EventManagement</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {TABS.map(tab => (
            <button
              key={tab}
              className={`nav-item ${activeTab === tab ? 'nav-item-active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              <span className="nav-item-icon">{TAB_ICONS[tab]}</span>
              {tab}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <a href="/" className="back-link">← Back to Site</a>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1 className="page-title">{activeTab}</h1>
            <p className="page-sub">{TAB_SUBS[activeTab]}</p>
          </div>
          <button className="refresh-btn" onClick={fetchAll} disabled={loading}>
            {loading ? '⟳ Loading...' : '⟳ Refresh'}
          </button>
        </header>

        {error && <div className="admin-error">⚠️ {error}</div>}

        {loading ? (
          <div className="loading-screen">
            <div className="loader"></div>
            <p>Loading admin data...</p>
          </div>
        ) : (
          <div className="tab-body">
            {activeTab === 'Overview'      && <OverviewTab stats={stats} activity={activity} />}
            {activeTab === 'Users'         && <UsersTab users={users} onRoleChange={handleUserRoleChange} onDelete={handleUserDelete} />}
            {activeTab === 'Events'        && <EventsTab events={events} onDelete={handleEventDelete} />}
            {activeTab === 'System Events' && <SystemEventsTab events={systemEvents} onRefresh={fetchAll} />}
            {activeTab === 'Audit Logs'    && <AuditLogsTab logs={auditLogs} />}
            {activeTab === 'Sync Logs'     && <SyncLogsTab logs={syncLogs} />}
            {activeTab === 'OAuth Tokens'  && <OAuthTab tokens={oauthTokens} />}
          </div>
        )}
      </main>
    </div>
  )
}
