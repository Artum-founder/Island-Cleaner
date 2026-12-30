import { useEffect, type ReactNode } from "react";
import { Switch, Route, Redirect, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Home from "@/pages/Home";
import MapPage from "@/pages/MapPage";
import ReportPage from "@/pages/ReportPage";
import CleanupPage from "@/pages/CleanupPage";
import ProfilePage from "@/pages/ProfilePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import TeamsPage from "@/pages/TeamsPage";
import AboutPage from "@/pages/AboutPage";
import BuildPage from "@/pages/BuildPage";
import VerifyPage from "@/pages/VerifyPage";
import WelcomePage from "@/pages/WelcomePage";
import SignInPage from "@/pages/SignInPage";
import JoinPage from "@/pages/JoinPage";
import RewardsPage from "@/pages/RewardsPage";
import PartnerPage from "@/pages/PartnerPage";
import AdminPage from "@/pages/AdminPage";
import EnvironmentPage from "@/pages/EnvironmentPage";
import NotFound from "@/pages/not-found";

import { Layout, PublicFrame } from "@/components/Layout";
import { Splash } from "@/components/Splash";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { DemoProvider, useDemo } from "@/contexts/DemoContext";
import { useMyProfile } from "@/hooks/use-my-profile";
import { setNextPath } from "@/lib/storage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

/** Remembers where the person was heading, then sends them on. */
function Detour({ to }: { to: string }) {
  const [location, setLocation] = useLocation();
  useEffect(() => {
    if (location !== "/map" && location !== to) setNextPath(location);
    setLocation(to, { replace: true });
  }, [location, to, setLocation]);
  return <Splash />;
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDemoMode } = useDemo();
  const { data: profile, isLoading: profileLoading } = useMyProfile();

  if (!isDemoMode) {
    if (isLoading || profileLoading) return <Splash />;
    if (!isAuthenticated) return <Detour to="/" />;
    if (profile?.onboarded === false) return <Detour to="/welcome" />;
  }
  return <Layout>{children}</Layout>;
}

function WelcomeRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDemoMode } = useDemo();
  if (isDemoMode) return <Redirect to="/map" replace />;
  if (isLoading) return <Splash />;
  if (!isAuthenticated) return <Redirect to="/" replace />;
  return <WelcomePage />;
}

function OpenRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDemoMode } = useDemo();
  if (isDemoMode || isAuthenticated) return <Layout>{children}</Layout>;
  if (isLoading) return <Splash />;
  return <PublicFrame>{children}</PublicFrame>;
}

/** Anyone can look at the map; signed-in people get the full app around it. */
function MapRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDemoMode } = useDemo();
  if (isDemoMode || isAuthenticated) return <ProtectedRoute><MapPage /></ProtectedRoute>;
  if (isLoading) return <Splash />;
  return <PublicFrame><MapPage /></PublicFrame>;
}

function Router() {
  // Remount on a demo location change so maps and forms start in the new place.
  const { place } = useDemo();
  return (
    <Switch key={place ?? "real"}>
      <Route path="/" component={Home} />
      <Route path="/join/:code">{(params) => <JoinPage code={params.code!} />}</Route>
      <Route path="/signin" component={SignInPage} />
      <Route path="/welcome"><WelcomeRoute /></Route>
      <Route path="/about"><OpenRoute><AboutPage /></OpenRoute></Route>
      <Route path="/build"><OpenRoute><BuildPage /></OpenRoute></Route>
      <Route path="/environment"><OpenRoute><EnvironmentPage /></OpenRoute></Route>
      <Route path="/map"><MapRoute /></Route>
      <Route path="/report"><ProtectedRoute><ReportPage /></ProtectedRoute></Route>
      <Route path="/cleanup/:spotId">
        {(params) => (
          <ProtectedRoute>
            <CleanupPage params={{ spotId: params.spotId! }} />
          </ProtectedRoute>
        )}
      </Route>
      <Route path="/profile"><ProtectedRoute><ProfilePage /></ProtectedRoute></Route>
      <Route path="/leaderboard"><ProtectedRoute><LeaderboardPage /></ProtectedRoute></Route>
      <Route path="/teams"><ProtectedRoute><TeamsPage /></ProtectedRoute></Route>
      <Route path="/verify"><ProtectedRoute><VerifyPage /></ProtectedRoute></Route>
      <Route path="/rewards"><ProtectedRoute><RewardsPage /></ProtectedRoute></Route>
      <Route path="/partner"><ProtectedRoute><PartnerPage /></ProtectedRoute></Route>
      <Route path="/admin"><ProtectedRoute><AdminPage /></ProtectedRoute></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <DemoProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </AuthProvider>
        </DemoProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
