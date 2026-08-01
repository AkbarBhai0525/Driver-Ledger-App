import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { getAuthUser } from '@/src/lib/auth';

export async function GET(req: NextRequest) {
    const userId = getAuthUser(req);
    if (!userId) {
        return NextResponse.json({ error: 'Access token required or invalid' }, { status: 401 });
    }
    try {
        const user = await dbOps.findUserById(userId);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }
        return NextResponse.json({ user: { id: user._id, email: user.email } });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to verify user' }, { status: 500 });
    }
}
