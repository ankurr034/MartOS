import {
  LayoutDashboard, ScanLine, Boxes, BarChart3, Users,
  Truck, ShoppingCart, Wallet, UserCog, Settings, CreditCard,
} from 'lucide-react';

// Single source of truth for the sidebar + routing.
// `ready: true` items are built; the rest render a placeholder for now.
export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, ready: true },
  { to: '/pos', label: 'POS Billing', icon: ScanLine, ready: true },
  { to: '/inventory', label: 'Inventory', icon: Boxes, ready: true },
  { to: '/sales', label: 'Sales & Reports', icon: BarChart3, ready: true },
  { to: '/customers', label: 'Customers', icon: Users, ready: true },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, ready: true },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart, ready: true },
  { to: '/expenses', label: 'Expenses', icon: Wallet, ready: true },
  { to: '/staff', label: 'Staff', icon: UserCog, ready: true },
  { to: '/subscription', label: 'Subscription', icon: CreditCard, ready: true },
  { to: '/settings', label: 'Settings', icon: Settings, ready: true },
];
