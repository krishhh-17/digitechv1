import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { StoreProvider } from '../context/StoreContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { CartDrawer } from '../components/cart/CartDrawer';
import { ToastBanner } from '../components/ui/ToastBanner';
import { AppRoutes } from './routes';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-white text-[#111827]">
          <Navbar />
          <main className="flex-1">
            <AppRoutes />
          </main>
          <Footer />
          <CartDrawer />
          <ToastBanner />
        </div>
      </StoreProvider>
    </BrowserRouter>
  );
}
