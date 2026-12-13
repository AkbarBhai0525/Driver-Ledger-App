import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Route Tracker',
    description: 'Log your current GPS location and track daily route history with distances and travel times.',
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
