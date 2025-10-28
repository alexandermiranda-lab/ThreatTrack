import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { UserLayout } from "@/components/UserLayout";
import Landing from "@/pages/landing";
import Features from "@/pages/features";
import Pricing from "@/pages/pricing";
import About from "@/pages/about";
import Contact from "@/pages/contact";
import Login from "@/pages/login";
import Register from "@/pages/register";
import RegisterCommunity from "@/pages/RegisterCommunity";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import PublicLanding from "@/pages/PublicLanding";
import Dashboard from "@/pages/dashboard";
import AdminDashboard from "@/pages/admin";
import AnalystDashboard from "@/pages/AnalystDashboard";
import UploadPage from "@/pages/user/UploadPage";
import AnalysesPage from "@/pages/user/AnalysesPage";
import AnalysisDetailPage from "@/pages/user/AnalysisDetailPage";
import AnalysisSharePage from "@/pages/user/AnalysisSharePage";
import ThreatsPage from "@/pages/user/ThreatsPage";
import CommunityHub from "@/pages/user/CommunityHub";
import CommunityJoinPage from "@/pages/user/CommunityJoinPage";
import CommunitySettingsPage from "@/pages/user/CommunitySettingsPage";
import CommunityDashboardPage from "@/pages/user/CommunityDashboardPage";
import CommunityPortalPage from "@/pages/user/CommunityPortalPage";
import PublicCommunityPortal from "@/pages/public/PublicCommunityPortal";
import InvestigationsPage from "@/pages/user/InvestigationsPage";
import InvestigationDetailPage from "@/pages/user/InvestigationDetailPage";
import InvestigationSharePage from "@/pages/user/InvestigationSharePage";
import SubscriptionPage from "@/pages/user/SubscriptionPage";
import SettingsPage from "@/pages/user/SettingsPage";
import SecureSharesPage from "@/pages/user/SecureSharesPage";
import ShareAccessPage from "@/pages/ShareAccessPage";
import DocumentationPage from "@/pages/DocumentationPage";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/welcome" component={PublicLanding} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/register/community" component={RegisterCommunity} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password/:token" component={ResetPasswordPage} />
      <Route path="/features" component={Features} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/documentation">
        {!isLoading && isAuthenticated ? (
          <UserLayout><DocumentationPage /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/share/:shareId" component={ShareAccessPage} />
      
      {/* Admin routes - protected by AdminDashboard component */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/:rest*" component={AdminDashboard} />
      
      {/* Analyst routes - protected by UserLayout */}
      <Route path="/analyst-dashboard">
        <UserLayout><AnalystDashboard /></UserLayout>
      </Route>
      
      {/* Protected user routes with UserLayout */}
      <Route path="/pricing" component={Pricing} />
      <Route path="/dashboard">
        <UserLayout><Dashboard /></UserLayout>
      </Route>
      <Route path="/upload">
        <UserLayout><UploadPage /></UserLayout>
      </Route>
      <Route path="/analyses">
        <UserLayout><AnalysesPage /></UserLayout>
      </Route>
      <Route path="/analyses/:id/share">
        <UserLayout><AnalysisSharePage /></UserLayout>
      </Route>
      <Route path="/analyses/:id">
        <UserLayout><AnalysisDetailPage /></UserLayout>
      </Route>
      <Route path="/threats">
        <UserLayout><ThreatsPage /></UserLayout>
      </Route>
      <Route path="/community/join">
        {!isLoading && isAuthenticated ? (
          <UserLayout><CommunityJoinPage /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/community">
        {!isLoading && isAuthenticated ? (
          <UserLayout><CommunityHub /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/community/settings">
        {!isLoading && isAuthenticated ? (
          <UserLayout><CommunitySettingsPage /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/community/dashboard">
        {!isLoading && isAuthenticated ? (
          <UserLayout><CommunityDashboardPage /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/community/analysis/:id">
        {!isLoading && isAuthenticated ? (
          <UserLayout><AnalysisDetailPage /></UserLayout>
        ) : (
          <Login />
        )}
      </Route>
      <Route path="/community/portal" component={PublicCommunityPortal} />
      <Route path="/user/investigations">
        <UserLayout><InvestigationsPage /></UserLayout>
      </Route>
      <Route path="/user/investigations/:id/share">
        <UserLayout><InvestigationSharePage /></UserLayout>
      </Route>
      <Route path="/user/investigations/:id">
        <UserLayout><InvestigationDetailPage /></UserLayout>
      </Route>
      <Route path="/shares">
        <UserLayout><SecureSharesPage /></UserLayout>
      </Route>
      <Route path="/subscription">
        <UserLayout><SubscriptionPage /></UserLayout>
      </Route>
      <Route path="/settings">
        <UserLayout><SettingsPage /></UserLayout>
      </Route>
      
      {/* Home route - shows Landing if not authenticated, Dashboard if authenticated */}
      <Route path="/">
        {!isLoading && isAuthenticated ? (
          <UserLayout><Dashboard /></UserLayout>
        ) : (
          <Landing />
        )}
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
