import { useEffect, useState } from 'react'
import { Check, X, ShieldCheck, ShieldOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getAllUsers, setUserRole, setUserStatus } from '../../services/userService'
import { logAudit } from '../../services/auditService'
import type { AppUser } from '../../types'
import { FullScreenLoader } from '../../components/layout/ProtectedRoute'

export default function AdminPanel() {
  const { profile } = useAuth()
  const [users, setUsers] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const all = await getAllUsers()
    setUsers(all)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) return <FullScreenLoader />

  const pending = users.filter((u) => u.status === 'pending')
  const active = users.filter((u) => u.status !== 'pending')

  const approve = async (u: AppUser) => {
    if (!profile) return
    await setUserStatus(u.uid, 'active', profile.uid)
    // NOTE: approval email is sent here via EmailJS in a real deployment.
    // Wire your EmailJS service/template IDs in .env, then call
    // emailjs.send(...) with u.email — omitted here since it needs your
    // account's template configured first. See README "Email notifications".
    await logAudit({
      actorId: profile.uid,
      actorName: profile.name,
      action: 'approve_user',
      targetType: 'user',
      targetId: u.uid,
      details: u.email,
    })
    load()
  }

  const reject = async (u: AppUser) => {
    if (!profile || !confirm(`Reject ${u.name}'s account request?`)) return
    await setUserStatus(u.uid, 'rejected', profile.uid)
    await logAudit({
      actorId: profile.uid,
      actorName: profile.name,
      action: 'reject_user',
      targetType: 'user',
      targetId: u.uid,
    })
    load()
  }

  const toggleRole = async (u: AppUser) => {
    if (!profile) return
    const newRole = u.role === 'administrator' ? 'worker' : 'administrator'
    if (!confirm(`${newRole === 'administrator' ? 'Promote' : 'Demote'} ${u.name} to ${newRole}?`)) return
    await setUserRole(u.uid, newRole)
    await logAudit({
      actorId: profile.uid,
      actorName: profile.name,
      action: newRole === 'administrator' ? 'promote_user' : 'demote_user',
      targetType: 'user',
      targetId: u.uid,
    })
    load()
  }

  const toggleSuspend = async (u: AppUser) => {
    if (!profile) return
    const newStatus = u.status === 'suspended' ? 'active' : 'suspended'
    await setUserStatus(u.uid, newStatus, profile.uid)
    await logAudit({
      actorId: profile.uid,
      actorName: profile.name,
      action: newStatus === 'suspended' ? 'suspend_user' : 'reactivate_user',
      targetType: 'user',
      targetId: u.uid,
    })
    load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Admin Panel</h1>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">Pending Account Requests ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">No pending requests.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {pending.map((u) => (
              <li key={u.uid} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-sm text-slate-500">{u.email}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => approve(u)} className="btn-primary !px-3 !py-1.5">
                    <Check size={14} /> Approve
                  </button>
                  <button onClick={() => reject(u)} className="btn-danger !px-3 !py-1.5">
                    <X size={14} /> Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">All Users ({active.length})</h2>
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="py-2">Name</th>
              <th className="py-2">Role</th>
              <th className="py-2">Status</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {active.map((u) => (
              <tr key={u.uid}>
                <td className="py-2">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="py-2 capitalize">{u.role}</td>
                <td className="py-2 capitalize">{u.status}</td>
                <td className="py-2 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => toggleRole(u)}
                      disabled={u.uid === profile?.uid}
                      className="btn-secondary !px-2 !py-1"
                      title={u.role === 'administrator' ? 'Demote to worker' : 'Promote to administrator'}
                    >
                      {u.role === 'administrator' ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                    </button>
                    <button
                      onClick={() => toggleSuspend(u)}
                      disabled={u.uid === profile?.uid}
                      className="btn-secondary !px-2 !py-1"
                    >
                      {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </button>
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
