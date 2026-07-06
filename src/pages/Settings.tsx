import { useState } from 'react'
import { updateDoc, doc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

export default function Settings() {
  const { profile } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [emailNotif, setEmailNotif] = useState(profile?.notificationPrefs?.email ?? true)
  const [inAppNotif, setInAppNotif] = useState(profile?.notificationPrefs?.inApp ?? true)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    if (!profile) return
    await updateDoc(doc(db, 'users', profile.uid), {
      notificationPrefs: { email: emailNotif, inApp: inAppNotif },
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-xl font-semibold">Settings</h1>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">Profile</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium">{profile?.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium">{profile?.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium capitalize">{profile?.role}</dd>
          </div>
        </dl>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">Appearance</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm">Dark mode</span>
          <button onClick={toggleTheme} className="btn-secondary">
            {theme === 'dark' ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold">Notification Preferences</h2>
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm">
            Email notifications
            <input type="checkbox" checked={emailNotif} onChange={(e) => setEmailNotif(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between text-sm">
            In-app notifications
            <input type="checkbox" checked={inAppNotif} onChange={(e) => setInAppNotif(e.target.checked)} />
          </label>
        </div>
        <button onClick={save} className="btn-primary mt-4">
          {saved ? 'Saved!' : 'Save preferences'}
        </button>
      </div>
    </div>
  )
}
