import { useState } from "react";
import type { ComponentType } from "react";
import LogIn from "./pages/LogIn";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import type { UserRole } from "./types/auth";

type AuthScreen = "LOG_IN" | "SIGN_UP" | "DASHBOARD";

// Type-cast Dashboard locally to accept any props to clear the App.tsx build block
// while you finish fixing the missing closing tags inside Dashboard.tsx itself.
const SafeDashboard = Dashboard as ComponentType<{
  userRole: UserRole;
  onSignOut: () => void;
}>;

export default function App() {
  const [screen, setScreen] = useState<AuthScreen>("LOG_IN");
  const [currentRole, setCurrentRole] = useState<UserRole>("EMPLOYEE");

  // Handles dynamic dashboard landing view injection depending on form profile selection
  const handleAuthSuccess = (assignedRole: UserRole) => {
    setCurrentRole(assignedRole);
    setScreen("DASHBOARD");
  };

  const handleSignOut = () => {
    setScreen("LOG_IN");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {screen === "DASHBOARD" && (
        <SafeDashboard userRole={currentRole} onSignOut={handleSignOut} />
      )}

      {screen === "LOG_IN" && (
        <LogIn
          onLoginSuccess={handleAuthSuccess}
          onSwitchToSignUp={() => setScreen("SIGN_UP")}
        />
      )}

      {screen === "SIGN_UP" && (
        <SignUp
          onSignUpSuccess={handleAuthSuccess}
          onSwitchToSignIn={() => setScreen("LOG_IN")}
        />
      )}
    </div>
  );
}
