import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { hashPassword, createToken } from '@/src/lib/auth';

export async function POST(req: NextRequest) {
    try {
        const { email, password } = await req.json();
        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
        }
        const user = await dbOps.findUserByEmail(email);
        if (!user) {
            return NextResponse.json({ error: 'Invalid email or password' }, { status: 400 });
        }
        const hashedPassword = hashPassword(password);
        if (user.password !== hashedPassword) {
            return NextResponse.json({ error: 'Invalid email or password' }, { status: 400 });
        }
        const token = createToken(user._id);
        return NextResponse.json({ token, user: { id: user._id, email: user.email } });
    } catch (err) {
        console.error('Login error:', err);
        return NextResponse.json({ error: 'Failed to login' }, { status: 500 });
    }
}
