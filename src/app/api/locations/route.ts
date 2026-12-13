import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';

export const dynamic = 'force-dynamic';

const DEFAULT_USER_ID = 'default-user';

export async function GET() {
    try {
        const list = await dbOps.getLocations(DEFAULT_USER_ID);
        return NextResponse.json(list);
    } catch {
        return NextResponse.json({ error: 'Failed to fetch location logs' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const lat = Number(body.latitude);
        const lon = Number(body.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || !body.areaName) {
            return NextResponse.json({ error: 'Missing coordinates or area name' }, { status: 400 });
        }
        const created = await dbOps.createLocation(DEFAULT_USER_ID, {
            latitude: lat,
            longitude: lon,
            areaName: body.areaName,
            timestamp: body.timestamp,
        });
        return NextResponse.json(created, { status: 201 });
    } catch {
        return NextResponse.json({ error: 'Failed to save location log' }, { status: 500 });
    }
}
