import { initializeApp } from 'firebase/app'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { getFunctions } from 'firebase/functions'

// All values come from environment variables — never hardcode Firebase
// config in source. Copy .env.example to .env and fill in your project's
// values (Firebase Console > Project Settings > General > Your apps).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const app = initializeApp(firebaseConfig)

// persistentLocalCache + multi-tab manager gives us:
//  - reads/writes served from IndexedDB when offline
//  - automatic re-sync to Firestore once connectivity returns
//  - consistent cache across multiple open tabs
// NOTE: this does NOT solve concurrent-edit conflicts (last-write-wins is
// still Firestore's default). If two workers edit the same disciple while
// both are offline, the later sync silently overwrites the earlier one.
// For a production rollout with multiple workers per disciple, add
// updatedAt version checks or move to a transaction-based merge strategy.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
})

export const auth = getAuth(app)
export const functions = getFunctions(app)
