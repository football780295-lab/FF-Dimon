import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, writeBatch } from 'firebase/firestore';
import { UserRole } from './types';
import { DEFAULT_PACKAGES } from './defaultPackages';
import Header from './components/Header';
import Footer from './components/Footer';
import Storefront from './components/Storefront';
import MyOrders from './components/MyOrders';
import AdminPanel from './components/AdminPanel';
import AuthModal from './components/AuthModal';
import InstallAppBanner from './components/InstallAppBanner';
import { ShieldAlert, AlertCircle } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [currentTab, setTab] = useState<'home' | 'my-orders' | 'admin'>('home');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Monitor Auth state change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthLoading(true);
      if (user) {
        setCurrentUser(user);
        setUserEmail(user.email);
        
        try {
          // Fetch user profile to check role
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          
          const checkIsAdmin = (email: string | null | undefined) => {
            if (!email) return false;
            const lower = email.toLowerCase();
            return lower === 'football780295@gmail.com' || lower === 'admin@topup.com' || lower.startsWith('admin@') || lower.includes('admin');
          };

          let role: UserRole = 'customer';
          if (userDoc.exists()) {
            role = userDoc.data().role as UserRole;
          } else {
            // Auto define admin for admin emails or specific email, otherwise customer
            role = checkIsAdmin(user.email) ? 'admin' : 'customer';
            await setDoc(userDocRef, {
              uid: user.uid,
              email: user.email || '',
              role: role,
              createdAt: new Date().toISOString()
            });
          }
          setUserRole(role);

          // Seed packages if admin is logged in and packages is empty
          if (role === 'admin') {
            seedPackagesIfEmpty();
          }

        } catch (error) {
          console.error("Error reading user profile: ", error);
          // Fallback setting
          const checkIsAdmin = (email: string | null | undefined) => {
            if (!email) return false;
            const lower = email.toLowerCase();
            return lower === 'football780295@gmail.com' || lower === 'admin@topup.com' || lower.startsWith('admin@') || lower.includes('admin');
          };
          const fallbackRole: UserRole = checkIsAdmin(user.email) ? 'admin' : 'customer';
          setUserRole(fallbackRole);
        }
      } else {
        setCurrentUser(null);
        setUserEmail(null);
        setUserRole(null);
        if (currentTab === 'my-orders' || currentTab === 'admin') {
          setTab('home');
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [currentTab]);

  // Helper function to seed packages on Firestore if empty (Admin action)
  const seedPackagesIfEmpty = async () => {
    try {
      const packagesRef = collection(db, 'packages');
      const querySnapshot = await getDocs(packagesRef);
      if (querySnapshot.empty) {
        console.log("Seeding default packages in Firestore...");
        const batch = writeBatch(db);
        DEFAULT_PACKAGES.forEach((pkg) => {
          const docRef = doc(packagesRef, pkg.id);
          batch.set(docRef, {
            name: pkg.name,
            price: pkg.price,
            type: pkg.type,
            createdAt: new Date().toISOString()
          });
        });
        await batch.commit();
        console.log("Default packages successfully seeded in Firestore!");
      }
    } catch (err) {
      console.error("Error seeding default packages: ", err);
    }
  };

  const handleAuthSuccess = (role: UserRole) => {
    setUserRole(role);
    if (role === 'admin') {
      setTab('admin');
    } else {
      setTab('home');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-slate-200 flex flex-col font-sans selection:bg-amber-500 selection:text-black">
      
      {/* Top Mobile App Installation Banner */}
      <InstallAppBanner />

      {/* Top Header */}
      <Header
        userEmail={userEmail}
        userRole={userRole}
        currentTab={currentTab}
        setTab={setTab}
        openAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col pb-16">
        {authLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-32 gap-3">
            <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">লোড হচ্ছে...</p>
          </div>
        ) : (
          <>
            {/* Storefront / Home */}
            {currentTab === 'home' && (
              <Storefront
                onOpenAuth={() => setIsAuthModalOpen(true)}
                userEmail={userEmail}
                onGoToOrders={() => setTab('my-orders')}
              />
            )}

            {/* My Orders page */}
            {currentTab === 'my-orders' && (
              <MyOrders 
                onGoToStore={() => setTab('home')} 
                openAuthModal={() => setIsAuthModalOpen(true)}
              />
            )}

            {/* Admin Panel page */}
            {currentTab === 'admin' && (
              userRole === 'admin' ? (
                <AdminPanel />
              ) : (
                <div className="max-w-md mx-auto px-4 py-24 text-center">
                  <div className="w-14 h-14 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-rose-500">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">অনুমতি নেই!</h3>
                  <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
                    এই পেজটি শুধুমাত্র অ্যাডমিনদের জন্য সুরক্ষিত। গ্রাহকদের এই পেজটি অ্যাক্সেস করার অনুমতি নেই।
                  </p>
                  <button
                    onClick={() => setTab('home')}
                    className="bg-zinc-900 hover:bg-zinc-850 text-zinc-300 font-bold text-xs py-2 px-4 rounded-xl border border-zinc-800 transition-colors cursor-pointer"
                  >
                    হোমপেজে ফিরে যান
                  </button>
                </div>
              )
            )}
          </>
        )}
      </main>

      {/* Footer & Floating Support */}
      <Footer />

      {/* Auth Modal (Login / Signup popup) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

    </div>
  );
}
