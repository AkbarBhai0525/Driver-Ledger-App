import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, Edit2, X, Check, ClipboardCheck, Plus, Calendar, FileText, Briefcase, Info } from 'lucide-react';
import { AttendanceRecord } from '../types';

interface AttendanceTrackerProps {
    records: AttendanceRecord[];
    onAdd: (data: { date: string; status: 'Present' | 'Absent'; category?: 'TATA' | 'REGO'; trips?: number; notes?: string }) => Promise<void>;
    onEdit: (id: string, data: { date: string; status: 'Present' | 'Absent'; category?: 'TATA' | 'REGO'; trips?: number; notes?: string }) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
    showToast: (msg: string, type: 'success' | 'error') => void;
}

export function AttendanceForm({
    onSubmit, onClose, loading,
    date, setDate, status, setStatus, category, setCategory, trips, setTrips, notes, setNotes,
    title,
}: any) {
    const isPresent = status === 'Present';
    const bannerGrad = isPresent ? 'from-emerald-500 to-teal-500' : 'from-rose-500 to-red-500';
    if (typeof window === 'undefined') return null;
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
                {/* Header Banner */}
                <div className={`bg-gradient-to-br ${bannerGrad} px-5 pt-4 pb-5 relative`}>
                    <button type="button" onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all">
                        <X className="w-4 h-4" />
                    </button>
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                        <ClipboardCheck className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-xl font-black text-white">{title}</h3>
                    <p className="text-white/80 text-xs mt-0.5">Log duty status and category</p>
                </div>

                <form onSubmit={onSubmit} className="px-5 py-4 space-y-3">
                    {/* Status Toggles (styled as a HERO choice cards) */}
                    <div>
                        <label className="field-label flex items-center gap-1"><Briefcase className="w-3 h-3" /> Duty Status</label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['Present', 'Absent'] as const).map(s => {
                                const selected = status === s;
                                const baseStyle = "py-3 rounded-xl text-sm font-bold border-2 transition-all flex items-center justify-center gap-1.5";
                                const activeStyle = s === 'Present'
                                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                                    : 'bg-rose-500 border-rose-500 text-white shadow-md shadow-rose-500/10';
                                const inactiveStyle = 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300';
                                return (
                                    <button key={s} type="button" onClick={() => {
                                        setStatus(s);
                                        if (s === 'Absent') {
                                            setCategory('TATA');
                                            setTrips('');
                                        }
                                    }} className={`${baseStyle} ${selected ? activeStyle : inactiveStyle}`}>
                                        {s === 'Present' ? '👍 Present' : '👎 Absent'}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Date select */}
                    <div>
                        <label className="field-label flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</label>
                        <input type="date" value={date} onChange={(e: any) => setDate(e.target.value)} className="field-input border border-black dark:border-gray-600 rounded p-2" required />
                    </div>

                    {status === 'Present' && (
                        <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800/60 animate-fade-in">
                            {/* Category selector */}
                            <div>
                                <label className="field-label flex items-center gap-1"><Info className="w-3 h-3" /> Duty Category</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {(['TATA', 'REGO'] as const).map(c => {
                                        const selected = category === c;
                                        return (
                                            <button key={c} type="button" onClick={() => setCategory(c)}
                                                className={`py-2 rounded-xl text-xs font-bold border transition-all ${selected
                                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/10'
                                                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400'
                                                    }`}>{c}</button>
                                        );
                                    })}
                                </div>
                            </div>
                            {/* Trips Completed */}
                            <div className="animate-fade-in">
                                <label className="field-label">Trips Completed</label>
                                <input type="number" value={trips} onChange={(e: any) => setTrips(e.target.value)} placeholder="0" min="0" className="field-input border border-black dark:border-gray-600 rounded p-2" required />
                            </div>
                        </div>
                    )}

                    {/* Notes */}
                    <div>
                        <label className="field-label flex items-center gap-1"><FileText className="w-3 h-3" /> Notes (optional)</label>
                        <textarea value={notes} onChange={(e: any) => setNotes(e.target.value)} placeholder="Route info, helper name, delays..." className="field-input border border-black dark:border-white w-full h-20 rounded p-2 mt-1" />
                    </div>

                    {/* Submit Actions */}
                    <div className="flex gap-3 pt-0.5">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                        <button type="submit" disabled={loading} className={`flex-1 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-all disabled:opacity-60 ${isPresent ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/10'}`}>
                            {loading ? 'Saving...' : 'Save Record'}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}


export default function AttendanceTracker({ records, onAdd, onEdit, onDelete, showToast }: AttendanceTrackerProps) {
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [status, setStatus] = useState<'Present' | 'Absent'>('Present');
    const [category, setCategory] = useState<'TATA' | 'REGO'>('TATA');
    const [trips, setTrips] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editDate, setEditDate] = useState('');
    const [editStatus, setEditStatus] = useState<'Present' | 'Absent'>('Present');
    const [editCategory, setEditCategory] = useState<'TATA' | 'REGO'>('TATA');
    const [editTrips, setEditTrips] = useState('');
    const [editNotes, setEditNotes] = useState('');

    useEffect(() => {
        const ws = document.getElementById('workspace-container');
        if (isAddOpen || selectedRecord) {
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
    }, [isAddOpen, selectedRecord]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        const data: any = { date, status, notes: notes || '' };
        if (status === 'Present') {
            data.category = category;
            const t = Number(trips);
            if (!trips || isNaN(t) || t < 0) { showToast('Enter valid trips', 'error'); return; }
            data.trips = t;
        }
        setLoading(true);
        try {
            await onAdd(data);
            setTrips(''); setNotes(''); setIsAddOpen(false);
            showToast('Attendance logged', 'success');
        } catch { showToast('Failed to save', 'error'); }
        finally { setLoading(false); }
    };

    const handleEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRecord) return;
        const data: any = { date: editDate, status: editStatus, notes: editNotes || '' };
        if (editStatus === 'Present') {
            data.category = editCategory;
            const t = Number(editTrips);
            if (!editTrips || isNaN(t) || t < 0) { showToast('Enter valid trips', 'error'); return; }
            data.trips = t;
        }
        try {
            await onEdit(selectedRecord.id, data);
            setSelectedRecord(null); setIsEditing(false);
            showToast('Attendance updated', 'success');
        } catch { showToast('Failed to update', 'error'); }
    };

    const handleDelete = async () => {
        if (!selectedRecord || !window.confirm('Delete this attendance record?')) return;
        try {
            await onDelete(selectedRecord.id);
            setSelectedRecord(null);
            showToast('Record deleted', 'success');
        } catch { showToast('Failed to delete', 'error'); }
    };

    const openEdit = (rec: AttendanceRecord) => {
        setSelectedRecord(rec); setIsEditing(true);
        setEditDate(rec.date); setEditStatus(rec.status);
        setEditCategory(rec.category || 'TATA');
        setEditTrips(rec.trips !== undefined ? rec.trips.toString() : '');
        setEditNotes(rec.notes || '');
    };

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Attendance</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{records.length} entries</p>
                </div>
                <button onClick={() => setIsAddOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-sm">
                    <Plus className="w-4 h-4" /><span>Log Attendance</span>
                </button>
            </div>

            {isAddOpen && (
                <AttendanceForm title="Log Attendance" onSubmit={handleAdd} onClose={() => setIsAddOpen(false)} loading={loading}
                    date={date} setDate={setDate} status={status} setStatus={setStatus}
                    category={category} setCategory={setCategory} trips={trips} setTrips={setTrips} notes={notes} setNotes={setNotes} />
            )}

            {selectedRecord && isEditing && (
                <AttendanceForm title="Edit Attendance" onSubmit={handleEdit} onClose={() => { setSelectedRecord(null); setIsEditing(false); }} loading={false}
                    date={editDate} setDate={setEditDate} status={editStatus} setStatus={setEditStatus}
                    category={editCategory} setCategory={setEditCategory} trips={editTrips} setTrips={setEditTrips} notes={editNotes} setNotes={setEditNotes} />
            )}

            {selectedRecord && !isEditing && typeof window !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent animate-fade overflow-y-auto">
                    <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in my-4 md:my-8 max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold text-gray-900 dark:text-white">Attendance Details</h3>
                            <button onClick={() => setSelectedRecord(null)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4" /></button>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-3 mb-4">
                            <div className="flex justify-between text-sm"><span className="text-gray-500">Date</span><span className="font-semibold text-gray-900 dark:text-white">{new Date(selectedRecord.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-500">Status</span>
                                <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${selectedRecord.status === 'Present' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'}`}>{selectedRecord.status}</span>
                            </div>
                            {selectedRecord.status === 'Present' && <div className="flex justify-between text-sm"><span className="text-gray-500">Category</span><span className="font-bold text-gray-800 dark:text-gray-200">{selectedRecord.category}</span></div>}
                            {selectedRecord.trips !== undefined && <div className="flex justify-between text-sm"><span className="text-gray-500">Trips</span><span className="font-bold text-amber-600 dark:text-amber-400">{selectedRecord.trips}</span></div>}
                            {selectedRecord.notes && <div className="flex justify-between text-sm"><span className="text-gray-500">Notes</span><span className="text-gray-700 dark:text-gray-300 text-right max-w-[160px]">{selectedRecord.notes}</span></div>}
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => openEdit(selectedRecord)} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40 transition-all"><Edit2 className="w-3.5 h-3.5" />Edit</button>
                            <button onClick={handleDelete} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/40 transition-all"><Trash2 className="w-3.5 h-3.5" />Delete</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Table */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
                {records.length === 0 ? (
                    <div className="py-16 text-center">
                        <ClipboardCheck className="w-8 h-8 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
                        <p className="text-sm font-medium text-gray-400 dark:text-gray-500">No attendance records</p>
                        <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Click "Log Attendance" to track duty.</p>
                    </div>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                                <th className="px-5 py-3 text-left">Date</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-left">Category</th>
                                <th className="px-4 py-3 text-left">Trips</th>
                                <th className="px-5 py-3 text-left">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
                            {records.map(rec => (
                                <tr key={rec.id} onClick={() => { setSelectedRecord(rec); setIsEditing(false); }} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors cursor-pointer">
                                    <td className="px-5 py-3.5 font-semibold text-gray-800 dark:text-gray-200 text-[13px]">
                                        {new Date(rec.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold border ${rec.status === 'Present' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30' : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/30'}`}>{rec.status}</span>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        {rec.status === 'Present' && rec.category ? (
                                            <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold border ${rec.category === 'TATA' ? 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/30' : 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/30'}`}>{rec.category}</span>
                                        ) : <span className="text-gray-300 dark:text-gray-600">—</span>}
                                    </td>
                                    <td className="px-4 py-3.5 text-gray-600 dark:text-gray-400 font-medium">
                                        {rec.trips !== undefined ? rec.trips : <span className="text-gray-300 dark:text-gray-600">—</span>}
                                    </td>
                                    <td className="px-5 py-3.5 text-gray-500 dark:text-gray-400 text-[13px] max-w-[140px] truncate">{rec.notes || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
