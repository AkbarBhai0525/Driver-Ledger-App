import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, ArrowDownLeft, ArrowUpRight, Fuel, Receipt, SquareParking, Trash2, Edit2, Check, X, SlidersHorizontal } from 'lucide-react';
import { ReceivedMoney, ExpenseRecord, TollParkingRecord } from '../types';

interface HistoryProps {
  moneys: ReceivedMoney[];
  expenses: ExpenseRecord[];
  tolls: TollParkingRecord[];
  onEditMoney: (id: string, data: any) => Promise<void>;
  onDeleteMoney: (id: string) => Promise<void>;
  onEditExpense: (id: string, data: any) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onEditTollParking: (id: string, data: any) => Promise<void>;
  onDeleteTollParking: (id: string) => Promise<void>;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

interface CombinedItem {
  id: string;
  sourceType: 'money' | 'expense' | 'toll_parking';
  date: string;
  time: string;
  typeLabel: string;
  category: string;
  location?: string;
  amount: number;
  notes: string;
  isIncoming: boolean;
  raw: any;
}

export default function History({
  moneys,
  expenses,
  tolls,
  onEditMoney,
  onDeleteMoney,
  onEditExpense,
  onDeleteExpense,
  onEditTollParking,
  onDeleteTollParking,
  showToast,
}: HistoryProps) {
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'incoming' | 'expense' | 'toll' | 'parking'>('all');
  const [sortOrder, setSortOrder] = useState<'date_desc' | 'date_asc' | 'amt_desc' | 'amt_asc'>('date_desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const containerRef = useRef<HTMLDivElement>(null);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<CombinedItem | null>(null);
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [editFields, setEditFields] = useState({
    date: '',
    time: '',
    amount: '',
    category: '',
    location: '',
    notes: '',
  });

  useEffect(() => {
    const ws = document.getElementById('workspace-container');
    if (selectedItem) {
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
  }, [selectedItem]);

  // Combine all items into one single array
  const combinedItems = useMemo(() => {
    const list: CombinedItem[] = [];

    moneys.forEach((m) => {
      list.push({
        id: m.id,
        sourceType: 'money',
        date: m.date,
        time: m.time,
        typeLabel: 'Money Received',
        category: m.paymentMethod,
        amount: m.amount,
        notes: m.notes || '',
        isIncoming: true,
        raw: m,
      });
    });

    expenses.forEach((e) => {
      list.push({
        id: e.id,
        sourceType: 'expense',
        date: e.date,
        time: e.time,
        typeLabel: 'Expense',
        category: e.category,
        amount: e.amount,
        notes: e.notes || '',
        isIncoming: false,
        raw: e,
      });
    });

    tolls.forEach((t) => {
      list.push({
        id: t.id,
        sourceType: 'toll_parking',
        date: t.date,
        time: t.time,
        typeLabel: t.type,
        category: t.type,
        location: t.location,
        amount: t.amount,
        notes: t.notes || '',
        isIncoming: false,
        raw: t,
      });
    });

    return list;
  }, [moneys, expenses, tolls]);

  // Filter, Search and Sort combined array
  const processedItems = useMemo(() => {
    let result = [...combinedItems];

    // Filter by type
    if (typeFilter === 'incoming') {
      result = result.filter((item) => item.isIncoming);
    } else if (typeFilter === 'expense') {
      result = result.filter((item) => item.sourceType === 'expense');
    } else if (typeFilter === 'toll') {
      result = result.filter((item) => item.category === 'Toll');
    } else if (typeFilter === 'parking') {
      result = result.filter((item) => item.category === 'Parking');
    }

    // Search by text (notes, categories, location)
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.notes.toLowerCase().includes(term) ||
          item.category.toLowerCase().includes(term) ||
          (item.location && item.location.toLowerCase().includes(term))
      );
    }

    // Sort items
    result.sort((a, b) => {
      if (sortOrder === 'date_desc') {
        return b.date.localeCompare(a.date) || b.time.localeCompare(a.time);
      } else if (sortOrder === 'date_asc') {
        return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
      } else if (sortOrder === 'amt_desc') {
        return b.amount - a.amount;
      } else {
        return a.amount - b.amount;
      }
    });

    return result;
  }, [combinedItems, typeFilter, searchTerm, sortOrder]);

  // Paginated items (infinite scroll items sliced from start index 0)
  const paginatedItems = useMemo(() => {
    return processedItems.slice(0, currentPage * itemsPerPage);
  }, [processedItems, currentPage]);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const triggerRef = useCallback((node: HTMLTableRowElement | null) => {
    if (observerRef.current) observerRef.current.disconnect();

    if (node) {
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          if (currentPage * itemsPerPage < processedItems.length) {
            setCurrentPage((prev) => prev + 1);
          }
        }
      }, {
        root: containerRef.current,
        threshold: 0.1
      });
      observerRef.current.observe(node);
    }
  }, [currentPage, processedItems.length]);

  // Click handler to open details modal
  const handleRowClick = (item: CombinedItem) => {
    setSelectedItem(item);
    setIsEditingModal(false);
    setEditFields({
      date: item.date,
      time: item.time,
      amount: item.amount.toString(),
      category: item.category,
      location: item.location || '',
      notes: item.notes,
    });
  };

  const handleSaveModalEdit = async () => {
    if (!selectedItem) return;
    const amt = Number(editFields.amount);
    if (amt <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    try {
      if (selectedItem.sourceType === 'money') {
        await onEditMoney(selectedItem.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          paymentMethod: editFields.category,
          notes: editFields.notes,
        });
      } else if (selectedItem.sourceType === 'expense') {
        await onEditExpense(selectedItem.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          category: editFields.category,
          notes: editFields.notes,
        });
      } else {
        await onEditTollParking(selectedItem.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          type: selectedItem.typeLabel,
          location: editFields.location,
          notes: editFields.notes,
        });
      }
      setSelectedItem(null);
      setIsEditingModal(false);
      showToast('Record saved successfully!', 'success');
    } catch (err) {
      showToast('Failed to update record', 'error');
    }
  };

  const handleDeleteModalRecord = async () => {
    if (!selectedItem) return;
    if (window.confirm(`Are you sure you want to delete this ${selectedItem.typeLabel} record? This will permanently update your balance.`)) {
      try {
        if (selectedItem.sourceType === 'money') {
          await onDeleteMoney(selectedItem.id);
        } else if (selectedItem.sourceType === 'expense') {
          await onDeleteExpense(selectedItem.id);
        } else {
          await onDeleteTollParking(selectedItem.id);
        }
        setSelectedItem(null);
        setIsEditingModal(false);
        showToast('Record successfully deleted', 'success');
      } catch (err) {
        showToast('Failed to delete record', 'error');
      }
    }
  };

  const handleSaveEdit = async (item: CombinedItem) => {
    const amt = Number(editFields.amount);
    if (amt <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    try {
      if (item.sourceType === 'money') {
        await onEditMoney(item.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          paymentMethod: editFields.category,
          notes: editFields.notes,
        });
      } else if (item.sourceType === 'expense') {
        await onEditExpense(item.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          category: editFields.category,
          notes: editFields.notes,
        });
      } else {
        // toll_parking
        await onEditTollParking(item.id, {
          date: editFields.date,
          time: editFields.time,
          amount: amt,
          type: item.typeLabel, // Toll or Parking is read-only for simple safety
          location: editFields.location,
          notes: editFields.notes,
        });
      }
      setEditingId(null);
      showToast('Record saved successfully!', 'success');
    } catch (err) {
      showToast('Failed to update record', 'error');
    }
  };

  const handleDelete = async (item: CombinedItem) => {
    if (window.confirm(`Are you sure you want to delete this ${item.typeLabel} record? This will permanently update your balance.`)) {
      try {
        if (item.sourceType === 'money') {
          await onDeleteMoney(item.id);
        } else if (item.sourceType === 'expense') {
          await onDeleteExpense(item.id);
        } else {
          await onDeleteTollParking(item.id);
        }
        showToast('Record successfully deleted', 'success');
      } catch (err) {
        showToast('Failed to delete record', 'error');
      }
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getItemIcon = (item: CombinedItem) => {
    if (item.isIncoming) {
      return (
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <ArrowDownLeft className="w-5 h-5" />
        </div>
      );
    }
    if (item.sourceType === 'expense' && (item.category === 'Petrol' || item.category === 'CNG')) {
      return (
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Fuel className="w-5 h-5" />
        </div>
      );
    }
    if (item.category === 'Toll') {
      return (
        <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
          <Receipt className="w-5 h-5" />
        </div>
      );
    }
    if (item.category === 'Parking') {
      return (
        <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <SquareParking className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 flex items-center justify-center">
        <ArrowUpRight className="w-5 h-5" />
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Advanced Filters Card */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by notes, locations, payment method..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-sm bg-gray-50 dark:bg-gray-950 text-gray-950 dark:text-white focus:outline-none focus:border-indigo-600"
            />
          </div>

          {/* Sort selection */}
          <div className="relative">
            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value as any);
                setCurrentPage(1);
              }}
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs bg-gray-50 dark:bg-gray-950 text-gray-950 dark:text-white font-bold"
            >
              <option value="date_desc">Date: Newest First</option>
              <option value="date_asc">Date: Oldest First</option>
              <option value="amt_desc">Amount: High to Low</option>
              <option value="amt_asc">Amount: Low to High</option>
            </select>
          </div>
        </div>

        {/* Quick-filter pill tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-gray-100 dark:border-gray-800 pt-3.5">
          <span className="text-[10px] font-bold uppercase text-gray-400 mr-2 flex items-center space-x-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Type Filter:</span>
          </span>
          {[
            { id: 'all', name: 'All Slips' },
            { id: 'incoming', name: 'Money In (Boss)' },
            { id: 'expense', name: 'General Expenses' },
            { id: 'toll', name: 'Tolls Only' },
            { id: 'parking', name: 'Parking Only' },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => {
                setTypeFilter(pill.id as any);
                setCurrentPage(1);
              }}
              className={`py-1 px-3 rounded-full text-xs font-semibold transition-all ${typeFilter === pill.id
                ? 'bg-indigo-600/10 text-indigo-600 border border-indigo-500/30 font-bold'
                : 'bg-gray-50 text-gray-500 hover:text-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
            >
              {pill.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Ledger Timeline Block */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xl overflow-hidden">
        {processedItems.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-semibold text-gray-500">No records found matching your filters.</p>
            <p className="text-xs mt-1">Try relaxing your search terms or filters.</p>
          </div>
        ) : (
          <div ref={containerRef} className="w-full overflow-y-auto max-h-[500px]">
            <table className="w-full text-left border-collapse table-auto">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-800 text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-500 sticky top-0 z-10">
                  <th className="px-3 sm:px-6 py-3 sm:py-4 bg-gray-50 dark:bg-gray-800">Date & Time</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 bg-gray-50 dark:bg-gray-800">Category</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-4 text-right bg-gray-50 dark:bg-gray-800">Amount & Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                {paginatedItems.map((item, index) => {
                  const isTriggerRow = index === paginatedItems.length - 2;
                  return (
                    <tr
                      key={item.id}
                      ref={isTriggerRow ? triggerRef : undefined}
                      onClick={() => handleRowClick(item)}
                      className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 cursor-pointer transition-colors"
                    >
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            {new Date(item.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="text-[10px] text-gray-400">{item.time}</span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <span className="text-xs font-semibold text-gray-500 bg-slate-50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700 px-2 py-0.5 rounded">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                        <div className="flex flex-col items-end">
                          <span
                            className={`font-extrabold text-sm ${item.isIncoming ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                              }`}
                          >
                            {item.isIncoming ? '+' : '-'}
                            {formatCurrency(item.amount)}
                          </span>
                          <span
                            className={`inline-flex items-center text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.2 mt-0.5 rounded border ${item.sourceType === 'money'
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40'
                              : item.sourceType === 'expense'
                                ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-900/40'
                                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/40'
                              }`}
                          >
                            {item.typeLabel}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Detail & Edit Modal Overlay */}
        {selectedItem && typeof window !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-5 relative animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
              <button
                onClick={() => setSelectedItem(null)}
                className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              {isEditingModal ? (
                /* EDIT MODE */
                <div className="space-y-4">
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Edit Record</h3>
                    <p className="text-xs text-gray-450 dark:text-gray-500">Modify the fields below to update the ledger record.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="field-label">Date</label>
                      <input
                        type="date"
                        value={editFields.date}
                        onChange={(e) => setEditFields((p) => ({ ...p, date: e.target.value }))}
                        className="field-input"
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">Time</label>
                      <input
                        type="time"
                        value={editFields.time}
                        onChange={(e) => setEditFields((p) => ({ ...p, time: e.target.value }))}
                        className="field-input"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="field-label">Amount (INR)</label>
                      <input
                        type="number"
                        value={editFields.amount}
                        onChange={(e) => setEditFields((p) => ({ ...p, amount: e.target.value }))}
                        className="field-input font-bold"
                        placeholder="Amount"
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">Category / Method</label>
                      {selectedItem.sourceType === 'toll_parking' ? (
                        <span className="block px-3 py-2 text-sm text-gray-500 dark:text-gray-450 font-semibold bg-gray-100 dark:bg-gray-800 rounded-lg">
                          {selectedItem.category}
                        </span>
                      ) : selectedItem.sourceType === 'money' ? (
                        <select
                          value={editFields.category}
                          onChange={(e) => setEditFields((p) => ({ ...p, category: e.target.value }))}
                          className="field-input font-semibold"
                        >
                          <option value="Google Pay">Google Pay</option>
                          <option value="PhonePe">PhonePe</option>
                          <option value="Cash">Cash</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="Other">Other</option>
                        </select>
                      ) : (
                        <select
                          value={editFields.category}
                          onChange={(e) => setEditFields((p) => ({ ...p, category: e.target.value }))}
                          className="field-input font-semibold"
                        >
                          <option value="Petrol">Petrol</option>
                          <option value="CNG">CNG</option>
                          <option value="Food/Snacks">Food/Snacks</option>
                          <option value="Vehicle Maintenance">Vehicle Maintenance</option>
                          <option value="Misc/Others">Misc/Others</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {selectedItem.sourceType === 'toll_parking' && (
                    <div>
                      <label className="field-label">Location / Booth</label>
                      <input
                        type="text"
                        value={editFields.location}
                        onChange={(e) => setEditFields((p) => ({ ...p, location: e.target.value }))}
                        className="field-input"
                        placeholder="Location"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="field-label">Notes / Remarks</label>
                    <textarea
                      value={editFields.notes}
                      onChange={(e) => setEditFields((p) => ({ ...p, notes: e.target.value }))}
                      className="field-input h-20"
                      placeholder="Enter notes..."
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                    <button
                      onClick={() => setIsEditingModal(false)}
                      className="px-4 py-2 rounded-xl text-sm font-bold bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveModalEdit}
                      className="px-4 py-2 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                /* DETAIL VIEW */
                <div className="space-y-6">
                  <div className="flex items-center space-x-4">
                    {getItemIcon(selectedItem)}
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-gray-500 block">
                        {selectedItem.typeLabel}
                      </span>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                        Transaction Details
                      </h3>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-gray-800/40 border border-slate-100 dark:border-gray-800 rounded-2xl p-4 space-y-3.5">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Amount</span>
                        <span className={`font-black text-lg ${selectedItem.isIncoming ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {selectedItem.isIncoming ? '+' : '-'} {formatCurrency(selectedItem.amount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Category</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-gray-900 border border-slate-100 dark:border-gray-800 px-2 py-0.5 rounded text-xs inline-block mt-0.5">
                          {selectedItem.category}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm border-t border-slate-200/60 dark:border-gray-800 pt-3">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Date</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {new Date(selectedItem.date).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Time</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedItem.time}</span>
                      </div>
                    </div>

                    {selectedItem.location && (
                      <div className="border-t border-slate-200/60 dark:border-gray-800 pt-3 text-sm">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Location</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{selectedItem.location}</span>
                      </div>
                    )}

                    <div className="border-t border-slate-200/60 dark:border-gray-800 pt-3 text-sm">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">Notes</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 block mt-0.5">
                        {selectedItem.notes || <span className="text-slate-300 dark:text-slate-500 italic">No notes recorded</span>}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-gray-800 gap-3">
                    <button
                      onClick={handleDeleteModalRecord}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Record</span>
                    </button>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedItem(null)}
                        className="px-4 py-2 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-800 text-slate-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                      >
                        Close
                      </button>
                      <button
                        onClick={() => setIsEditingModal(true)}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}



      </div>
    </div>
  );
}
