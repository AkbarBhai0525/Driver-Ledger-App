import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Milestone, Trash2, Edit2, X, Check, Plus } from 'lucide-react';
import { KilometerRecord } from '../types';

interface KmTrackerProps {
  records: KilometerRecord[];
  onAdd: (data: { date: string; morningKm: number; nightKm: number }) => Promise<void>;
  onEdit: (id: string, data: { date: string; morningKm: number; nightKm: number }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

export default function KmTracker({ records, onAdd, onEdit, onDelete, showToast }: KmTrackerProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [morningKm, setMorningKm] = useState('');
  const [nightKm, setNightKm] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<KilometerRecord | null>(null);
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editMorning, setEditMorning] = useState('');
  const [editNight, setEditNight] = useState('');

  useEffect(() => {
    if (records && records.length > 0) {
      const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
      setMorningKm(sorted[0].nightKm.toString());
    } else {
      setMorningKm('0');
    }
  }, [records]);

  useEffect(() => {
    const ws = document.getElementById('workspace-container');
    if (isModalOpen || selectedRecord) {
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
  }, [isModalOpen, selectedRecord]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const morning = Number(morningKm);
    const night = Number(nightKm);
    if (!nightKm || night <= morning) { showToast('Night KM must be greater than Morning KM', 'error'); return; }
    setLoading(true);
    try {
      await onAdd({ date, morningKm: morning, nightKm: night });
      setNightKm(''); setIsModalOpen(false);
      showToast('Odometer log saved', 'success');
    } catch { showToast('Failed to save record', 'error'); }
    finally { setLoading(false); }
  };

  const handleSaveSelectedEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    const morning = Number(editMorning);
    const night = Number(editNight);
    if (night <= morning) { showToast('Night KM must be greater than Morning KM', 'error'); return; }
    try {
      await onEdit(selectedRecord.id, { date: editDate, morningKm: morning, nightKm: night });
      setSelectedRecord(null);
      showToast('Record updated', 'success');
    } catch { showToast('Failed to update', 'error'); }
  };

  const handleDeleteSelected = async () => {
    if (!selectedRecord) return;
    if (!window.confirm('Delete this kilometer record?')) return;
    try {
      await onDelete(selectedRecord.id);
      setSelectedRecord(null);
      showToast('Record deleted', 'success');
    } catch { showToast('Failed to delete', 'error'); }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Kilometer Details</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{records.length} entries</p>
        </div>
      </div>



      {/* Record Details Modal */}
      {selectedRecord && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">{isEditingSelected ? 'Edit Record' : 'Record Details'}</h3>
              <button onClick={() => { setSelectedRecord(null); setIsEditingSelected(false); }} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            {!isEditingSelected ? (
              <div className="space-y-3">
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between text-sm"><span className="text-gray-500 font-medium">Date</span><span className="font-semibold text-gray-900 dark:text-white">{new Date(selectedRecord.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-500 font-medium">Morning KM</span><span className="font-bold text-gray-700 dark:text-gray-200">{selectedRecord.morningKm}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-500 font-medium">Night KM</span><span className="font-bold text-gray-700 dark:text-gray-200">{selectedRecord.nightKm}</span></div>
                  <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-700"><span className="text-gray-500 font-medium">Total</span><span className="text-base font-black text-indigo-600 dark:text-indigo-400">{selectedRecord.totalKm} km</span></div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setIsEditingSelected(true)} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 border border-indigo-100 dark:border-indigo-900/40 transition-all"><Edit2 className="w-3.5 h-3.5" />Edit</button>
                  <button onClick={handleDeleteSelected} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 border border-rose-100 dark:border-rose-900/40 transition-all"><Trash2 className="w-3.5 h-3.5" />Delete</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveSelectedEdit} className="space-y-3">
                <div>
                  <label className="field-label">Date</label>
                  <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="field-input" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Morning KM</label>
                    <input type="number" value={editMorning} onChange={e => setEditMorning(e.target.value)} min="0" className="field-input font-bold" required />
                  </div>
                  <div>
                    <label className="field-label">Night KM</label>
                    <input type="number" value={editNight} onChange={e => setEditNight(e.target.value)} min="0" className="field-input font-bold" required />
                  </div>
                </div>
                {editNight && Number(editNight) > Number(editMorning) && (
                  <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 rounded-xl text-center text-sm font-bold text-indigo-700 dark:text-indigo-300">
                    Distance: {Number(editNight) - Number(editMorning)} km
                  </div>
                )}
                <div className="flex gap-3 pt-0.5">
                  <button type="button" onClick={() => setIsEditingSelected(false)} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2"><Check className="w-4 h-4" />Save</button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {records.length === 0 ? (
          <div className="py-16 text-center">
            <Milestone className="w-8 h-8 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-400 dark:text-gray-500">No odometer records yet</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Click "Log KM" to save your first reading.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-right">Morning</th>
                <th className="px-4 py-3 text-right">Night</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
              {records.map(rec => (
                <tr
                  key={rec.id}
                  onClick={() => { setSelectedRecord(rec); setIsEditingSelected(false); setEditDate(rec.date); setEditMorning(rec.morningKm.toString()); setEditNight(rec.nightKm.toString()); }}
                  className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-semibold text-gray-800 dark:text-gray-200 text-[13px]">
                    {new Date(rec.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                  </td>
                  <td className="px-4 py-3.5 text-right text-gray-500 dark:text-gray-400 font-medium">{rec.morningKm}</td>
                  <td className="px-4 py-3.5 text-right text-gray-500 dark:text-gray-400 font-medium">{rec.nightKm}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-indigo-600 dark:text-indigo-400">{rec.totalKm} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
