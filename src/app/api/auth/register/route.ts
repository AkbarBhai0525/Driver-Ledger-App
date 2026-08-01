import { NextRequest, NextResponse } from 'next/server';
import { dbOps } from '@/src/lib/dbOps';
import { hashPassword, createToken } from '@/src/lib/auth';

export async function POST(req: NextRequest) {
    try {
        const { email, password } = await req.json();
        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
        }
        const existingUser = await dbOps.findUserByEmail(email);
        if (existingUser) {
            return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
        }
        const hashedPassword = hashPassword(password);
        const user = await dbOps.createUser({ email, password: hashedPassword });
        const token = createToken(user._id);
        return NextResponse.json({ token, user: { id: user._id, email: user.email } });
    } catch (err) {
        console.error('Registration error:', err);
        return NextResponse.json({ error: 'Failed to register user' }, { status: 500 });
    }
}
