import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Navigation } from './components/layout/Navigation';
import { Sidebar } from './components/layout/Sidebar';

// Import all pages
import { HomePage } from './pages/HomePage';
import { VideoReviewPage } from './pages/VideoReviewPage';
import { ReferralsPage } from './pages/ReferralsPage';
import { PilotsPage } from './pages/PilotsPage';
import { EditorsPage } from './pages/EditorsPage';
import { OrdersPage } from './pages/OrdersPage';
import { InquiriesPage } from './pages/InquiriesPage';
import { CancellationsPage } from './pages/CancellationsPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { FPVRequestsPage } from './pages/FPVRequestsPage';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navigation />
          <div className="flex">
            <Sidebar />
            <main className="flex-1 p-6">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/video-review" element={<VideoReviewPage />} />
                <Route path="/referrals" element={<ReferralsPage />} />
                <Route path="/pilots" element={<PilotsPage />} />
                <Route path="/editors" element={<EditorsPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderTrackingPage />} />
                <Route path="/inquiries" element={<InquiriesPage />} />
                <Route path="/cancellations" element={<CancellationsPage />} />
                <Route path="/fpv-requests" element={<FPVRequestsPage />} />
              </Routes>
            </main>
          </div>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
                borderRadius: '10px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
              },
            }}
          />
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;