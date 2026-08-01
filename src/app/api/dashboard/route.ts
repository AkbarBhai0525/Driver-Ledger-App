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
        const clientDate = searchParams.get('date') || new Date().toISOString().split('T')[0];

        const [kms, moneys, expenses, tolls, attendance] = await Promise.all([
            dbOps.getKilometers(userId),
            dbOps.getMoney(userId),
            dbOps.getExpenses(userId),
            dbOps.getTollParking(userId),
            dbOps.getAttendance(userId),
        ]);

        // Calculate current balance
        const totalReceived = moneys.reduce((sum, item) => sum + item.amount, 0);
        const totalExp = expenses.reduce((sum, item) => sum + item.amount, 0);
        const totalTollPark = tolls.reduce((sum, item) => sum + item.amount, 0);
        const walletBalance = totalReceived - totalExp - totalTollPark;

        const todayKms = kms.filter((k) => k.date === clientDate);
        const todayMoneys = moneys.filter((m) => m.date === clientDate);
        const todayExps = expenses.filter((e) => e.date === clientDate);
        const todayTollsFiltered = tolls.filter((t) => t.date === clientDate);

        const todayKm = todayKms.reduce((sum, k) => sum + k.totalKm, 0);
        const todayReceived = todayMoneys.reduce((sum, m) => sum + m.amount, 0);
        const todayExpenses = todayExps.reduce((sum, e) => sum + e.amount, 0) + todayTollsFiltered.reduce((sum, t) => sum + t.amount, 0);

        const todayPetrolCng = todayExps.filter((e) => e.category === 'Petrol' || e.category === 'CNG').reduce((sum, e) => sum + e.amount, 0);
        const todayToll = todayTollsFiltered.filter((t) => t.type === 'Toll').reduce((sum, t) => sum + t.amount, 0);
        const todayParking = todayTollsFiltered.filter((t) => t.type === 'Parking').reduce((sum, t) => sum + t.amount, 0);

        const todayAttendances = attendance.filter((a) => a.date === clientDate);
        const todayAttendance = todayAttendances[0]?.status;
        const todayAttendanceDetails = todayAttendances[0] ? {
            category: todayAttendances[0].category,
            trips: todayAttendances[0].trips,
            notes: todayAttendances[0].notes,
        } : undefined;

        return NextResponse.json({
            walletBalance,
            todayKm,
            todayExpenses,
            todayReceived,
            todayPetrolCng,
            todayToll,
            todayParking,
            todayAttendance,
            todayAttendanceDetails,
        });
    } catch (err) {
        console.error('Dashboard logic error:', err);
        return NextResponse.json({ error: 'Failed to aggregate dashboard metrics' }, { status: 500 });
    }
}
