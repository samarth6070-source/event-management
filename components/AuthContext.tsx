'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { readResponseJson } from '@/lib/read-response-json';

interface ExtendedUser {
    id: string;
    email: string;
    user_metadata: {
        isPremium?: boolean;
        is_premium?: boolean;
        full_name?: string;
        plan?: string;
    };
}

export type { ExtendedUser };

interface AuthContextType {
    isAuthModalOpen: boolean;
    openAuthModal: () => void;
    closeAuthModal: () => void;
    user: ExtendedUser | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    signUp: (fullName: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [user, setUser] = useState<ExtendedUser | null>(null);
    /** True until client has restored session from localStorage (avoids SSR hydration mismatch). */
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const raw = localStorage.getItem('authUser');
        if (raw) {
            try {
                setUser(JSON.parse(raw) as ExtendedUser);
            } catch {
                localStorage.removeItem('authUser');
            }
        }
        setLoading(false);
    }, []);

    const openAuthModal = () => setIsAuthModalOpen(true);
    const closeAuthModal = () => setIsAuthModalOpen(false);

    const signIn = async (email: string, password: string) => {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const result = await readResponseJson<{ success?: boolean; error?: string; user?: ExtendedUser }>(response);

            if (!response.ok || !result.success || !result.user) {
                return { success: false, error: result.error || 'Failed to sign in.' };
            }

            localStorage.setItem('authUser', JSON.stringify(result.user));
            setUser(result.user);
            closeAuthModal();
            return { success: true };
        } catch (error) {
            console.error('Sign in failed:', error);
            return { success: false, error: 'Failed to sign in.' };
        }
    };

    const signUp = async (fullName: string, email: string, password: string) => {
        try {
            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password }),
            });
            const result = await readResponseJson<{ success?: boolean; error?: string; user?: ExtendedUser }>(response);

            if (!response.ok || !result.success || !result.user) {
                return { success: false, error: result.error || 'Failed to create account.' };
            }

            localStorage.setItem('authUser', JSON.stringify(result.user));
            setUser(result.user);
            closeAuthModal();
            return { success: true };
        } catch (error) {
            console.error('Sign up failed:', error);
            return { success: false, error: 'Failed to create account.' };
        }
    };

    const signOut = async () => {
        localStorage.removeItem('authUser');
        setUser(null);
        router.push('/');
    };

    return (
        <AuthContext.Provider value={{ 
            isAuthModalOpen, 
            openAuthModal, 
            closeAuthModal, 
            user, 
            loading, 
            signIn,
            signUp,
            signOut 
        }}>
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
