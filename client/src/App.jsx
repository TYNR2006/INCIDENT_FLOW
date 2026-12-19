import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { LoadingSpinner } from './components/common/Feedback';

const DashboardLayout = lazy(() =>
  import('./layouts/DashboardLayout').then((module) => ({ default: module.DashboardLayout }))
);
const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const Register = lazy(() =>
  import('./pages/Register').then((module) => ({ default: module.Register }))
);
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((module) => ({ default: module.Dashboard }))
);
const Incidents = lazy(() =>
  import('./pages/Incidents').then((module) => ({ default: module.Incidents }))
);
const CreateIncident = lazy(() =>
  import('./pages/CreateIncident').then((module) => ({ default: module.CreateIncident }))
);
const IncidentDetails = lazy(() =>
  import('./pages/IncidentDetails').then((module) => ({ default: module.IncidentDetails }))
);
const Profile = lazy(() => import('./pages/Profile').then((module) => ({ default: module.Profile })));
const NotFound = lazy(() =>
  import('./pages/NotFound').then((module) => ({ default: module.NotFound }))
);

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="incidents" element={<Incidents />} />
                <Route path="incidents/new" element={<CreateIncident />} />
                <Route path="incidents/:id" element={<IncidentDetails />} />
                <Route path="profile" element={<Profile />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
