import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, onSnapshot, query, orderBy, where, doc, getDoc } from 'firebase/firestore';
import { Package, PaymentMethod, Order } from '../types';
import { DEFAULT_PACKAGES } from '../defaultPackages';
import { Gem, CreditCard, Send, Plus, Minus, Check, HelpCircle, Phone, ArrowRight, UserCheck, Smartphone, Copy } from 'lucide-react';

interface StorefrontProps {
  onOpenAuth: () => void;
  userEmail: string | null;
  onGoToOrders: () => void;
}

export default function Storefront({ onOpenAuth, userEmail, onGoToOrders }: StorefrontProps) {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'diamond' | 'membership'>('all');
  
  // Checkout Form States
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [playerUid, setPlayerUid] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [transactionId, setTransactionId] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);

  const handleCopyNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedNumber(true);
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  // Monitor Auth state reactively inside Storefront
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const checkIsAdmin = (email: string | null | undefined) => {
          if (!email) return false;
          const lower = email.toLowerCase();
          return lower === 'football780295@gmail.com' || lower === 'admin@topup.com' || lower.startsWith('admin@') || lower.includes('admin');
        };

        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setIsAdmin(userDoc.data().role === 'admin');
          } else {
            setIsAdmin(checkIsAdmin(user.email));
          }
        } catch (err) {
          console.error("Error checking admin status in Storefront: ", err);
          setIsAdmin(checkIsAdmin(user.email));
        }
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Fetch recent orders securely matching security rules
  useEffect(() => {
    if (!currentUser) {
      setRecentOrders([]);
      return;
    }

    const ordersRef = collection(db, 'orders');
    // If admin, we query all orders; if customer, we query only our own to avoid permission errors
    const q = isAdmin 
      ? query(ordersRef) 
      : query(ordersRef, where('customerUid', '==', currentUser.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: any[] = [];
      snapshot.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() });
      });
      // Sort in memory by createdAt descending to avoid needing complex composite index configurations
      fetched.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      setRecentOrders(fetched.slice(0, 3));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return () => unsubscribe();
  }, [currentUser, isAdmin]);

  // Fetch packages from Firestore
  useEffect(() => {
    const packagesRef = collection(db, 'packages');
    const q = query(packagesRef, orderBy('price', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Package[] = [];
      snapshot.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() } as Package);
      });
      
      // If Firestore is empty, use DEFAULT_PACKAGES as fallback
      if (fetched.length === 0) {
        const fallbacks = DEFAULT_PACKAGES.map(pkg => ({
          ...pkg,
          createdAt: new Date().toISOString()
        })) as Package[];
        setPackages(fallbacks);
      } else {
        setPackages(fetched);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching packages, using fallback: ", error);
      const fallbacks = DEFAULT_PACKAGES.map(pkg => ({
        ...pkg,
        createdAt: new Date().toISOString()
      })) as Package[];
      setPackages(fallbacks);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSelectPackage = (pkg: Package) => {
    setSelectedPackage(pkg);
    setQuantity(1);
    setFormError('');
    setOrderSuccess(null);
    // Smooth scroll to form on mobile
    setTimeout(() => {
      document.getElementById('checkout-form-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleQuantityChange = (val: number) => {
    if (val < 1) return;
    setQuantity(val);
  };

  const validateForm = () => {
    if (!playerUid.trim()) {
      return 'অনুগ্রহ করে আপনার ফ্রি ফায়ার প্লেয়ার UID দিন।';
    }
    if (playerUid.trim().length < 5 || playerUid.trim().length > 15 || !/^\d+$/.test(playerUid.trim())) {
      return 'প্লেয়ার UID সাধারণত ৫ থেকে ১৫ সংখ্যার আইডি হয়ে থাকে। দয়া করে সঠিক প্লেয়ার UID দিন।';
    }
    if (!customerPhone.trim()) {
      return 'অর্ডার সংক্রান্ত যোগাযোগের জন্য একটি সচল ফোন নম্বর দিন।';
    }
    if (!/^01[3-9]\d{8}$/.test(customerPhone.trim())) {
      return 'দয়া করে একটি সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 01712345678)।';
    }
    if (!transactionId.trim()) {
      return 'পেমেন্ট করার পর বিকাশ বা নগদ থেকে পাওয়া ট্রানজেকশন আইডি (Transaction ID) এখানে লিখুন।';
    }
    if (transactionId.trim().length < 6) {
      return 'দয়া করে একটি সঠিক ট্রানজেকশন আইডি দিন।';
    }
    return '';
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!auth.currentUser) {
      onOpenAuth();
      return;
    }

    if (!selectedPackage) {
      setFormError('দয়া করে একটি ডায়মন্ড প্যাকেজ সিলেক্ট করুন।');
      return;
    }

    const error = validateForm();
    if (error) {
      setFormError(error);
      return;
    }

    setSubmitting(true);

    try {
      const orderId = 'ORD' + Math.floor(100000 + Math.random() * 900000);
      const ordersRef = collection(db, 'orders');

      const newOrder: Omit<Order, 'id'> = {
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        price: selectedPackage.price,
        playerUid: playerUid.trim(),
        quantity: quantity,
        customerPhone: customerPhone.trim(),
        paymentMethod: paymentMethod,
        transactionId: transactionId.trim().toUpperCase(),
        status: 'Pending',
        createdAt: new Date().toISOString(),
        customerUid: auth.currentUser.uid,
        customerEmail: auth.currentUser.email || ''
      };

      await addDoc(ordersRef, newOrder);
      setOrderSuccess(orderId);
      
      // Clear Form
      setPlayerUid('');
      setQuantity(1);
      setCustomerPhone('');
      setTransactionId('');
      setSelectedPackage(null);
    } catch (err: any) {
      console.error("Order submission error: ", err);
      setFormError('অর্ডার সাবমিট করতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPackages = packages.filter(pkg => {
    if (filterType === 'all') return true;
    return pkg.type === filterType;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Banner/Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/10 rounded-3xl p-6 sm:p-8 md:p-12 mb-12 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 rounded-full bg-orange-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-64 h-64 rounded-full bg-amber-600/10 blur-3xl" />
        
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 py-1 px-3.5 rounded-full text-xs font-bold text-amber-500 mb-4 tracking-wide uppercase">
            🔥 সেরা রেটে সেরা সার্ভিস
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-wide uppercase leading-tight">
            ইন-গেম ডায়মন্ড <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">টপ-আপ করুন</span> ইনস্ট্যান্টলি
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm md:text-base mt-4 leading-relaxed font-semibold">
            আপনার ফ্রি ফায়ার প্লেয়ার UID ব্যবহার করে অর্ডার করুন। বিকাশ বা নগদ সেন্ড মানি করুন এবং ৫ থেকে ১৫ মিনিটের মধ্যে ডায়মন্ড বুঝে নিন।
          </p>
          
          <div className="flex flex-wrap gap-4 mt-8">
            <div className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800/80 py-2 px-4 rounded-xl">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-zinc-300">ডেলিভারি চালু আছে</span>
            </div>
            <div className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800/80 py-2 px-4 rounded-xl">
              <span className="text-xs font-extrabold text-amber-500">৫ - ১৫ মিনিট</span>
              <span className="text-xs font-bold text-zinc-400">গড় ডেলিভারি সময়</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Packages Grid Block (Left 8 cols on desktop) */}
        <div className="lg:col-span-7 xl:col-span-8">
          
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">ডায়মন্ড প্যাকেজ নির্বাচন করুন</h2>
              <p className="text-xs sm:text-sm text-slate-500">আপনার পছন্দের ডায়মন্ড বা মেম্বারশিপ প্যাকেজটি বেছে নিন</p>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-amber-500/10 text-amber-500 text-[10px] font-bold rounded uppercase border border-amber-500/20">ফাস্ট ডেলিভারি</span>
            </div>
          </div>

          {/* Tabs Filter */}
          <div className="flex gap-2 mb-6 border-b border-white/10 pb-4 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                filterType === 'all'
                  ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                  : 'bg-zinc-800 text-slate-400 border border-white/10 hover:bg-zinc-700'
              }`}
            >
              সকল প্যাকেজ
            </button>
            <button
              onClick={() => setFilterType('diamond')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                filterType === 'diamond'
                  ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                  : 'bg-zinc-800 text-slate-400 border border-white/10 hover:bg-zinc-700'
              }`}
            >
              💎 ডায়মন্ড প্যাকেজ
            </button>
            <button
              onClick={() => setFilterType('membership')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                filterType === 'membership'
                  ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                  : 'bg-zinc-800 text-slate-400 border border-white/10 hover:bg-zinc-700'
              }`}
            >
              👑 মেম্বারশিপ
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-10 h-10 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-bold">প্যাকেজসমূহ লোড হচ্ছে...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredPackages.map((pkg, index) => {
                const isSelected = selectedPackage?.id === pkg.id;
                
                // Determine a custom color theme for each membership package
                let membershipBg = "bg-zinc-900 border border-white/5";
                if (pkg.type === 'membership') {
                  const nameLower = pkg.name.toLowerCase();
                  if (nameLower.includes('lite') || index % 3 === 0) {
                    membershipBg = isSelected 
                      ? "bg-gradient-to-br from-indigo-900/45 to-zinc-900 border-2 border-indigo-500 ring-4 ring-indigo-500/15"
                      : "bg-gradient-to-br from-indigo-900/25 to-zinc-900 border border-white/5 hover:border-indigo-500/50";
                  } else if (nameLower.includes('monthly') || index % 3 === 2) {
                    membershipBg = isSelected
                      ? "bg-gradient-to-br from-purple-900/45 to-zinc-900 border-2 border-purple-500 ring-4 ring-purple-500/15"
                      : "bg-gradient-to-br from-purple-900/25 to-zinc-900 border border-white/5 hover:border-purple-500/50";
                  } else {
                    membershipBg = isSelected
                      ? "bg-gradient-to-br from-amber-900/45 to-zinc-900 border-2 border-amber-500 ring-4 ring-amber-500/15"
                      : "bg-gradient-to-br from-amber-900/25 to-zinc-900 border border-white/5 hover:border-amber-500/50";
                  }
                } else {
                  membershipBg = isSelected
                    ? "bg-zinc-900 border-2 border-amber-500 ring-4 ring-amber-500/10"
                    : "bg-zinc-900 border border-white/5 hover:border-amber-500/50";
                }

                return (
                  <div
                    key={pkg.id}
                    onClick={() => handleSelectPackage(pkg)}
                    className={`relative overflow-hidden rounded-xl p-4 transition-all duration-300 cursor-pointer group flex flex-col justify-between h-32 ${membershipBg}`}
                  >
                    {/* Glow effect on hover */}
                    <div className="absolute -right-2 -top-2 w-12 h-12 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/15 transition-all duration-500"></div>
                    
                    {index === 1 && pkg.type === 'diamond' && (
                      <div className="absolute top-0 right-0 bg-amber-500 text-black text-[8px] px-2 py-0.5 font-bold rounded-bl-lg uppercase tracking-wider">BEST</div>
                    )}

                    <div className="flex flex-col items-center justify-center flex-1 gap-2 relative z-10">
                      <span className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-1">
                        {pkg.name.replace(/ডায়মন্ড|ডায়মন্ড|Diamond/gi, '').trim() || pkg.name} 
                        {pkg.type !== 'membership' && <span className="text-amber-500 text-base">💎</span>}
                      </span>
                      {pkg.type === 'membership' && (
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest text-center">
                          Membership
                        </span>
                      )}
                    </div>

                    <div className="text-center border-t border-white/5 pt-2 relative z-10">
                      <span className="text-sm font-bold text-slate-300">৳ {pkg.price}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Checkout Form Block (Right 4 cols on desktop) */}
        <div id="checkout-form-section" className="lg:col-span-5 xl:col-span-4">
          
          {orderSuccess ? (
            <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-400">
                <Check className="w-7 h-7 stroke-[3px]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">অর্ডার সফল হয়েছে!</h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-1 font-semibold">আপনার অর্ডার আইডি:</p>
              <span className="inline-block bg-black border border-white/10 text-amber-500 font-black text-sm px-4 py-1.5 rounded-xl tracking-wider mb-5">
                #{orderSuccess}
              </span>
              <p className="text-xs text-zinc-300 leading-relaxed mb-6 font-medium">
                পরবর্তী ৫-১৫ মিনিটের মধ্যে আপনার গেমে ডায়মন্ড পাঠিয়ে দেওয়া হবে। ট্রানজেকশন আইডি ভেরিফাই করতে কিছুক্ষণ সময় লাগতে পারে। অর্ডার স্ট্যাটাস দেখতে নিচের বাটনে ক্লিক করুন।
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={onGoToOrders}
                  className="w-full bg-amber-500 text-black font-black py-3 rounded-lg hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 text-xs uppercase tracking-wider cursor-pointer"
                >
                  আমার অর্ডার হিস্টোরি দেখুন
                </button>
                <button
                  onClick={() => {
                    setOrderSuccess(null);
                    setSelectedPackage(null);
                  }}
                  className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all border border-white/5 cursor-pointer"
                >
                  নতুন অর্ডার করুন
                </button>
              </div>
            </div>
          ) : selectedPackage ? (
            <div className="bg-zinc-900 rounded-2xl p-6 border border-white/10 shadow-xl relative">
              <h3 className="text-lg font-bold text-white mb-4 border-l-4 border-amber-500 pl-3">অর্ডার কনফার্ম করুন</h3>
              
              <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4 bg-black/30 p-3 rounded-lg">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">সিলেক্টেড প্যাকেজ</span>
                  <h3 className="text-sm font-extrabold text-amber-500 mt-0.5">{selectedPackage.name}</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">দাম</span>
                  <span className="text-sm font-black text-white block mt-0.5">৳ {selectedPackage.price}</span>
                </div>
              </div>

              {/* Payment Instructions & Copyable Number (Moved to Top) */}
              <div className="bg-gradient-to-br from-amber-500/10 via-black to-zinc-900 border-2 border-amber-500/30 p-4 rounded-xl text-xs md:text-sm leading-relaxed mb-6 shadow-lg">
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-amber-500/20">
                  <span className="text-xs uppercase font-extrabold text-amber-400 tracking-wider flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-amber-400" />
                    পেমেন্ট ইনস্ট্রাকশন ({paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} Personal)
                  </span>
                  <span className="text-[11px] font-bold text-slate-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                    Send Money
                  </span>
                </div>

                <p className="text-slate-300 font-medium text-xs md:text-sm">
                  প্রথমে নিচে দেওয়া নম্বরে <strong className="text-amber-400 font-extrabold">Send Money</strong> করুন:
                </p>
                
                {/* Number Box with Copy Button */}
                <div className="flex items-center justify-between bg-black/80 p-3.5 rounded-xl border border-amber-500/40 my-3 shadow-inner">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">পার্সোনাল নম্বর:</span>
                    <span className="text-xl md:text-2xl font-black text-amber-400 font-mono tracking-widest select-all">
                      01634102999
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyNumber('01634102999')}
                    className={`px-3.5 py-2 rounded-lg font-bold text-xs md:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                      copiedNumber 
                        ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 scale-105' 
                        : 'bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/20'
                    }`}
                  >
                    {copiedNumber ? (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" /> কপি হয়েছে!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" /> কপি করুন
                      </>
                    )}
                  </button>
                </div>

                <div className="text-xs md:text-sm text-slate-300 space-y-1.5 border-t border-white/5 pt-2 mt-1">
                  <p className="flex justify-between items-center">
                    <span>সর্বমোট টাকা পাঠাতে হবে:</span>
                    <span className="text-amber-400 font-black text-sm md:text-base">৳ {selectedPackage.price * quantity}</span>
                  </p>
                  <p className="text-[11px] md:text-xs text-slate-400">
                    টাকা পাঠানোর পর নিচের ফর্মে আপনার Player UID, মোবাইল নম্বর এবং Transaction ID বসিয়ে সাবমিট করুন।
                  </p>
                </div>
              </div>

              {formError && (
                <div className="mb-5 p-3.5 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-200">
                  {formError}
                </div>
              )}

              <form onSubmit={handleOrderSubmit} className="space-y-4">
                
                {/* Player UID */}
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1.5">
                    Player UID <span className="text-amber-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={playerUid}
                    onChange={(e) => setPlayerUid(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-black border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-700 outline-none focus:border-amber-500/50 tracking-widest font-mono font-bold"
                    placeholder="Ex: 123456789"
                  />
                  <span className="block text-[10px] text-slate-500 mt-1 font-medium">ইন-গেম প্রোফাইল থেকে প্লেয়ার আইডিটি কপি করে দিন।</span>
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1.5">
                    প্যাকেজের পরিমাণ <span className="text-amber-500">*</span>
                  </label>
                  <div className="flex items-center bg-black border border-white/10 rounded-lg p-1 max-w-[140px]">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(quantity - 1)}
                      className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex-1 text-center text-sm font-bold text-white">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(quantity + 1)}
                      className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Customer Phone */}
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1.5">
                    মোবাইল নম্বর <span className="text-amber-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-black border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-700 outline-none focus:border-amber-500/50 font-bold"
                    placeholder="Ex: 01712345678"
                  />
                </div>

                {/* Payment Method Tabs */}
                <div className="pt-2">
                  <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1.5">
                    পেমেন্ট মেথড <span className="text-amber-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bkash')}
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-lg bg-[#E2136E] text-white font-bold text-sm select-none border transition-all cursor-pointer ${
                        paymentMethod === 'bkash' ? 'ring-2 ring-white/40 shadow-lg border-white/10' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className="w-5 h-5 bg-white rounded-full flex items-center justify-center text-[#E2136E] text-[10px] font-black">b</span> bKash
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('nagad')}
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-lg bg-[#F16522] text-white font-bold text-sm select-none border transition-all cursor-pointer ${
                        paymentMethod === 'nagad' ? 'ring-2 ring-white/40 shadow-lg border-white/10' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className="w-5 h-5 bg-white rounded-full flex items-center justify-center text-[#F16522] text-[10px] font-black">n</span> Nagad
                    </button>
                  </div>
                </div>

                {/* Transaction ID */}
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1.5">
                    Transaction ID <span className="text-amber-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full bg-black border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-700 outline-none focus:border-amber-500/50 tracking-widest font-mono font-bold"
                    placeholder="Transaction ID"
                  />
                </div>

                {/* Auth Check & Submit Button */}
                <div className="pt-2">
                  {userEmail ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-amber-500 text-black font-black py-3 rounded-lg hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 text-xs uppercase tracking-wider font-bold cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? (
                        <span className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      ) : (
                        `অর্ডার সাবমিট করুন (৳ ${selectedPackage.price * quantity})`
                      )}
                    </button>
                  ) : (
                    <div className="text-center p-3.5 bg-black/40 border border-white/5 rounded-xl">
                      <p className="text-[11px] text-slate-400 mb-3 font-semibold">অর্ডারটি কনফার্ম করতে প্রথমে লগইন করা আবশ্যক।</p>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="px-5 py-2 bg-zinc-800 border border-white/10 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-zinc-700 text-white transition-colors cursor-pointer"
                      >
                        লগইন / সাইনআপ
                      </button>
                    </div>
                  )}
                </div>

              </form>
            </div>
          ) : (
            <div className="bg-zinc-900 border border-white/5 rounded-2xl p-6 text-center shadow-xl flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-12 h-12 bg-black border border-white/5 rounded-xl flex items-center justify-center mb-4 text-amber-500 animate-bounce">
                <Smartphone className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white mb-1.5">কোনো প্যাকেজ সিলেক্ট করা নেই!</h4>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed font-semibold">বাম পাশের তালিকা থেকে আপনার কাঙ্ক্ষিত ডায়মন্ড বা মেম্বারশিপ প্যাকেজটি সিলেক্ট করে সহজেই অর্ডার সম্পন্ন করুন।</p>
            </div>
          )}

          {/* Recent Activity / Status */}
          <div className="mt-5 bg-zinc-900/50 rounded-2xl p-4 border border-white/5">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">সাম্প্রতিক অর্ডার</h4>
            <div className="space-y-2">
              {recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <div key={order.id} className="flex justify-between items-center p-2 rounded bg-black/20">
                    <div className="flex flex-col text-left">
                      <span className="text-xs text-white font-bold">
                        {order.packageName.replace(/ডায়মন্ড|ডায়মন্ড|Diamond/gi, '').trim()} 💎 (UID: {order.playerUid ? `${order.playerUid.slice(0, 3)}***${order.playerUid.slice(-2)}` : 'N/A'})
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {order.createdAt ? new Date(order.createdAt).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${
                      order.status === 'Delivered' 
                        ? 'bg-green-500/10 text-green-500' 
                        : order.status === 'Cancelled'
                        ? 'bg-rose-500/10 text-rose-500'
                        : 'bg-amber-500/10 text-amber-500 animate-pulse'
                    }`}>
                      {order.status === 'Delivered' ? 'Delivered' : order.status === 'Cancelled' ? 'Cancelled' : 'Pending'}
                    </span>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex justify-between items-center p-2 rounded bg-black/20">
                    <div className="flex flex-col text-left">
                      <span className="text-xs text-white font-bold">১১৫ 💎 (UID: 728***31)</span>
                      <span className="text-[10px] text-slate-500 font-medium">২ মিনিট আগে</span>
                    </div>
                    <span className="px-2 py-0.5 bg-green-500/10 text-green-500 text-[10px] font-bold rounded uppercase">Delivered</span>
                  </div>
                  <div className="flex justify-between items-center p-2 rounded bg-black/20">
                    <div className="flex flex-col text-left">
                      <span className="text-xs text-white font-bold">২৪০ 💎 (UID: 912***09)</span>
                      <span className="text-[10px] text-slate-500 font-medium">৫ মিনিট আগে</span>
                    </div>
                    <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 text-[10px] font-bold rounded uppercase animate-pulse">Pending</span>
                  </div>
                  <div className="flex justify-between items-center p-2 rounded bg-black/20">
                    <div className="flex flex-col text-left">
                      <span className="text-xs text-white font-bold">৫৬০ 💎 (UID: 105***44)</span>
                      <span className="text-[10px] text-slate-500 font-medium font-medium">১০ মিনিট আগে</span>
                    </div>
                    <span className="px-2 py-0.5 bg-green-500/10 text-green-500 text-[10px] font-bold rounded uppercase">Delivered</span>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* SEO Content & FAQ Section for Google Search Ranking */}
      <section className="mt-16 pt-12 border-t border-zinc-800/80">
        
        {/* SEO Header */}
        <div className="max-w-4xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 py-1.5 px-4 rounded-full text-xs font-extrabold text-amber-500 uppercase tracking-widest mb-3">
            🔍 FF TOP-UP BD - SEO & TRUST GUIDE
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-wide leading-tight">
            বাংলাদেশের সবচেয়ে বিশ্বস্ত <span className="text-amber-500">ফ্রি ফায়ার ডায়মন্ড টপ আপ</span> ওয়েবসাইট
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-3 leading-relaxed max-w-2xl mx-auto font-medium">
            বিকাশ ও নগদ দিয়ে সবচেয়ে কম খরচে ৫-১৫ মিনিটের মধ্যে দ্রুততম সময়ে আপনার Free Fire Player UID তে ডায়মন্ড, উইকলি ও মান্থলি মেম্বারশিপ টপ আপ নিন।
          </p>
        </div>

        {/* 3 Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-zinc-900/60 border border-zinc-800 p-6 rounded-2xl hover:border-amber-500/30 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-bold mb-4">
              ⚡
            </div>
            <h3 className="text-base font-bold text-white mb-2">ইনস্ট্যান্ট UID টপ আপ</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              কোনো প্রকার পাসওয়ার্ড বা আইডি লগইন ছাড়া শুধুমাত্র প্লেয়ার UID দিয়েই নিরাপদে ডায়মন্ড পেয়ে যান।
            </p>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-6 rounded-2xl hover:border-amber-500/30 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-bold mb-4">
              📱
            </div>
            <h3 className="text-base font-bold text-white mb-2">bKash & Nagad পেমেন্ট</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              বাংলাদেশের লোকাল পেমেন্ট মেথড বিকাশ ও নগদ পার্সোনাল নম্বর থেকে অতি সহজে টাকা সেন্ড মানি করুন।
            </p>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-6 rounded-2xl hover:border-amber-500/30 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-bold mb-4">
              🛡️
            </div>
            <h3 className="text-base font-bold text-white mb-2">১০০% নিরাপদ ও গ্যারান্টিড</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              গ্যারেণার অফিশিয়াল সার্ভার থেকে অথেনটিক উপায়ে আইডি নিরাপদে রেখে ১০০% ডায়মন্ড ডেলিভারি।
            </p>
          </div>
        </div>

        {/* Detailed SEO Text Block (Google Search Crawl Friendly) */}
        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-6 sm:p-8 mb-12 space-y-6 text-xs sm:text-sm text-zinc-300 leading-relaxed">
          <div>
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <span className="text-amber-500">#</span> কীভাবে বিকাশ বা নগদ দিয়ে ফ্রি ফায়ার ডায়মন্ড কিনবেন?
            </h3>
            <p className="text-zinc-400">
              ফ্রি ফায়ার ডায়মন্ড (Free Fire Diamond) কেনা এখন একদম সহজ! FF TOP-UP BD ওয়েবসাইটে আপনি কোনো অ্যাকাউন্ট ঝামেলা ছাড়াই আপনার প্লেয়ার UID দিয়ে মাত্র ২ মিনিটে অর্ডার করতে পারবেন। নিচে ধাপগুলো দেওয়া হলো:
            </p>
            <ol className="list-decimal list-inside mt-3 space-y-1.5 text-zinc-300 pl-2">
              <li>আপনার পছন্দের ডায়মন্ড বা মেম্বারশিপ প্যাকেজ সিলেক্ট করুন (যেমন: ২৫ 💎, ২৫০ 💎, বা Weekly Membership)।</li>
              <li>আপনার গেমের সঠিক Player UID বক্সটিতে বসান।</li>
              <li>আমাদের পার্সোনাল বিকাশ বা নগদ নম্বরে নির্ধারিত টাকা সেন্ড মানি (Send Money) করুন।</li>
              <li>টাকা পাঠানোর পর প্রাপ্ত Transaction ID এবং আপনার ফোন নম্বর দিয়ে 'অর্ডার সাবমিট করুন' বাটনে চাপ দিন।</li>
            </ol>
          </div>

          <div className="border-t border-zinc-800/60 pt-5">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <span className="text-amber-500">#</span> ফ্রি ফায়ার ডায়মন্ড প্রাইস লিস্ট বাংলাদেশ (Free Fire Diamond Price in BD)
            </h3>
            <p className="text-zinc-400">
              আমরা বাংলাদেশে সবচেয়ে কম রেটে ফ্রি ফায়ার ডায়মন্ড টপ আপ সার্ভিস দিয়ে থাকি। বিকাশ ও নগদ পেমেন্টে সেরা অফার রেট উপভোগ করতে আমাদের প্যাক তালিকাটি দেখুন।
            </p>
          </div>
        </div>

        {/* FAQ Accordion Block (Matches Schema.org FAQ) */}
        <div className="max-w-3xl mx-auto mb-12">
          <h3 className="text-xl font-bold text-white text-center mb-6">
            সচরাচর জিজ্ঞাসিত প্রশ্নাবলী (FAQ)
          </h3>
          <div className="space-y-3">
            <details className="group bg-zinc-900 border border-zinc-800 rounded-xl p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-bold text-white group-open:text-amber-400">
                <span>১. ডায়মন্ড ডেলিভারি হতে কত সময় লাগে?</span>
                <span className="text-amber-500 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/60 pt-3">
                সাধারণত অর্ডার করার ৫ থেকে ১৫ মিনিটের মধ্যে সরাসরি প্লেয়ার আইডিতে ডায়মন্ড যুক্ত হয়ে যায়। ট্রাফিক বেশি থাকলে সর্বোচ্চ ৩০ মিনিট সময় লাগতে পারে।
              </p>
            </details>

            <details className="group bg-zinc-900 border border-zinc-800 rounded-xl p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-bold text-white group-open:text-amber-400">
                <span>২. গেম আইডি বা পাসওয়ার্ড কি দিতে হবে?</span>
                <span className="text-amber-500 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/60 pt-3">
                না! আমাদের সার্ভিসে কোনো অ্যাকাউন্ট আইডি বা পাসওয়ার্ড দেওয়া লাগে না। শুধুমাত্র আপনার প্লেয়ার UID দিয়েই নিরাপদে টপ আপ সম্পন্ন হয়।
              </p>
            </details>

            <details className="group bg-zinc-900 border border-zinc-800 rounded-xl p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-bold text-white group-open:text-amber-400">
                <span>৩. কোনো সমস্যা হলে কার সাথে কথা বলব?</span>
                <span className="text-amber-500 transition-transform group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/60 pt-3">
                ওয়েবসাইটের নিচে ডান পাশে থাকা হোয়াটসঅ্যাপ বা ফেইসবুক পেজ বাটনে ক্লিক করে সরাসরি আমাদের কাস্টমার সাপোর্টের সাথে যেকোনো সময় কথা বলতে পারবেন।
              </p>
            </details>
          </div>
        </div>

        {/* Search Keyword Cloud for SEO Indexing */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6 text-center">
          <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest mb-3">
            জনপ্রিয় সার্চ কিওয়ার্ডসমূহ (Popular Topics)
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-[11px] text-zinc-400">
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">FF Top Up BD</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">Free Fire Diamond BD</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">Free Fire UID Top Up</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">bKash Free Fire Diamond</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">Nagad Top Up BD</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">Weekly Membership Free Fire</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">Level Up Pass BD</span>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">ফ্রি ফায়ার ডায়মন্ড বিকাশ</span>
          </div>
        </div>

      </section>

    </div>
  );
}
