import React, { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, getDocs } from 'firebase/firestore';
import { Order } from '../types';
import { Clock, CheckCircle2, XCircle, ShoppingBag, ArrowRight, Search, PackageCheck, AlertCircle } from 'lucide-react';

interface MyOrdersProps {
  onGoToStore: () => void;
  openAuthModal?: () => void;
}

export default function MyOrders({ onGoToStore, openAuthModal }: MyOrdersProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Order[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('customerUid', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders: Order[] = [];
      snapshot.forEach((doc) => {
        fetchedOrders.push({ id: doc.id, ...doc.data() } as Order);
      });
      setOrders(fetchedOrders);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching user orders: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Guest or explicit search handler (By Player UID, Phone, or TrxID)
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    setSearchError('');
    setSearchResults(null);

    try {
      const term = searchQuery.trim();
      const ordersRef = collection(db, 'orders');
      
      const fetched: Order[] = [];
      const snap = await getDocs(query(ordersRef, orderBy('createdAt', 'desc')));

      snap.forEach((doc) => {
        const data = doc.data() as Order;
        const idMatch = doc.id.toLowerCase() === term.toLowerCase();
        const playerMatch = data.playerUid && data.playerUid.trim() === term;
        const phoneMatch = data.customerPhone && data.customerPhone.includes(term);
        const trxMatch = data.transactionId && data.transactionId.trim().toLowerCase() === term.toLowerCase();

        if (idMatch || playerMatch || phoneMatch || trxMatch) {
          fetched.push({ id: doc.id, ...data });
        }
      });

      if (fetched.length === 0) {
        setSearchError('প্রদত্ত Player ID বা Transaction ID দিয়ে কোনো অর্ডার পাওয়া যায়নি।');
      } else {
        setSearchResults(fetched);
      }
    } catch (err: any) {
      console.error("Search order error:", err);
      setSearchError('অর্ডার অনুসন্ধান করার সময় একটি সমস্যা হয়েছে।');
    } finally {
      setSearchLoading(false);
    }
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            পেন্ডিং (Pending)
          </span>
        );
      case 'Delivered':
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            এপ্রুভড ও ডেলিভার্ড (Approved)
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3.5 h-3.5" />
            বাতিল (Rejected)
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('bn-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  const displayOrders = searchResults !== null ? searchResults : orders;

  // Stats calculation
  const totalCount = displayOrders.length;
  const pendingCount = displayOrders.filter(o => o.status === 'Pending').length;
  const deliveredCount = displayOrders.filter(o => o.status === 'Delivered').length;
  const rejectedCount = displayOrders.filter(o => o.status === 'Rejected').length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-500" />
            <h1 className="text-xl md:text-2xl font-extrabold text-white tracking-wide">
              অর্ডার হিস্টোরি (Order History)
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            আপনার সকল টপ-আপ অর্ডারের তালিকা, ট্র্যাকিং ও সর্বশেষ অবস্থা (Pending/Approved)
          </p>
        </div>
        <button
          onClick={onGoToStore}
          className="flex items-center gap-1.5 text-xs font-bold text-amber-500 hover:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 py-2 px-4 rounded-xl transition-all cursor-pointer"
        >
          নতুন অর্ডার করুন
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Guest or Logged Search Bar */}
      <div className="mb-8 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 md:p-5 shadow-lg">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Player ID, মোবাইল নম্বর বা TrxID দিয়ে খুঁজুন..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500/60 text-white rounded-xl py-2.5 pl-10 pr-4 text-xs md:text-sm focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs py-2.5 px-5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {searchLoading ? (
              <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            ) : (
              <>
                <Search className="w-4 h-4" />
                খুঁজুন
              </>
            )}
          </button>
          {searchResults !== null && (
            <button
              type="button"
              onClick={() => {
                setSearchResults(null);
                setSearchQuery('');
                setSearchError('');
              }}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer"
            >
              রিসেট
            </button>
          )}
        </form>

        {searchError && (
          <div className="mt-3 p-3 bg-red-950/40 border border-red-500/30 rounded-xl flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col items-center text-center">
          <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-1">মোট অর্ডার</span>
          <span className="text-2xl font-black text-white">{totalCount}</span>
        </div>

        <div className="bg-zinc-900 border border-amber-500/20 rounded-2xl p-4 flex flex-col items-center text-center bg-amber-500/5">
          <span className="text-[10px] uppercase font-bold text-amber-500 tracking-wider mb-1">পেন্ডিং (Pending)</span>
          <span className="text-2xl font-black text-amber-400">{pendingCount}</span>
        </div>

        <div className="bg-zinc-900 border border-emerald-500/20 rounded-2xl p-4 flex flex-col items-center text-center bg-emerald-500/5">
          <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider mb-1">এপ্রুভড (Approved)</span>
          <span className="text-2xl font-black text-emerald-400">{deliveredCount}</span>
        </div>

        <div className="bg-zinc-900 border border-rose-500/20 rounded-2xl p-4 flex flex-col items-center text-center bg-rose-500/5">
          <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider mb-1">বাতিল (Rejected)</span>
          <span className="text-2xl font-black text-rose-400">{rejectedCount}</span>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-10 h-10 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          <p className="text-xs text-zinc-500 font-semibold">অর্ডার হিস্টোরি লোড হচ্ছে...</p>
        </div>
      ) : displayOrders.length === 0 ? (
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-8 md:p-12 text-center max-w-xl mx-auto shadow-xl">
          <div className="w-14 h-14 bg-black border border-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-500">
            <PackageCheck className="w-7 h-7 text-amber-500" />
          </div>
          <h3 className="text-lg font-bold text-white mb-1.5">কোনো অর্ডার পাওয়া যায়নি!</h3>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            {currentUser 
              ? 'আপনার অ্যাকাউন্টে এখনও কোনো অর্ডার তথ্য নেই। স্টোর থেকে এখনই ডায়মন্ড টপ-আপ করুন।' 
              : 'যদি আপনি আগে অর্ডার করে থাকেন, উপরে আপনার Player ID বা TrxID দিয়ে অনুসন্ধান করুন অথবা অ্যাকাউন্টে লগইন করুন।'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={onGoToStore}
              className="bg-amber-500 text-black font-black py-2.5 px-6 rounded-xl hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 text-xs uppercase tracking-wider cursor-pointer"
            >
              ডায়মন্ড কিনুন
            </button>
            {!currentUser && openAuthModal && (
              <button
                onClick={openAuthModal}
                className="bg-zinc-800 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-zinc-700 border border-zinc-700 transition-colors text-xs uppercase tracking-wider cursor-pointer"
              >
                লগইন করুন
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 md:space-y-5">
          {displayOrders.map((order) => (
            <div 
              key={order.id}
              className="bg-zinc-900 border border-zinc-800 hover:border-amber-500/30 rounded-2xl p-5 md:p-6 shadow-xl transition-all"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-zinc-800">
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">অর্ডার নম্বর / ID</span>
                  <p className="text-xs font-mono font-bold text-amber-400 tracking-wider">#{order.id}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block text-left sm:text-right">তারিখ ও সময়</span>
                  <p className="text-xs font-medium text-zinc-400">{formatDate(order.createdAt)}</p>
                </div>
                <div className="sm:text-right">
                  {getStatusBadge(order.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4">
                <div className="bg-zinc-950 border border-zinc-800/80 p-3 rounded-xl">
                  <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-0.5">প্যাকেজ</span>
                  <span className="text-xs font-extrabold text-white">{order.packageName}</span>
                </div>
                
                <div className="bg-zinc-950 border border-zinc-800/80 p-3 rounded-xl">
                  <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-0.5">Player UID</span>
                  <span className="text-xs font-black text-amber-400 tracking-wide font-mono">{order.playerUid}</span>
                </div>

                <div className="bg-zinc-950 border border-zinc-800/80 p-3 rounded-xl">
                  <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-0.5">পেমেন্ট মেথড</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      order.paymentMethod === 'bkash' ? 'bg-pink-600/10 text-pink-400 border border-pink-500/20' : 'bg-orange-600/10 text-orange-400 border border-orange-500/20'
                    }`}>
                      {order.paymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300">Personal</span>
                  </div>
                  <span className="block text-[10px] text-zinc-400 mt-1 font-mono">TrxID: {order.transactionId}</span>
                </div>

                <div className="bg-zinc-950 border border-zinc-800/80 p-3 rounded-xl">
                  <span className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-0.5">মূল্য (Price)</span>
                  <span className="text-sm font-black text-amber-400">৳ {order.price * order.quantity}</span>
                  <span className="block text-[9px] text-zinc-500 font-medium">({order.price} ৳ x {order.quantity})</span>
                </div>
              </div>

              {order.status === 'Pending' && (
                <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <p className="text-[11px] text-zinc-300 leading-relaxed font-medium">
                    অর্ডারটি ভেরিফাই করা হচ্ছে। সাধারণত ৫-১৫ মিনিটের মধ্যে আইডি তে ডায়মন্ড যোগ হয়ে যাবে।
                  </p>
                </div>
              )}

              {order.status === 'Delivered' && (
                <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <p className="text-[11px] text-emerald-300 leading-relaxed font-medium">
                    অর্ডারটি সফলভাবে আপনার ফ্রি ফায়ার আইডি তে পাঠিনো হয়েছে (Approved / Delivered)। ধন্যবাদ!
                  </p>
                </div>
              )}

              {order.status === 'Rejected' && (
                <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <p className="text-[11px] text-rose-300 leading-relaxed font-medium">
                    ভুল Transaction ID বা পেমেন্ট তথ্যের কারণে অর্ডারটি বাতিল করা হয়েছে। প্রয়োজনে সহায়তার জন্য যোগাযোগ করুন।
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
