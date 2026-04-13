'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { XIcon, LockIcon } from 'lucide-react';
import { useAuth } from './AuthContext';
import { FormEvent, useState } from 'react';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const { signIn, signUp } = useAuth();
    const [mode, setMode] = useState<'signin' | 'signup'>('signin');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (mode === 'signin') {
                const result = await signIn(email, password);
                if (!result.success) setError(result.error || 'Failed to sign in.');
                return;
            }
            const result = await signUp(fullName, email, password);
            if (!result.success) setError(result.error || 'Failed to create account.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 20 }}
                        transition={{ type: "spring", duration: 0.5, damping: 25 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <div className="bg-black/50 backdrop-blur-md border border-white/4 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                            {/* Header */}
                            <div className="relative p-8 pb-6">
                                <button
                                    onClick={onClose}
                                    className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors"
                                >
                                    <XIcon className="w-5 h-5" />
                                </button>
                                
                                <div className="text-center">
                                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/5 mb-4 border border-white/10">
                                        <LockIcon className="w-8 h-8 text-white" />
                                    </div>
                                    <h2 className="text-2xl font-bold text-white mb-2">
                                        {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
                                    </h2>
                                    <p className="text-gray-400 text-sm">
                                        {mode === 'signin'
                                            ? 'Sign in to access your dashboard'
                                            : 'Sign up to start joining events'}
                                    </p>
                                </div>
                            </div>

                            {/* Manual Auth Form */}
                            <div className="px-8 pb-8">
                                <form onSubmit={handleSubmit} className="space-y-3">
                                    {mode === 'signup' && (
                                        <input
                                            type="text"
                                            placeholder="Full name"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            required
                                            className="w-full rounded-xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-indigo-400"
                                        />
                                    )}
                                    <input
                                        type="email"
                                        placeholder="Email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        className="w-full rounded-xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-indigo-400"
                                    />
                                    <input
                                        type="password"
                                        placeholder="Password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        minLength={6}
                                        className="w-full rounded-xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-indigo-400"
                                    />
                                    {error && (
                                        <p className="text-sm text-red-400">{error}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-indigo-600 rounded-xl py-3 px-4 text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
                                    >
                                        {loading
                                            ? 'Please wait...'
                                            : mode === 'signin'
                                            ? 'Sign In'
                                            : 'Create Account'}
                                    </button>
                                </form>

                                <button
                                    onClick={() => {
                                        setMode(mode === 'signin' ? 'signup' : 'signin');
                                        setError('');
                                    }}
                                    className="mt-4 text-sm text-indigo-300 hover:text-indigo-200 transition-colors"
                                >
                                    {mode === 'signin'
                                        ? "Don't have an account? Sign up"
                                        : 'Already have an account? Sign in'}
                                </button>

                                <div className="mt-6 text-center">
                                    <p className="text-gray-500 text-xs">
                                        By continuing, you agree to our Terms of Service and Privacy Policy
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
