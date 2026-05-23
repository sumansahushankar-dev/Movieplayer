import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { isFirebaseDemoMode, auth } from '../firebase';
import { dbService } from '../dbService';
import { UserProfile, UserRole, WatchHistoryRecord, ContinueWatchingRecord } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: any | null;
  loading: boolean;
  error: string | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string, name?: string, isRegister?: boolean) => Promise<void>;
  mockLoginAs: (role: UserRole, email?: string) => void;
  logout: () => Promise<void>;
  updateUserProfile: (name: string, avatar: string) => Promise<void>;
  toggleFavorite: (animeId: string) => Promise<void>;
  addToWatchHistory: (record: Omit<WatchHistoryRecord, 'watchedAt'>) => Promise<void>;
  updateContinueWatching: (animeId: string, episodeId: string, episodeNumber: string, progress: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize Auth
  useEffect(() => {
    if (isFirebaseDemoMode) {
      // Load standard mock session from localStorage if present
      const savedUser = localStorage.getItem('animeverse_current_user');
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          setUser(null);
        }
      } else {
        // Create an automatic default guest/user profile to maximize immediate sandbox playability
        const defaultProfile: UserProfile = {
          uid: 'demo-admin-uid',
          name: 'Shankar Suman',
          email: 'sumansahushankar@gmail.com', // Assigned admin email
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          role: UserRole.ADMIN,
          favorites: [],
          watchHistory: [],
          continueWatching: [],
          createdAt: new Date().toISOString()
        };
        setUser(defaultProfile);
        dbService.saveUserProfile(defaultProfile);
        localStorage.setItem('animeverse_current_user', JSON.stringify(defaultProfile));
      }
      setLoading(false);
    } else {
      // Live Firebase Auth Listener
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        setFirebaseUser(fbUser);
        if (fbUser) {
          try {
            let profile = await dbService.getUserProfile(fbUser.uid);
            if (!profile) {
              // Register new profile
              const isFirstUser = await dbService.checkAndClaimFirstUser(fbUser.uid, fbUser.email || '');
              const defaultRole = (fbUser.email === 'sumansahushankar@gmail.com' || isFirstUser) ? UserRole.ADMIN : UserRole.USER;
              profile = {
                uid: fbUser.uid,
                name: fbUser.displayName || fbUser.email?.split('@')[0] || 'My AnimeFan',
                email: fbUser.email || '',
                avatar: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
                role: defaultRole,
                favorites: [],
                watchHistory: [],
                continueWatching: [],
                createdAt: new Date().toISOString()
              };
              await dbService.saveUserProfile(profile);
            }
            setUser(profile);
          } catch (err: any) {
            setError(err.message || 'Error sync user profile.');
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }
  }, []);

  // Sync to database and state helper
  const saveAndSyncProfile = async (updatedProfile: UserProfile) => {
    setUser(updatedProfile);
    if (isFirebaseDemoMode) {
      localStorage.setItem('animeverse_current_user', JSON.stringify(updatedProfile));
      // Save inside users collection representation as well
      await dbService.saveUserProfile(updatedProfile);
    } else {
      await dbService.saveUserProfile(updatedProfile);
    }
  };

  const loginWithGoogle = async () => {
    setError(null);
    if (isFirebaseDemoMode) {
      // Simulate Google Login by loading or assigning Admin account
      const adminProfile: UserProfile = {
        uid: 'demo-admin-uid-google',
        name: 'Suman Shankar',
        email: 'sumansahushankar@gmail.com',
        avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        role: UserRole.ADMIN,
        favorites: ['attack-on-titan', 'frieren'],
        watchHistory: [],
        continueWatching: [],
        createdAt: new Date().toISOString()
      };
      await saveAndSyncProfile(adminProfile);
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google authentication failed.');
    }
  };

  const loginWithEmail = async (email: string, pass: string, name?: string, isRegister?: boolean) => {
    setError(null);
    if (isFirebaseDemoMode) {
      // Simulate custom credential registry
      const simulatedUid = 'user-' + Math.random().toString(36).substr(2, 9);
      const isFirstUser = await dbService.checkAndClaimFirstUser(simulatedUid, email);
      const isMockAdmin = email === 'sumansahushankar@gmail.com' || isFirstUser;
      const userProfile: UserProfile = {
        uid: simulatedUid,
        name: name || email.split('@')[0],
        email: email,
        avatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 500000)}?w=150&auto=format&fit=crop&q=80`,
        role: isMockAdmin ? UserRole.ADMIN : UserRole.USER,
        favorites: [],
        watchHistory: [],
        continueWatching: [],
        createdAt: new Date().toISOString()
      };
      await saveAndSyncProfile(userProfile);
      return;
    }

    try {
      if (isRegister) {
        const credential = await createUserWithEmailAndPassword(auth, email, pass);
        const isFirstUser = await dbService.checkAndClaimFirstUser(credential.user.uid, email);
        const profile: UserProfile = {
          uid: credential.user.uid,
          name: name || email.split('@')[0],
          email: email,
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          role: (email === 'sumansahushankar@gmail.com' || isFirstUser) ? UserRole.ADMIN : UserRole.USER,
          favorites: [],
          watchHistory: [],
          continueWatching: [],
          createdAt: new Date().toISOString()
        };
        await dbService.saveUserProfile(profile);
        setUser(profile);
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, pass);
        const profile = await dbService.getUserProfile(credential.user.uid);
        if (profile) {
          setUser(profile);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Credential login failed.');
      throw err;
    }
  };

  // Demo tool to quickly switch identity roles to test moderators/auditors/admins
  const mockLoginAs = (role: UserRole, email?: string) => {
    if (!isFirebaseDemoMode) return;
    const mockUid = `demo-${role}-uid-${Math.floor(Math.random() * 1000)}`;
    const mockProfile: UserProfile = {
      uid: mockUid,
      name: `Demo ${role.toUpperCase()}`,
      email: email || `${role}-test@animeverse.com`,
      avatar: role === UserRole.ADMIN 
        ? 'https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?w=150&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
      role: role,
      favorites: ['attack-on-titan'],
      watchHistory: [],
      continueWatching: [],
      createdAt: new Date().toISOString()
    };
    saveAndSyncProfile(mockProfile);
  };

  const logout = async () => {
    setError(null);
    if (isFirebaseDemoMode) {
      setUser(null);
      localStorage.removeItem('animeverse_current_user');
      return;
    }
    try {
      await signOut(auth);
      setUser(null);
      setFirebaseUser(null);
    } catch (err: any) {
      setError(err.message || 'Sign out failed.');
    }
  };

  const updateUserProfile = async (name: string, avatar: string) => {
    if (!user) return;
    const updated = { ...user, name, avatar };
    await saveAndSyncProfile(updated);
  };

  const toggleFavorite = async (animeId: string) => {
    if (!user) return;
    const favorites = [...user.favorites];
    const idx = favorites.indexOf(animeId);
    if (idx !== -1) {
      favorites.splice(idx, 1);
    } else {
      favorites.push(animeId);
    }
    const updated = { ...user, favorites };
    await saveAndSyncProfile(updated);
  };

  const addToWatchHistory = async (record: Omit<WatchHistoryRecord, 'watchedAt'>) => {
    if (!user) return;
    const fullRecord: WatchHistoryRecord = {
      ...record,
      watchedAt: new Date().toISOString()
    };
    
    // Check if we already have this episode in history, shift to top/replace
    const watchHistory = user.watchHistory.filter(
      item => !(item.animeId === record.animeId && item.episodeId === record.episodeId)
    );
    watchHistory.unshift(fullRecord);

    const updated = { ...user, watchHistory: watchHistory.slice(0, 50) }; // Keep top 50
    await saveAndSyncProfile(updated);
  };

  const updateContinueWatching = async (
    animeId: string, 
    episodeId: string, 
    episodeNumber: string, 
    progress: number
  ) => {
    if (!user) return;
    const current = [...user.continueWatching];
    const index = current.findIndex(c => c.animeId === animeId);
    const newRecord: ContinueWatchingRecord = {
      animeId,
      episodeId,
      episodeNumber,
      progress,
      updatedAt: new Date().toISOString()
    };
    
    if (index !== -1) {
      current[index] = newRecord;
    } else {
      current.unshift(newRecord);
    }

    const updated = { ...user, continueWatching: current.slice(0, 15) }; // Keep top 15
    await saveAndSyncProfile(updated);
  };

  return (
    <AuthContext.Provider 
      value={{
        user,
        firebaseUser,
        loading,
        error,
        loginWithGoogle,
        loginWithEmail,
        mockLoginAs,
        logout,
        updateUserProfile,
        toggleFavorite,
        addToWatchHistory,
        updateContinueWatching
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
