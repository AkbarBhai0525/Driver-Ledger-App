import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';

export async function GET(req: NextRequest) {
    const status = await dbOps.getStatus();
    return NextResponse.json(status);
}
export const dynamic = 'force-dynamic';
