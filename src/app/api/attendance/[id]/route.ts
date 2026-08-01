import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const { id } = await params;
        const body = await req.json();
        const updated = await dbOps.updateAttendance(userId, id, body);
        if (!updated) {
            return NextResponse.json({ error: 'Record not found' }, { status: 404 });
        }
        return NextResponse.json(updated);
    } catch (err) {
        return NextResponse.json({ error: 'Failed to update attendance record' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const { id } = await params;
        const success = await dbOps.deleteAttendance(userId, id);
        if (!success) {
            return NextResponse.json({ error: 'Record not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to delete attendance record' }, { status: 500 });
    }
}
