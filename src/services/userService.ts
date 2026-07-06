import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import type { AccountStatus, AppUser, UserRole } from '../types'

const usersCol = collection(db, 'users')

export async function createUserProfile(uid: string, name: string, email: string) {
  // First registered user in the system becomes an administrator and is
  // auto-activated so there's always someone who can approve the rest.
  const existing = await getDocs(usersCol)
  const isFirstUser = existing.empty

  const profile: Omit<AppUser, 'uid'> = {
    name,
    email,
    role: isFirstUser ? 'administrator' : 'worker',
    status: isFirstUser ? 'active' : 'pending',
    createdAt: serverTimestamp() as any,
    notificationPrefs: { email: true, inApp: true },
  }
  await setDoc(doc(db, 'users', uid), profile)
  return { ...profile, uid }
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  return { uid: snap.id, ...(snap.data() as Omit<AppUser, 'uid'>) }
}

export async function getPendingUsers(): Promise<AppUser[]> {
  const q = query(usersCol, where('status', '==', 'pending'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<AppUser, 'uid'>) }))
}

export async function getAllUsers(): Promise<AppUser[]> {
  const snap = await getDocs(usersCol)
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<AppUser, 'uid'>) }))
}

export async function setUserStatus(uid: string, status: AccountStatus, approverUid?: string) {
  await updateDoc(doc(db, 'users', uid), {
    status,
    ...(status === 'active' ? { approvedBy: approverUid, approvedAt: serverTimestamp() } : {}),
  })
}

export async function setUserRole(uid: string, role: UserRole) {
  await updateDoc(doc(db, 'users', uid), { role })
}

export async function touchLastLogin(uid: string) {
  await updateDoc(doc(db, 'users', uid), { lastLoginAt: serverTimestamp() })
}
