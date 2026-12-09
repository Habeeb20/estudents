// import { Navigate, Route, Routes } from 'react-router-dom';
// import AppLayout from './components/layout/AppLayout.jsx';
// import AuthLayout from './components/layout/AuthLayout.jsx';
// import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
// import Dashboard from './pages/Dashboard.jsx';
// import adaptiveLayout from './components/layout/AdaptiveLayout.jsx';
// import ForgotPassword from './pages/ForgotPassword.jsx';
// import IdCard from './pages/IdCard.jsx';
// import Liveness from './pages/Liveness.jsx';
// import Login from './pages/Login.jsx';
// import PaymentCallback from './pages/PaymentCallback.jsx';
// import Profile from './pages/Profile.jsx';
// import Register from './pages/Register.jsx';
// import ResetPassword from './pages/ResetPassword.jsx';
// import jobDetails from './pages/JobDetails.jsx';
// import Home from './pages/Home.jsx';
// import PublicLayout from './components/layout/PublicLayout.jsx';
// import AdaptiveLayout from './components/layout/AdaptiveLayout.jsx';
// import JobDetails from './pages/JobDetails.jsx';
// import {navItems} from "./navigation.jsx"
// import Accommodation from './pages/Accommodation.jsx';
// import AccommodationDetails from './pages/AccommodationDetails.jsx';
// export default function App() {
//     const dashboardItems = navItems.filter((item) => !item.public);
//     const sharedItems = navItems.filter((item) => item.public);
  
//   return (
//     // <Routes>

//     //     {/* Marketing site */}
//     //   <Route element={<PublicLayout />}>
//     //     <Route path="/" element={<Home />} />
//     //   </Route>


//     //     {/* Open to everyone; signed-in students get the sidebar */}
//     //   <Route element={<AdaptiveLayout />}>
//     //     {sharedItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
//     //     <Route path="/jobs/:id" element={<JobDetails />} />
//     //   </Route>



//     //   <Route element={<PublicOnlyRoute />}>
//     //     <Route element={<AuthLayout />}>
//     //       <Route path="/login" element={<Login />} />
//     //       <Route path="/register" element={<Register />} />
//     //       <Route path="/forgot-password" element={<ForgotPassword />} />
//     //     </Route>
//     //   </Route>

//     //   {/* Reachable whether or not the user is signed in */}
//     //   <Route element={<AuthLayout />}>
//     //     <Route path="/reset-password/:token" element={<ResetPassword />} />
//     //   </Route>

//     //   <Route element={<ProtectedRoute />}>
//     //     <Route element={<AppLayout />}>
//     //       <Route path="/dashboard" element={<Dashboard />} />
//     //       <Route path="/profile" element={<Profile />} />
//     //       <Route path="/liveness" element={<Liveness />} />
//     //       <Route path="/id-card" element={<IdCard />} />
//     //       <Route path="/payment/callback" element={<PaymentCallback />} />
//     //     </Route>
//     //   </Route>

//     //   <Route path="*" element={<Navigate to="/" replace />} />
//     // </Routes>

//      <Routes>
//       {/* Marketing site */}
//       <Route element={<PublicLayout />}>
//         <Route path="/" element={<Home />} />
//       </Route>

//       {/* Open to everyone; signed-in students get the sidebar */}
//       <Route element={<AdaptiveLayout />}>
//         {sharedItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
//         <Route path="/jobs/:id" element={<JobDetails />} />
//       </Route>

//       {/* Auth */}
//       <Route element={<PublicOnlyRoute />}>
//         <Route element={<AuthLayout />}>
//           <Route path="/login" element={<Login />} />
//           <Route path="/register" element={<Register />} />
//           <Route path="/forgot-password" element={<ForgotPassword />} />

// {/* */}
//         </Route>
//       </Route>
//       <Route element={<AuthLayout />}>
//         <Route path="/reset-password/:token" element={<ResetPassword />} />
//       </Route>

//       {/* Dashboard: every sidebar item renders the component imported in navigation.jsx */}
//       <Route element={<ProtectedRoute />}>
//         <Route element={<AppLayout />}>
//           {dashboardItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
//           <Route path="/payment/callback" element={<PaymentCallback />} />
//         </Route>
//       </Route>

//       <Route path="*" element={<Navigate to="/" replace />} />
//     </Routes>
//   );
// }


























import { Suspense } from 'react';
import { GraduationCap, Globe } from 'lucide-react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { adminDetailRoutes, adminNavItems } from './adminNavigation.jsx';
import { agentNavItems } from './agentNavigation.jsx';
import AdaptiveLayout from './components/layout/AdaptiveLayout.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import AuthLayout from './components/layout/AuthLayout.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import { AdminRoute, AgentRoute, ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import Spinner from './components/ui/Spinner.jsx';
import { navItems } from './navigation.jsx';
import Accommodation from './pages/Accommodation.jsx';
import AccommodationDetails from './pages/AccommodationDetails.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Home from './pages/Home.jsx';
import JobDetails from './pages/JobDetails.jsx';
import Login from './pages/Login.jsx';
import PaymentCallback from './pages/PaymentCallback.jsx';
import Register from './pages/Register.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import LoansLanding from './pages/LoanLanding.jsx';

const adminMore = [{ to: '/dashboard', label: 'Student view', icon: GraduationCap }, { to: '/', label: 'Website', icon: Globe }];
const agentMore = [{ to: '/dashboard', label: 'Student dashboard', icon: GraduationCap }, { to: '/', label: 'Website', icon: Globe }];

/** Short shareable link: /r/CODE sends people to the sign-up page with the code filled in. */
function ReferralRedirect() {
  const { code } = useParams();
  return <Navigate to={`/register?ref=${encodeURIComponent(code)}`} replace />;
}

export default function App() {
  const studentItems = navItems.filter((item) => !item.public);
  const sharedItems = navItems.filter((item) => item.public);

  return (
    <Suspense fallback={<Spinner className="min-h-screen" />}>
      <Routes>
        {/* Marketing site */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/accommodation" element={<Accommodation />} />
          <Route path="/accommodation/:slug" element={<AccommodationDetails />} />
  

<Route path="/loans" element={<LoansLanding />} />
        </Route>
        <Route path="/r/:code" element={<ReferralRedirect />} />

        {/* Open to everyone; signed-in students get the sidebar */}
        <Route element={<AdaptiveLayout />}>
          {sharedItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
          <Route path="/jobs/:id" element={<JobDetails />} />
        </Route>

        {/* Auth */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="/reset-password/:token" element={<ResetPassword />} />
        </Route>

        {/* Student dashboard */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {studentItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
            <Route path="/payment/callback" element={<PaymentCallback />} />
          </Route>
        </Route>

        {/* Agent dashboard (approved agents only) */}
        <Route element={<AgentRoute />}>
          <Route element={<AppLayout items={agentNavItems} badge="Agent" homePath="/agent" moreLinks={agentMore} />}>
            {agentNavItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
          </Route>
        </Route>

        {/* Admin dashboard (admins only) */}
        <Route element={<AdminRoute />}>
          <Route element={<AppLayout items={adminNavItems} badge="Admin" homePath="/admin" moreLinks={adminMore} wide />}>
            {adminNavItems.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
            {adminDetailRoutes.map(({ path, component: Page }) => <Route key={path} path={path} element={<Page />} />)}
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}








