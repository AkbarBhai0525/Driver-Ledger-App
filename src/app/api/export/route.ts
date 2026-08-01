import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

export async function GET(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const { searchParams } = new URL(req.url);
        const format = searchParams.get('format') || 'csv';

        const [kms, moneys, expenses, tolls, attendance] = await Promise.all([
            dbOps.getKilometers(userId),
            dbOps.getMoney(userId),
            dbOps.getExpenses(userId),
            dbOps.getTollParking(userId),
            dbOps.getAttendance(userId),
        ]);

        if (format === 'json') {
            return new Response(JSON.stringify({ kms, moneys, expenses, tolls, attendance }), {
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Disposition': 'attachment; filename=ledger-data-export.json',
                },
            });
        }

        // Default to CSV
        const rows = [
            ['Date', 'Time', 'Type', 'Category / Subtype', 'Amount (INR)', 'Location / Payment Method', 'Notes / Extra Info'],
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

        attendance.forEach((a) => {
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

        const header = rows[0];
        const sortedData = rows.slice(1).sort((a, b) => b[0].localeCompare(a[0]) || b[1].localeCompare(a[1]));
        const csvContent = [header, ...sortedData].map((row) => row.map((cell) => `"${(cell || '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');

        return new Response(csvContent, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': 'attachment; filename=ledger-history-report.csv',
            },
        });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to generate export report' }, { status: 500 });
    }
}
