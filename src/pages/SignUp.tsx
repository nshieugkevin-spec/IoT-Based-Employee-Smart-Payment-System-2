import { useState } from "react";
import type { UserRole } from "../types/auth";
import { Cpu, User, Mail, Shield, Phone, Lock, Loader2 } from "lucide-react";

interface SignUpProps {
  onSignUpSuccess: (role: UserRole) => void;
  onSwitchToSignIn: () => void;
}

export default function SignUp({
  onSignUpSuccess,
  onSwitchToSignIn,
}: SignUpProps) {
  // State variables synchronized directly with your DB schema fields
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobilePhone, setMobilePhone] = useState("");
  const [fingerprintId, setFingerprintId] = useState("");
  const [userRole, setUserRole] = useState<UserRole>("EMPLOYEE"); // Defaults to working EMPLOYEE role

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    const registrationPayload = {
      employee_id: employeeId,
      full_name: fullName,
      company_email: companyEmail,
      password: password,
      mobile_phone: mobilePhone,
      fingerprint_id: fingerprintId || null, // Sends null if left empty (YES nullability supported)
      user_role: userRole,
    };

    try {
      const response = await fetch("http://localhost:8080/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(registrationPayload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Backend Table Rejection Text:", errorText);
        throw new Error(
          `Server Error (${response.status}): ${errorText || "Check table structure or column constraints."}`,
        );
      }

      const data = await response.json();
      console.log("smart_payment_db user record saved successfully:", data);

      onSignUpSuccess(userRole);
    } catch (err: any) {
      console.error("Network Catch Error Block:", err);
      setErrorMsg(
        err.message ||
          "Failed to establish a network connection to http://localhost:8080",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xl w-full max-w-md">
        {/* Header Section */}
        <div className="text-center mb-6">
          <div className="bg-emerald-50 text-emerald-600 p-3 rounded-full inline-flex items-center justify-center mb-2">
            <Cpu size={28} className="animate-pulse" />
          </div>
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Sign Up
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Register new employee profiles & link biometric sensor
          </p>
        </div>

        {/* Error Notification Alert Banner */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-600 text-xs font-medium whitespace-pre-wrap break-words">
            <strong>Registration Blocked:</strong> {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Employee ID Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Shield size={14} /> Employee ID
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              maxLength={50} // Matches varchar(50) limit
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="EMP-10024"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Full Name Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <User size={14} /> Full Name
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              maxLength={100} // Matches varchar(100) limit
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Company Email Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Mail size={14} /> Company Email
            </label>
            <input
              type="email"
              required
              disabled={isLoading}
              maxLength={100} // Matches varchar(100) limit
              value={companyEmail}
              onChange={(e) => setCompanyEmail(e.target.value)}
              placeholder="john.doe@company.com"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Lock size={14} /> Password
            </label>
            <input
              type="password"
              required
              disabled={isLoading}
              maxLength={255} // Matches varchar(255) limit
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Mobile Phone Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Phone size={14} /> Mobile Phone
            </label>
            <input
              type="tel"
              required
              disabled={isLoading}
              maxLength={20} // Matches varchar(20) limit
              value={mobilePhone}
              onChange={(e) => setMobilePhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Fingerprint ID Input */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Cpu size={14} /> Fingerprint Sensor ID
            </label>
            <input
              type="text"
              disabled={isLoading}
              maxLength={100} // Matches varchar(100) limit
              value={fingerprintId}
              onChange={(e) => setFingerprintId(e.target.value)}
              placeholder="Enrolled Slot Number (Optional)"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50"
            />
          </div>

          {/* User Role Selection Dropdown */}
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Shield size={14} /> User Role
            </label>
            <select
              disabled={isLoading}
              value={userRole}
              onChange={(e) => setUserRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors disabled:opacity-50 text-slate-700 font-medium"
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="LINE_MANAGER">Line Manager</option>
              <option value="HR">Human Resources (HR)</option>
              <option value="FINANCE">Finance Clerk</option>
              <option value="ADMIN">System Administrator</option>
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-2.5 px-4 rounded-lg text-sm tracking-wide shadow-md shadow-emerald-600/10 active:scale-[0.99] transition-all mt-2 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Saving Account...
              </>
            ) : (
              "Register Profile"
            )}
          </button>
        </form>

        {/* Switch to Sign In Footer */}
        <div className="text-center mt-6 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Already have an active registration?{" "}
            <button
              type="button"
              disabled={isLoading}
              onClick={onSwitchToSignIn}
              className="text-emerald-600 font-bold hover:underline bg-transparent border-none p-0 cursor-pointer disabled:opacity-50 disabled:no-underline"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
