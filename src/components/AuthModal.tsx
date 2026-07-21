import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { UserRole } from '../types';
import { LogIn, UserPlus, X, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (role: UserRole) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;
        
        // Fetch or create user profile
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        let role: UserRole = 'customer';
        if (userDoc.exists()) {
          role = userDoc.data().role as UserRole;
        } else {
          // Fallback check for admin
          role = user.email === 'football780295@gmail.com' ? 'admin' : 'customer';
          await setDoc(userDocRef, {
            uid: user.uid,
            email: user.email || '',
            role: role,
            createdAt: new Date().toISOString()
          });
        }
        
        onAuthSuccess(role);
        onClose();
      } else {
        // Sign Up
        if (password.length < 6) {
          throw new Error('পাসওয়ার্ডটি অবশ্যই অন্তত ৬ অক্ষরের হতে হবে।');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;
        
        // Define role. User email 'football780295@gmail.com' is automatically admin
        const role: UserRole = user.email === 'football780295@gmail.com' ? 'admin' : 'customer';
        
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, {
          uid: user.uid,
          email: user.email || '',
          role: role,
          createdAt: new Date().toISOString()
        });

        onAuthSuccess(role);
        onClose();
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = 'একটি ত্রুটি ঘটেছে। আবার চেষ্টা করুন।';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        errMsg = 'ভুল ইমেইল অথবা পাসওয়ার্ড দেওয়া হয়েছে।';
      } else if (err.code === 'auth/email-already-in-use') {
        errMsg = 'এই ইমেইলটি ইতিমধ্যেই নিবন্ধিত রয়েছে।';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'দয়া করে একটি সঠিক ইমেইল আইডি দিন।';
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Content Container */}
      <div className="relative w-full max-w-md bg-zinc-900 border border-amber-500/30 rounded-2xl p-6 md:p-8 shadow-2xl shadow-amber-500/10 transition-all duration-300 transform scale-100">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3">
            {isLogin ? (
              <LogIn className="w-6 h-6 text-amber-500" />
            ) : (
              <UserPlus className="w-6 h-6 text-amber-500" />
            )}
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-white text-center">
            {isLogin ? 'লগইন করুন' : 'অ্যাকাউন্ট তৈরি করুন'}
          </h3>
          <p className="text-xs md:text-sm text-zinc-400 mt-1 text-center">
            {isLogin ? 'ডায়মন্ড টপ-আপ অর্ডার করতে আপনার অ্যাকাউন্টে লগইন করুন' : 'সহজে অর্ডার করতে আজই অ্যাকাউন্ট তৈরি করুন'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 rounded-lg flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
              ইমেইল অ্যাড্রেস
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-lg py-2.5 px-3.5 text-sm text-white focus:outline-none transition-colors"
              placeholder="example@gmail.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
              পাসওয়ার্ড
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-lg py-2.5 px-3.5 text-sm text-white focus:outline-none transition-colors"
              placeholder="••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold py-2.5 rounded-lg text-sm transition-all focus:outline-none flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {isLogin ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {isLogin ? 'লগইন' : 'অ্যাকাউন্ট তৈরি'}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-xs text-amber-500 hover:text-amber-400 transition-colors focus:outline-none"
          >
            {isLogin ? 'অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট তৈরি করুন' : 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
