import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const { id } = await params;
        const success = await dbOps.deleteLocation(userId, id);
        if (!success) {
            return NextResponse.json({ error: 'Record not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to delete location log' }, { status: 550 });
    }
}
