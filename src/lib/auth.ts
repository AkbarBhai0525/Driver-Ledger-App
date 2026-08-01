import crypto from 'crypto';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-for-ledger-app';

export function createToken(userId: string): string {
    const expiration = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
    const data = `${userId}.${expiration}`;
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('hex');
    return `${data}.${signature}`;
}

export function verifyToken(token: string): string | null {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const [userId, expiration, signature] = parts;
        if (Date.now() > parseInt(expiration, 10)) return null; // Expired
        const data = `${userId}.${expiration}`;
        const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('hex');
        if (signature === expectedSignature) {
            return userId;
        }
    } catch (e) {
        // Ignore error
    }
    return null;
}

export function hashPassword(password: string): string {
    return crypto.createHmac('sha256', JWT_SECRET).update(password).digest('hex');
}

export function getAuthUser(req: NextRequest): string | null {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    return verifyToken(token);
}
