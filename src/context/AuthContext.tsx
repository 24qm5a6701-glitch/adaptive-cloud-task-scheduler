import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, firestore, loginWithGoogle, logoutUser } from '../firebase';
import { ApiClient } from '../api';
import { Application } from '../types';

export type AuthMode = 'NONE' | 'ADMIN' | 'EXTERNAL_APP';

export interface UserProfile {
  id?: string;
  displayName: string;
  username?: string;
  email: string;
  role: string;
  photoURL?: string;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  currentApplication: Application | null;
  authMode: AuthMode;
  loading: boolean;
  isLoginModalOpen: boolean;
  authModalMode: 'signin' | 'register';
  setAuthModalMode: (mode: 'signin' | 'register') => void;
  openLoginModal: (preferredMode?: 'signin' | 'register') => void;
  closeLoginModal: () => void;
  signIn: (credentials?: { username: string; password: string; twoFactorCode?: string }) => Promise<{ success: boolean; error?: string }>;
  register: (payload: { username: string; email: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  signInAdmin: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signInExternalApp: (apiKey: string) => Promise<{ success: boolean; application?: Application; error?: string }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('adaptiveai_user_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [currentApplication, setCurrentApplication] = useState<Application | null>(() => {
    try {
      const saved = localStorage.getItem('adaptiveai_app');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    try {
      const saved = localStorage.getItem('adaptiveai_auth_mode');
      if (saved === 'ADMIN' || saved === 'EXTERNAL_APP') return saved;
      return 'NONE';
    } catch {
      return 'NONE';
    }
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginModalTab, setLoginModalTab] = useState<'admin' | 'external_app'>('admin');

  // Sync Firebase Auth if present
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setAuthMode('ADMIN');
        try {
          const userDocRef = doc(firestore, 'users', user.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            const data = docSnap.data() as any;
            const profile: UserProfile = {
              id: user.uid,
              displayName: data.displayName || user.displayName || 'Cloud Researcher',
              email: data.email || user.email || '',
              role: data.role || 'ADMIN',
              photoURL: data.photoURL || user.photoURL || '',
            };
            setUserProfile(profile);
            localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));
            localStorage.setItem('adaptiveai_auth_mode', 'ADMIN');
          } else {
            const profile: UserProfile = {
              id: user.uid,
              displayName: user.displayName || 'Datacenter Administrator',
              email: user.email || '',
              photoURL: user.photoURL || '',
              role: 'ADMIN',
            };
            await setDoc(userDocRef, {
              ...profile,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
            setUserProfile(profile);
            localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));
            localStorage.setItem('adaptiveai_auth_mode', 'ADMIN');
          }
        } catch {
          const profile: UserProfile = {
            id: user.uid,
            displayName: user.displayName || 'Datacenter Administrator',
            email: user.email || '',
            role: 'ADMIN',
            photoURL: user.photoURL || '',
          };
          setUserProfile(profile);
          localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));
          localStorage.setItem('adaptiveai_auth_mode', 'ADMIN');
        }
      } else {
        // If not firebase user, keep local admin or app session if already stored
        const currentSavedMode = localStorage.getItem('adaptiveai_auth_mode');
        if (!currentSavedMode || currentSavedMode === 'NONE') {
          setCurrentUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register'>('signin');

  const openLoginModal = (preferredMode: 'signin' | 'register' = 'signin') => {
    setAuthModalMode(preferredMode);
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  // Unified Dashboard Sign In
  const signIn = async (credentials?: { username: string; password: string; twoFactorCode?: string }): Promise<{ success: boolean; error?: string }> => {
    if (!credentials) {
      openLoginModal('signin');
      return { success: true };
    }
    try {
      const res = await ApiClient.loginUser({ username: credentials.username, password: credentials.password });
      if (res.error || !res.token) {
        return { success: false, error: res.error || 'Invalid credentials' };
      }

      localStorage.setItem('adaptiveai_jwt_token', res.token);
      localStorage.removeItem('adaptiveai_api_key');
      localStorage.removeItem('adaptiveai_app');

      const profile: UserProfile = {
        id: res.user?.id || 'usr_admin_01',
        displayName: res.user?.username ? res.user.username.toUpperCase() : 'CLOUD USER',
        username: res.user?.username || credentials.username,
        email: res.user?.email || `${credentials.username}@adaptiveai.cloud`,
        role: res.user?.role || 'RESEARCHER',
      };

      setUserProfile(profile);
      setAuthMode('ADMIN');
      localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));
      localStorage.setItem('adaptiveai_auth_mode', 'ADMIN');

      closeLoginModal();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to sign in to Dashboard' };
    }
  };

  // Dashboard User Registration
  const register = async (payload: { username: string; email: string; password: string }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await ApiClient.registerUser(payload);
      if (res.error || !res.token) {
        return { success: false, error: res.error || 'Registration failed' };
      }

      localStorage.setItem('adaptiveai_jwt_token', res.token);
      localStorage.removeItem('adaptiveai_api_key');
      localStorage.removeItem('adaptiveai_app');

      const profile: UserProfile = {
        id: res.user?.id || 'usr_' + Date.now(),
        displayName: res.user?.username ? res.user.username.toUpperCase() : payload.username.toUpperCase(),
        username: res.user?.username || payload.username,
        email: res.user?.email || payload.email,
        role: res.user?.role || 'RESEARCHER',
      };

      setUserProfile(profile);
      setAuthMode('ADMIN');
      localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));
      localStorage.setItem('adaptiveai_auth_mode', 'ADMIN');

      closeLoginModal();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to register account' };
    }
  };

  const signInAdmin = async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    return signIn({ username, password });
  };

  // 2. External Application login via API Key
  const signInExternalApp = async (apiKey: string): Promise<{ success: boolean; application?: Application; error?: string }> => {
    try {
      const res = await ApiClient.loginApplication(apiKey);
      if (res.error || !res.application) {
        return { success: false, error: res.error || 'Invalid or inactive Application API Key' };
      }

      const app = res.application as Application;
      localStorage.setItem('adaptiveai_api_key', apiKey.trim());
      localStorage.setItem('adaptiveai_app', JSON.stringify(app));
      localStorage.removeItem('adaptiveai_jwt_token');

      setCurrentApplication(app);
      setAuthMode('EXTERNAL_APP');
      localStorage.setItem('adaptiveai_auth_mode', 'EXTERNAL_APP');

      // Also set a simulated app profile
      const profile: UserProfile = {
        id: app.id,
        displayName: app.name,
        username: app.id,
        email: `${app.id}@client.adaptiveai.io`,
        role: 'APPLICATION_CLIENT',
      };
      setUserProfile(profile);
      localStorage.setItem('adaptiveai_user_profile', JSON.stringify(profile));

      closeLoginModal();
      return { success: true, application: app };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to authenticate Application API Key' };
    }
  };

  // 3. Google Sign In
  const signInWithGoogle = async () => {
    try {
      await loginWithGoogle();
      closeLoginModal();
    } catch (err) {
      console.error('Google Sign-in error:', err);
    }
  };

  // 4. Sign Out
  const signOut = async () => {
    try {
      await logoutUser();
    } catch {}
    localStorage.removeItem('adaptiveai_jwt_token');
    localStorage.removeItem('adaptiveai_api_key');
    localStorage.removeItem('adaptiveai_app');
    localStorage.removeItem('adaptiveai_user_profile');
    localStorage.setItem('adaptiveai_auth_mode', 'NONE');
    setCurrentUser(null);
    setUserProfile(null);
    setCurrentApplication(null);
    setAuthMode('NONE');
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        currentApplication,
        authMode,
        loading,
        isLoginModalOpen,
        authModalMode,
        setAuthModalMode,
        openLoginModal,
        closeLoginModal,
        signIn,
        register,
        signInAdmin,
        signInExternalApp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
