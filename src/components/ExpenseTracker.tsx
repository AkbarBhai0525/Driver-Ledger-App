import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Trash2, Edit2, X, Check, Plus } from 'lucide-react';
import { ExpenseRecord } from '../types';

interface ExpenseTrackerProps {
  records: ExpenseRecord[];
  onAdd: (data: any) => Promise<void>;
  onEdit: (id: string, data: any) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const catColors: Record<string, string> = {
  Petrol: 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/30',
  CNG: 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30',
  Toll: 'bg-sky-50 dark:bg-sky-950/20 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-900/30',
  Parking: 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/30',
  Other: 'bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700',
};

export default function ExpenseTracker({ records, onAdd, onEdit, onDelete, showToast }: ExpenseTrackerProps) {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<'Petrol' | 'CNG' | 'Toll' | 'Parking' | 'Other'>('Petrol');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState<'Petrol' | 'CNG' | 'Toll' | 'Parking' | 'Other'>('Petrol');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    const ws = document.getElementById('workspace-container');
    if (showForm) {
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
  }, [showForm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amount || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
    setLoading(true);
    try {
      await onAdd({ date, time, amount: amt, category, notes });
      setAmount(''); setNotes(''); setShowForm(false);
      showToast('Expense recorded', 'success');
    } catch { showToast('Failed to record', 'error'); }
    finally { setLoading(false); }
  };

  const handleSaveEdit = async (id: string) => {
    const amt = Number(editAmount);
    if (amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
    try {
      await onEdit(id, { date: editDate, time: editTime, amount: amt, category: editCategory, notes: editNotes });
      setEditingId(null);
      showToast('Expense updated', 'success');
    } catch { showToast('Failed to update', 'error'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this expense record?')) return;
    try { await onDelete(id); showToast('Expense deleted', 'success'); }
    catch { showToast('Failed to delete', 'error'); }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Expense Tracker</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{records.length} records total</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" /><span>Add Expense</span>
        </button>
      </div>

      {showForm && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-5 shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Record Expense</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Date</label>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)} className="field-input" required />
                </div>
                <div>
                  <label className="field-label">Time</label>
                  <input type="time" value={time} onChange={e => setTime(e.target.value)} className="field-input" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Category</label>
                  <select value={category} onChange={e => setCategory(e.target.value as any)} className="field-input">
                    {['Petrol', 'CNG', 'Toll', 'Parking', 'Other'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">Amount (₹)</label>
                  <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" min="1" className="field-input font-bold" required />
                </div>
              </div>
              <div>
                <label className="field-label">Notes</label>
                <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Pump name, gate, etc..." className="field-input" />
              </div>
              <div className="flex gap-3 pt-0.5">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-60">
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {records.length === 0 ? (
          <div className="py-16 text-center">
            <ArrowUpRight className="w-8 h-8 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-400 dark:text-gray-500">No expenses recorded</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Click "Add Expense" to log costs.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Notes</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
              {records.map(rec => {
                const isEditing = editingId === rec.id;
                return (
                  <tr key={rec.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    {isEditing ? (
                      <>
                        <td className="px-5 py-2.5">
                          <div className="flex gap-1.5">
                            <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="field-input !py-1 !text-xs w-[120px]" />
                            <input type="time" value={editTime} onChange={e => setEditTime(e.target.value)} className="field-input !py-1 !text-xs w-[80px]" />
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <select value={editCategory} onChange={e => setEditCategory(e.target.value as any)} className="field-input !py-1 !text-xs">
                            {['Petrol', 'CNG', 'Toll', 'Parking', 'Other'].map(c => <option key={c}>{c}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2.5">
                          <input type="text" value={editNotes} onChange={e => setEditNotes(e.target.value)} className="field-input !py-1 !text-xs" />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input type="number" value={editAmount} onChange={e => setEditAmount(e.target.value)} className="field-input !py-1 !text-xs text-right w-24 font-bold inline-block" />
                        </td>
                        <td className="px-5 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button onClick={() => handleSaveEdit(rec.id)} className="p-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/60"><Check className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setEditingId(null)} className="p-1.5 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"><X className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-gray-800 dark:text-gray-200 text-[13px]">
                            {new Date(rec.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                          </div>
                          <div className="text-[11px] text-gray-400 mt-0.5">{rec.time}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold border ${catColors[rec.category] || catColors.Other}`}>
                            {rec.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 dark:text-gray-400 text-[13px] max-w-[160px] truncate">{rec.notes || '—'}</td>
                        <td className="px-4 py-3.5 text-right font-bold text-rose-600 dark:text-rose-400">−{fmt(rec.amount)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => { setEditingId(rec.id); setEditDate(rec.date); setEditTime(rec.time); setEditAmount(rec.amount.toString()); setEditCategory(rec.category); setEditNotes(rec.notes || ''); }} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => handleDelete(rec.id)} className="p-1.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
