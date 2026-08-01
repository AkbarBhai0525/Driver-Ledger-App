import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Daily Work Ledger',
    description: 'Log and track fuel kilometers, expenses, parking, tools, and daily duty attendance with cloud MongoDB backup or local standby storage.',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className="bg-gray-50 text-gray-900 antialiased min-h-screen">
                {children}
            </body>
        </html>
    );
}
export const dynamic = 'force-dynamic';
