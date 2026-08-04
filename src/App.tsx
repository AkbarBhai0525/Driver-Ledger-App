import { useState, useEffect, useMemo } from 'react';

import {
  Home,
  MapPin,
  Milestone,
  ClipboardCheck,
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  SlidersHorizontal,
  Sun,
  Moon,
  LogOut,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

import Navbar from './components/Navbar';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import KmTracker from './components/KmTracker';
import MoneyTracker from './components/MoneyTracker';
import ExpenseTracker from './components/ExpenseTracker';
import Reports from './components/Reports';
import History from './components/History';
import LocationHistory from './components/LocationHistory';
import AttendanceTracker from './components/AttendanceTracker';
import { KilometerRecord, ReceivedMoney, ExpenseRecord, TollParkingRecord, DashboardStats, AttendanceRecord, LocationRecord } from './types';

// Helper to format currency
const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
};

// Seed Mock Data for Guest/Demo Mode
const SEED_KMS: KilometerRecord[] = [
  {
    id: 'demo-km-1',
    userId: 'demo-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    morningKm: 15120,
    nightKm: 15180,
    totalKm: 60,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-km-2',
    userId: 'demo-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    morningKm: 15180,
    nightKm: 15260,
    totalKm: 80,
    createdAt: new Date().toISOString(),
  },
];

const SEED_MONEY: ReceivedMoney[] = [
  {
    id: 'demo-mon-1',
    userId: 'demo-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '09:30',
    amount: 1500,
    paymentMethod: 'Google Pay',
    notes: 'Advance fuel payment from Boss',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-mon-2',
    userId: 'demo-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '11:15',
    amount: 2500,
    paymentMethod: 'PhonePe',
    notes: 'Daily trip cash allowance',
    createdAt: new Date().toISOString(),
  },
];

const SEED_EXPENSES: ExpenseRecord[] = [
  {
    id: 'demo-exp-1',
    userId: 'demo-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '10:00',
    category: 'Petrol',
    amount: 500,
    notes: 'Shell Petrol Pump refilling',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-exp-2',
    userId: 'demo-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '18:45',
    category: 'CNG',
    amount: 320,
    notes: 'IGL CNG station gas refill',
    createdAt: new Date().toISOString(),
  },
];

const SEED_TOLLS: TollParkingRecord[] = [
  {
    id: 'demo-tp-1',
    userId: 'demo-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '10:45',
    type: 'Toll',
    amount: 80,
    location: 'Yamuna Expressway Lane 3',
    notes: 'Highway Toll slip #23019',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-tp-2',
    userId: 'demo-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '14:20',
    type: 'Parking',
    amount: 40,
    location: 'Cyber Hub Basement',
    notes: 'Standard 2hr Parking coupon',
    createdAt: new Date().toISOString(),
  },
];

const SEED_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'demo-att-1',
    userId: 'demo-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Present',
    category: 'TATA',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-att-2',
    userId: 'demo-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Present',
    category: 'REGO',
    trips: 4,
    createdAt: new Date().toISOString(),
  },
];

export default function App() {
  // Theme State
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') === 'dark');

  const handleToggleTheme = () => {
    setIsDark(prev => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
      return next;
    });
  };

  // Auth States
  const [token, setToken] = useState<string | null>(localStorage.getItem('ledger_token'));
  const [user, setUser] = useState<{ email: string } | null>(() => {
    const saved = localStorage.getItem('ledger_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isDemo, setIsDemo] = useState(() => localStorage.getItem('ledger_demo') === 'true');

  // DB Connection status
  const [dbStatus, setDbStatus] = useState({ mongodbConnected: false, mode: 'Offline' });

  // Navigation tab route state
  const [activeTab, setActiveTab] = useState('dashboard');

  // Unified Data Entities States
  const [kms, setKms] = useState<KilometerRecord[]>([]);
  const [moneys, setMoneys] = useState<ReceivedMoney[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [tolls, setTolls] = useState<TollParkingRecord[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [locations, setLocations] = useState<LocationRecord[]>([]);

  // Toast Notification State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Trigger Toast Notification helper
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Sync theme on mount
  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, []);

  // Sync session states with local storage
  const handleLoginSuccess = (newToken: string, loggedUser: { id: string; email: string }) => {
    localStorage.setItem('ledger_token', newToken);
    localStorage.setItem('ledger_user', JSON.stringify(loggedUser));
    localStorage.removeItem('ledger_demo');
    setToken(newToken);
    setUser(loggedUser);
    setIsDemo(false);
    showToast('Signed in successfully!', 'success');
  };

  const handleEnterDemo = () => {
    localStorage.setItem('ledger_demo', 'true');
    localStorage.removeItem('ledger_token');
    localStorage.removeItem('ledger_user');
    setIsDemo(true);
    setToken(null);
    setUser({ email: 'guest@workledger.demo' });
    showToast('Entered Demo Offline-First Mode', 'success');
  };

  const handleLogout = () => {
    localStorage.removeItem('ledger_token');
    localStorage.removeItem('ledger_user');
    localStorage.removeItem('ledger_demo');
    setToken(null);
    setUser(null);
    setIsDemo(false);
    setActiveTab('dashboard');
    showToast('Logged out successfully', 'success');
  };

  // Poll server backup connection status
  useEffect(() => {
    if (isDemo) return;
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          setDbStatus(data);
        }
      } catch (e) {
        setDbStatus({ mongodbConnected: false, mode: 'Temporary Local Standby' });
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [isDemo, token]);

  // LOAD RECORDS
  useEffect(() => {
    if (!user) return;

    if (isDemo) {
      // Local Storage Demo Cache Loader
      const localKms = localStorage.getItem('demo_kms');
      const localMoneys = localStorage.getItem('demo_moneys');
      const localExpenses = localStorage.getItem('demo_expenses');
      const localTolls = localStorage.getItem('demo_tolls');
      const localAttendances = localStorage.getItem('demo_attendances');

      if (localKms) setKms(JSON.parse(localKms));
      else {
        setKms(SEED_KMS);
        localStorage.setItem('demo_kms', JSON.stringify(SEED_KMS));
      }

      if (localMoneys) setMoneys(JSON.parse(localMoneys));
      else {
        setMoneys(SEED_MONEY);
        localStorage.setItem('demo_moneys', JSON.stringify(SEED_MONEY));
      }

      if (localExpenses) setExpenses(JSON.parse(localExpenses));
      else {
        setExpenses(SEED_EXPENSES);
        localStorage.setItem('demo_expenses', JSON.stringify(SEED_EXPENSES));
      }

      if (localTolls) setTolls(JSON.parse(localTolls));
      else {
        setTolls(SEED_TOLLS);
        localStorage.setItem('demo_tolls', JSON.stringify(SEED_TOLLS));
      }

      if (localAttendances) setAttendances(JSON.parse(localAttendances));
      else {
        setAttendances(SEED_ATTENDANCE);
        localStorage.setItem('demo_attendances', JSON.stringify(SEED_ATTENDANCE));
      }

      const localLocations = localStorage.getItem('demo_locations');
      if (localLocations) setLocations(JSON.parse(localLocations));
      else {
        setLocations([]);
        localStorage.setItem('demo_locations', JSON.stringify([]));
      }
    } else {
      // API DB Loader
      const fetchAllData = async () => {
        try {
          const headers = { Authorization: `Bearer ${token}` };
          const [kmsRes, moneyRes, expRes, tollRes, attRes, locRes] = await Promise.all([
            fetch('/api/kilometers', { headers }),
            fetch('/api/money', { headers }),
            fetch('/api/expenses', { headers }),
            fetch('/api/toll-parking', { headers }),
            fetch('/api/attendance', { headers }),
            fetch('/api/locations', { headers }),
          ]);

          if (kmsRes.ok) setKms(await kmsRes.json());
          if (moneyRes.ok) setMoneys(await moneyRes.json());
          if (expRes.ok) setExpenses(await expRes.json());
          if (tollRes.ok) setTolls(await tollRes.json());
          if (attRes.ok) setAttendances(await attRes.json());
          if (locRes.ok) setLocations(await locRes.json());
        } catch (err) {
          showToast('Failed to fetch clouds records. Operating in local mode.', 'error');
        }
      };
      fetchAllData();
    }
  }, [user, isDemo, token]);

  // DYNAMIC CALCULATIONS & AGGREGATE STATS
  const stats: DashboardStats = useMemo(() => {
    // Current Wallet Balance (Dynamic sum of all payments minus expenses and tolls)
    const totalReceived = moneys.reduce((sum, m) => sum + m.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalTolls = tolls.reduce((sum, t) => sum + t.amount, 0);
    const walletBalance = totalReceived - totalExpenses - totalTolls;

    // Filter elements matching today's local date
    const localDateStr = new Date().toISOString().split('T')[0];

    const todayKms = kms.filter((k) => k.date === localDateStr);
    const todayMoneys = moneys.filter((m) => m.date === localDateStr);
    const todayExps = expenses.filter((e) => e.date === localDateStr);
    const todayTolls = tolls.filter((t) => t.date === localDateStr);
    const todayAttendances = attendances.filter((a) => a.date === localDateStr);

    const todayKm = todayKms.reduce((sum, k) => sum + k.totalKm, 0);
    const todayReceived = todayMoneys.reduce((sum, m) => sum + m.amount, 0);
    const todayExpenses = todayExps.reduce((sum, e) => sum + e.amount, 0) + todayTolls.reduce((sum, t) => sum + t.amount, 0);

    const todayPetrolCng = todayExps.filter((e) => e.category === 'Petrol' || e.category === 'CNG').reduce((sum, e) => sum + e.amount, 0);
    const todayToll = todayTolls.filter((t) => t.type === 'Toll').reduce((sum, t) => sum + t.amount, 0) +
      todayExps.filter((e) => e.category === 'Toll').reduce((sum, e) => sum + e.amount, 0);
    const todayParking = todayTolls.filter((t) => t.type === 'Parking').reduce((sum, t) => sum + t.amount, 0) +
      todayExps.filter((e) => e.category === 'Parking').reduce((sum, e) => sum + e.amount, 0);

    const todayAttendance = todayAttendances[0]?.status;
    const todayAttendanceDetails = todayAttendances[0] ? {
      category: todayAttendances[0].category,
      trips: todayAttendances[0].trips
    } : undefined;

    return {
      walletBalance,
      todayKm,
      todayExpenses,
      todayReceived,
      todayPetrolCng,
      todayToll,
      todayParking,
      todayAttendance,
      todayAttendanceDetails,
    };
  }, [kms, moneys, expenses, tolls, attendances]);

  // Determine standard Odometer Morning KM to pre-fill kilometer tracking forms
  const lastNightKm = useMemo(() => {
    if (kms.length === 0) return 0;
    const sorted = [...kms].sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0].nightKm;
  }, [kms]);

  // DATA MUTATORS: CREATE RECORDS
  const addKilometerRecord = async (data: any) => {
    if (isDemo) {
      const newRec: KilometerRecord = {
        id: `demo-km-${Date.now()}`,
        userId: 'demo-user',
        date: data.date,
        morningKm: Number(data.morningKm),
        nightKm: Number(data.nightKm),
        totalKm: Number(data.nightKm) - Number(data.morningKm),
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...kms].sort((a, b) => b.date.localeCompare(a.date));
      setKms(updated);
      localStorage.setItem('demo_kms', JSON.stringify(updated));
    } else {
      const res = await fetch('/api/kilometers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save');
      const record = await res.json();
      setKms([record, ...kms].sort((a, b) => b.date.localeCompare(a.date)));
    }
  };

  const addMoneyRecord = async (data: any) => {
    if (isDemo) {
      const newRec: ReceivedMoney = {
        id: `demo-mon-${Date.now()}`,
        userId: 'demo-user',
        date: data.date,
        time: data.time,
        amount: Number(data.amount),
        paymentMethod: data.paymentMethod,
        notes: data.notes,
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...moneys].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
      setMoneys(updated);
      localStorage.setItem('demo_moneys', JSON.stringify(updated));
    } else {
      const res = await fetch('/api/money', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save');
      const record = await res.json();
      setMoneys([record, ...moneys].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)));
    }
  };

  const addExpenseRecord = async (data: any) => {
    if (isDemo) {
      const newRec: ExpenseRecord = {
        id: `demo-exp-${Date.now()}`,
        userId: 'demo-user',
        date: data.date,
        time: data.time,
        category: data.category,
        amount: Number(data.amount),
        notes: data.notes,
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
      setExpenses(updated);
      localStorage.setItem('demo_expenses', JSON.stringify(updated));
    } else {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save');
      const record = await res.json();
      setExpenses([record, ...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)));
    }
  };

  const addTollParkingRecord = async (data: any) => {
    if (isDemo) {
      const newRec: TollParkingRecord = {
        id: `demo-tp-${Date.now()}`,
        userId: 'demo-user',
        date: data.date,
        time: data.time,
        type: data.type,
        amount: Number(data.amount),
        location: data.location,
        notes: data.notes,
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...tolls].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
      setTolls(updated);
      localStorage.setItem('demo_tolls', JSON.stringify(updated));
    } else {
      const res = await fetch('/api/toll-parking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save');
      const record = await res.json();
      setTolls([record, ...tolls].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)));
    }
  };

  // DATA MUTATORS: EDIT RECORDS
  const editKilometerRecord = async (id: string, data: any) => {
    if (isDemo) {
      const updated = kms.map((k) =>
        k.id === id
          ? {
            ...k,
            date: data.date,
            morningKm: Number(data.morningKm),
            nightKm: Number(data.nightKm),
            totalKm: Number(data.nightKm) - Number(data.morningKm),
          }
          : k
      );
      setKms(updated);
      localStorage.setItem('demo_kms', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/kilometers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Edit failed');
      const updatedItem = await res.json();
      setKms(kms.map((k) => (k.id === id ? updatedItem : k)));
    }
  };

  const editMoneyRecord = async (id: string, data: any) => {
    if (isDemo) {
      const updated = moneys.map((m) =>
        m.id === id
          ? {
            ...m,
            date: data.date,
            time: data.time,
            amount: Number(data.amount),
            paymentMethod: data.paymentMethod,
            notes: data.notes,
          }
          : m
      );
      setMoneys(updated);
      localStorage.setItem('demo_moneys', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/money/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Edit failed');
      const updatedItem = await res.json();
      setMoneys(moneys.map((m) => (m.id === id ? updatedItem : m)));
    }
  };

  const editExpenseRecord = async (id: string, data: any) => {
    if (isDemo) {
      const updated = expenses.map((e) =>
        e.id === id
          ? {
            ...e,
            date: data.date,
            time: data.time,
            category: data.category,
            amount: Number(data.amount),
            notes: data.notes,
          }
          : e
      );
      setExpenses(updated);
      localStorage.setItem('demo_expenses', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Edit failed');
      const updatedItem = await res.json();
      setExpenses(expenses.map((e) => (e.id === id ? updatedItem : e)));
    }
  };

  const editTollParkingRecord = async (id: string, data: any) => {
    if (isDemo) {
      const updated = tolls.map((t) =>
        t.id === id
          ? {
            ...t,
            date: data.date,
            time: data.time,
            type: data.type,
            amount: Number(data.amount),
            location: data.location,
            notes: data.notes,
          }
          : t
      );
      setTolls(updated);
      localStorage.setItem('demo_tolls', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/toll-parking/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Edit failed');
      const updatedItem = await res.json();
      setTolls(tolls.map((t) => (t.id === id ? updatedItem : t)));
    }
  };

  // DATA MUTATORS: DELETE RECORDS
  const deleteKilometerRecord = async (id: string) => {
    if (isDemo) {
      const updated = kms.filter((k) => k.id !== id);
      setKms(updated);
      localStorage.setItem('demo_kms', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/kilometers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setKms(kms.filter((k) => k.id !== id));
    }
  };

  const deleteMoneyRecord = async (id: string) => {
    if (isDemo) {
      const updated = moneys.filter((m) => m.id !== id);
      setMoneys(updated);
      localStorage.setItem('demo_moneys', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/money/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setMoneys(moneys.filter((m) => m.id !== id));
    }
  };

  const deleteExpenseRecord = async (id: string) => {
    if (isDemo) {
      const updated = expenses.filter((e) => e.id !== id);
      setExpenses(updated);
      localStorage.setItem('demo_expenses', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setExpenses(expenses.filter((e) => e.id !== id));
    }
  };

  const deleteTollParkingRecord = async (id: string) => {
    if (isDemo) {
      const updated = tolls.filter((t) => t.id !== id);
      setTolls(updated);
      localStorage.setItem('demo_tolls', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/toll-parking/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setTolls(tolls.filter((t) => t.id !== id));
    }
  };

  const addAttendanceRecord = async (data: any) => {
    if (isDemo) {
      const newRec: AttendanceRecord = {
        id: `demo-att-${Date.now()}`,
        userId: 'demo-user',
        date: data.date,
        status: data.status,
        category: data.status === 'Present' ? data.category : undefined,
        trips: data.status === 'Present' && data.trips !== undefined ? Number(data.trips) : undefined,
        notes: data.notes || '',
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...attendances].sort((a, b) => b.date.localeCompare(a.date));
      setAttendances(updated);
      localStorage.setItem('demo_attendances', JSON.stringify(updated));
    } else {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save');
      const record = await res.json();
      setAttendances([record, ...attendances].sort((a, b) => b.date.localeCompare(a.date)));
    }
  };

  const editAttendanceRecord = async (id: string, data: any) => {
    if (isDemo) {
      const updated = attendances.map((a) =>
        a.id === id
          ? {
            ...a,
            date: data.date,
            status: data.status,
            category: data.status === 'Present' ? data.category : undefined,
            trips: data.status === 'Present' && data.trips !== undefined ? Number(data.trips) : undefined,
            notes: data.notes || '',
          }
          : a
      );
      setAttendances(updated);
      localStorage.setItem('demo_attendances', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/attendance/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Edit failed');
      const updatedItem = await res.json();
      setAttendances(attendances.map((a) => (a.id === id ? updatedItem : a)));
    }
  };

  const deleteAttendanceRecord = async (id: string) => {
    if (isDemo) {
      const updated = attendances.filter((a) => a.id !== id);
      setAttendances(updated);
      localStorage.setItem('demo_attendances', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/attendance/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setAttendances(attendances.filter((a) => a.id !== id));
    }
  };

  const addLocationRecord = async (data: any) => {
    if (isDemo) {
      const newRec: LocationRecord = {
        id: `demo-loc-${Date.now()}`,
        userId: 'demo-user',
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        areaName: data.areaName,
        timestamp: Number(data.timestamp) || Date.now(),
        createdAt: new Date().toISOString(),
      };
      const updated = [newRec, ...locations];
      setLocations(updated);
      localStorage.setItem('demo_locations', JSON.stringify(updated));
      return newRec;
    } else {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to save location');
      const record = await res.json();
      setLocations((prev) => [record, ...prev]);
      return record;
    }
  };

  const deleteLocationRecord = async (id: string) => {
    if (isDemo) {
      const updated = locations.filter((l) => l.id !== id);
      setLocations(updated);
      localStorage.setItem('demo_locations', JSON.stringify(updated));
    } else {
      const res = await fetch(`/api/locations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setLocations((prev) => prev.filter((l) => l.id !== id));
    }
  };

  // EXPORT PROCESSOR (Triggers file download)
  const handleExportCsv = async () => {
    if (isDemo) {
      // Direct browser client-side CSV trigger for Demo Mode
      const rows = [
        ['Date', 'Time', 'Type', 'Category / Subtype', 'Amount (INR)', 'Location / Payment Method', 'Notes'],
      ];

      moneys.forEach((m) => {
        rows.push([m.date, m.time, 'INCOMING (RECEIVED)', m.paymentMethod, `+${m.amount}`, m.paymentMethod, m.notes || '']);
      });

      expenses.forEach((e) => {
        rows.push([e.date, e.time, 'OUTGOING (EXPENSE)', e.category, `-${e.amount}`, '', e.notes || '']);
      });

      tolls.forEach((t) => {
        rows.push([t.date, t.time, `OUTGOING (${t.type.toUpperCase()})`, t.type, `-${t.amount}`, t.location || '', t.notes || '']);
      });

      kms.forEach((k) => {
        rows.push([k.date, '-', 'KM TRACKER', 'Kilometers', `${k.totalKm} km`, `Morning: ${k.morningKm} | Night: ${k.nightKm}`, '']);
      });

      attendances.forEach((a) => {
        const details = (a.status === 'Present' && a.trips !== undefined ? `Trips: ${a.trips}` : (a.category || '-')) + (a.notes ? ` (Notes: ${a.notes})` : '');
        rows.push([
          a.date,
          '-',
          'ATTENDANCE',
          a.status,
          '',
          a.category || '-',
          details
        ]);
      });

      // Sort rows by date descending
      const header = rows[0];
      const sorted = rows.slice(1).sort((a, b) => b[0].localeCompare(a[0]));
      const content = [header, ...sorted]
        .map((r) => r.map((c) => `"${(c || '').toString().replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'ledger-history-report.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Spreadsheet CSV saved!', 'success');
    } else {
      try {
        const res = await fetch('/api/export?format=csv', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to generate export file');
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ledger-history-report.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Spreadsheet CSV downloaded!', 'success');
      } catch (err) {
        showToast('Export failed', 'error');
      }
    }
  };

  // If user is not logged in, prompt Auth Screen
  if (!user) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <Auth onLoginSuccess={handleLoginSuccess} onEnterDemo={handleEnterDemo} />
        {toast && (
          <div className={`fixed bottom-6 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold animate-fade-in ${toast.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>
            {toast.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-500" />}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-full overflow-hidden transition-colors duration-200 ${isDark ? 'dark bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex w-56 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex-col h-full flex-shrink-0">
        {/* Sidebar Brand header */}
        <div className="px-5 h-14 flex items-center gap-2.5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="font-extrabold text-white text-xs">W</span>
          </div>
          <span className="font-bold text-[15px] tracking-tight text-gray-900 dark:text-white">WorkLedger</span>
        </div>

        {/* Sidebar navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {[
            { id: 'dashboard', name: 'Dashboard', icon: Home },
            { id: 'location_history', name: 'GPS Tracking', icon: MapPin },
            { id: 'km', name: 'Odometer', icon: Milestone },
            { id: 'attendance', name: 'Attendance', icon: ClipboardCheck },
            { id: 'money', name: 'Money In', icon: ArrowDownLeft },
            { id: 'expenses', name: 'Expenses', icon: ArrowUpRight },
            { id: 'reports', name: 'Reports', icon: FileSpreadsheet },
            { id: 'history', name: 'Ledger', icon: SlidersHorizontal },
          ].map((tab) => {
            const IconComponent = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                id={`desktop-sidebar-tab-${tab.id}`}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${isSelected
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
              >
                <IconComponent className="w-4 h-4 shrink-0" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center justify-between px-1 py-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-2 h-2 rounded-full shrink-0 ${isDemo ? 'bg-amber-400' : dbStatus.mongodbConnected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 truncate">{user.email.split('@')[0]}</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={handleToggleTheme} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all" title="Toggle theme">
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button onClick={handleLogout} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all" title="Logout">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Desktop top header bar */}
        <header className="hidden md:flex h-14 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 items-center justify-between flex-shrink-0 z-10">
          <h1 className="text-sm font-bold text-gray-900 dark:text-white">
            {activeTab === 'km' ? 'Odometer Log' : activeTab === 'money' ? 'Money Received' : activeTab === 'expenses' ? 'Expenses' : activeTab === 'history' ? 'Ledger History' : activeTab === 'location_history' ? 'GPS Route Tracking' : activeTab === 'attendance' ? 'Attendance' : activeTab === 'dashboard' ? 'Dashboard' : activeTab === 'reports' ? 'Reports' : activeTab}
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <div className={`text-sm font-bold ${stats.walletBalance >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'}`}>
              {formatCurrency(stats.walletBalance)}
            </div>
          </div>
        </header>

        {/* Mobile top header bar */}
        <div className="md:hidden flex-shrink-0">
          <Navbar
            user={user}
            onLogout={handleLogout}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            dbStatus={dbStatus}
            isDemo={isDemo}
          />
        </div>

        {/* Scrollable workspace content */}
        <div id="workspace-container" className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-50 dark:bg-gray-950">
          <div className="max-w-4xl mx-auto space-y-6 pb-20 md:pb-6">
            {activeTab === 'dashboard' && (
              <Dashboard
                stats={stats}
                lastNightKm={lastNightKm}
                onAddMoney={addMoneyRecord}
                onAddExpense={addExpenseRecord}
                onAddKm={addKilometerRecord}
                onAddTollParking={addTollParkingRecord}
                onAddAttendance={addAttendanceRecord}
                locationLogs={locations}
                onAddLocationLog={addLocationRecord}
                onNavigateToTab={setActiveTab}
                showToast={showToast}
              />
            )}

            {activeTab === 'km' && (
              <KmTracker
                records={kms}
                onAdd={addKilometerRecord}
                onEdit={editKilometerRecord}
                onDelete={deleteKilometerRecord}
                showToast={showToast}
              />
            )}

            {activeTab === 'money' && (
              <MoneyTracker
                records={moneys}
                onAdd={addMoneyRecord}
                onEdit={editMoneyRecord}
                onDelete={deleteMoneyRecord}
                showToast={showToast}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpenseTracker
                records={expenses}
                onAdd={addExpenseRecord}
                onEdit={editExpenseRecord}
                onDelete={deleteExpenseRecord}
                showToast={showToast}
              />
            )}



            {activeTab === 'reports' && (
              <Reports
                kms={kms}
                moneys={moneys}
                expenses={expenses}
                tolls={tolls}
                isDemo={isDemo}
                onExportCsv={handleExportCsv}
              />
            )}

            {activeTab === 'history' && (
              <History
                moneys={moneys}
                expenses={expenses}
                tolls={tolls}
                onEditMoney={editMoneyRecord}
                onDeleteMoney={deleteMoneyRecord}
                onEditExpense={editExpenseRecord}
                onDeleteExpense={deleteExpenseRecord}
                onEditTollParking={editTollParkingRecord}
                onDeleteTollParking={deleteTollParkingRecord}
                showToast={showToast}
              />
            )}

            {activeTab === 'location_history' && (
              <LocationHistory
                records={locations}
                onDelete={deleteLocationRecord}
                onBack={() => setActiveTab('dashboard')}
                showToast={showToast}
              />
            )}

            {activeTab === 'attendance' && (
              <AttendanceTracker
                records={attendances}
                onAdd={addAttendanceRecord}
                onEdit={editAttendanceRecord}
                onDelete={deleteAttendanceRecord}
                showToast={showToast}
              />
            )}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 md:hidden flex justify-around items-center h-16 px-2 print:hidden shadow-lg">
        {[
          { id: 'dashboard', label: 'Home', icon: Home },
          { id: 'km', label: 'Odo', icon: Milestone },
          { id: 'attendance', label: 'Duty', icon: ClipboardCheck },
          { id: 'reports', label: 'Stats', icon: FileSpreadsheet },
          { id: 'history', label: 'Ledger', icon: SlidersHorizontal },
        ].map((tab) => {
          const IconComponent = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              id={`mobile-tab-${tab.id}`}
              className="flex flex-col items-center justify-center flex-1 h-full py-2 group focus:outline-none"
            >
              <div
                className={`p-1.5 rounded-xl transition-all ${isSelected
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 scale-110'
                  : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'
                  }`}
              >
                <IconComponent className="w-5 h-5" />
              </div>
              <span
                className={`text-[9px] font-bold mt-0.5 transition-all ${isSelected ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : 'text-slate-400'
                  }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification Box */}
      {toast && (
        <div className={`fixed bottom-20 md:bottom-5 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-xl border text-xs font-semibold animate-fade-in ${toast.type === 'success'
          ? 'bg-white dark:bg-gray-900 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50'
          : 'bg-white dark:bg-gray-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50'
          }`}>
          {toast.type === 'success' ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5 text-rose-500" />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
