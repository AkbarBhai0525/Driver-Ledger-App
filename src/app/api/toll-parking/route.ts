import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

export async function GET(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const list = await dbOps.getTollParking(userId);
        return NextResponse.json(list);
    } catch (err) {
        return NextResponse.json({ error: 'Failed to fetch toll/parking records' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const body = await req.json();
        const record = await dbOps.createTollParking(userId, body);
        return NextResponse.json(record, { status: 201 });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to save toll/parking record' }, { status: 500 });
    }
}
