import { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { Order } from '../types';
import { Clock, CheckCircle2, XCircle, ShoppingBag, ArrowRight } from 'lucide-react';

interface MyOrdersProps {
  onGoToStore: () => void;
}

export default function MyOrders({ onGoToStore }: MyOrdersProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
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

  if (!currentUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8 text-zinc-500" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">অর্ডার দেখতে লগইন করুন</h2>
        <p className="text-xs text-slate-400 mb-6">আপনার অর্ডার হিস্টোরি এবং স্ট্যাটাস দেখতে প্রথমে আপনার অ্যাকাউন্টে লগইন করুন।</p>
      </div>
    );
  }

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
            ডেলিভার্ড (Delivered)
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

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-white tracking-wide">
            আমার অর্ডারসমূহ
          </h1>
          <p className="text-xs text-slate-500 mt-1">আপনার করা সকল টপ-আপ অর্ডারের তালিকা ও সর্বশেষ স্ট্যাটাস</p>
        </div>
        <button
          onClick={onGoToStore}
          className="flex items-center gap-1.5 text-xs font-bold text-amber-500 hover:text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/10 py-2 px-4 rounded-xl transition-all cursor-pointer"
        >
          স্টোরে ফিরুন
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-10 h-10 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          <p className="text-xs text-zinc-500 font-semibold">অর্ডার হিস্টোরি লোড হচ্ছে...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-8 md:p-12 text-center max-w-xl mx-auto shadow-xl">
          <div className="w-14 h-14 bg-black border border-white/5 rounded-xl flex items-center justify-center mx-auto mb-4 text-slate-500">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white mb-1.5">কোনো অর্ডার পাওয়া যায়নি!</h3>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">আপনি এখনও কোনো টপ-আপ অর্ডার করেননি। ডায়মন্ড বা মেম্বারশিপ কিনতে হোমপেজে গিয়ে প্যাকেজ সিলেক্ট করুন।</p>
          <button
            onClick={onGoToStore}
            className="bg-amber-500 text-black font-black py-2.5 px-6 rounded-lg hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 text-xs uppercase tracking-wider font-bold cursor-pointer"
          >
            ডায়মন্ড কিনুন
          </button>
        </div>
      ) : (
        <div className="space-y-4 md:space-y-5">
          {orders.map((order) => (
            <div 
              key={order.id}
              className="bg-zinc-900 border border-white/10 hover:border-amber-500/20 rounded-2xl p-5 md:p-6 shadow-xl transition-all"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-white/5">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">অর্ডার আইডি</span>
                  <p className="text-xs font-bold text-zinc-300 tracking-wider">#{order.id}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block text-left sm:text-right">অর্ডারের তারিখ</span>
                  <p className="text-xs font-medium text-zinc-400">{formatDate(order.createdAt)}</p>
                </div>
                <div className="sm:text-right">
                  {getStatusBadge(order.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                <div className="bg-black/30 border border-white/5 p-3 rounded-xl">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">প্যাকেজ</span>
                  <span className="text-xs font-extrabold text-white">{order.packageName}</span>
                </div>
                
                <div className="bg-black/30 border border-white/5 p-3 rounded-xl">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Player UID</span>
                  <span className="text-xs font-black text-amber-500 tracking-wide">{order.playerUid}</span>
                </div>

                <div className="bg-black/30 border border-white/5 p-3 rounded-xl">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">পেমেন্ট মেথড</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      order.paymentMethod === 'bkash' ? 'bg-pink-600/10 text-pink-400' : 'bg-orange-600/10 text-orange-400'
                    }`}>
                      {order.paymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300">Personal</span>
                  </div>
                  <span className="block text-[10px] text-zinc-400 mt-1 font-mono">TrxID: {order.transactionId}</span>
                </div>

                <div className="bg-black/30 border border-white/5 p-3 rounded-xl">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">সর্বমোট মূল্য</span>
                  <span className="text-sm font-black text-white">৳ {order.price * order.quantity}</span>
                  <span className="block text-[9px] text-zinc-500 font-medium">({order.price} ৳ x {order.quantity})</span>
                </div>
              </div>

              {order.status === 'Pending' && (
                <div className="mt-4 p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                    আপনার পেমেন্ট ভেরিফাই করা হচ্ছে। ৫-১৫ মিনিটের মধ্যে ডেলিভারি সম্পন্ন হবে, অনুগ্রহ করে অপেক্ষা করুন।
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
