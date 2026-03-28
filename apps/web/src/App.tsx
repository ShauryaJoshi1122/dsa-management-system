import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import { Toaster } from '@/components/ui/toaster';

// Layouts
import { MainLayout } from './components/layout/MainLayout';
import { AuthLayout } from './components/layout/AuthLayout';

// Pages
import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import Users from './pages/users/Users';
import Institutions from './pages/institutions/Institutions';
import Products from './pages/products/Products';
import Leads from './pages/leads/Leads';
import Applications from './pages/applications/Applications';
import Commissions from './pages/commissions/Commissions';
import Reports from './pages/reports/Reports';
import Settings from './pages/settings/Settings';

function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <>
      <Routes>
        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/" /> : <Login />}
          />
        </Route>

        {/* Protected Routes */}
        <Route
          element={isAuthenticated ? <MainLayout /> : <Navigate to="/login" />}
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/institutions" element={<Institutions />} />
          <Route path="/products" element={<Products />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/commissions" element={<Commissions />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
