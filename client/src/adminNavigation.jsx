import { lazy } from 'react';
import { Banknote, CreditCard, Handshake, LayoutDashboard, ListOrderedIcon, ScanFace, ScrollText, Users } from 'lucide-react';
import AdminStudentOrders from './pages/admin/AdminStudentOrders.jsx';
const AdminAgentDetail = lazy(() => import('./pages/admin/AdminAgentDetail.jsx'));
const AdminAgents = lazy(() => import('./pages/admin/AdminAgents.jsx'));
const AdminAudit = lazy(() => import('./pages/admin/AdminAudit.jsx'));
const AdminCards = lazy(() => import('./pages/admin/AdminCards.jsx'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview.jsx'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments.jsx'));
const AdminUserDetail = lazy(() => import('./pages/admin/AdminUserDetail.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminVerifications = lazy(() => import('./pages/admin/AdminVerifications.jsx'));
const AdminLoans = lazy(() => import('./pages/admin/AdminLoan.jsx'));
/** Admin sidebar. Every entry imports the component it renders; App.jsx builds the routes from this list. */
export const adminNavItems = [
  { path: '/admin', label: 'Overview', icon: LayoutDashboard, component: AdminOverview, end: true },
  { path: '/admin/users', label: 'Students', icon: Users, component: AdminUsers },
  { path: '/admin/cards', label: 'ID cards', icon: CreditCard, component: AdminCards },
  { path: '/admin/payments', label: 'Payments', icon: Banknote, component: AdminPayments },
  { path: '/admin/verifications', label: 'Face checks', icon: ScanFace, component: AdminVerifications },
  { path: '/admin/agents', label: 'Agents', icon: Handshake, component: AdminAgents },
  { path: '/admin/audit', label: 'Audit log', icon: ScrollText, component: AdminAudit },
  { path: '/admin/loans', label: 'Loans', icon: Banknote, component: AdminLoans },
  { path: '/admin/orders', label: 'student orders', icon: ListOrderedIcon, component: AdminStudentOrders },
];

/** Pages reached by clicking a row, not from the sidebar. */
export const adminDetailRoutes = [
  { path: '/admin/users/:id', component: AdminUserDetail },
  { path: '/admin/agents/:id', component: AdminAgentDetail },
];



