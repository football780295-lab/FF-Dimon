import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { UserRole } from '../types';
import { LogIn, UserPlus, X, AlertCircle, Phone, Mail, Lock } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (role: UserRole) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [isLogin, setIsLogin] = useState(true);
  
  // Input states
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setLoading(false);
      setPhone('');
      setEmail('');
      setPassword('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Utility to register or fetch user profile in Firestore
  const handleUserSetup = async (user: any, customPhone?: string) => {
    const checkIsAdmin = (emailStr: string | null | undefined) => {
      if (!emailStr) return false;
      const lower = emailStr.toLowerCase();
      return lower === 'football780295@gmail.com' || lower === 'admin@topup.com' || lower.startsWith('admin@') || lower.includes('admin');
    };

    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    
    let role: UserRole = 'customer';
    if (userDoc.exists()) {
      role = userDoc.data().role as UserRole;
    } else {
      role = checkIsAdmin(user.email) ? 'admin' : 'customer';
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email || '',
        phoneNumber: customPhone || user.phoneNumber || '',
        displayName: user.displayName || '',
        role: role,
        createdAt: new Date().toISOString()
      });
    }
    return role;
  };

  // Google Sign-In
  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const role = await handleUserSetup(result.user);
      onAuthSuccess(role);
      onClose();
    } catch (err: any) {
      console.error("Google Sign-In Error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('গুগল সাইন-ইন উইন্ডো বন্ধ করা হয়েছে।');
      } else if (err.code === 'auth/cancelled-popup-request') {
        setError('অনুরোধটি বাতিল করা হয়েছে।');
      } else {
        setError(err.message || 'গুগল দিয়ে লগইন করা সম্ভব হয়নি।');
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper to format phone to standard email for Firebase
  const formatPhoneToEmail = (rawPhone: string) => {
    // Strip non-digit characters except +
    let cleaned = rawPhone.replace(/[^\d]/g, '');
    if (cleaned.startsWith('880')) {
      cleaned = '0' + cleaned.substring(3);
    }
    if (cleaned.length < 10) {
      throw new Error('দয়া করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 01712345678)');
    }
    return {
      phoneNum: cleaned,
      emailEquivalent: `${cleaned}@topup.com`
    };
  };

  // Submit Handler for Phone + Password
  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!phone.trim()) {
        throw new Error('দয়া করে আপনার মোবাইল নম্বরটি লিখুন।');
      }
      if (!password || password.length < 6) {
        throw new Error('পাসওয়ার্ডটি অবশ্যই অন্তত ৬ অক্ষরের হতে হবে।');
      }

      const { phoneNum, emailEquivalent } = formatPhoneToEmail(phone);

      if (isLogin) {
        // Sign in with phone email equivalent
        const userCredential = await signInWithEmailAndPassword(auth, emailEquivalent, password);
        const role = await handleUserSetup(userCredential.user, phoneNum);
        onAuthSuccess(role);
        onClose();
      } else {
        // Create user with phone email equivalent
        const userCredential = await createUserWithEmailAndPassword(auth, emailEquivalent, password);
        const role = await handleUserSetup(userCredential.user, phoneNum);
        onAuthSuccess(role);
        onClose();
      }
    } catch (err: any) {
      console.error("Phone Auth Error:", err);
      let errMsg = 'একটি সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        errMsg = 'ভুল মোবাইল নম্বর অথবা পাসওয়ার্ড দেওয়া হয়েছে।';
      } else if (err.code === 'auth/email-already-in-use') {
        errMsg = 'এই মোবাইল নম্বরটি দিয়ে ইতিমধ্যেই অ্যাকাউন্ট খোলা রয়েছে। লগইন করুন।';
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Submit Handler for Email + Password
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email.trim()) {
        throw new Error('দয়া করে আপনার ইমেইল এড্রেসটি লিখুন।');
      }
      if (!password || password.length < 6) {
        throw new Error('পাসওয়ার্ডটি অবশ্যই অন্তত ৬ অক্ষরের হতে হবে।');
      }

      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const role = await handleUserSetup(userCredential.user);
        onAuthSuccess(role);
        onClose();
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const role = await handleUserSetup(userCredential.user);
        onAuthSuccess(role);
        onClose();
      }
    } catch (err: any) {
      console.error("Email Auth Error:", err);
      let errMsg = 'একটি সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        errMsg = 'ভুল ইমেইল অথবা পাসওয়ার্ড দেওয়া হয়েছে।';
      } else if (err.code === 'auth/email-already-in-use') {
        errMsg = 'এই ইমেইলটি দিয়ে ইতিমধ্যেই অ্যাকাউন্ট খোলা রয়েছে। লগইন করুন।';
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
      <div className="relative w-full max-w-md bg-zinc-900 border border-amber-500/30 rounded-2xl p-6 md:p-8 shadow-2xl shadow-amber-500/10 transition-all duration-300 transform scale-100 max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center mb-5">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-2.5">
            {authMethod === 'phone' ? (
              <Phone className="w-6 h-6 text-amber-500" />
            ) : isLogin ? (
              <LogIn className="w-6 h-6 text-amber-500" />
            ) : (
              <UserPlus className="w-6 h-6 text-amber-500" />
            )}
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-white text-center">
            {isLogin ? 'লগইন করুন' : 'নতুন অ্যাকাউন্ট তৈরি করুন'}
          </h3>
          <p className="text-xs md:text-sm text-zinc-400 mt-1 text-center">
            {isLogin 
              ? 'ডায়মন্ড টপ-আপ অর্ডার করতে আপনার অ্যাকাউন্টে লগইন করুন' 
              : 'সহজে অর্ডার করতে আজই অ্যাকাউন্ট তৈরি করুন'}
          </p>
        </div>

        {/* Quick Google Sign-In Button */}
        <div className="mb-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500/50 text-white font-medium py-2.5 px-4 rounded-xl text-sm transition-all flex items-center justify-center gap-3 cursor-pointer shadow-md"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Google দিয়ে এক ক্লিকে লগইন
          </button>
        </div>

        {/* Divider */}
        <div className="relative flex py-1.5 items-center mb-4">
          <div className="flex-grow border-t border-zinc-800"></div>
          <span className="flex-shrink mx-3 text-xs text-zinc-500 uppercase font-semibold">অথবা</span>
          <div className="flex-grow border-t border-zinc-800"></div>
        </div>

        {/* Method Switcher Tabs */}
        <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 mb-4">
          <button
            type="button"
            onClick={() => {
              setAuthMethod('phone');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              authMethod === 'phone' 
                ? 'bg-amber-500 text-black shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            মোবাইল নম্বর ও পাসওয়ার্ড
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMethod('email');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              authMethod === 'email' 
                ? 'bg-amber-500 text-black shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            ইমেইল ও পাসওয়ার্ড
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/50 border border-red-500/40 rounded-xl flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form: Phone + Password */}
        {authMethod === 'phone' && (
          <form onSubmit={handlePhoneAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                মোবাইল নম্বর
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-sm text-amber-500 font-bold font-mono">
                  +88
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-xl py-2.5 pl-14 pr-3.5 text-sm text-white focus:outline-none transition-colors font-mono tracking-wider"
                  placeholder="01712345678"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white focus:outline-none transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all focus:outline-none flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-600/20 disabled:opacity-50"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {isLogin ? 'মোবাইল নম্বর দিয়ে লগইন' : 'মোবাইল নম্বর দিয়ে সাইন আপ'}
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
                className="text-xs text-amber-500 hover:text-amber-400 transition-colors focus:outline-none font-medium"
              >
                {isLogin ? 'অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট তৈরি করুন' : 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন'}
              </button>
            </div>
          </form>
        )}

        {/* Form: Email + Password */}
        {authMethod === 'email' && (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                ইমেইল অ্যাড্রেস
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-xl py-2.5 px-3.5 text-sm text-white focus:outline-none transition-colors"
                placeholder="example@gmail.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white focus:outline-none transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all focus:outline-none flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-600/20 disabled:opacity-50"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {isLogin ? 'ইমেইল দিয়ে লগইন' : 'ইমেইল দিয়ে সাইন আপ'}
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
                className="text-xs text-amber-500 hover:text-amber-400 transition-colors focus:outline-none font-medium"
              >
                {isLogin ? 'অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট তৈরি করুন' : 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
