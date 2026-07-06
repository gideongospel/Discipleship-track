import { Clock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function PendingApproval() {
  const { logout } = useAuth()
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="card max-w-sm p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/30">
          <Clock className="text-amber-600" size={24} />
        </div>
        <h1 className="mb-2 text-lg font-semibold">Awaiting approval</h1>
        <p className="mb-6 text-sm text-slate-500">
          Your account has been created and is pending administrator approval. You'll receive an
          email once you're approved.
        </p>
        <button onClick={logout} className="btn-secondary w-full">
          Sign out
        </button>
      </div>
    </div>
  )
}
