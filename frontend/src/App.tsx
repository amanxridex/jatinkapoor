import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })));
const HowIHelpPage = lazy(() => import('./pages/HowIHelpPage').then((m) => ({ default: m.HowIHelpPage })));
const CarEmiCalculatorPage = lazy(() =>
  import('./pages/CarEmiCalculatorPage').then((m) => ({ default: m.CarEmiCalculatorPage }))
);
const BookingPage = lazy(() => import('./pages/BookingPage').then((m) => ({ default: m.BookingPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const PaymentSuccessPage = lazy(() => import('./pages/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage })));
const PaymentCancelledPage = lazy(() => import('./pages/PaymentCancelledPage').then((m) => ({ default: m.PaymentCancelledPage })));
const BookingConfirmationPage = lazy(() =>
  import('./pages/BookingConfirmationPage').then((m) => ({ default: m.BookingConfirmationPage }))
);
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const PageLoader: React.FC = () => (
  <div className="container" style={{ padding: '64px 24px' }}>
    <div className="skeleton" style={{ height: 32, width: '40%', marginBottom: 18 }} />
    <div className="skeleton" style={{ height: 180, width: '100%' }} />
  </div>
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/how-i-can-help" element={<HowIHelpPage />} />
            <Route path="/emi-calculator" element={<CarEmiCalculatorPage />} />
            <Route path="/book" element={<BookingPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/payment/success" element={<PaymentSuccessPage />} />
            <Route path="/payment/cancelled" element={<PaymentCancelledPage />} />
            <Route path="/booking/confirmation/:bookingId" element={<BookingConfirmationPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
