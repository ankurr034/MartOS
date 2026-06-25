import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import POSPage from './pages/POSPage.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import SalesPage from './pages/SalesPage.jsx';
import SuppliersPage from './pages/SuppliersPage.jsx';
import PurchasesPage from './pages/PurchasesPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import SubscriptionPage from './pages/SubscriptionPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import ComingSoon from './pages/ComingSoon.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppLayout from './components/app/AppLayout.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Authenticated app — shared sidebar/topbar shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/pos" element={<POSPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/purchases" element={<PurchasesPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<ComingSoon title="Page not found" />} />
    </Routes>
  );
}
