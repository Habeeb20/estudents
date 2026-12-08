import { Briefcase, CreditCard, Handshake, LayoutDashboard, ScanFace, UserRound } from 'lucide-react';
import AgentApply from './pages/agent/AgentApply.jsx';
import Dashboard from './pages/Dashboard.jsx';
import IdCard from './pages/IdCard.jsx';
import Jobs from './pages/Jobs.jsx';
import Liveness from './pages/Liveness.jsx';
import Profile from './pages/Profile.jsx';

/**
 * Single source of truth for the sidebar. Each item imports the component it displays,
 * and App.jsx builds the routes from this list, so adding a page is one entry here.
 *  - steps:  onboarding steps that must be done to show a tick next to the item
 *  - public: also reachable by signed-out visitors (rendered inside the public layout instead)
 */
export const navItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard, component: Dashboard },
  { path: '/profile', label: 'Profile', icon: UserRound, component: Profile, steps: ['profile', 'photo'] },
  { path: '/liveness', label: 'Face verification', icon: ScanFace, component: Liveness, steps: ['liveness'] },
  { path: '/id-card', label: 'Student ID card', icon: CreditCard, component: IdCard, steps: ['card'] },
  { path: '/earn', label: 'Earn as an agent', icon: Handshake, component: AgentApply },
  { path: '/jobs', label: 'Student jobs', icon: Briefcase, component: Jobs, public: true },
];
