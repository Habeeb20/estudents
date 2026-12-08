import { lazy } from 'react';
import { Landmark, LayoutDashboard, Users, Wallet } from 'lucide-react';
const AgentEarnings = lazy(() => import('./pages/agent/AgentEarnings.jsx'));
const AgentOverview = lazy(() => import('./pages/agent/AgentOverview.jsx'));
const AgentReferrals = lazy(() => import('./pages/agent/AgentReferrals.jsx'));
const AgentSettings = lazy(() => import('./pages/agent/AgentSettings.jsx'));

export const agentNavItems = [
  { path: '/agent', label: 'Overview', icon: LayoutDashboard, component: AgentOverview, end: true },
  { path: '/agent/referrals', label: 'My referrals', icon: Users, component: AgentReferrals },
  { path: '/agent/earnings', label: 'Earnings', icon: Wallet, component: AgentEarnings },
  { path: '/agent/settings', label: 'Payout details', icon: Landmark, component: AgentSettings },
];
