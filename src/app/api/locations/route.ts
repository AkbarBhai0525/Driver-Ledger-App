import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

export async function GET(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const list = await dbOps.getLocations(userId);
        return NextResponse.json(list);
    } catch (err) {
        return NextResponse.json({ error: 'Failed to fetch location logs' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const body = await req.json();
        if (!body.latitude || !body.longitude || !body.areaName) {
            return NextResponse.json({ error: 'Missing coordinates or area name' }, { status: 400 });
        }
        const created = await dbOps.createLocation(userId, body);
        return NextResponse.json(created, { status: 201 });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to save location log' }, { status: 500 });
    }
}
