import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { Login } from '../pages/Login';
import { Register } from '../pages/Register';
import { Dashboard } from '../pages/Dashboard';
import { CreateIncident } from '../pages/CreateIncident';
import { authService } from '../services/authService';
import { incidentService } from '../services/incidentService';

vi.mock('../services/authService', () => ({
  authService: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    listUsers: vi.fn(),
  },
}));

vi.mock('../services/incidentService', () => ({
  incidentService: {
    getDashboardStats: vi.fn(),
    createIncident: vi.fn(),
    listIncidents: vi.fn(),
  },
}));

const renderWithProviders = (ui, initialEntries = ['/']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('IncidentFlow Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users from protected routes to /login', async () => {
    authService.getMe.mockRejectedValueOnce(new Error('Unauthorized'));

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/dashboard']
    );

    await waitFor(() => {
      expect(screen.getByText(/sign in to incidentflow/i)).toBeInTheDocument();
    });
  });

  it('shows validation error on empty login submit and logs in with valid credentials', async () => {
    authService.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authService.login.mockResolvedValueOnce({
      _id: '1',
      name: 'Priya Nair',
      email: 'priya@incidentflow.dev',
      role: 'ENGINEER',
      team: 'Platform',
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<div>Dashboard Home</div>} />
      </Routes>,
      ['/login']
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/email and password are required/i);

    await user.type(screen.getByLabelText(/work email/i), 'priya@incidentflow.dev');
    await user.type(screen.getByLabelText(/password/i), 'DemoPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'priya@incidentflow.dev',
        password: 'DemoPass123!',
      });
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
  });

  it('renders dashboard loading, error, and data states', async () => {
    authService.getMe.mockResolvedValue({
      _id: '1',
      name: 'Arjun Mehta',
      role: 'ADMIN',
      team: 'Platform',
    });

    incidentService.getDashboardStats
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        summary: {
          total: 6,
          open: 2,
          investigating: 2,
          resolved: 2,
          critical: 2,
          assignedToMe: 1,
        },
        bySeverity: [{ severity: 'CRITICAL', count: 2 }],
        byStatus: [{ status: 'OPEN', count: 2 }],
        trends: [{ date: '12-18', created: 1, resolved: 0 }],
        recentIncidents: [],
        recentlyResolved: [],
        criticalAlerts: [],
        myAssignedIncidents: [],
      });

    const user = userEvent.setup();
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Operations Dashboard')).toBeInTheDocument();
      expect(screen.getByText('6')).toBeInTheDocument();
    });
  });

  it('validates and submits CreateIncident form', async () => {
    authService.getMe.mockResolvedValue({
      _id: '1',
      name: 'Priya Nair',
      role: 'ENGINEER',
      team: 'Platform',
    });
    incidentService.createIncident.mockResolvedValueOnce({
      _id: 'inc123',
      incidentId: 'INC-9001',
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/incidents/new" element={<CreateIncident />} />
        <Route path="/incidents/:id" element={<div>Incident Details Page</div>} />
      </Routes>,
      ['/incidents/new']
    );

    await waitFor(() => {
      expect(screen.getByText('Report New Incident')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create incident/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 3 characters/i);

    await user.type(screen.getByLabelText(/incident title/i), 'Redis cache timeout');
    await user.type(
      screen.getByLabelText(/detailed description/i),
      'Cache cluster is timing out on primary shard in ap-south-1.'
    );
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    await waitFor(() => {
      expect(incidentService.createIncident).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Incident Details Page')).toBeInTheDocument();
    });
  });

  it('validates registration and creates an engineering account', async () => {
    authService.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authService.register.mockResolvedValueOnce({
      _id: '2',
      name: 'Asha Rao',
      email: 'asha@incidentflow.dev',
      role: 'ENGINEER',
      team: 'Platform',
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<div>Dashboard Home</div>} />
      </Routes>,
      ['/register']
    );

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/name must be at least 2 characters/i);

    await user.type(screen.getByLabelText(/full name/i), 'Asha Rao');
    await user.type(screen.getByLabelText(/work email/i), 'asha@incidentflow.dev');
    await user.clear(screen.getByLabelText(/engineering team/i));
    await user.type(screen.getByLabelText(/engineering team/i), 'Platform');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith({
        name: 'Asha Rao',
        email: 'asha@incidentflow.dev',
        team: 'Platform',
        password: 'Password123!',
      });
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
  });
});
