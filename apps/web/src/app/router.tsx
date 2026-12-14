import { createBrowserRouter } from 'react-router';
import { AreaLayout } from './AreaLayout';
import { RouteError } from './RouteError';
import { LandingPage } from '../pages/LandingPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { FarmerHome } from '../pages/farmer/FarmerHome';
import { OwnerHome } from '../pages/owner/OwnerHome';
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
        element: <AreaLayout area="Farmer" />,
        children: [{ index: true, element: <FarmerHome /> }],
      },
      {
        path: '/owner',
        element: <AreaLayout area="Owner" />,
        children: [{ index: true, element: <OwnerHome /> }],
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
