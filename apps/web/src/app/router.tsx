import { createBrowserRouter } from 'react-router';
import { AreaLayout } from './AreaLayout';
import { RouteError } from './RouteError';
import { LandingPage } from '../pages/LandingPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { Navigate } from 'react-router';
import { FarmerComingSoon, FarmerLayout } from '../pages/farmer/FarmerLayout';
import { FarmerSearchPage } from '../pages/farmer/FarmerSearchPage';
import { ColdRoomResultsPage } from '../pages/farmer/ColdRoomResultsPage';
import { UnitDetailsPage } from '../pages/farmer/UnitDetailsPage';
import { OwnerHome } from '../pages/owner/OwnerHome';
import { OwnerGate } from '../pages/owner/onboarding/OnboardingPage';
import { BusinessStep, UnitTypesStep } from '../pages/owner/onboarding/ProfileSteps';
import { PayoutStep } from '../pages/owner/onboarding/PayoutStep';
import { UnitFormPage } from '../pages/owner/onboarding/UnitFormPage';
import { InReviewPage } from '../pages/owner/onboarding/InReviewPage';
import { SignUpPage } from '../pages/auth/SignUpPage';
import { VerifyPhonePage } from '../pages/auth/VerifyPhonePage';
import { LogInPage } from '../pages/auth/LogInPage';
import { AdminHome } from '../pages/admin/AdminHome';

// One app, four areas. Add each area's screens as children of its route.
export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <LandingPage /> },
      // Living reference for the design system. Not linked from the app.
      {
        path: '/design-system',
        lazy: () => import('../pages/DesignSystemPage').then((m) => ({ Component: m.DesignSystemPage })),
      },
      {
        path: '/farmer',
        element: <FarmerLayout />,
        children: [
          { index: true, element: <Navigate to="search" replace /> },
          { path: 'search', element: <FarmerSearchPage /> },
          { path: 'search/cold-rooms', element: <ColdRoomResultsPage /> },
          { path: 'units/:id', element: <UnitDetailsPage /> },
          { path: 'bookings', element: <FarmerComingSoon title="Bookings" /> },
          { path: 'account', element: <FarmerComingSoon title="Account" /> },
        ],
      },
      // Accounts. Owners sign up into onboarding; farmers come back to where they were (?next=).
      { path: '/login', element: <LogInPage /> },
      { path: '/sign-up', element: <SignUpPage role="FARMER" /> },
      { path: '/verify', element: <VerifyPhonePage /> },
      { path: '/owner/sign-up', element: <SignUpPage role="OWNER" /> },
      { path: '/owner/verify', element: <VerifyPhonePage /> },
      {
        path: '/owner',
        element: <OwnerGate />,
        children: [
          // Onboarding (Figma "Owner onboarding"), full screen without the area header.
          { path: 'onboarding/what-you-have', element: <UnitTypesStep /> },
          { path: 'onboarding/business', element: <BusinessStep /> },
          { path: 'onboarding/payout', element: <PayoutStep /> },
          { path: 'onboarding/first-unit', element: <UnitFormPage mode="onboarding" /> },
          { path: 'units/new', element: <UnitFormPage mode="new" /> },
          { path: 'units/:id/in-review', element: <InReviewPage /> },
          {
            element: <AreaLayout area="Owner" />,
            children: [{ index: true, element: <OwnerHome /> }],
          },
        ],
      },
      {
        path: '/admin',
        element: <AreaLayout area="Admin" />,
        children: [{ index: true, element: <AdminHome /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
