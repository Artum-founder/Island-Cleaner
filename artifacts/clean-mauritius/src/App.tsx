import React from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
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
import NotFound from "@/pages/not-found";

import { Layout } from "@/components/Layout";
import { useAuth } from "@workspace/replit-auth-web";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = import.meta.env.BASE_URL;
    return null;
  }

  return <Layout>{children}</Layout>;
}

function AboutLayout() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return (
      <Layout>
        <AboutPage />
      </Layout>
    );
  }
  return <AboutPage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/about" component={AboutLayout} />
      <Route path="/map">
        <ProtectedRoute><MapPage /></ProtectedRoute>
      </Route>
      <Route path="/report">
        <ProtectedRoute><ReportPage /></ProtectedRoute>
      </Route>
      <Route path="/cleanup/:spotId">
        {(params) => (
          <ProtectedRoute>
            <CleanupPage params={{ spotId: params.spotId! }} />
          </ProtectedRoute>
        )}
      </Route>
      <Route path="/profile">
        <ProtectedRoute><ProfilePage /></ProtectedRoute>
      </Route>
      <Route path="/leaderboard">
        <ProtectedRoute><LeaderboardPage /></ProtectedRoute>
      </Route>
      <Route path="/teams">
        <ProtectedRoute><TeamsPage /></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
