import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  addDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { Order, Package, UserProfile } from '../types';
import { 
  LayoutDashboard, 
  ListOrdered, 
  Gem, 
  Users, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Trash2, 
  Edit3, 
  Plus, 
  Search, 
  AlertCircle,
  Save,
  UserCheck
} from 'lucide-react';

export default function AdminPanel() {
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'orders' | 'packages' | 'customers'>('dashboard');
  
  // Real-time Firestore states
  const [orders, setOrders] = useState<Order[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Add Package Form State
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState('');
  const [newPkgType, setNewPkgType] = useState<'diamond' | 'membership'>('diamond');
  const [pkgError, setPkgError] = useState('');
  const [pkgSuccess, setPkgSuccess] = useState('');

  // Edit Package Price State
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editingPkgPrice, setEditingPkgPrice] = useState('');

  // Load database subscriptions in real-time
  useEffect(() => {
    // 1. Subscribe to orders
    const ordersRef = collection(db, 'orders');
    const qOrders = query(ordersRef, orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      const list: Order[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Order);
      });
      setOrders(list);
    }, (error) => {
      console.error("Error subscribing to orders: ", error);
    });

    // 2. Subscribe to packages
    const packagesRef = collection(db, 'packages');
    const qPackages = query(packagesRef, orderBy('price', 'asc'));
    const unsubPackages = onSnapshot(qPackages, (snapshot) => {
      const list: Package[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Package);
      });
      setPackages(list);
    }, (error) => {
      console.error("Error subscribing to packages: ", error);
    });

    // 3. Subscribe to users
    const usersRef = collection(db, 'users');
    const unsubUsers = onSnapshot(usersRef, (snapshot) => {
      const list: UserProfile[] = [];
      snapshot.forEach((doc) => {
        list.push({ uid: doc.id, ...doc.data() } as UserProfile);
      });
      setUsers(list);
      setLoading(false);
    }, (error) => {
      console.error("Error subscribing to users: ", error);
      setLoading(false);
    });

    return () => {
      unsubOrders();
      unsubPackages();
      unsubUsers();
    };
  }, []);

  // Compute stats
  const totalOrdersCount = orders.length;
  const pendingOrdersCount = orders.filter(o => o.status === 'Pending').length;
  
  // Calculate today's earnings (BDT) from delivered orders completed on the current calendar date
  const todaysEarnings = orders
    .filter(o => {
      if (o.status !== 'Delivered') return false;
      try {
        const orderDate = new Date(o.createdAt).toDateString();
        const todayDate = new Date().toDateString();
        return orderDate === todayDate;
      } catch {
        return false;
      }
    })
    .reduce((sum, o) => sum + (o.price * o.quantity), 0);

  // Handle Order Status Updates
  const handleUpdateOrderStatus = async (orderId: string, newStatus: 'Delivered' | 'Rejected') => {
    try {
      const docRef = doc(db, 'orders', orderId);
      await updateDoc(docRef, { status: newStatus });
    } catch (err) {
      console.error("Error updating order: ", err);
      alert('অর্ডার স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  // Handle Package Add
  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setPkgError('');
    setPkgSuccess('');

    if (!newPkgName.trim() || !newPkgPrice) {
      setPkgError('দয়া করে প্যাকেজের নাম ও মূল্য সঠিক ভাবে পূরণ করুন।');
      return;
    }

    const priceNum = parseFloat(newPkgPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setPkgError('প্যাকেজের মূল্য অবশ্যই ০ এর চেয়ে বেশি হতে হবে।');
      return;
    }

    try {
      const customId = 'pkg_' + Date.now();
      const docRef = doc(db, 'packages', customId);
      await addDoc(collection(db, 'packages'), {
        name: newPkgName.trim(),
        price: priceNum,
        type: newPkgType,
        createdAt: new Date().toISOString()
      });

      setNewPkgName('');
      setNewPkgPrice('');
      setPkgSuccess('নতুন প্যাকেজটি সফলভাবে যোগ করা হয়েছে।');
    } catch (err) {
      console.error("Error adding package: ", err);
      setPkgError('প্যাকেজ যোগ করতে সমস্যা হয়েছে।');
    }
  };

  // Handle Package Delete
  const handleDeletePackage = async (packageId: string) => {
    if (!confirm('আপনি কি নিশ্চিত যে এই প্যাকেজটি ডিলিট করতে চান?')) return;
    try {
      const docRef = doc(db, 'packages', packageId);
      await deleteDoc(docRef);
    } catch (err) {
      console.error("Error deleting package: ", err);
      alert('প্যাকেজ ডিলিট করতে সমস্যা হয়েছে।');
    }
  };

  // Handle Package Edit Price Save
  const handleSavePackagePrice = async (packageId: string) => {
    const priceNum = parseFloat(editingPkgPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert('দয়া করে সঠিক মূল্য দিন।');
      return;
    }

    try {
      const docRef = doc(db, 'packages', packageId);
      await updateDoc(docRef, { price: priceNum });
      setEditingPkgId(null);
      setEditingPkgPrice('');
    } catch (err) {
      console.error("Error updating package price: ", err);
      alert('প্যাকেজের দাম আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  // Calculate user specific orders count
  const getUserOrderStats = (userUid: string) => {
    const userOrders = orders.filter(o => o.customerUid === userUid);
    const totalAmount = userOrders
      .filter(o => o.status === 'Delivered')
      .reduce((sum, o) => sum + (o.price * o.quantity), 0);
    return {
      count: userOrders.length,
      spent: totalAmount
    };
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('bn-BD', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  // Filtered orders for order list based on Search
  const filteredOrders = orders.filter(order => {
    const q = searchQuery.toLowerCase();
    return (
      order.id.toLowerCase().includes(q) ||
      order.playerUid.includes(q) ||
      order.customerPhone.includes(q) ||
      order.transactionId.toLowerCase().includes(q) ||
      order.packageName.toLowerCase().includes(q) ||
      order.customerEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Title block */}
      <div className="mb-8 pb-4 border-b border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-white tracking-wide uppercase border-l-4 border-amber-500 pl-3">
            অ্যাডমিন ড্যাশবোর্ড প্যানেল
          </h1>
          <p className="text-xs text-slate-500 mt-1 pl-4">অর্ডার ডেলিভারি, প্যাকেজ ম্যানেজমেন্ট এবং গ্রাহক তথ্য নিয়ন্ত্রণ করুন</p>
        </div>

        {/* Sub tabs */}
        <div className="flex bg-zinc-900 border border-white/10 rounded-2xl p-1 gap-1 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setActiveSubTab('dashboard')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeSubTab === 'dashboard'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <LayoutDashboard className="w-3.5 h-3.5" />
              সংক্ষিপ্ত বিবরণী
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeSubTab === 'orders'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <ListOrdered className="w-3.5 h-3.5" />
              অর্ডার লিস্ট {pendingOrdersCount > 0 && (
                <span className="bg-rose-500 text-white text-[9px] px-1.5 py-0.5 rounded-full animate-bounce">
                  {pendingOrdersCount}
                </span>
              )}
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('packages')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeSubTab === 'packages'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Gem className="w-3.5 h-3.5" />
              প্যাকেজসমূহ
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('customers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeSubTab === 'customers'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              গ্রাহক তালিকা
            </span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="w-10 h-10 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          <p className="text-xs text-zinc-500 font-bold">অ্যাডমিন প্যানেল লোড হচ্ছে...</p>
        </div>
      ) : (
        <>
          {/* Dashboard Sub Tab */}
          {activeSubTab === 'dashboard' && (
            <div className="space-y-8">
              {/* Metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
                
                {/* Metric 1 */}
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                  <div className="absolute top-0 right-0 -mt-6 -mr-6 w-24 h-24 rounded-full bg-blue-500/5 blur-xl" />
                  <span className="text-[10px] uppercase font-black text-zinc-500 tracking-wider block">মোট অর্ডারের পরিমাণ</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl md:text-4xl font-black text-white tracking-tight">{totalOrdersCount}</span>
                    <span className="text-xs font-semibold text-zinc-500">টি অর্ডার</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-zinc-400 mt-4 bg-black/40 border border-white/5 py-1 px-2.5 rounded-lg w-max">
                    <TrendingUp className="w-3 h-3 text-blue-400" />
                    সব সময়ের মোট অর্ডার রেকর্ড
                  </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                  <div className="absolute top-0 right-0 -mt-6 -mr-6 w-24 h-24 rounded-full bg-amber-500/10 blur-xl" />
                  <span className="text-[10px] uppercase font-black text-zinc-500 tracking-wider block">পেন্ডিং অর্ডার (Pending)</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl md:text-4xl font-black text-amber-500 tracking-tight">{pendingOrdersCount}</span>
                    <span className="text-xs font-semibold text-zinc-500">টি বাকি আছে</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mt-4 bg-amber-500/5 border border-amber-500/10 py-1 px-2.5 rounded-lg w-max">
                    <Clock className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                    ডেলিভারির জন্য অপেক্ষায় আছে
                  </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                  <div className="absolute top-0 right-0 -mt-6 -mr-6 w-24 h-24 rounded-full bg-emerald-500/10 blur-xl" />
                  <span className="text-[10px] uppercase font-black text-zinc-500 tracking-wider block">আজকের মোট আয় (Delivered)</span>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-xs font-extrabold text-emerald-400">৳</span>
                    <span className="text-3xl md:text-4xl font-black text-white tracking-tight">{todaysEarnings}</span>
                    <span className="text-xs font-semibold text-zinc-500">টাকা</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mt-4 bg-emerald-500/5 border border-emerald-500/10 py-1 px-2.5 rounded-lg w-max">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    আজকের সফল ডেলিভারি থেকে আয়
                  </div>
                </div>

              </div>

              {/* Quick view of latest pending orders */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6">
                  <h3 className="text-base font-extrabold text-white">সর্বশেষ পেন্ডিং অর্ডারসমূহ (Quick View)</h3>
                  <button 
                    onClick={() => setActiveSubTab('orders')}
                    className="text-xs text-amber-500 hover:text-amber-400 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    সব অর্ডার দেখুন
                    <span>→</span>
                  </button>
                </div>

                {orders.filter(o => o.status === 'Pending').length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-850 flex items-center justify-center mx-auto mb-3 text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-zinc-400 font-bold">সব অর্ডার ডেলিভারড! কোনো পেন্ডিং অর্ডার নেই।</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-zinc-500 font-extrabold uppercase tracking-wider">
                          <th className="py-3 px-4">অর্ডার আইডি</th>
                          <th className="py-3 px-4">প্লেয়ার UID</th>
                          <th className="py-3 px-4">প্যাকেজ</th>
                          <th className="py-3 px-4">যোগাযোগ নম্বর</th>
                          <th className="py-3 px-4 font-mono">TrxID</th>
                          <th className="py-3 px-4 text-right">মূল্য</th>
                          <th className="py-3 px-4 text-center">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.filter(o => o.status === 'Pending').slice(0, 5).map((order) => (
                          <tr key={order.id} className="border-b border-white/5/60 hover:bg-white/5">
                            <td className="py-3.5 px-4 font-bold text-zinc-400">#{order.id}</td>
                            <td className="py-3.5 px-4 font-black text-amber-500">{order.playerUid}</td>
                            <td className="py-3.5 px-4 font-bold text-white">{order.packageName}</td>
                            <td className="py-3.5 px-4 font-semibold text-zinc-300">{order.customerPhone}</td>
                            <td className="py-3.5 px-4 font-bold font-mono text-zinc-400">{order.transactionId}</td>
                            <td className="py-3.5 px-4 text-right font-black text-white">৳ {order.price * order.quantity}</td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleUpdateOrderStatus(order.id, 'Delivered')}
                                  className="bg-emerald-500 hover:bg-emerald-400 text-black py-1 px-2.5 rounded-lg text-[10px] font-black transition-all cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  onClick={() => handleUpdateOrderStatus(order.id, 'Rejected')}
                                  className="bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 py-1 px-2.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Orders Management Sub Tab */}
          {activeSubTab === 'orders' && (
            <div className="space-y-6">
              
              {/* Search Bar */}
              <div className="flex items-center gap-3 bg-zinc-900 border border-white/10 rounded-2xl py-1.5 px-3 max-w-md shadow-md focus-within:border-amber-500/50 transition-all">
                <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-white focus:outline-none placeholder-zinc-500"
                  placeholder="ID, UID, ট্রানজেকশন আইডি, বা ফোন নম্বর লিখে খুঁজুন..."
                />
              </div>

              {/* Main Orders Table */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-xl">
                {filteredOrders.length === 0 ? (
                  <div className="text-center py-20 text-zinc-500">
                    <ListOrdered className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
                    <p className="text-xs font-bold">কোনো অর্ডার পাওয়া যায়নি!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-zinc-500 font-extrabold uppercase tracking-wider">
                          <th className="py-3 px-4">তারিখ ও আইডি</th>
                          <th className="py-3 px-4">ফ্রি ফায়ার UID</th>
                          <th className="py-3 px-4">প্যাকেজ ও পরিমাণ</th>
                          <th className="py-3 px-4 font-mono">পেমেন্ট মেথড ও TrxID</th>
                          <th className="py-3 px-4">যোগাযোগ নম্বর</th>
                          <th className="py-3 px-4 text-right">সর্বমোট মূল্য</th>
                          <th className="py-3 px-4 text-center">স্ট্যাটাস</th>
                          <th className="py-3 px-4 text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order) => (
                          <tr key={order.id} className="border-b border-white/5/60 hover:bg-white/5">
                            <td className="py-4 px-4">
                              <span className="block text-zinc-500 text-[10px]">{formatDate(order.createdAt)}</span>
                              <span className="text-xs font-bold text-zinc-300">#{order.id}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-sm font-black text-amber-500 tracking-wide select-all" title="Click to copy UID">{order.playerUid}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="block text-xs font-extrabold text-white">{order.packageName}</span>
                              <span className="block text-[10px] text-zinc-500 font-semibold">পরিমাণ: {order.quantity} টি</span>
                            </td>
                            <td className="py-4 px-4 font-mono">
                              <div className="flex items-center gap-1">
                                <span className={`text-[9px] font-bold px-1 rounded uppercase ${
                                  order.paymentMethod === 'bkash' ? 'bg-pink-600/10 text-pink-400' : 'bg-orange-600/10 text-orange-400'
                                }`}>
                                  {order.paymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'}
                                </span>
                                <span className="text-[10px] font-semibold text-zinc-400">Personal</span>
                              </div>
                              <span className="block text-xs font-bold text-zinc-300 mt-1 select-all" title="Click to copy Transaction ID">{order.transactionId}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="block text-xs font-semibold text-zinc-300">{order.customerPhone}</span>
                              <span className="block text-[9px] text-zinc-500 truncate max-w-[140px]" title={order.customerEmail}>{order.customerEmail}</span>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <span className="text-sm font-black text-white">৳ {order.price * order.quantity}</span>
                              <span className="block text-[9px] text-zinc-500 font-medium">({order.price} ৳ x {order.quantity})</span>
                            </td>
                            <td className="py-4 px-4 text-center">
                              {order.status === 'Pending' && (
                                <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-500 py-0.5 px-2 rounded-full font-bold text-[10px]">
                                  পেন্ডিং
                                </span>
                              )}
                              {order.status === 'Delivered' && (
                                <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-400 py-0.5 px-2 rounded-full font-bold text-[10px]">
                                  delivered
                                </span>
                              )}
                              {order.status === 'Rejected' && (
                                <span className="inline-flex items-center gap-1 bg-rose-500/10 text-rose-400 py-0.5 px-2 rounded-full font-bold text-[10px]">
                                  rejected
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-right">
                              {order.status === 'Pending' ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'Delivered')}
                                    className="bg-emerald-500 hover:bg-emerald-400 text-black py-1 px-2.5 rounded-lg text-[10px] font-black transition-all cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => handleUpdateOrderStatus(order.id, 'Rejected')}
                                    className="bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 py-1 px-2.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Packages Management Sub Tab */}
          {activeSubTab === 'packages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Add New Package Form (Left 4 cols) */}
              <div className="lg:col-span-5 xl:col-span-4 bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-extrabold text-white mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-amber-500" />
                  নতুন প্যাকেজ যোগ করুন
                </h3>

                {pkgError && (
                  <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-200">
                    {pkgError}
                  </div>
                )}

                {pkgSuccess && (
                  <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-200">
                    {pkgSuccess}
                  </div>
                )}

                <form onSubmit={handleAddPackage} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                      প্যাকেজের নাম
                    </label>
                    <input
                      type="text"
                      required
                      value={newPkgName}
                      onChange={(e) => setNewPkgName(e.target.value)}
                      className="w-full bg-black border border-white/10 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-white focus:outline-none transition-colors font-bold"
                      placeholder="যেমন: 115 Diamond বা Weekly Membership"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                      মূল্য (৳ BDT)
                    </label>
                    <input
                      type="number"
                      required
                      value={newPkgPrice}
                      onChange={(e) => setNewPkgPrice(e.target.value)}
                      className="w-full bg-black border border-white/10 focus:border-amber-500/50 rounded-xl py-2.5 px-3.5 text-xs text-white focus:outline-none transition-colors font-bold"
                      placeholder="যেমন: 90"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-2 uppercase tracking-wider">
                      প্যাকেজ ক্যাটাগরি
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <div
                        onClick={() => setNewPkgType('diamond')}
                        className={`cursor-pointer rounded-xl p-3 border text-center transition-all flex items-center justify-center gap-1.5 ${
                          newPkgType === 'diamond'
                            ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                            : 'bg-zinc-900 border-zinc-850 hover:border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5 shrink-0 fill-current" />
                        <span className="text-xs font-bold">ডায়মন্ড</span>
                      </div>

                      <div
                        onClick={() => setNewPkgType('membership')}
                        className={`cursor-pointer rounded-xl p-3 border text-center transition-all flex items-center justify-center gap-1.5 ${
                          newPkgType === 'membership'
                            ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                            : 'bg-zinc-900 border-zinc-850 hover:border-zinc-800 text-zinc-400'
                        }`}
                      >
                        👑
                        <span className="text-xs font-bold">মেম্বারশিপ</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    প্যাকেজ যোগ করুন
                  </button>
                </form>
              </div>

              {/* Package List & Pricing Edit (Right 8 cols) */}
              <div className="lg:col-span-7 xl:col-span-8 bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-extrabold text-white mb-4 pb-2 border-b border-white/5">
                  বর্তমান প্যাকেজ তালিকা ({packages.length} টি)
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-zinc-500 font-extrabold uppercase tracking-wider">
                        <th className="py-3 px-4">ক্যাটাগরি</th>
                        <th className="py-3 px-4">প্যাকেজের নাম</th>
                        <th className="py-3 px-4 text-right">মূল্য (BDT)</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody>
                      {packages.map((pkg) => (
                        <tr key={pkg.id} className="border-b border-white/5/60 hover:bg-white/5">
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1 py-0.5 px-2 rounded font-bold text-[9px] uppercase tracking-wide ${
                              pkg.type === 'diamond' ? 'bg-amber-500/10 text-amber-500' : 'bg-purple-500/10 text-purple-400'
                            }`}>
                              {pkg.type === 'diamond' ? 'ডায়মন্ড' : 'মেম্বার'}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-extrabold text-white">{pkg.name}</td>
                          <td className="py-3 px-4 text-right font-bold text-zinc-300">
                            {editingPkgId === pkg.id ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <span className="text-zinc-500">৳</span>
                                <input
                                  type="number"
                                  value={editingPkgPrice}
                                  onChange={(e) => setEditingPkgPrice(e.target.value)}
                                  className="w-16 bg-zinc-900 border border-zinc-800 rounded py-1 px-1.5 text-xs text-white focus:outline-none focus:border-amber-500 font-bold text-right"
                                />
                              </div>
                            ) : (
                              <span>৳ {pkg.price}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {editingPkgId === pkg.id ? (
                                <>
                                  <button
                                    onClick={() => handleSavePackagePrice(pkg.id)}
                                    className="p-1 bg-emerald-500 hover:bg-emerald-400 text-black rounded transition-colors cursor-pointer"
                                    title="Save"
                                  >
                                    <Save className="w-3.5 h-3.5 stroke-[2.5]" />
                                  </button>
                                  <button
                                    onClick={() => setEditingPkgId(null)}
                                    className="p-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded transition-colors cursor-pointer"
                                    title="Cancel"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingPkgId(pkg.id);
                                      setEditingPkgPrice(pkg.price.toString());
                                    }}
                                    className="p-1 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white rounded transition-colors cursor-pointer"
                                    title="মূল্য পরিবর্তন করুন"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeletePackage(pkg.id)}
                                    className="p-1 bg-zinc-900 hover:bg-rose-950/40 text-zinc-400 hover:text-rose-400 rounded transition-colors cursor-pointer"
                                    title="ডিলিট করুন"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* Customer stats List Sub Tab */}
          {activeSubTab === 'customers' && (
            <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-xl">
              <h3 className="text-base font-extrabold text-white mb-4 pb-2 border-b border-white/5">
                নিবন্ধিত গ্রাহক তালিকা ({users.length} জন)
              </h3>

              {users.length === 0 ? (
                <div className="text-center py-20 text-zinc-500">
                  <Users className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-xs font-bold">কোনো গ্রাহক নিবন্ধিত নেই!</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-zinc-500 font-extrabold uppercase tracking-wider">
                        <th className="py-3 px-4">গ্রাহকের ইমেইল</th>
                        <th className="py-3 px-4">রেজিস্ট্রেশন তারিখ</th>
                        <th className="py-3 px-4">রোল (Role)</th>
                        <th className="py-3 px-4 text-center">অর্ডারের সংখ্যা</th>
                        <th className="py-3 px-4 text-right">মোট খরচ (৳)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const stats = getUserOrderStats(u.uid);
                        return (
                          <tr key={u.uid} className="border-b border-white/5/60 hover:bg-white/5">
                            <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-850 flex items-center justify-center text-zinc-400">
                                <UserCheck className="w-3.5 h-3.5" />
                              </div>
                              {u.email}
                            </td>
                            <td className="py-3.5 px-4 text-zinc-400 font-medium">{formatDate(u.createdAt)}</td>
                            <td className="py-3.5 px-4 font-bold">
                              <span className={`inline-flex items-center py-0.5 px-2 rounded text-[10px] uppercase font-bold tracking-wider ${
                                u.role === 'admin' ? 'bg-orange-500/10 text-orange-400' : 'bg-zinc-900 text-zinc-400'
                              }`}>
                                {u.role === 'admin' ? 'অ্যাডমিন' : 'গ্রাহক'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center font-black text-white">{stats.count} টি</td>
                            <td className="py-3.5 px-4 text-right font-black text-amber-500">৳ {stats.spent}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

    </div>
  );
}
