import React, { createContext, useContext, useState, useEffect } from 'react';
import { safeStorage as localStorage } from './safeStorage';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, role: UserRole, businessName?: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check local storage for active session
    const savedSession = localStorage.getItem('trader_os_session');
    if (savedSession) {
      try {
        setUser(JSON.parse(savedSession));
      } catch (err) {
        localStorage.removeItem('trader_os_session');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, _password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      // Simulate validation. If user exists in localStorage, log them in, or create a default session for the demo
      let selectedUser: User = {
        id: 'usr-92841',
        name: 'Thokozani Nkwanyana',
        email: email,
        role: 'trader',
        businessName: 'Gugulethu Spaza Traders',
      };

      // Check special email addresses for demoing different user roles
      if (email.includes('investor')) {
        selectedUser = {
          id: 'usr-investor-1',
          name: 'Sarah Mendelson',
          email,
          role: 'investor',
          businessName: 'Ubuntu Growth Fund',
        };
      } else if (email.includes('municipal') || email.includes('govt')) {
        selectedUser = {
          id: 'usr-govt-1',
          name: 'Lwazi Mkhize',
          email,
          role: 'municipal',
          businessName: 'City of Cape Town SMME Support',
        };
      } else if (email.includes('admin')) {
        selectedUser = {
          id: 'usr-admin-1',
          name: 'Antigravity Superuser',
          email,
          role: 'admin',
        };
      }

      setUser(selectedUser);
      localStorage.setItem('trader_os_session', JSON.stringify(selectedUser));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Login failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    role: UserRole,
    businessName?: string
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const newUser: User = {
        id: `usr-${Math.floor(10000 + Math.random() * 90000)}`,
        name,
        email,
        role,
        businessName: businessName || (role === 'trader' ? 'My New Township Spaza' : undefined),
      };
      setUser(newUser);
      localStorage.setItem('trader_os_session', JSON.stringify(newUser));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('trader_os_session');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
