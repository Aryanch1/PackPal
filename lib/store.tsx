import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from './firebase';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from './firebase';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { firebaseConfigured } from './config';
import { DEMO_TRIPS, seedTemplates } from './data';
import type { DemoPackItem } from './demoPack';
import { signInWithGoogle } from './google';
import type { HistoryEntry, PackCategory, PackItem, PackTemplate, Trip, TripType, WeatherVibe } from './types';
import { daysUntil, packProgress, packedCount, tripDays } from './types';

const TRIPS_KEY = 'packpal:trips:v1';
const TEMPLATES_KEY = 'packpal:templates:v1';
const HISTORY_KEY = 'packpal:history:v1';
const SEEDED_KEY = 'packpal:seeded:v1';
const HISTORY_LIMIT = 30;

export interface AuthUser {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  /** 'google.com' or 'password' — how this account signs in. */
  provider: string | null;
}

export interface NewTripInput {
  destination: string;
  tripType: TripType;
  startDate: string;
  endDate: string;
  travelers: number;
  weather: WeatherVibe;
}

export interface AppState {
  trips: Trip[];
  upcomingTrips: Trip[];
  nextTrip: Trip | null;
  daysToNextTrip: number | null;
  templates: PackTemplate[];
  showDemoData: boolean;
  setShowDemoData: (show: boolean) => void;
  history: HistoryEntry[];
  user: AuthUser | null;
  authReady: boolean;
  guest: boolean;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  setAvatarData: (dataUrl: string) => Promise<void>;
  sendPasswordReset: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  addTrip: (input: NewTripInput, items: DemoPackItem[], source: 'live' | 'demo') => Trip;
  tripFromTemplate: (templateId: string, input: NewTripInput) => Trip | null;
  reuseTrip: (tripId: string) => Trip | null;
  deleteTrip: (id: string) => void;
  toggleItem: (tripId: string, itemId: string) => void;
  addCustomItem: (tripId: string, name: string, category: PackCategory, qty: number) => void;
  deleteItem: (tripId: string, itemId: string) => void;
  saveTemplate: (name: string, trip: Trip) => void;
  deleteTemplate: (id: string) => void;
  recordHistory: (entry: Omit<HistoryEntry, 'id' | 'at'>) => void;
  clearHistory: () => void;
  clearDemoData: () => void;
}

const AppContext = createContext<AppState | null>(null);

function loadJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function upsertProfile(u: User): Promise<void> {
  if (!firebaseConfigured) return;
  try {
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    const base = {
      displayName: u.displayName ?? '',
      email: u.email ?? '',
      photoURL: u.photoURL ?? '',
      lastLoginAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    } else {
      await setDoc(ref, base, { merge: true });
    }
  } catch {
    // Sync is best-effort; the app keeps working offline.
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [templates, setTemplates] = useState<PackTemplate[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showDemoData, setShowDemoDataState] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guest, setGuest] = useState(false);
  const tripsRef = useRef<Trip[]>([]);
  const templatesRef = useRef<PackTemplate[]>([]);
  const historyRef = useRef<HistoryEntry[]>([]);
  const historyLoadedRef = useRef(false);
  const unsubsRef = useRef<(() => void)[]>([]);

  // Local data loads once at startup; first launch seeds demo trips.
  useEffect(() => {
    void (async () => {
      const [tRaw, tplRaw, hRaw, seeded] = await Promise.all([
        AsyncStorage.getItem(TRIPS_KEY),
        AsyncStorage.getItem(TEMPLATES_KEY),
        AsyncStorage.getItem(HISTORY_KEY),
        AsyncStorage.getItem(SEEDED_KEY),
      ]);
      const t = loadJson<Trip[]>(tRaw);
      const tpl = loadJson<PackTemplate[]>(tplRaw);
      if (t && t.length > 0) {
        setTrips(t);
        setTemplates(tpl ?? []);
        setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
      } else if (!seeded) {
        setTrips(DEMO_TRIPS);
        setTemplates(seedTemplates());
        setHistory([]);
        await AsyncStorage.setItem(SEEDED_KEY, '1');
      } else {
        setTemplates(tpl ?? []);
        setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
      }
      historyLoadedRef.current = true;
    })();
  }, []);

  // Local mirrors.
  useEffect(() => {
    tripsRef.current = trips;
    AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips)).catch(() => undefined);
  }, [trips]);
  useEffect(() => {
    templatesRef.current = templates;
    AsyncStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates)).catch(() => undefined);
  }, [templates]);
  useEffect(() => {
    historyRef.current = history;
    if (!historyLoadedRef.current) return;
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => undefined);
  }, [history]);

  // Auth state: profile write, cloud subscriptions.
  // Readiness waits for Firebase to finish restoring any persisted
  // session from storage — the gate must not decide "signed out" (and
  // show Welcome) before the saved session has had its chance to load.
  useEffect(() => {
    let alive = true;
    void auth.authStateReady().then(() => {
      if (alive) setAuthReady(true);
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      for (const fn of unsubsRef.current) fn();
      unsubsRef.current = [];
      if (!u) {
        setUser(null);
        return;
      }
      setUser({
        uid: u.uid,
        name: u.displayName,
        email: u.email,
        photo: u.photoURL,
        provider: u.providerData[0]?.providerId ?? null,
      });
      void upsertProfile(u);
      if (!firebaseConfigured) return;

      const subscribe = <T,>(
        colName: string,
        apply: (items: T[]) => void,
        local: () => T[],
        idOf: (item: T) => string,
      ) => {
        const col = collection(db, 'users', u.uid, colName);
        unsubsRef.current.push(
          onSnapshot(
            col,
            (snap) => {
              apply(snap.docs.map((d) => d.data() as T));
            },
            () => undefined,
          ),
        );
        // One-time merge: anything saved locally before sign-in joins the account.
        void (async () => {
          try {
            const cloud = await getDocs(col);
            const cloudIds = new Set(cloud.docs.map((d) => d.id));
            for (const item of local()) {
              const id = idOf(item);
              if (!cloudIds.has(id)) {
                await setDoc(
                  doc(db, 'users', u.uid, colName, id),
                  item as unknown as Record<string, unknown>,
                );
              }
            }
          } catch {
            // Best-effort merge only.
          }
        })();
      };
      subscribe<Trip>('trips', setTrips, () => tripsRef.current, (e) => e.id);
      subscribe<PackTemplate>('templates', setTemplates, () => templatesRef.current, (e) => e.id);
      subscribe<HistoryEntry>('history', setHistory, () => historyRef.current, (h) => h.id);

      // Profile doc: a custom avatar / edited name stored there overrides
      // the auth copy.
      void (async () => {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid));
          if (snap.exists()) {
            const data = snap.data();
            setUser((prev) =>
              prev && prev.uid === u.uid
                ? {
                    ...prev,
                    name: (data.displayName as string) || prev.name,
                    photo: (data.photoData as string) || prev.photo,
                  }
                : prev,
            );
          }
        } catch {
          // Keep the auth profile.
        }
      })();
    });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const visibleTrips = useMemo(
    () => (showDemoData ? trips : trips.filter((t) => !t.isDemo)),
    [trips, showDemoData],
  );

  const upcomingTrips = useMemo(
    () =>
      [...visibleTrips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [visibleTrips],
  );

  const nextTrip = useMemo(() => {
    const today = toIso(new Date());
    return upcomingTrips.find((t) => t.endDate >= today) ?? upcomingTrips[0] ?? null;
  }, [upcomingTrips]);

  const daysToNextTrip = useMemo(
    () => (nextTrip ? daysUntil(nextTrip.startDate) : null),
    [nextTrip],
  );

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = name.trim();
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
        setUser({
          uid: cred.user.uid,
          name: cleanName,
          email: cred.user.email,
          photo: null,
          provider: 'password',
        });
        void upsertProfile({ ...cred.user, displayName: cleanName } as User);
      }
    },
    [],
  );

  const updateDisplayName = useCallback(async (name: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const clean = name.trim();
    await updateProfile(currentUser, { displayName: clean });
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { displayName: clean }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, name: clean } : prev));
  }, []);

  const setAvatarData = useCallback(async (dataUrl: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    if (firebaseConfigured) {
      await setDoc(doc(db, 'users', currentUser.uid), { photoData: dataUrl }, { merge: true });
    }
    setUser((prev) => (prev ? { ...prev, photo: dataUrl } : prev));
  }, []);

  const sendPasswordReset = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser?.email) return;
    await sendPasswordResetEmail(auth, currentUser.email);
  }, []);

  const resetPasswordForEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    // Back to the welcome screen — the gate routes there as soon as the
    // user is signed out and not a guest.
    setGuest(false);
  }, []);

  const continueAsGuest = useCallback(() => {
    // Deliberately NOT persisted: guest lasts for this visit only, so the
    // next open asks for sign-in again. A signed-in user, by contrast,
    // stays signed in (Firebase Auth persistence).
    setGuest(true);
  }, []);

  const syncDoc = useCallback(
    (colName: string, id: string, data: unknown) => {
      if (!user || !firebaseConfigured) return;
      void setDoc(doc(db, 'users', user.uid, colName, id), data).catch(() => undefined);
    },
    [user],
  );

  const recordHistory = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'at'>) => {
      const full: HistoryEntry = { ...entry, id: uid('h'), at: Date.now() };
      setHistory((prev) => [full, ...prev].slice(0, HISTORY_LIMIT));
      syncDoc('history', full.id, full);
    },
    [syncDoc],
  );

  const addTrip = useCallback(
    (input: NewTripInput, items: DemoPackItem[], source: 'live' | 'demo'): Trip => {
      const full: Trip = {
        ...input,
        id: uid('trip'),
        items: items.map((g) => ({ ...g, id: uid('item'), packed: false })),
        source,
        isDemo: false,
        createdAt: Date.now(),
      };
      setTrips((prev) => [full, ...prev]);
      syncDoc('trips', full.id, full);
      recordHistory({ kind: 'generate', title: `${input.destination} — ${tripDays(input.startDate, input.endDate)} day ${input.tripType} list`, tripId: full.id });
      return full;
    },
    [syncDoc, recordHistory],
  );

  const tripFromTemplate = useCallback(
    (templateId: string, input: NewTripInput): Trip | null => {
      const template = templatesRef.current.find((t) => t.id === templateId);
      if (!template) return null;
      const full: Trip = {
        ...input,
        tripType: template.tripType,
        id: uid('trip'),
        items: template.items.map((g) => ({ ...g, id: uid('item'), packed: false })),
        source: template.items.every((i) => i.isDemo) ? 'demo' : 'live',
        isDemo: false,
        createdAt: Date.now(),
      };
      setTrips((prev) => [full, ...prev]);
      syncDoc('trips', full.id, full);
      recordHistory({ kind: 'template', title: `Applied template "${template.name}" to ${input.destination}`, tripId: full.id });
      return full;
    },
    [syncDoc, recordHistory],
  );

  const reuseTrip = useCallback(
    (tripId: string): Trip | null => {
      const original = tripsRef.current.find((t) => t.id === tripId);
      if (!original) return null;
      // One-tap re-use: same destination and type, fresh dates next week,
      // every item unpacked and ready to check off again.
      const start = new Date();
      start.setDate(start.getDate() + 7);
      const end = new Date(start);
      end.setDate(end.getDate() + Math.max(0, tripDays(original.startDate, original.endDate) - 1));
      const full: Trip = {
        ...original,
        id: uid('trip'),
        startDate: toIso(start),
        endDate: toIso(end),
        items: original.items.map((i) => ({ ...i, id: uid('item'), packed: false })),
        isDemo: false,
        createdAt: Date.now(),
      };
      setTrips((prev) => [full, ...prev]);
      syncDoc('trips', full.id, full);
      recordHistory({ kind: 'reuse', title: `Packed again for ${original.destination}`, tripId: full.id });
      return full;
    },
    [syncDoc, recordHistory],
  );

  const deleteTrip = useCallback(
    (id: string) => {
      setTrips((prev) => prev.filter((t) => t.id !== id));
      if (user && firebaseConfigured) {
        void deleteDoc(doc(db, 'users', user.uid, 'trips', id)).catch(() => undefined);
      }
    },
    [user],
  );

  const updateTripItems = useCallback(
    (tripId: string, mutate: (items: PackItem[]) => PackItem[]) => {
      setTrips((prev) =>
        prev.map((t) => (t.id === tripId ? { ...t, items: mutate(t.items) } : t)),
      );
      const trip = tripsRef.current.find((t) => t.id === tripId);
      if (trip) {
        const next: Trip = { ...trip, items: mutate(trip.items) };
        syncDoc('trips', tripId, next);
      }
    },
    [syncDoc],
  );

  const toggleItem = useCallback(
    (tripId: string, itemId: string) => {
      updateTripItems(tripId, (items) =>
        items.map((i) => (i.id === itemId ? { ...i, packed: !i.packed } : i)),
      );
    },
    [updateTripItems],
  );

  const addCustomItem = useCallback(
    (tripId: string, name: string, category: PackCategory, qty: number) => {
      const item: PackItem = {
        id: uid('item'),
        name: name.trim(),
        category,
        qty: Math.max(1, qty),
        why: 'Added by you.',
        packed: false,
        isDemo: false,
      };
      updateTripItems(tripId, (items) => [...items, item]);
    },
    [updateTripItems],
  );

  const deleteItem = useCallback(
    (tripId: string, itemId: string) => {
      updateTripItems(tripId, (items) => items.filter((i) => i.id !== itemId));
    },
    [updateTripItems],
  );

  const saveTemplate = useCallback(
    (name: string, trip: Trip) => {
      const template: PackTemplate = {
        id: uid('tpl'),
        name: name.trim(),
        tripType: trip.tripType,
        items: trip.items.map((i) => ({ ...i, id: uid('item'), packed: false })),
        isDemo: false,
        createdAt: Date.now(),
      };
      setTemplates((prev) => [template, ...prev]);
      syncDoc('templates', template.id, template);
      recordHistory({ kind: 'template', title: `Saved template "${name.trim()}"`, tripId: trip.id });
    },
    [syncDoc, recordHistory],
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      if (user && firebaseConfigured) {
        void deleteDoc(doc(db, 'users', user.uid, 'templates', id)).catch(() => undefined);
      }
    },
    [user],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (user && firebaseConfigured) {
      void (async () => {
        try {
          const snap = await getDocs(collection(db, 'users', user.uid, 'history'));
          await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        } catch {
          // The subscription will reconcile the visible list.
        }
      })();
    }
  }, [user]);

  const clearDemoData = useCallback(() => {
    setTrips((prev) => prev.filter((t) => !t.isDemo));
    setTemplates((prev) => prev.filter((t) => !t.isDemo));
    if (user && firebaseConfigured) {
      for (const trip of tripsRef.current.filter((t) => t.isDemo)) {
        void deleteDoc(doc(db, 'users', user.uid, 'trips', trip.id)).catch(() => undefined);
      }
      for (const template of templatesRef.current.filter((t) => t.isDemo)) {
        void deleteDoc(doc(db, 'users', user.uid, 'templates', template.id)).catch(() => undefined);
      }
    }
  }, [user]);

  const setShowDemoData = useCallback((show: boolean) => {
    setShowDemoDataState(show);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      trips: visibleTrips,
      upcomingTrips,
      nextTrip,
      daysToNextTrip,
      templates,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      addTrip,
      tripFromTemplate,
      reuseTrip,
      deleteTrip,
      toggleItem,
      addCustomItem,
      deleteItem,
      saveTemplate,
      deleteTemplate,
      recordHistory,
      clearHistory,
      clearDemoData,
    }),
    [
      visibleTrips,
      upcomingTrips,
      nextTrip,
      daysToNextTrip,
      templates,
      showDemoData,
      setShowDemoData,
      history,
      user,
      authReady,
      guest,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      setAvatarData,
      sendPasswordReset,
      resetPasswordForEmail,
      signOut,
      continueAsGuest,
      addTrip,
      tripFromTemplate,
      reuseTrip,
      deleteTrip,
      toggleItem,
      addCustomItem,
      deleteItem,
      saveTemplate,
      deleteTemplate,
      recordHistory,
      clearHistory,
      clearDemoData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

// Re-exported so screens can show the same numbers the store uses.
export { packProgress, packedCount };
