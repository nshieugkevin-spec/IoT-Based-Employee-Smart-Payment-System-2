import { useState } from "react";
import type { UserRole } from "../types/auth";
import { LogIn, Mail, Lock, Shield } from "lucide-react";
import axios from "axios";

interface LogInProps {
  onLoginSuccess: (role: UserRole) => void;
  onSwitchToSignUp: () => void;
}

export default function LogInComponent({
  onLoginSuccess,
  onSwitchToSignUp,
}: LogInProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("ADMIN");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // API call matching your Spring Boot UserController mapping exactly
      const response = await axios.post(
        "http://localhost:8080/api/users/login",
        {
          companyEmail: email,
          password: password,
          userRole: selectedRole,
        },
      );

      if (response.status === 200) {
        // Save full employee/user profile data array locally for context session use
        localStorage.setItem("userSession", JSON.stringify(response.data));

        // Advance parent layout dashboard routing
        onLoginSuccess(selectedRole);
      }
    } catch (err: any) {
      if (err.response && err.response.status === 401) {
        setError("Invalid credentials or user role mismatch.");
      } else {
        setError(
          "Network connection failure. Verify your Spring Boot backend is active.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xl w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="bg-blue-50 text-blue-600 p-3 rounded-full inline-flex items-center justify-center mb-2">
            <LogIn size={28} />
          </div>
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Welcome To Employee Smart Payment System Log In Page
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Provide your credentials to access your dashboard
          </p>
        </div>

        {/* Dynamic Warning Indicator block */}
        {error && (
          <div className="mb-4 p-2.5 text-xs text-center font-bold text-red-600 bg-red-50 border border-red-100 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <Mail size={12} /> Company Email
            </label>
            <input
              type="email"
              required
              disabled={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50"
              placeholder="eugene@abccompany.rw"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <Lock size={12} /> Password
            </label>
            <input
              type="password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <Shield size={12} /> System User Role
            </label>
            <select
              value={selectedRole}
              disabled={loading}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-blue-500 font-bold text-slate-700 disabled:opacity-50"
            >
              <option value="EMPLOYEE">Employee </option>
              <option value="LINE_MANAGER">Line Manager </option>
              <option value="HR">Human Resources (HR Accountant)</option>
              <option value="FINANCE">Finance Manager</option>
              <option value="ADMIN"> System Admin</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-bold shadow-md transition-colors mt-2 cursor-pointer flex justify-center items-center"
          >
            {loading ? "Authenticating..." : "Log In"}
          </button>

          <p className="text-xs text-slate-400 text-center mt-4">
            New employee node?{" "}
            <button
              type="button"
              disabled={loading}
              onClick={onSwitchToSignUp}
              className="text-emerald-950 hover:underline font-bold disabled:opacity-50"
            >
              Sign Up Instead
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
