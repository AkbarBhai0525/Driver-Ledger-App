import { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Calendar,
  ChevronRight,
  TrendingUp,
  Milestone,
  ArrowDownLeft,
  ArrowUpRight,
  Fuel,
  Receipt,
  SquareParking,
} from 'lucide-react';
import { KilometerRecord, ReceivedMoney, ExpenseRecord, TollParkingRecord } from '../types';

interface ReportsProps {
  kms: KilometerRecord[];
  moneys: ReceivedMoney[];
  expenses: ExpenseRecord[];
  tolls: TollParkingRecord[];
  isDemo: boolean;
  onExportCsv: () => void;
}

export default function Reports({ kms, moneys, expenses, tolls, isDemo, onExportCsv }: ReportsProps) {
  const [filterType, setFilterType] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('month');
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Date Filtering Helper
  const filteredData = useMemo(() => {
    const now = new Date();
    let startLimit = new Date();
    let endLimit = new Date();

    // Reset times to start/end of day for accurate comparison
    const startOfDay = (d: Date) => {
      d.setHours(0, 0, 0, 0);
      return d;
    };
    const endOfDay = (d: Date) => {
      d.setHours(23, 59, 59, 999);
      return d;
    };

    if (filterType === 'today') {
      startLimit = startOfDay(new Date());
      endLimit = endOfDay(new Date());
    } else if (filterType === 'yesterday') {
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      startLimit = startOfDay(yest);
      endLimit = endOfDay(yest);
    } else if (filterType === 'week') {
      // Start of current week (e.g., 7 days ago)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      startLimit = startOfDay(weekAgo);
      endLimit = endOfDay(new Date());
    } else if (filterType === 'month') {
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      startLimit = startOfDay(monthAgo);
      endLimit = endOfDay(new Date());
    } else {
      startLimit = startOfDay(new Date(startDate));
      endLimit = endOfDay(new Date(endDate));
    }

    const checkInDateRange = (dateStr: string) => {
      const recordDate = startOfDay(new Date(dateStr));
      return recordDate >= startLimit && recordDate <= endLimit;
    };

    return {
      kms: kms.filter((k) => checkInDateRange(k.date)),
      moneys: moneys.filter((m) => checkInDateRange(m.date)),
      expenses: expenses.filter((e) => checkInDateRange(e.date)),
      tolls: tolls.filter((t) => checkInDateRange(t.date)),
    };
  }, [filterType, startDate, endDate, kms, moneys, expenses, tolls]);

  // Aggregate Calculations
  const aggregates = useMemo(() => {
    const totalKm = filteredData.kms.reduce((sum, k) => sum + k.totalKm, 0);
    const totalReceived = filteredData.moneys.reduce((sum, m) => sum + m.amount, 0);

    const petrolCost = filteredData.expenses.filter((e) => e.category === 'Petrol').reduce((sum, e) => sum + e.amount, 0);
    const cngCost = filteredData.expenses.filter((e) => e.category === 'CNG').reduce((sum, e) => sum + e.amount, 0);
    const otherExp = filteredData.expenses
      .filter((e) => e.category !== 'Petrol' && e.category !== 'CNG' && e.category !== 'Toll' && e.category !== 'Parking')
      .reduce((sum, e) => sum + e.amount, 0);

    const tollCost = filteredData.tolls.filter((t) => t.type === 'Toll').reduce((sum, t) => sum + t.amount, 0) +
      filteredData.expenses.filter((e) => e.category === 'Toll').reduce((sum, e) => sum + e.amount, 0);

    const parkingCost = filteredData.tolls.filter((t) => t.type === 'Parking').reduce((sum, t) => sum + t.amount, 0) +
      filteredData.expenses.filter((e) => e.category === 'Parking').reduce((sum, e) => sum + e.amount, 0);

    const totalExpenses = petrolCost + cngCost + otherExp + tollCost + parkingCost;
    const periodBalance = totalReceived - totalExpenses;

    return {
      totalKm,
      totalReceived,
      petrolCost,
      cngCost,
      otherExp,
      tollCost,
      parkingCost,
      totalExpenses,
      periodBalance,
    };
  }, [filteredData]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // SVG Chart: Expense Category Donut
  const donutChartData = useMemo(() => {
    const { petrolCost, cngCost, otherExp, tollCost, parkingCost } = aggregates;
    const total = petrolCost + cngCost + otherExp + tollCost + parkingCost;

    if (total === 0) return [];

    return [
      { name: 'Petrol', value: petrolCost, color: '#f59e0b' },
      { name: 'CNG', value: cngCost, color: '#10b981' },
      { name: 'Toll', value: tollCost, color: '#0ea5e9' },
      { name: 'Parking', value: parkingCost, color: '#f43f5e' },
      { name: 'Other', value: otherExp, color: '#6b7280' },
    ].filter((item) => item.value > 0);
  }, [aggregates]);

  const donutPaths = useMemo(() => {
    let accumulatedAngle = 0;
    const radius = 50;
    const cx = 60;
    const cy = 60;
    const total = donutChartData.reduce((sum, item) => sum + item.value, 0);

    return donutChartData.map((item) => {
      const percentage = item.value / total;
      const angle = percentage * 360;

      // Calculate SVG Arc coordinates
      const startAngle = accumulatedAngle;
      const endAngle = accumulatedAngle + angle;

      const polarToCartesian = (centerX: number, centerY: number, r: number, angleInDegrees: number) => {
        const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
        return {
          x: centerX + r * Math.cos(angleInRadians),
          y: centerY + r * Math.sin(angleInRadians),
        };
      };

      const start = polarToCartesian(cx, cy, radius, endAngle);
      const end = polarToCartesian(cx, cy, radius, startAngle);
      const largeArcFlag = angle <= 180 ? '0' : '1';

      const d = [
        'M', start.x, start.y,
        'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y
      ].join(' ');

      accumulatedAngle += angle;

      return {
        ...item,
        d,
        percentage: Math.round(percentage * 100),
      };
    });
  }, [donutChartData]);

  // SVG Chart: Distance Traveled Bar Chart (Last 7 entries)
  const lastDistanceBars = useMemo(() => {
    const sortedKms = [...filteredData.kms].sort((a, b) => a.date.localeCompare(b.date));
    const slice = sortedKms.slice(-7);
    const maxVal = Math.max(...slice.map((k) => k.totalKm), 10);

    return slice.map((k) => {
      const height = (k.totalKm / maxVal) * 80; // Scale to 80px max height
      const dateLabel = new Date(k.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      return {
        date: dateLabel,
        totalKm: k.totalKm,
        height,
      };
    });
  }, [filteredData.kms]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in print:p-8 print:bg-white print:text-black">
      {/* Printable Cover Header (visible only on print) */}
      <div className="hidden print:block mb-8 border-b-2 border-gray-900 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">WORK RECORD LEDGER SHEET</h1>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-1">
          Generated on {new Date().toLocaleDateString('en-IN')} | Verified Driver Ledger
        </p>
      </div>

      {/* Screen Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        {/* Action Triggers */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={handlePrint}
            id="print-pdf-btn"
            className="flex items-center space-x-2 py-2 px-4 rounded-xl text-xs font-bold border border-gray-200 dark:border-gray-800 bg-white hover:bg-gray-50 dark:bg-gray-900 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-all focus:outline-none"
          >
            <Printer className="w-4 h-4 text-indigo-600" />
            <span>Save PDF / Print</span>
          </button>
          <button
            onClick={onExportCsv}
            id="export-csv-btn"
            className="flex items-center space-x-2 py-2 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/10 transition-all focus:outline-none"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV Sheet</span>
          </button>
        </div>
      </div>

      {/* Period Select Filter Tabs */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-md flex flex-wrap items-center gap-3 print:hidden">
        <span className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 mr-2 flex items-center space-x-1">
          <Calendar className="w-4 h-4" />
          <span>Select Period:</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'today', name: 'Today' },
            { id: 'yesterday', name: 'Yesterday' },
            { id: 'week', name: 'Last 7 Days' },
            { id: 'month', name: 'Last 30 Days' },
            { id: 'custom', name: 'Custom Range' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as any)}
              id={`report-tab-${tab.id}`}
              className={`py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all ${filterType === tab.id
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800/60 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
            >
              {tab.name}
            </button>
          ))}
        </div>

        {/* Custom Range Fields */}
        {filterType === 'custom' && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-800">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2 py-1 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs text-gray-800 dark:text-gray-200"
            />
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2 py-1 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs text-gray-800 dark:text-gray-200"
            />
          </div>
        )}
      </div>

      {/* Stats Summary Grid Block */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Kilometers */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm print:border-gray-300">
          <div className="flex items-center justify-between mb-3 text-indigo-600">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Total KM Travelled</span>
            <Milestone className="w-5 h-5" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{aggregates.totalKm} km</p>
          <span className="text-[10px] text-gray-400 font-medium">Odometer accumulation</span>
        </div>

        {/* Total Received */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm print:border-gray-300">
          <div className="flex items-center justify-between mb-3 text-emerald-600">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Total Funds In</span>
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600">{formatCurrency(aggregates.totalReceived)}</p>
          <span className="text-[10px] text-gray-400 font-medium">PhonePe / GPay received</span>
        </div>

        {/* Total Expenses */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm print:border-gray-300">
          <div className="flex items-center justify-between mb-3 text-rose-600">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Total Funds Out</span>
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <p className="text-2xl font-extrabold text-rose-600">{formatCurrency(aggregates.totalExpenses)}</p>
          <span className="text-[10px] text-gray-400 font-medium">Petrol, CNG, toll, parking</span>
        </div>

        {/* Net Period Balance */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm print:border-gray-300">
          <div className="flex items-center justify-between mb-3 text-indigo-600">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Net Period Savings</span>
            <TrendingUp className="w-5 h-5" />
          </div>
          <p className={`text-2xl font-extrabold ${aggregates.periodBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatCurrency(aggregates.periodBalance)}
          </p>
          <span className="text-[10px] text-gray-400 font-medium">Wallet delta inside period</span>
        </div>
      </div>

      {/* Expense Detail Breakdown Sheet */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1">
        {/* Category breakdown table */}
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl overflow-hidden p-6 print:border-gray-300">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-4">
            Spend Categorization Ledger
          </h3>
          <div className="space-y-4">
            {/* Petrol */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
                  <Fuel className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">Petrol Cost</h4>
                  <p className="text-[10px] text-gray-400">Regular fuel slips</p>
                </div>
              </div>
              <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(aggregates.petrolCost)}</p>
            </div>

            {/* CNG */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Fuel className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">CNG Cost</h4>
                  <p className="text-[10px] text-gray-400">Gas station notes</p>
                </div>
              </div>
              <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(aggregates.cngCost)}</p>
            </div>

            {/* Toll */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-500">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">Highway Toll Plaza</h4>
                  <p className="text-[10px] text-gray-400">Plaza slip registers</p>
                </div>
              </div>
              <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(aggregates.tollCost)}</p>
            </div>

            {/* Parking */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500">
                  <SquareParking className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">Parking Fees</h4>
                  <p className="text-[10px] text-gray-400">Parking ticket registers</p>
                </div>
              </div>
              <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(aggregates.parkingCost)}</p>
            </div>

            {/* Other */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-gray-500/10 text-gray-500">
                  <Fuel className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">Other Expenses</h4>
                  <p className="text-[10px] text-gray-400">Miscellaneous items</p>
                </div>
              </div>
              <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(aggregates.otherExp)}</p>
            </div>
          </div>
        </div>

        {/* Custom SVG Graphics Column */}
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl p-6 flex flex-col justify-between print:hidden">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-4">
            Visual Cost & Distance Allocation
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center my-auto">
            {/* Donut Chart: Expenses Ring */}
            <div className="flex flex-col items-center">
              <h4 className="text-xs font-semibold text-gray-400 mb-3 text-center">Expense Share</h4>
              {aggregates.totalExpenses === 0 ? (
                <div className="h-32 flex items-center justify-center text-xs text-gray-400">No costs to plot</div>
              ) : (
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg width="120" height="120" viewBox="0 0 120 120" className="transform -rotate-90">
                    {donutPaths.map((pathItem, idx) => (
                      <path
                        key={idx}
                        d={pathItem.d}
                        fill="none"
                        stroke={pathItem.color}
                        strokeWidth="14"
                        className="transition-all hover:stroke-[18] cursor-pointer"
                      >
                        <title>{`${pathItem.name}: ${pathItem.percentage}%`}</title>
                      </path>
                    ))}
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-[10px] uppercase font-bold text-gray-400">Total Spent</span>
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      {formatCurrency(aggregates.totalExpenses)}
                    </span>
                  </div>
                </div>
              )}

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {donutPaths.map((item, idx) => (
                  <div key={idx} className="flex items-center space-x-1 text-[10px] font-semibold text-gray-500">
                    <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: item.color }} />
                    <span>{item.name} ({item.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bar Chart: KM Traveled */}
            <div className="flex flex-col items-center">
              <h4 className="text-xs font-semibold text-gray-400 mb-3 text-center">Daily Odometer Traveled</h4>
              {lastDistanceBars.length === 0 ? (
                <div className="h-32 flex items-center justify-center text-xs text-gray-400">No distance records</div>
              ) : (
                <div className="w-full flex items-end justify-between h-32 px-2 border-b border-gray-100 dark:border-gray-800">
                  {lastDistanceBars.map((bar, idx) => (
                    <div key={idx} className="flex flex-col items-center flex-1 group relative">
                      <div className="text-[9px] font-extrabold text-indigo-600 mb-1 opacity-0 group-hover:opacity-100 absolute -top-5 transition-opacity">
                        {bar.totalKm}
                      </div>
                      <div
                        style={{ height: `${bar.height}px` }}
                        className="w-4 bg-indigo-600 hover:bg-indigo-700 rounded-t-lg transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
                        title={`${bar.totalKm} KM Traveled`}
                      />
                      <span className="text-[8px] font-semibold text-gray-400 mt-2 rotate-45 transform origin-top-left whitespace-nowrap">
                        {bar.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
