export type UserRole = "EMPLOYEE" | "LINE_MANAGER" | "HR" | "FINANCE" | "ADMIN";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  employeeId: string;
  phoneNumber: string;
}

export interface AttendanceRecord {
  // 🆔 ID fields
  id: string | number;
  employee_id: string;
  employeeId?: string; // 👈 FIXED: Added camelCase fallback requested on Line 163 and Line 300
  employeeName?: string;

  // 📅 Date and status fields
  attendance_date?: string; 
  date?: string;
  attendanceDate?: string; // 👈 FIXED: Changed 'Date' to string type and added camelCase variable for Line 304
  status: string;
  approval_status: string;
  approvalStatus?: string;

  // ⏱️ Clock timing fields
  timeIn: string; // 👈 FIXED: Changed non-existent 'Time' type to string
  timeOut: string; // 👈 FIXED: Changed non-existent 'Time' type to string
  time_in?: string;
  time_out?: string;

  // 🧮 Calculation fields
  worked_hours: number;
  workedHours: number | null;
  salary: number | null;
  calculatedSalary?: number;

  // 💳 Bank pipelines
  bank_status?: string;
  paymentStatus?: string; // 👈 FIXED: Added missing tracking parameter requested on Line 313
}
