import './index.css';
import { useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import AuthPage   from './pages/AuthPage';
import Sidebar    from './components/Sidebar';
import Dashboard  from './pages/Dashboard';
import Products   from './pages/Products';
import StockIn    from './pages/StockIn';
import StockOut   from './pages/StockOut';
import Reports    from './pages/Reports';

const PAGES = {
  dashboard: Dashboard,
  products:  Products,
  stockin:   StockIn,
  stockout:  StockOut,
  reports:   Reports,
};

function AppInner() {
  const { isAuth } = useAuth();
  const [page, setPage] = useState('dashboard');
  const Page = PAGES[page] || Dashboard;

  if (!isAuth) return <AuthPage />;

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} />
      <main className="main-content">
        <Page key={page} />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppInner />
      </ToastProvider>
    </AuthProvider>
  );
}
