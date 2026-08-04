import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Wallet, Milestone, ArrowDownLeft, ArrowUpRight, MapPin,
  ClipboardCheck, X, Search, Loader2, CheckCircle,
  Calendar, Clock, CreditCard, FileText, Gauge, Fuel, SquareParking, IndianRupee,
} from 'lucide-react';
import { LocationRecord } from '../types';
import { AttendanceForm } from './AttendanceTracker';

interface DashboardProps {
  stats: {
    walletBalance: number;
    todayKm: number;
    todayExpenses: number;
    todayReceived: number;
    todayPetrolCng: number;
    todayToll: number;
    todayParking: number;
    todayAttendance?: 'Present' | 'Absent';
    todayAttendanceDetails?: { category?: 'TATA' | 'REGO'; trips?: number; };
  };
  lastNightKm: number;
  onAddMoney: (data: any) => Promise<void>;
  onAddExpense: (data: any) => Promise<void>;
  onAddKm: (data: any) => Promise<void>;
  onAddTollParking: (data: any) => Promise<void>;
  onAddAttendance?: (data: any) => Promise<void>;
  locationLogs: LocationRecord[];
  onAddLocationLog: (data: any) => Promise<any>;
  onNavigateToTab: (tab: string) => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);
const today = () => new Date().toISOString().split('T')[0];
const nowTime = () => new Date().toTimeString().slice(0, 5);

export default function Dashboard({
  stats, lastNightKm, onAddMoney, onAddExpense, onAddKm, onAddTollParking, onAddAttendance,
  locationLogs, onAddLocationLog, onNavigateToTab, showToast,
}: DashboardProps) {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // GPS state
  const [locStatus, setLocStatus] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [manualSearch, setManualSearch] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [locSuccessModal, setLocSuccessModal] = useState<{ address: string } | null>(null);

  // Form state — money
  const [mDate, setMDate] = useState(today());
  const [mTime, setMTime] = useState(nowTime());
  const [mAmt, setMAmt] = useState('');
  const [mMethod, setMMethod] = useState('Google Pay');
  const [mNotes, setMNotes] = useState('');

  // Form state — expense
  const [eDate, setEDate] = useState(today());
  const [eTime, setETime] = useState(nowTime());
  const [eCat, setECat] = useState('Petrol');
  const [eAmt, setEAmt] = useState('');
  const [eNotes, setENotes] = useState('');

  // Form state — km
  const [kDate, setKDate] = useState(today());
  const [kMorning, setKMorning] = useState(lastNightKm.toString());
  const [kNight, setKNight] = useState('');

  // Form state — attendance
  const [attDate, setAttDate] = useState(today());
  const [attStatus, setAttStatus] = useState<'Present' | 'Absent'>('Present');
  const [attCategory, setAttCategory] = useState<'TATA' | 'REGO'>('TATA');
  const [attTrips, setAttTrips] = useState('');
  const [attNotes, setAttNotes] = useState('');

  useEffect(() => { setKMorning(lastNightKm.toString()); }, [lastNightKm]);

  useEffect(() => {
    const ws = document.getElementById('workspace-container');
    if (activeModal || locSuccessModal) {
      document.body.style.overflow = 'hidden';
      if (ws) ws.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      if (ws) ws.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      if (ws) ws.style.overflow = '';
    };
  }, [activeModal, locSuccessModal]);

  const closeModal = () => setActiveModal(null);

  const submitMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(mAmt);
    if (!mAmt || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
    setSubmitting(true);
    try {
      await onAddMoney({ date: mDate, time: mTime, amount: amt, paymentMethod: mMethod, notes: mNotes });
      setMAmt(''); setMNotes(''); closeModal();
      showToast('Payment recorded', 'success');
    } catch { showToast('Failed to save', 'error'); }
    finally { setSubmitting(false); }
  };

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(eAmt);
    if (!eAmt || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
    setSubmitting(true);
    try {
      if (eCat === 'Toll' || eCat === 'Parking') {
        await onAddTollParking({
          date: eDate,
          time: eTime,
          type: eCat,
          amount: amt,
          location: eNotes || 'General Location',
          notes: eNotes,
        });
      } else {
        await onAddExpense({ date: eDate, time: eTime, category: eCat, amount: amt, notes: eNotes });
      }
      setEAmt(''); setENotes(''); closeModal();
      showToast('Expense recorded', 'success');
    } catch { showToast('Failed to save', 'error'); }
    finally { setSubmitting(false); }
  };

  const submitKm = async (e: React.FormEvent) => {
    e.preventDefault();
    const morning = Number(kMorning);
    const night = Number(kNight);
    if (!kNight || night <= morning) { showToast('Night KM must exceed Morning KM', 'error'); return; }
    setSubmitting(true);
    try {
      await onAddKm({ date: kDate, morningKm: morning, nightKm: night });
      setKNight(''); closeModal();
      showToast('Odometer log saved', 'success');
    } catch { showToast('Failed to save', 'error'); }
    finally { setSubmitting(false); }
  };

  const submitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddAttendance) return;
    const data: any = { date: attDate, status: attStatus, notes: attNotes || '' };
    if (attStatus === 'Present') {
      data.category = attCategory;
      const t = Number(attTrips);
      if (!attTrips || isNaN(t) || t < 0) { showToast('Enter valid trips', 'error'); return; }
      data.trips = t;
    }
    setSubmitting(true);
    try {
      await onAddAttendance(data);
      setAttTrips(''); setAttNotes(''); closeModal();
      showToast('Attendance logged', 'success');
    } catch { showToast('Failed to save', 'error'); }
    finally { setSubmitting(false); }
  };

  // GPS helpers
  const lookupReverse = async (lat: number, lon: number) => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, { headers: { 'Accept-Language': 'en' } });
      const d = await r.json();
      return (d.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`).split(',').slice(0, 3).join(', ');
    } catch { return `${lat.toFixed(5)}, ${lon.toFixed(5)}`; }
  };

  const saveLocation = async (lat: number, lon: number, address: string) => {
    const data = { latitude: lat, longitude: lon, areaName: address, timestamp: Date.now() };
    try {
      await onAddLocationLog(data);
      setLocSuccessModal({ address });
    }
    catch { showToast('Failed to save location', 'error'); }
  };

  const handleGPS = () => {
    if (!navigator.geolocation) { showToast('Geolocation not supported', 'error'); return; }
    setLocLoading(true);
    setLocStatus('Getting your position...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        const address = await lookupReverse(lat, lon);
        setLocStatus(address);
        setLocLoading(false);
        await saveLocation(lat, lon, address);
      },
      (err) => {
        setLocStatus('Location access denied');
        setLocLoading(false);
        showToast('Location error: ' + err.message, 'error');
        alert("Location access is disabled or device GPS is off.\n\nTo log your location:\n1. Click the Lock/Settings icon next to the URL in your browser address bar and set Location to 'Allow'.\n2. Make sure your phone/device GPS location services are turned ON.");
      },
      { enableHighAccuracy: true }
    );
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSearch.trim()) return;
    setSearchLoading(true);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(manualSearch)}&format=json&limit=1`, { headers: { 'Accept-Language': 'en' } });
      const results = await r.json();
      if (!results.length) { showToast('No location found for that search', 'error'); return; }
      const { lat, lon, display_name } = results[0];
      const address = display_name.split(',').slice(0, 3).join(', ');
      setLocStatus(address);
      setManualSearch('');
      await saveLocation(parseFloat(lat), parseFloat(lon), address);
    } catch { showToast('Search failed', 'error'); }
    finally { setSearchLoading(false); }
  };

  const todayLogs = locationLogs.filter(l => {
    if (!l.timestamp) return false;
    const ts = typeof l.timestamp === 'number' ? new Date(l.timestamp).toISOString() : String(l.timestamp);
    return ts.startsWith(today());
  }).length;

  // --- Quick stats cards ---
  const isPositive = stats.walletBalance >= 0;
  const walletBg = isPositive
    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50';
  const walletIconBg = isPositive ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-rose-100 dark:bg-rose-900/40';
  const walletColor = isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Wallet Balance — full-width dynamic-color card */}
      <div className={`rounded-2xl border p-4 transition-colors ${walletBg}`}>
        <div className="flex items-center justify-between">
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider opacity-70 ${walletColor}`}>Account Balance</span>
            <div className={`text-3xl font-black mt-1 ${walletColor}`}>{fmt(stats.walletBalance)}</div>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${walletIconBg}`}>
            <Wallet className={`w-6 h-6 ${walletColor}`} />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">Quick Log</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'money', label: 'Money In', icon: ArrowDownLeft, color: 'bg-green-200 dark:bg-green-950/40 text-green-600 dark:text-green-400', bg: 'hover:bg-green-50 dark:hover:bg-green-950/20 border-green-400 dark:border-green-800/40' },
            { id: 'expense', label: 'Money Out', icon: ArrowUpRight, color: 'bg-rose-200 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400', bg: 'hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-400 dark:border-rose-800/40' },
            { id: 'km', label: 'Kilometer Reading', icon: Milestone, color: 'bg-sky-200 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400', bg: 'hover:bg-sky-50 dark:hover:bg-sky-950/20 border-sky-400 dark:border-sky-800/40' },
            { id: 'attendance', label: 'Add Attendance', icon: ClipboardCheck, color: 'bg-violet-200 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400', bg: 'hover:bg-violet-50 dark:hover:bg-violet-950/20 border-violet-400 dark:border-violet-800/40' },
          ].map(btn => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                onClick={() => setActiveModal(btn.id)}
                id={`quick-log-${btn.id}`}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all text-sm font-semibold ${btn.color} ${btn.bg}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* GPS Tracker */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">GPS Location</h3>
          <button onClick={() => onNavigateToTab('location_history')} className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            View history ({todayLogs} today)
          </button>
        </div>
        <div className="space-y-2">
          <button
            onClick={handleGPS}
            disabled={locLoading}
            id="gps-track-btn"
            className="flex items-center gap-2 px-3 py-2.5 w-full bg-white dark:bg-gray-800 border border-black dark:border-gray-700 hover:bg-black hover:text-white dark:hover:bg-gray-700 dark:hover:text-gray-200 disabled:opacity-60 text-black dark:text-gray-200 rounded-xl text-sm font-semibold transition-all"
          >
            {locLoading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <svg viewBox="77.3 0 357.4 512" className="w-10 h-10 shrink-0" fill="none">
                <path d="M310.1 8.5c-17-5.4-35.6-8.5-54.5-8.5C201.1 0 152 24.7 119.1 63.8l84.3 70.8z" fill="#1a73e8" />
                <path d="M119.1 63.8C93.2 94.7 77.3 135 77.3 178.3c0 33.6 6.6 60.7 17.8 85.1l108.3-128.8z" fill="#ea4335" />
                <path d="M256 110.2c37.9 0 68.4 30.5 68.4 68.4 0 16.6-6.2 32.1-16.2 44.1 0 0 53.8-64.2 106.3-126.5-21.7-41.8-59.2-73.5-104.4-87.8L203.4 134.6c12.8-14.7 31.3-24.4 52.6-24.4" fill="#4285f4" />
                <path d="M256 246.7c-37.9 0-68.4-30.5-68.4-68.4 0-16.6 5.8-32.1 15.9-43.7L95.1 263.3c18.6 41 49.5 74.2 81.2 115.6l131.9-156.6c-12.8 15.1-31.3 24.4-52.2 24.4" fill="#fbbc04" />
                <path d="M305.9 422.3c59.6-93.2 128.8-135.3 128.8-243.6 0-29.8-7.3-57.6-20.1-82.4L176.3 379c10.1 13.1 20.5 28.2 30.5 43.7 36.4 56.1 26.3 89.3 49.5 89.3s13.2-33.6 49.6-89.7" fill="#34a853" />
              </svg>
            )}
            <span>{locLoading ? 'Getting position...' : 'Log Current Location'}</span>
          </button>
          <form onSubmit={handleManualSearch} className="flex gap-2">
            <input
              type="text"
              value={manualSearch}
              onChange={e => setManualSearch(e.target.value)}
              placeholder="Search location manually..."
              className="flex-1 field-input"
            />
            <button type="submit" disabled={searchLoading} className="px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">
              {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </form>
          {locStatus && (
            <div className="flex items-start gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <MapPin className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
              <p className="text-xs text-gray-600 dark:text-gray-300 font-medium leading-relaxed">{locStatus}</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigate shortcuts */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigateToTab('attendance')} className="flex items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-all text-left">
          <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-gray-800 dark:text-gray-200">Attendance</div>
            <div className="text-[11px] text-gray-400">{stats.todayAttendance || 'Not logged'}</div>
          </div>
        </button>
        <button onClick={() => onNavigateToTab('reports')} className="flex items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-all text-left">
          <div className="w-8 h-8 bg-violet-50 dark:bg-violet-950/20 rounded-xl flex items-center justify-center">
            <Wallet className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-gray-800 dark:text-gray-200">Reports</div>
            <div className="text-[11px] text-gray-400">Export CSV & stats</div>
          </div>
        </button>
      </div>

      {activeModal && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">

            {/* ── MONEY MODAL ── */}
            {activeModal === 'money' && (
              <>
                {/* Header */}
                <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 px-5 pt-4 pb-5 relative">
                  <button onClick={closeModal} className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                    <ArrowDownLeft className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-black text-white">Record Payment</h3>
                  <p className="text-emerald-100 text-xs mt-0.5">Log money received today</p>
                </div>
                {/* Body */}
                <form onSubmit={submitMoney} className="px-5 py-4 space-y-3">
                  {/* Amount — hero field */}
                  <div className={`mt-2 rounded-xl border p-3.5 shadow-md transition-all duration-300 ${!mAmt ? 'bg-red-500 dark:bg-red-950/40 border-red-400 dark:border-red-800' : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600'}`}>
                    <label className={`field-label transition-colors duration-300 ${!mAmt ? 'text-white dark:text-red-300' : ''}`}>Amount Received</label>
                    <div className="flex items-center gap-2">
                      <span className={`text-xl font-black transition-colors duration-300 ${!mAmt ? 'text-white' : 'text-gray-400'}`}>₹</span>
                      <input
                        type="number" value={mAmt} onChange={e => setMAmt(e.target.value)}
                        placeholder="0" min="1"
                        className={`flex-1 text-2xl font-black bg-transparent border-none outline-none transition-colors duration-300 placeholder:text-gray-400 dark:placeholder:text-gray-600 ${!mAmt ? 'text-white placeholder:text-white/50' : 'text-emerald-600 dark:text-emerald-400'}`}
                        required
                      />
                    </div>
                  </div>
                  {/* Date & Time */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="field-label flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</label>
                      <input type="date" value={mDate} onChange={e => setMDate(e.target.value)} className="field-input" required />
                    </div>
                    <div>
                      <label className="field-label flex items-center gap-1"><Clock className="w-3 h-3" /> Time</label>
                      <input type="time" value={mTime} onChange={e => setMTime(e.target.value)} className="field-input" required />
                    </div>
                  </div>
                  {/* Method */}
                  <div>
                    <label className="field-label flex items-center gap-1"><CreditCard className="w-3 h-3" /> Payment Method</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['Google Pay', 'PhonePe', 'Cash', 'Other'].map(m => (
                        <button key={m} type="button" onClick={() => setMMethod(m)}
                          className={`py-1.5 px-0.5 rounded-xl text-[11px] font-bold border transition-all ${mMethod === m
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-emerald-400'
                            }`}>
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Notes */}
                  <div>
                    <label className="field-label flex items-center gap-1"><FileText className="w-3 h-3" /> Notes (optional)</label>
                    <input type="text" value={mNotes} onChange={e => setMNotes(e.target.value)} placeholder="Transaction ref, boss name..." className="field-input" />
                  </div>
                  {/* Actions */}
                  <div className="flex gap-3 pt-0.5">
                    <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                    <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-60">
                      {submitting ? 'Saving...' : 'Save Payment'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ── EXPENSE MODAL ── */}
            {activeModal === 'expense' && (
              <>
                {/* Header */}
                <div className="bg-gradient-to-br from-rose-500 to-rose-600 px-5 pt-4 pb-5 relative">
                  <button onClick={closeModal} className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                    <ArrowUpRight className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-black text-white">Record Expense</h3>
                  <p className="text-rose-100 text-xs mt-0.5">Log fuel, toll, or any spend</p>
                </div>
                <form onSubmit={submitExpense} className="px-5 py-4 space-y-3">
                  {/* Amount hero */}
                  <div className="mt-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-300 dark:border-gray-600 p-3.5 shadow-md">
                    <label className="field-label">Amount Spent</label>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-gray-400">₹</span>
                      <input
                        type="number" value={eAmt} onChange={e => setEAmt(e.target.value)}
                        placeholder="0" min="1"
                        className="flex-1 text-2xl font-black text-rose-500 bg-transparent border-none outline-none placeholder:text-gray-400 dark:placeholder:text-gray-600"
                        required
                      />
                    </div>
                  </div>
                  {/* Category chips */}
                  <div>
                    <label className="field-label flex items-center gap-1"><Fuel className="w-3 h-3" /> Category</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['Petrol', 'CNG', 'Toll', 'Parking', 'Food', 'Other'].map(c => (
                        <button key={c} type="button" onClick={() => setECat(c)}
                          className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${eCat === c
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-rose-400'
                            }`}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Date & Time */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="field-label flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</label>
                      <input type="date" value={eDate} onChange={e => setEDate(e.target.value)} className="field-input" required />
                    </div>
                    <div>
                      <label className="field-label flex items-center gap-1"><Clock className="w-3 h-3" /> Time</label>
                      <input type="time" value={eTime} onChange={e => setETime(e.target.value)} className="field-input" required />
                    </div>
                  </div>
                  {/* Notes */}
                  <div>
                    <label className="field-label flex items-center gap-1"><FileText className="w-3 h-3" /> Notes (optional)</label>
                    <input type="text" value={eNotes} onChange={e => setENotes(e.target.value)} placeholder="Pump name, gate, receipt no..." className="field-input" />
                  </div>
                  <div className="flex gap-3 pt-0.5">
                    <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                    <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 rounded-xl text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition-all disabled:opacity-60">
                      {submitting ? 'Saving...' : 'Save Expense'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* ── ODOMETER MODAL ── */}
            {activeModal === 'km' && (
              <>
                {/* Header */}
                <div className="bg-gradient-to-br from-sky-500 to-sky-600 px-5 pt-4 pb-5 relative">
                  <button onClick={closeModal} className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                    <Gauge className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-black text-white">Log Odometer</h3>
                  <p className="text-sky-100 text-xs mt-0.5">Record start & end reading</p>
                </div>
                <form onSubmit={submitKm} className="px-5 py-4 space-y-3">
                  {/* Date */}
                  <div>
                    <label className="field-label flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</label>
                    <input type="date" value={kDate} onChange={e => setKDate(e.target.value)} className="field-input" required />
                  </div>
                  {/* KM readings side by side */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 border border-gray-300 dark:border-gray-600">
                      <label className="field-label text-sky-600 dark:text-sky-400">🌅 Morning KM</label>
                      <input
                        type="number" value={kMorning} onChange={e => setKMorning(e.target.value)}
                        placeholder="Start"
                        className="w-full text-lg font-black text-gray-800 dark:text-gray-100 bg-transparent border-none outline-none mt-1"
                        required
                      />
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 border border-gray-300 dark:border-gray-600">
                      <label className="field-label text-sky-600 dark:text-sky-400">🌙 Night KM</label>
                      <input
                        type="number" value={kNight} onChange={e => setKNight(e.target.value)}
                        placeholder="End"
                        className="w-full text-lg font-black text-gray-800 dark:text-gray-100 bg-transparent border-none outline-none mt-1"
                        required
                      />
                    </div>
                  </div>
                  {/* Live distance calculation */}
                  {kNight && Number(kNight) > Number(kMorning) ? (
                    <div className="flex items-center justify-between bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 rounded-xl px-4 py-2.5">
                      <div className="text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wide">Distance Covered</div>
                      <div className="text-xl font-black text-sky-600 dark:text-sky-400">{Number(kNight) - Number(kMorning)} <span className="text-sm font-bold">km</span></div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-2.5 border border-dashed border-gray-200 dark:border-gray-700 text-center text-xs text-gray-400">
                      Distance will appear once you enter both readings
                    </div>
                  )}
                  <div className="flex gap-3 pt-0.5">
                    <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                    <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-700 rounded-xl text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition-all disabled:opacity-60">
                      {submitting ? 'Saving...' : 'Save Reading'}
                    </button>
                  </div>
                </form>
              </>
            )}


          </div>
        </div>,
        document.body
      )}

      {activeModal === 'attendance' && (
        <AttendanceForm
          title="Log Attendance"
          onSubmit={submitAttendance}
          onClose={closeModal}
          loading={submitting}
          date={attDate}
          setDate={setAttDate}
          status={attStatus}
          setStatus={setAttStatus}
          category={attCategory}
          setCategory={setAttCategory}
          trips={attTrips}
          setTrips={setAttTrips}
          notes={attNotes}
          setNotes={setAttNotes}
        />
      )}
      {/* Location Success Modal */}
      {locSuccessModal && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-8 shadow-2xl border border-emerald-200 dark:border-emerald-800/50 text-center animate-scale-in">
            {/* Animated tick circle */}
            <div className="mx-auto mb-5 w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <CheckCircle className="w-11 h-11 text-emerald-500 dark:text-emerald-400" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-1">Location Saved!</h3>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-4">Successfully Recorded</p>
            <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl px-4 py-3 mb-6">
              <MapPin className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-sm text-gray-700 dark:text-gray-200 font-medium text-left leading-relaxed">{locSuccessModal.address}</p>
            </div>
            <button
              onClick={() => setLocSuccessModal(null)}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all"
            >
              Done
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
