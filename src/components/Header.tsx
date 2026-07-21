import { useState } from 'react';
import { User, LogIn, LogOut, ShieldAlert, LayoutDashboard, Menu, X, ShoppingBag } from 'lucide-react';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { UserRole } from '../types';

interface HeaderProps {
  userEmail: string | null;
  userRole: UserRole | null;
  currentTab: 'home' | 'my-orders' | 'admin';
  setTab: (tab: 'home' | 'my-orders' | 'admin') => void;
  openAuthModal: () => void;
}

export default function Header({ 
  userEmail, 
  userRole, 
  currentTab, 
  setTab, 
  openAuthModal 
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setTab('home');
      setMobileMenuOpen(false);
    } catch (error) {
      console.error("Logout error: ", error);
    }
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-zinc-900/50 backdrop-blur-md shadow-lg">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-full">
          
          {/* Logo & Brand */}
          <div 
            onClick={() => { setTab('home'); setMobileMenuOpen(false); }}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)] transition-transform duration-300 group-hover:scale-105">
              <svg className="w-6 h-6 text-black" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z"/>
              </svg>
            </div>
            <div>
              <span className="text-lg md:text-xl font-black tracking-tighter text-white uppercase">
                FF <span className="text-amber-500">TOP-UP</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] text-slate-500 tracking-wider">
                BD
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              onClick={() => setTab('home')}
              className={`transition-colors cursor-pointer pb-1 ${
                currentTab === 'home'
                  ? 'text-amber-500 border-b-2 border-amber-500'
                  : 'hover:text-white'
              }`}
            >
              হোমপেজ
            </button>

            {userEmail && (
              <button
                onClick={() => setTab('my-orders')}
                className={`transition-colors cursor-pointer pb-1 flex items-center gap-1.5 ${
                  currentTab === 'my-orders'
                    ? 'text-amber-500 border-b-2 border-amber-500'
                    : 'hover:text-white'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                অর্ডার হিস্টোরি
              </button>
            )}

            {userRole === 'admin' && (
              <button
                onClick={() => setTab('admin')}
                className={`transition-colors cursor-pointer pb-1 flex items-center gap-1.5 ${
                  currentTab === 'admin'
                    ? 'text-amber-500 border-b-2 border-amber-500'
                    : 'hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                অ্যাডমিন
              </button>
            )}
          </nav>

          {/* Desktop User Actions */}
          <div className="hidden md:flex items-center gap-4">
            {userEmail ? (
              <div className="flex items-center gap-3 bg-zinc-900 border border-white/5 rounded-xl py-1.5 px-3.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-800 flex items-center justify-center">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
                <div className="text-left">
                  <span className="block text-xs font-semibold text-slate-200 max-w-[120px] truncate" title={userEmail}>
                    {userEmail}
                  </span>
                  <span className="block text-[9px] uppercase font-bold tracking-wider text-amber-500">
                    {userRole === 'admin' ? 'অ্যাডমিন' : 'গ্রাহক'}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="ml-2 text-slate-400 hover:text-red-400 transition-colors cursor-pointer p-1"
                  title="লগআউট করুন"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={openAuthModal}
                className="px-5 py-2 bg-zinc-800 border border-white/10 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-zinc-700 text-white transition-colors cursor-pointer"
              >
                লগইন / সাইনআপ
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            {userEmail && (
              <div className="text-zinc-500 text-[11px] font-bold py-1 px-2.5 bg-zinc-900 border border-zinc-800 rounded-lg">
                {userRole === 'admin' ? 'অ্যাডমিন' : 'লগইন আছেন'}
              </div>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-zinc-400 hover:text-white transition-colors p-2 rounded-lg border border-zinc-900 bg-zinc-950 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-zinc-950 border-b border-zinc-900 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="px-4 pt-2 pb-6 space-y-3">
            <button
              onClick={() => { setTab('home'); setMobileMenuOpen(false); }}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                currentTab === 'home'
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              হোম
            </button>

            {userEmail && (
              <button
                onClick={() => { setTab('my-orders'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                  currentTab === 'my-orders'
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                আমার অর্ডারসমূহ
              </button>
            )}

            {userRole === 'admin' && (
              <button
                onClick={() => { setTab('admin'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                  currentTab === 'admin'
                    ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                    : 'text-zinc-400 hover:text-orange-400'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                অ্যাডমিন প্যানেল
              </button>
            )}

            <div className="pt-4 border-t border-zinc-900">
              {userEmail ? (
                <div className="space-y-3">
                  <div className="px-4 py-2 bg-zinc-900 rounded-xl border border-zinc-800 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 font-bold">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-xs font-semibold text-zinc-300 truncate max-w-[180px]">
                        {userEmail}
                      </span>
                      <span className="block text-[9px] uppercase font-bold tracking-wider text-amber-500">
                        {userRole === 'admin' ? 'অ্যাডমিন' : 'গ্রাহক'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full bg-red-950/40 border border-red-500/20 text-red-400 font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-red-900/20 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    লগআউট করুন
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { openAuthModal(); setMobileMenuOpen(false); }}
                  className="w-full bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold text-sm px-4 py-3 rounded-xl transition-all shadow-md text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  লগইন / সাইনআপ করুন
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
