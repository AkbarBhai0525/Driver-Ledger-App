import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownLeft, Trash2, Edit2, X, Check, Plus } from 'lucide-react';
import { ReceivedMoney } from '../types';

interface MoneyTrackerProps {
  records: ReceivedMoney[];
  onAdd: (data: any) => Promise<void>;
  onEdit: (id: string, data: any) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

export default function MoneyTracker({ records, onAdd, onEdit, onDelete, showToast }: MoneyTrackerProps) {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Google Pay' | 'PhonePe' | 'Cash' | 'Other'>('Google Pay');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editMethod, setEditMethod] = useState<'Google Pay' | 'PhonePe' | 'Cash' | 'Other'>('Google Pay');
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
      await onAdd({ date, time, amount: amt, paymentMethod, notes });
      setAmount(''); setNotes(''); setShowForm(false);
      showToast('Payment recorded', 'success');
    } catch { showToast('Failed to record', 'error'); }
    finally { setLoading(false); }
  };

  const handleSaveEdit = async (id: string) => {
    const amt = Number(editAmount);
    if (amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
    try {
      await onEdit(id, { date: editDate, time: editTime, amount: amt, paymentMethod: editMethod, notes: editNotes });
      setEditingId(null);
      showToast('Record updated', 'success');
    } catch { showToast('Failed to update', 'error'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this payment record?')) return;
    try { await onDelete(id); showToast('Record deleted', 'success'); }
    catch { showToast('Failed to delete', 'error'); }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Money Received</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{records.length} records total</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" /><span>Add Payment</span>
        </button>
      </div>

      {/* Add Form Modal */}
      {showForm && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-5 shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Record Payment</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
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
              <div>
                <label className="field-label">Amount (₹)</label>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" min="1" className="field-input text-base font-bold" required />
              </div>
              <div>
                <label className="field-label">Payment Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as any)} className="field-input">
                  {['Google Pay', 'PhonePe', 'Cash', 'Other'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Notes</label>
                <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Transaction reference, remarks..." className="field-input" />
              </div>
              <div className="flex gap-3 pt-0.5">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-60">
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Records Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {records.length === 0 ? (
          <div className="py-16 text-center">
            <ArrowDownLeft className="w-8 h-8 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-400 dark:text-gray-500">No payments recorded</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Click "Add Payment" to log incoming funds.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Method</th>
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
                          <select value={editMethod} onChange={e => setEditMethod(e.target.value as any)} className="field-input !py-1 !text-xs">
                            {['Google Pay', 'PhonePe', 'Cash', 'Other'].map(m => <option key={m}>{m}</option>)}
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
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 text-xs font-semibold border border-indigo-100 dark:border-indigo-900/40">
                            {rec.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 dark:text-gray-400 text-[13px] max-w-[160px] truncate">{rec.notes || '—'}</td>
                        <td className="px-4 py-3.5 text-right font-bold text-indigo-600 dark:text-indigo-400">{fmt(rec.amount)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => { setEditingId(rec.id); setEditDate(rec.date); setEditTime(rec.time); setEditAmount(rec.amount.toString()); setEditMethod(rec.paymentMethod); setEditNotes(rec.notes || ''); }} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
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
