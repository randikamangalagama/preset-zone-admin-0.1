import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AuthProvider } from '@/auth/AuthProvider';
import ProtectedRoute from '@/auth/ProtectedRoute';
import { AppShell } from '@/components/app-shell';
import LoginPage from '@/pages/login';
import SetupPage from '@/pages/setup';
import DashboardPage from '@/pages/dashboard';
import AddPresetPage from '@/pages/add-preset';
import PresetsPage from '@/pages/presets';
import CategoriesPage from '@/pages/categories';
import SettingsPage from '@/pages/settings';

const queryClient = new QueryClient();

function AdminArea() {
  return (
    <ProtectedRoute>
      <AppShell>
        <RoutedErrorBoundary>
          <Switch>
            <Route path="/" component={DashboardPage} />
            <Route path="/add-preset" component={AddPresetPage} />
            <Route path="/presets" component={PresetsPage} />
            <Route path="/categories" component={CategoriesPage} />
            <Route path="/settings" component={SettingsPage} />
            <Route component={NotFound} />
          </Switch>
        </RoutedErrorBoundary>
      </AppShell>
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/setup" component={SetupPage} />
        <Route component={AdminArea} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
