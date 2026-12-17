import { createBrowserRouter } from 'react-router';
import { RouteError } from './RouteError';
import { LandingPage } from '../pages/LandingPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { Navigate } from 'react-router';
import { FarmerLayout } from '../pages/farmer/FarmerLayout';
import { FarmerAccountPage } from '../pages/farmer/FarmerAccountPage';
import { FarmerSearchPage } from '../pages/farmer/FarmerSearchPage';
import { ColdRoomResultsPage } from '../pages/farmer/ColdRoomResultsPage';
import { VehicleResultsPage } from '../pages/farmer/VehicleResultsPage';
import { TripReviewPage } from '../pages/farmer/TripReviewPage';
import { UnitDetailsPage } from '../pages/farmer/UnitDetailsPage';
import { FarmerGate } from '../pages/farmer/FarmerGate';
import { BookReviewPage } from '../pages/farmer/BookReviewPage';
import { BookingsPage } from '../pages/farmer/BookingsPage';
import { BookingDetailsPage } from '../pages/farmer/BookingDetailsPage';
import { PaymentReturnPage } from '../pages/farmer/PaymentReturnPage';
import { DemoCheckoutPage } from '../pages/DemoCheckoutPage';
import { env } from '../lib/env';
import { OwnerHome } from '../pages/owner/OwnerHome';
import { OwnerLayout } from '../pages/owner/OwnerLayout';
import { OwnerBookingsPage } from '../pages/owner/OwnerBookingsPage';
import { OwnerBookingDetailsPage } from '../pages/owner/OwnerBookingDetailsPage';
import { CheckInPage } from '../pages/owner/CheckInPage';
import { OwnerUnitsPage } from '../pages/owner/OwnerUnitsPage';
import { EarningsPage } from '../pages/owner/EarningsPage';
import { OwnerAccountPage } from '../pages/owner/OwnerAccountPage';
import { OwnerGate } from '../pages/owner/onboarding/OnboardingPage';
import { BusinessStep, UnitTypesStep } from '../pages/owner/onboarding/ProfileSteps';
import { PayoutStep } from '../pages/owner/onboarding/PayoutStep';
import { UnitFormPage } from '../pages/owner/onboarding/UnitFormPage';
import { InReviewPage } from '../pages/owner/onboarding/InReviewPage';
import { SignUpPage } from '../pages/auth/SignUpPage';
import { VerifyPhonePage } from '../pages/auth/VerifyPhonePage';
import { LogInPage } from '../pages/auth/LogInPage';
import { AdminGate } from '../pages/admin/AdminLayout';
import { AdminHome } from '../pages/admin/AdminHome';
import { AdminApprovalsPage } from '../pages/admin/AdminApprovalsPage';
import { AdminBookingsPage } from '../pages/admin/AdminBookingsPage';
import { AdminMoneyPage } from '../pages/admin/AdminMoneyPage';
import { AdminDevicesPage } from '../pages/admin/AdminDevicesPage';
import { AdminAlertsPage } from '../pages/admin/AdminAlertsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';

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
          { path: 'search/vehicles', element: <VehicleResultsPage /> },
          { path: 'units/:id', element: <UnitDetailsPage /> },
          { path: 'account', element: <FarmerAccountPage /> },
          // Booking needs a farmer who is logged in.
          {
            element: <FarmerGate />,
            children: [
              { path: 'book/:unitId', element: <BookReviewPage /> },
              { path: 'book-trip/:unitId', element: <TripReviewPage /> },
              { path: 'bookings', element: <BookingsPage /> },
              { path: 'bookings/:id', element: <BookingDetailsPage /> },
              { path: 'bookings/:id/payment-return', element: <PaymentReturnPage /> },
            ],
          },
        ],
      },
      // Mock mode only: stands in for the payment provider's checkout page.
      ...(env.useMocks ? [{ path: '/demo-checkout', element: <DemoCheckoutPage /> }] : []),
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
          // The owner area after onboarding, with the floating tab bar.
          {
            element: <OwnerLayout />,
            children: [
              { index: true, element: <OwnerHome /> },
              { path: 'bookings', element: <OwnerBookingsPage /> },
              { path: 'bookings/:id', element: <OwnerBookingDetailsPage /> },
              { path: 'check-in', element: <CheckInPage /> },
              { path: 'units', element: <OwnerUnitsPage /> },
              { path: 'earnings', element: <EarningsPage /> },
              { path: 'account', element: <OwnerAccountPage /> },
            ],
          },
        ],
      },
      {
        path: '/admin',
        element: <AdminGate />,
        children: [
          { index: true, element: <AdminHome /> },
          { path: 'approvals', element: <AdminApprovalsPage /> },
          { path: 'bookings', element: <AdminBookingsPage /> },
          { path: 'money', element: <AdminMoneyPage /> },
          { path: 'devices', element: <AdminDevicesPage /> },
          { path: 'alerts', element: <AdminAlertsPage /> },
          { path: 'users', element: <AdminUsersPage /> },
          { path: 'settings', element: <AdminSettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
