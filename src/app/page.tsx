'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('../App'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="text-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600 font-medium">Loading Daily Work Ledger...</p>
            </div>
        </div>
    ),
});

export default function Page() {
    return <App />;
}
