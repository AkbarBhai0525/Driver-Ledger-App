import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Loader2,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  CheckCircle,
  AlertCircle,
  Navigation,
} from 'lucide-react';
import LocationHistory, { formatLocalDate } from './components/LocationHistory';
import { LocationRecord } from './types';

export default function App() {
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [dbStatus, setDbStatus] = useState({ mongodbConnected: false, mode: 'Local' });
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => formatLocalDate(new Date()));

  // GPS & Search states
  const [locLoading, setLocLoading] = useState(false);
  const [locStatus, setLocStatus] = useState('');
  const [manualSearch, setManualSearch] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync theme on mount
  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark]);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      return next;
    });
  };

  // Load storage status & locations on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [statusRes, locRes] = await Promise.all([
          fetch('/api/status'),
          fetch('/api/locations'),
        ]);
        if (statusRes.ok) {
          setDbStatus(await statusRes.json());
        }
        if (locRes.ok) {
          setLocations(await locRes.json());
        }
      } catch {
        showToast('Failed to load route history', 'error');
      } finally {
        setLoadingLogs(false);
      }
    };
    loadInitialData();
  }, []);

  const lookupReverse = async (lat: number, lon: number): Promise<string> => {
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const d = await r.json();
      return (d.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`)
        .split(',')
        .slice(0, 3)
        .join(', ');
    } catch {
      return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    }
  };

  const saveLocation = async (lat: number, lon: number, areaName: string) => {
    const timestamp = Date.now();
    const res = await fetch('/api/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude: lat, longitude: lon, areaName, timestamp }),
    });
    if (!res.ok) throw new Error('Failed to save location');
    const record: LocationRecord = await res.json();
    setLocations((prev) => [record, ...prev]);
    setSelectedDate(formatLocalDate(record.timestamp));
    showToast('Location logged!', 'success');
  };

  const handleGPS = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser', 'error');
      return;
    }
    setLocLoading(true);
    setLocStatus('Getting your current position...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const address = await lookupReverse(lat, lon);
          setLocStatus(`Logged: ${address}`);
          await saveLocation(lat, lon, address);
        } catch {
          showToast('Failed to save location', 'error');
        } finally {
          setLocLoading(false);
        }
      },
      (err) => {
        setLocStatus('Location access denied or unavailable');
        setLocLoading(false);
        showToast('Location error: ' + err.message, 'error');
        alert(
          "Location access is disabled or device GPS is off.\n\nTo log your location:\n1. Click the Lock/Settings icon next to the URL in your browser address bar and set Location to 'Allow'.\n2. Make sure your device GPS location services are turned ON."
        );
      },
      { enableHighAccuracy: true }
    );
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSearch.trim()) return;
    setSearchLoading(true);
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(manualSearch)}&format=json&limit=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const results = await r.json();
      if (!results.length) {
        showToast('No location found for that search', 'error');
        return;
      }
      const { lat, lon, display_name } = results[0];
      const address = display_name.split(',').slice(0, 3).join(', ');
      setLocStatus(`Logged: ${address}`);
      setManualSearch('');
      await saveLocation(parseFloat(lat), parseFloat(lon), address);
    } catch {
      showToast('Search failed', 'error');
    } finally {
      setSearchLoading(false);
    }
  };

  const deleteLocationRecord = async (id: string) => {
    const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    setLocations((prev) => prev.filter((l) => l.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Top Header */}
      <header className="sticky top-0 z-40 h-14 w-full bg-white/85 dark:bg-gray-900/85 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
              <Navigation className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-[15px] tracking-tight text-gray-900 dark:text-white">
              Route Tracker
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                dbStatus.mongodbConnected
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/40'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'
              }`}
            >
              {dbStatus.mongodbConnected ? (
                <>
                  <Cloud className="w-3 h-3" />
                  <span>Cloud</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3 h-3" />
                  <span>Local</span>
                </>
              )}
            </div>

            <button
              onClick={handleToggleTheme}
              className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Single Main Screen */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* GPS Location Action Card */}
        <section className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-100 dark:border-gray-800 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              GPS Route Check-In
            </h2>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
          </div>

          <button
            onClick={handleGPS}
            disabled={locLoading}
            id="gps-track-btn"
            className="flex items-center justify-center gap-2.5 px-4 py-3 w-full bg-white dark:bg-gray-800 border border-black dark:border-gray-700 hover:bg-black hover:text-white dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-60 text-black dark:text-gray-100 rounded-2xl text-sm font-bold transition-all cursor-pointer"
          >
            {locLoading ? (
              <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            ) : (
              <svg viewBox="77.3 0 357.4 512" className="w-7 h-7 shrink-0" fill="none">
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
              onChange={(e) => setManualSearch(e.target.value)}
              placeholder="Or search location manually..."
              className="flex-1 field-input"
            />
            <button
              type="submit"
              disabled={searchLoading}
              aria-label="Search location"
              className="px-3.5 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
            >
              {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </form>

          {locStatus && (
            <div className="flex items-start gap-2 px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/70 rounded-xl">
              <MapPin className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
              <p className="text-xs text-gray-600 dark:text-gray-300 font-medium leading-relaxed">{locStatus}</p>
            </div>
          )}
        </section>

        {/* Route History directly on the main screen */}
        {loadingLogs ? (
          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-100 dark:border-gray-800 p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          </div>
        ) : (
          <LocationHistory
            records={locations}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            onDelete={deleteLocationRecord}
            showToast={showToast}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-xl border text-xs font-semibold animate-fade-in ${
            toast.type === 'success'
              ? 'bg-white dark:bg-gray-900 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-white dark:bg-gray-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-3.5 h-3.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
