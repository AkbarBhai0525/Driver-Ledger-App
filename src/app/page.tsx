'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('../App'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
            <div className="text-center">
                <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Loading Route Tracker...</p>
            </div>
        </div>
    ),
});

export default function Page() {
    return <App />;
}
