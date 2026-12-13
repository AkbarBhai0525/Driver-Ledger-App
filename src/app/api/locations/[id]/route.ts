import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';

export const dynamic = 'force-dynamic';

const DEFAULT_USER_ID = 'default-user';

export async function DELETE(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const success = await dbOps.deleteLocation(DEFAULT_USER_ID, id);
        if (!success) {
            return NextResponse.json({ error: 'Record not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Failed to delete location log' }, { status: 500 });
    }
}
