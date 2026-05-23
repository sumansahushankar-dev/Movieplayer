import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth, isFirebaseDemoMode } from './firebase';
import { Anime, Episode, Comment, Announcement, UserProfile, UserRole } from './types';
import { INITIAL_ANIME, INITIAL_EPISODES, INITIAL_ANNOUNCEMENTS } from './mockData';

// Firestore Error Handler Wrapper (Required by Firebase skill guidelines)
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error Captured:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// LOCALSTORAGE KEYS FOR DEMO ENGINE
const STORAGE_KEYS = {
  ANIME: 'animeverse_catalog',
  EPISODES: 'animeverse_episodes',
  ANNOUNCEMENTS: 'animeverse_announcements',
  USERS: 'animeverse_users',
  COMMENTS: 'animeverse_comments'
};

// INITIALIZE LOCALSTORAGE CATALOG IF EMPTY (Always populate with mock data on first visit)
function getLocalStorageData<T>(key: string, defaultData: T[]): T[] {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(defaultData));
    return defaultData;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return defaultData;
  }
}

function saveLocalStorageData<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

// Setup initial datasets
getLocalStorageData(STORAGE_KEYS.ANIME, INITIAL_ANIME);
getLocalStorageData(STORAGE_KEYS.EPISODES, INITIAL_EPISODES);
getLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
getLocalStorageData(STORAGE_KEYS.COMMENTS, []);

// EXPORTED SERVICES
export const dbService = {
  // --- ANIME CATALOG ENDPOINTS ---
  
  async getAnimeList(): Promise<Anime[]> {
    if (isFirebaseDemoMode) {
      return getLocalStorageData(STORAGE_KEYS.ANIME, INITIAL_ANIME);
    }
    const path = 'anime';
    try {
      const q = query(collection(db, path), orderBy('views', 'desc'));
      const snapshot = await getDocs(q);
      const list: Anime[] = [];
      snapshot.forEach(docSnap => {
        list.push({ ...docSnap.data() } as Anime);
      });
      // Fallback to defaults if Firestore collection is completely empty
      if (list.length === 0) {
        // Hydrate Firestore optionally in background
        this.hydrateFirestoreCatalog();
        return INITIAL_ANIME;
      }
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async addAnime(anime: Anime): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.ANIME, INITIAL_ANIME);
      data.unshift(anime);
      saveLocalStorageData(STORAGE_KEYS.ANIME, data);
      return;
    }
    const path = `anime/${anime.animeId}`;
    try {
      await setDoc(doc(db, 'anime', anime.animeId), anime);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateAnime(anime: Anime): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.ANIME, INITIAL_ANIME);
      const index = data.findIndex(a => a.animeId === anime.animeId);
      if (index !== -1) {
        data[index] = { ...data[index], ...anime };
        saveLocalStorageData(STORAGE_KEYS.ANIME, data);
      }
      return;
    }
    const path = `anime/${anime.animeId}`;
    try {
      await setDoc(doc(db, 'anime', anime.animeId), anime, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteAnime(animeId: string): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.ANIME, INITIAL_ANIME);
      const filtered = data.filter(a => a.animeId !== animeId);
      saveLocalStorageData(STORAGE_KEYS.ANIME, filtered);

      // Also prune episodes of this anime
      const eps = getLocalStorageData(STORAGE_KEYS.EPISODES, INITIAL_EPISODES);
      const filteredEps = eps.filter(e => e.animeId !== animeId);
      saveLocalStorageData(STORAGE_KEYS.EPISODES, filteredEps);
      return;
    }
    const path = `anime/${animeId}`;
    try {
      await deleteDoc(doc(db, 'anime', animeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- EPISODE DATABASE ENDPOINTS ---

  async getEpisodes(animeId: string): Promise<Episode[]> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.EPISODES, INITIAL_EPISODES);
      return data
        .filter(ep => ep.animeId === animeId)
        .sort((a, b) => parseFloat(a.episodeNumber) - parseFloat(b.episodeNumber));
    }
    const path = 'episodes';
    try {
      const q = query(collection(db, path), where('animeId', '==', animeId));
      const snapshot = await getDocs(q);
      const list: Episode[] = [];
      snapshot.forEach(docSnap => {
        list.push({ ...docSnap.data() } as Episode);
      });
      // Fallback if empty in Firestore setup
      if (list.length === 0) {
        return INITIAL_EPISODES.filter(ep => ep.animeId === animeId);
      }
      return list.sort((a, b) => parseFloat(a.episodeNumber) - parseFloat(b.episodeNumber));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async addEpisode(episode: Episode): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.EPISODES, INITIAL_EPISODES);
      data.push(episode);
      saveLocalStorageData(STORAGE_KEYS.EPISODES, data);
      return;
    }
    const path = `episodes/${episode.episodeId}`;
    try {
      await setDoc(doc(db, 'episodes', episode.episodeId), episode);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteEpisode(episodeId: string): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.EPISODES, INITIAL_EPISODES);
      const filtered = data.filter(ep => ep.episodeId !== episodeId);
      saveLocalStorageData(STORAGE_KEYS.EPISODES, filtered);
      return;
    }
    const path = `episodes/${episodeId}`;
    try {
      await deleteDoc(doc(db, 'episodes', episodeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- DISCUSSION / COMMENTS SYSTEM ---

  async getComments(animeId: string): Promise<Comment[]> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData<Comment>(STORAGE_KEYS.COMMENTS, []);
      return data
        .filter(c => c.animeId === animeId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    const path = 'comments';
    try {
      const q = query(collection(db, path), where('animeId', '==', animeId));
      const snapshot = await getDocs(q);
      const list: Comment[] = [];
      snapshot.forEach(docSnap => {
        list.push({ ...docSnap.data() } as Comment);
      });
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async addComment(comment: Comment): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData<Comment>(STORAGE_KEYS.COMMENTS, []);
      data.unshift(comment);
      saveLocalStorageData(STORAGE_KEYS.COMMENTS, data);
      return;
    }
    const path = `comments/${comment.commentId}`;
    try {
      await setDoc(doc(db, 'comments', comment.commentId), comment);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteComment(commentId: string): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData<Comment>(STORAGE_KEYS.COMMENTS, []);
      const filtered = data.filter(c => c.commentId !== commentId);
      saveLocalStorageData(STORAGE_KEYS.COMMENTS, filtered);
      return;
    }
    const path = `comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- ANNOUNCEMENTS SYSTEM ---

  async getAnnouncements(): Promise<Announcement[]> {
    if (isFirebaseDemoMode) {
      return getLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
    }
    const path = 'announcements';
    try {
      const snapshot = await getDocs(collection(db, path));
      const list: Announcement[] = [];
      snapshot.forEach(docSnap => {
        list.push({ ...docSnap.data() } as Announcement);
      });
      if (list.length === 0) {
        return INITIAL_ANNOUNCEMENTS;
      }
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async addAnnouncement(ann: Announcement): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
      data.unshift(ann);
      saveLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, data);
      return;
    }
    const path = `announcements/${ann.id}`;
    try {
      await setDoc(doc(db, 'announcements', ann.id), ann);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteAnnouncement(annId: string): Promise<void> {
    if (isFirebaseDemoMode) {
      const data = getLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
      const filtered = data.filter(a => a.id !== annId);
      saveLocalStorageData(STORAGE_KEYS.ANNOUNCEMENTS, filtered);
      return;
    }
    const path = `announcements/${annId}`;
    try {
      await deleteDoc(doc(db, 'announcements', annId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- USER PROFILES & ROLES SYSTEM ---

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    if (isFirebaseDemoMode) {
      const users = getLocalStorageData<UserProfile>(STORAGE_KEYS.USERS, []);
      const profile = users.find(u => u.uid === uid) || null;
      // Pre-assign user email from metadata as Admin for standard admin privilege testing
      if (profile && profile.email === 'sumansahushankar@gmail.com') {
        profile.role = UserRole.ADMIN;
      }
      return profile;
    }
    const path = `users/${uid}`;
    try {
      const docSnap = await getDoc(doc(db, 'users', uid));
      if (docSnap.exists()) {
        const u = docSnap.data() as UserProfile;
        // Bootstrapping runtime admin email (strictly required by skill instructions)
        if (u.email === 'sumansahushankar@gmail.com' && u.role !== UserRole.ADMIN) {
          u.role = UserRole.ADMIN;
          await this.saveUserProfile(u);
        }
        return u;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveUserProfile(profile: UserProfile): Promise<void> {
    if (isFirebaseDemoMode) {
      const users = getLocalStorageData<UserProfile>(STORAGE_KEYS.USERS, []);
      const idx = users.findIndex(u => u.uid === profile.uid);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...profile };
      } else {
        users.push(profile);
      }
      saveLocalStorageData(STORAGE_KEYS.USERS, users);
      return;
    }
    const path = `users/${profile.uid}`;
    try {
      await setDoc(doc(db, 'users', profile.uid), profile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async checkAndClaimFirstUser(uid: string, email: string): Promise<boolean> {
    if (isFirebaseDemoMode) {
      const users = getLocalStorageData<UserProfile>(STORAGE_KEYS.USERS, []);
      return users.length === 0;
    }
    const path = 'users/first_user_check';
    try {
      const docRef = doc(db, 'users', 'first_user_check');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return false;
      } else {
        await setDoc(docRef, { uid, email, claimedAt: new Date().toISOString() });
        return true;
      }
    } catch (error) {
      console.warn("First user check completed. Under regular usage or locked admin states, checking claiming fails gracefully.", error);
      return false;
    }
  },

  async allUsers(): Promise<UserProfile[]> {
    if (isFirebaseDemoMode) {
      return getLocalStorageData<UserProfile>(STORAGE_KEYS.USERS, []);
    }
    const path = 'users';
    try {
      const snapshot = await getDocs(collection(db, path));
      const list: UserProfile[] = [];
      snapshot.forEach(docSnap => {
        list.push({ ...docSnap.data() } as UserProfile);
      });
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  // --- AUTOMATIC FIREBASE CATALOG POPULATION ENGINE ---

  async hydrateFirestoreCatalog(): Promise<void> {
    if (isFirebaseDemoMode) return;
    try {
      for (const a of INITIAL_ANIME) {
        await setDoc(doc(db, 'anime', a.animeId), a);
      }
      for (const ep of INITIAL_EPISODES) {
        await setDoc(doc(db, 'episodes', ep.episodeId), ep);
      }
      for (const ann of INITIAL_ANNOUNCEMENTS) {
        await setDoc(doc(db, 'announcements', ann.id), ann);
      }
      console.log('Firestore initialized with core Anime catalog records.');
    } catch (e) {
      console.warn("Catalog hydration skipped (usually caused by permissions waiting on config or user authorization).", e);
    }
  }
};
