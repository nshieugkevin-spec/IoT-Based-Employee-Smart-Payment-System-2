import { useState, useEffect } from "react";
import type { AttendanceRecord, UserRole } from "../types/auth";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import {
  CheckCircle,
  Calculator,
  Wallet,
  Cpu,
  Clock,
  LogOut,
  //Users,
} from "lucide-react";

interface DashboardProps {
  userRole: UserRole; // "EMPLOYEE" | "LINE_MANAGER" | "HR" | "FINANCE" | "ADMIN"
  onSignOut: () => void;
}

export default function Dashboard({ userRole, onSignOut }: DashboardProps) {
  const [sessionUser, setSessionUser] = useState({
    id: 0,
    employeeId: "",
    fullName: "",
    companyEmail: "",
  });

  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  // Dynamic Live Financial Balances from Endpoints
  const [employeeAccountBalance, setEmployeeAccountBalance] =
    useState<number>(0);
  const [companyAccountBalance, setCompanyAccountBalance] = useState<number>(0);

  const role = userRole;

  // --- 1. INITIALIZE SESSION FROM LOCAL STORAGE ---
  useEffect(() => {
    const rawSession = localStorage.getItem("userSession");
    if (rawSession) {
      try {
        const parsedUser = JSON.parse(rawSession);
        setSessionUser({
          id: parsedUser.id || 0,
          employeeId: parsedUser.employeeId || "",
          fullName: parsedUser.fullName || "System Employee",
          companyEmail: parsedUser.companyEmail || "",
        });
      } catch (error) {
        console.error("Failed to parse user session:", error);
      }
    }
  }, []);

  // --- 2. MULTI-API DATA INTEGRATION PIPELINE ---
  const fetchRecords = async (currentEmployeeId?: string) => {
    // Determine the active tracking ID from runtime arguments or state fallback
    const targetEmpId = currentEmployeeId || sessionUser.employeeId;

    try {
      // API PIPELINE A: Fetch Core Shift Logs (AttendanceController)
      const attendanceUrl =
        role === "ADMIN" ||
        role === "FINANCE" ||
        role === "HR" ||
        role === "LINE_MANAGER"
          ? `http://localhost:8080/api/attendance`
          : `http://localhost:8080/api/attendance?role=${role}&employeeId=${targetEmpId || ""}`;

      const attendanceResponse = await fetch(attendanceUrl);
      if (attendanceResponse.ok) {
        const data = await attendanceResponse.json();
        setRecords(Array.isArray(data) ? data : []);
      }

      // API PIPELINE B: Fetch Individual Earnings (EmployeeBankAccountController)
      if (role === "EMPLOYEE" && targetEmpId) {
        const cleanEmpId = String(targetEmpId).trim();
        const targetUrl = `http://localhost:8080/api/employee_bank_account/${cleanEmpId}`;

        console.log(
          `[DIAGNOSTIC] Dispatching wire request to endpoint: ${targetUrl}`,
        );

        try {
          const employeeBankAccountResponse = await fetch(targetUrl);

          // Catch and trace server status code errors (e.g., 404 Not Found, 500 Server Error)
          if (!employeeBankAccountResponse.ok) {
            console.error(
              `[DIAGNOSTIC ERROR] Spring Boot rejected request with Status Code: ${employeeBankAccountResponse.status} (${employeeBankAccountResponse.statusText})`,
            );
            setEmployeeAccountBalance(0);
            return;
          }

          const empBankData = await employeeBankAccountResponse.json();

          // Force print using console.info to highlight it distinctively in your console log feed
          console.info(
            "============== SUCCESS: RECOVERY DATA PAYLOAD ==============",
          );
          console.info(empBankData);
          console.info(
            "============================================================",
          );

          if (Array.isArray(empBankData)) {
            if (empBankData.length > 0) {
              const firstRecord = empBankData[0];
              // Universal fallback matching across every likely Spring Boot entity column naming convention
              const dynamicBalance =
                firstRecord?.currentBbalance ??
                firstRecord?.currentBalance ??
                firstRecord?.balance ??
                firstRecord?.amount ??
                0;
              setEmployeeAccountBalance(Number(dynamicBalance));
            } else {
              console.warn(
                "[DIAGNOSTIC WARNING] Array received from database, but it contains zero records.",
              );
              setEmployeeAccountBalance(0);
            }
          } else if (empBankData && typeof empBankData === "object") {
            const dynamicBalance =
              empBankData.currentBbalance ??
              empBankData.currentBalance ??
              empBankData.balance ??
              empBankData.amount ??
              0;
            setEmployeeAccountBalance(Number(dynamicBalance));
          }
        } catch (innerFetchError) {
          console.error(
            "[DIAGNOSTIC CRITICAL] Network communication drop or parsing crash:",
            innerFetchError,
          );
          setEmployeeAccountBalance(0);
        }
      }

      // API PIPELINE C: Fetch Global Corporate Vault Balance (CompanyBankAccountController)
      if (role === "ADMIN" || role === "FINANCE") {
        const companyBankAccountResponse = await fetch(
          `http://localhost:8080/api/company_bank_account`,
        );
        if (companyBankAccountResponse.ok) {
          const compBankData = await companyBankAccountResponse.json();
          const targetRecord = Array.isArray(compBankData)
            ? compBankData[0]
            : compBankData;

          if (targetRecord) {
            const dynamicValue =
              targetRecord.currentBbalance ?? targetRecord.currentBalance ?? 0;
            setCompanyAccountBalance(Number(dynamicValue));
          }
        }
      }
    } catch (error) {
      console.error(
        "Failed to sync architectural ledger data from Spring Boot:",
        error,
      );
    }
  };

  // --- 1. INITIALIZE SESSION FROM LOCAL STORAGE ---
  useEffect(() => {
    const rawSession = localStorage.getItem("userSession");
    if (rawSession) {
      try {
        const parsedUser = JSON.parse(rawSession);

        // 1. Map properties safely ensuring exact casing matches your Login payload keys
        const updatedSession = {
          id: parsedUser.id || 0,
          employeeId: parsedUser.employeeId || parsedUser.employee_id || "",
          fullName: parsedUser.fullName || parsedUser.name || "System Employee",
          companyEmail: parsedUser.companyEmail || parsedUser.email || "",
        };

        setSessionUser(updatedSession);

        // 2. Immediate Execution Trigger bypasses state lag delays completely
        if (role) {
          fetchRecords(updatedSession.employeeId);
        }
      } catch (error) {
        console.error("Failed to parse user session:", error);
      }
    }
  }, [role]);

  // Re-fetch only when user configuration attributes shift contexts
  useEffect(() => {
    if (role && sessionUser.employeeId) {
      fetchRecords();
    }
  }, [role, sessionUser.employeeId]);

  // --- 3. BUSINESS LOGIC ENGINE (TRUSTING SPRING BOOT DB COMPUTATIONS) ---
  const handleApproveAttendance = async (employee_id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/attendance/${employee_id}/approve`,
        { method: "PUT" },
      );
      if (response.ok) fetchRecords();
    } catch (error) {
      console.error("Approval transmission failed:", error);
    }
  };

  const handleRejectAttendance = async (employee_id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/attendance/${employee_id}/reject`,
        { method: "PUT" },
      );
      if (response.ok) fetchRecords();
    } catch (error) {
      console.error("Rejection transmission failed:", error);
    }
  };

  const handleCalculateSalary = async (employee_id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/attendance/${employee_id}/calculate-salary`,
        { method: "PUT" },
      );
      if (response.ok) fetchRecords();
    } catch (error) {
      console.error("Salary calculation operation failed:", error);
    }
  };

  const handlePaySalary = async (employee_id: string) => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/attendance/${employee_id}/pay`,
        { method: "PUT" },
      );
      if (response.ok) {
        fetchRecords();
        alert(
          `[BANK SIMULATOR]: Transferring funds directly via EmployeeBankAccount Controller.\n` +
            `[SMS GATEWAY ALERT]: Dispatched SMS payment alert node to client.`,
        );
      }
    } catch (error) {
      console.error("Payment release wire failed:", error);
    }
  };

  const handleLogoutAction = () => {
    localStorage.removeItem("userSession");
    onSignOut();
  };

  // --- 4. RECORD DOM FILTERS ---
  const safeRecords = Array.isArray(records) ? records : [];
  const displayedRecords = safeRecords.filter((rec) => {
    if (!rec) return false;
    const empId = rec.employeeId || (rec as any).employee_id;

    if (role === "EMPLOYEE") {
      return (
        String(empId || "").trim() ===
        String(sessionUser.employeeId || "").trim()
      );
    }
    if (role === "FINANCE") {
      const salaryVal = (rec as any).calculatedSalary ?? (rec as any).salary;
      return salaryVal !== null && salaryVal !== undefined;
    }
    return true;
  });

  // --- 5. ENTERPRISE PDF REPORT GENERATION ENGINE (DIRECT DB FETCH) ---
  const handleGenerateTargetedReport = async (
    reportType: "LINE_MANAGER" | "HR" | "FINANCE",
  ) => {
    let titleStr = "";
    let filenameStr = "";
    let tableHeaders: string[][] = [];
    let tableRows: (string | number)[][] = [];

    try {
      // 1. DYNAMIC ASYNC BACKEND RECOVERY LAYER
      // Append the critical query parameter string so the backend intercepts payroll log table values
      const targetUrl =
        reportType === "FINANCE"
          ? "http://localhost:8080/api/payroll_log"
          : "http://localhost:8080/api/attendance";

      const response = await fetch(targetUrl);
      if (!response.ok) {
        alert(
          `Failed to retrieve data from the ${reportType === "FINANCE" ? "Payroll Log" : "Attendance"} table.`,
        );
        return;
      }

      const dbRecords = await response.json();
      const safeDbRecords = Array.isArray(dbRecords) ? dbRecords : [];

      if (safeDbRecords.length === 0) {
        alert("The table database is currently empty. No logs to export.");
        return;
      }

      // 2. REPORT METRIC DISTRIBUTION AND FORMATTING PIPELINE
      if (reportType === "LINE_MANAGER") {
        ((titleStr = ` Generated by: ${sessionUser.fullName} (${role}) | LM Attendance Report`),
          14,
          30);
        filenameStr = `Line-Manager-Report-${new Date().toISOString().split("T")[0]}.pdf`;

        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });

        // Draw Dark Corporate Banner
        doc.setFillColor(16, 75, 43);
        doc.rect(0, 0, 210, 40, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("IoT-Based Employee Smart Payment System", 14, 16);
        doc.setFontSize(13);
        doc.text(titleStr, 14, 25);
        doc.setFontSize(10);
        doc.text(`System Time: ${new Date().toLocaleString()}`, 14, 34);

        tableHeaders = [
          ["Employee ID", "Attendance Date", "Check In", "Check Out", "Status"],
        ];

        tableRows = safeDbRecords.map((rec: any) => {
          if (!rec) return ["N/A", "N/A", "N/A", "N/A", "PENDING"];
          const id = rec.employeeId || rec.employee_id || "N/A";
          // const name = rec.employeeName || rec.employee_name || "N/A";
          const date = rec.attendanceDate || rec.date || "N/A";
          const checkIn = rec.timeIn || rec.checkIn || rec.check_in || "N/A";
          const checkOut =
            rec.timeOut || rec.checkOut || rec.check_out || "N/A";
          const status = rec.approvalStatus || rec.status || "PENDING";

          return [
            String(id).trim(),
            //String(name).trim(),
            String(date).trim(),
            String(checkIn).trim(),
            String(checkOut).trim(),
            String(status).trim().toUpperCase(),
          ];
        });

        autoTable(doc, {
          startY: 50,
          head: tableHeaders,
          body: tableRows,
          theme: "striped",
          headStyles: { fillColor: [16, 75, 43] },
          styles: { fontSize: 10, cellPadding: 4 },
        });

        doc.save(filenameStr);
      } else if (reportType === "HR") {
        ((titleStr = ` Generated by: ${sessionUser.fullName} (${role}) | HR Salary Report`),
          14,
          30);
        filenameStr = `HR_Calculated_Salary_Report-${new Date().toISOString().split("T")[0]}.pdf`;

        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });

        doc.setFillColor(16, 75, 43);
        doc.rect(0, 0, 210, 40, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("IoT-Based Employee Smart Payment System", 14, 16);
        doc.setFontSize(13);
        doc.text(titleStr, 14, 25);
        doc.setFontSize(10);
        doc.text(`System Time: ${new Date().toLocaleString()}`, 14, 32);

        tableHeaders = [
          ["Employee ID", "Payroll Period", "Calculated Salary", "State"],
        ];

        tableRows = safeDbRecords.map((rec: any) => {
          const salaryVal =
            rec.calculatedSalary ?? rec.salary ?? rec.amount ?? 0;
          return [
            rec.employeeId || rec.employee_id || "N/A",
            rec.date || rec.attendanceDate || "Current Period",
            `${Number(salaryVal).toLocaleString()} RWF`,
            String(rec.status || "CALCULATED").toUpperCase(),
          ];
        });

        autoTable(doc, {
          startY: 50,
          head: tableHeaders,
          body: tableRows,
          theme: "striped",
          headStyles: { fillColor: [16, 75, 43] },
          styles: { fontSize: 10, cellPadding: 4 },
        });

        doc.save(filenameStr);
      } else if (reportType === "FINANCE") {
        ((titleStr = ` Generated by: ${sessionUser.fullName} (${role}) | Finance Payroll Report`),
          14,
          30);

        filenameStr = `Finance_Finalized_Payroll_Report-${new Date().toISOString().split("T")[0]}.pdf`;

        // Landscape layout provides ample breathing room for 7 columns
        const doc = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4",
        });

        // Draw Dark Corporate Banner (Width adjusted to 297mm for Landscape orientation)
        doc.setFillColor(16, 75, 43);
        doc.rect(0, 0, 297, 40, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("IoT-Based Employee Smart Payment System", 14, 16);
        doc.setFontSize(13);
        doc.text(titleStr, 14, 25);
        doc.setFontSize(10);
        doc.text(`System Time: ${new Date().toLocaleString()}`, 14, 34);

        tableHeaders = [
          [
            "Transaction Ref",
            "Employee ID",
            "Employee Name",
            "Worked Hours",
            "Gross Paid Salary",
            "Payment Timeline", // Displays Date over Time text beautifully using your \n logic
          ],
        ];

        // Process arrays matching the native SQL SELECT ordering indexes
        tableRows = safeDbRecords.map((rec: any) => {
          let txRef = "N/A";
          let empId = "N/A";
          let empName = "N/A";
          let hoursVal = "0.00";
          let salaryVal = 0;
          let rawDateTime = "";

          // Mapping sequential index variables matching your Java Object[] array list payload
          if (Array.isArray(rec)) {
            txRef = rec[0] || "N/A";
            empId = rec[1] || "N/A";
            empName = rec[2] || "N/A";
            rawDateTime = rec[3] || ""; // Base timestamp text pattern: 'YYYY-MM-DD HH:mm:ss'
            salaryVal = rec[4] ?? 0;
            hoursVal = rec[5] ? `${rec[5]} hrs` : "0.00 hrs"; // Appends structural suffix
          }

          // --- THE TIME RECOVERY AND SPLITTING LOGIC BLOCK ---
          let paymentCellString = "N/A";

          if (rawDateTime && rawDateTime.includes(" ")) {
            const parts = rawDateTime.split(" ");
            const datePart = parts[0]; // Isolates: '2026-06-25'
            const timePart = parts[1]; // Isolates: '15:57:03'

            // Extracts hours and minutes while dropping trailing seconds to match image
            const cleanTime = timePart.substring(0, 5);

            // Combines elements with a clean line break for the autotable cell layout
            paymentCellString = `${datePart}\n${cleanTime}`;
          } else if (rawDateTime) {
            paymentCellString = rawDateTime; // Fallback configuration assignment
          }

          return [
            txRef,
            empId,
            empName,
            hoursVal,
            `RWF ${Number(salaryVal).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
            paymentCellString, // Binds multi-line formatted string to column data slot
          ];
        });

        autoTable(doc, {
          startY: 50,
          head: tableHeaders,
          body: tableRows,
          theme: "striped",
          headStyles: { fillColor: [16, 75, 43] },
          styles: { fontSize: 9, cellPadding: 4, overflow: "linebreak" },
          columnStyles: {
            0: { cellWidth: 55 }, // Transaction Ref
            1: { cellWidth: 25 }, // Employee ID
            2: { cellWidth: 50 }, // Employee Name
            3: { cellWidth: 30 }, // Worked Hours
            4: { cellWidth: 45 }, // Gross Paid Salary
            5: { cellWidth: 40 }, // Payment Timeline (Wrapped Date\nTime)
          },
        });

        doc.save(filenameStr);
      }
    } catch (error) {
      console.error("Critical failure during PDF generation:", error);
      alert(
        "An unexpected error occurred while generating the report document.",
      );
    }
  };

  return (
    // 1. Ensure the parent container has a relative positioning layer
    <div className="relative space-y-6 p-6 max-w-7xl mx-auto min-h-screen">
      {/* 2. UPDATE YOUR BANNER WORKSPACE TO BE STICKY */}
      <div className="sticky top-0 z-50 bg-green-900/95 backdrop-blur-md text-white p-6 rounded-2xl shadow-lg flex items-center justify-between border border-green-800/50 transition-all">
        <div>
          <h1 className="text-2xl font-black tracking-tight font-sans whitespace-nowrap">
            IoT-Based Employee Smart Payment Monitoring Dashboard
          </h1>
          <p className="text-white-400 font-bold text-sm mt-5">
            Active User:{" "}
            <span className="bg-blue-600 text-white font-bold text-xs px-2.5 py-1 rounded-md ml-1.5">
              {sessionUser.fullName}
            </span>{" "}
            | System User Role:
            <span className="bg-blue-600 text-white font-bold text-xs px-2.5 py-1 rounded-md ml-1.5">
              {role}
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <button
            onClick={handleLogoutAction}
            className="flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 px-3 py-2 rounded-xl text-xs font-bold border border-blue-500/20 transition-all cursor-pointer"
          >
            <LogOut size={14} />
            Sign Out
          </button>
          <div className="flex flex-row flex-nowrap items-center justify-end gap-2">
            {/* 1. LINE MANAGER REPORT ACTION BUTTON */}
            {(role === "ADMIN" || role === "LINE_MANAGER") && (
              <button
                onClick={() => handleGenerateTargetedReport("LINE_MANAGER")}
                className="flex items-center gap-2 bg-gray-800 hover:bg-amber-600 text-white px-3 py-2 rounded-xl text-xs font-bold border border-amber-600/30 transition-all cursor-pointer shadow-xs"
              >
                <CheckCircle size={14} />
                Export Approved Attendance
              </button>
            )}

            {/* 2. HR REPORT ACTION BUTTON */}
            {(role === "ADMIN" || role === "HR") && (
              <button
                onClick={() => handleGenerateTargetedReport("HR")}
                className="flex items-center gap-2 bg-gray-800 hover:bg-indigo-600 text-white px-3 py-2 rounded-xl text-xs font-bold border border-indigo-600/30 transition-all cursor-pointer shadow-xs"
              >
                <Calculator size={14} />
                Export Calculated Salary
              </button>
            )}

            {/* 3. FINANCE REPORT ACTION BUTTON */}
            {(role === "ADMIN" || role === "FINANCE") && (
              <button
                onClick={() => handleGenerateTargetedReport("FINANCE")}
                className="flex items-center gap-2 bg-gray-800 hover:bg-green-600 text-white px-3 py-2 rounded-xl text-xs font-bold border border-green-600/30 transition-all cursor-pointer shadow-xs"
              >
                <Wallet size={14} />
                Export Paid Payroll
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            IoT Telemetry Node
          </p>
          <h3 className="text-md font-black text-green-900 mt-1 flex items-center gap-1.5">
            <Cpu size={16} className="animate-pulse" /> ESP32 Live Online
          </h3>
        </div>

        {/* Live Dynamic Bank Balance Node */}
        {(role === "ADMIN" || role === "FINANCE" || role === "EMPLOYEE") && (
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {role === "EMPLOYEE"
                  ? "Total Earnings Paid"
                  : "Company Account Balance"}
              </p>
              <Wallet size={16} className="text-blue-500" />
            </div>
            <h3 className="text-xl font-black text-blue-600 mt-1">
              RWF{" "}
              {role === "EMPLOYEE"
                ? (employeeAccountBalance || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })
                : (companyAccountBalance || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
            </h3>
          </div>
        )}

        {(String(role).toUpperCase() === "ADMIN" ||
          String(role).toUpperCase() === "LINE_MANAGER") && (
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Awaiting Line Manager Approval
            </p>
            <h3 className="text-xl font-black text-slate-800 mt-1">
              {
                safeRecords.filter((r) => {
                  // Access your exact backend field name
                  const status = r?.approvalStatus || "";

                  // Return true only if it is pending
                  return String(status).trim().toUpperCase() === "PENDING";
                }).length
              }
            </h3>
          </div>
        )}
      </div>

      {/* Main Table Layout */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-sm font-bold text-slate-800">
            Biometric Shift & Payment Log Pipeline ({displayedRecords.length}{" "}
            visible records)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-4 px-6">Employee Profile</th>
                <th className="py-4 px-6">Biometric Logs</th>
                <th className="py-4 px-6 text-center">Total Shift Hours</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-center">Approval Status</th>
                <th className="py-4 px-6">Gross Salary</th>
                <th className="py-4 px-6 text-right">Contextual Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {displayedRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="p-8 text-center text-slate-400 font-medium"
                  >
                    No active attendance log rows found for this identity
                    profile.
                  </td>
                </tr>
              ) : (
                displayedRecords.map((rec) => {
                  const dbRow = rec as any;
                  const id = rec.id || dbRow.id;
                  const employeeId = dbRow.employee_id || rec.employeeId || "";
                  const employeeName =
                    dbRow.employee_name ||
                    rec.employeeName ||
                    (employeeId === sessionUser.employeeId
                      ? sessionUser.fullName
                      : `Employee (${employeeId})`);

                  const rawDate =
                    dbRow.attendance_date ||
                    dbRow.date ||
                    rec.date ||
                    rec.attendanceDate;
                  const date = rawDate
                    ? new Date(rawDate).toLocaleDateString("en-CA")
                    : "No Date Found";

                  const timeIn = dbRow.time_in || rec.timeIn || "--:--";
                  const timeOut = dbRow.time_out || rec.timeOut || "--:--";

                  // Direct backend column mapping parameters
                  const hours = Number(
                    dbRow.worked_hours ?? rec.workedHours ?? 0,
                  );
                  const calculatedSalary = Number(
                    dbRow.salary ?? rec.salary ?? 0,
                  );

                  const status = String(
                    dbRow.status || rec.status || "PRESENT",
                  ).toUpperCase();
                  const approvalStatus = String(
                    dbRow.approval_status || rec.approvalStatus || "PENDING",
                  ).toUpperCase();

                  return (
                    <tr
                      key={id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-900">
                          {employeeName}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {employeeId}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-mono font-semibold text-slate-800">
                          <span>{date}</span>
                          <span className="text-slate-300">|</span>
                          <Clock size={12} className="text-slate-400" />
                          <span>
                            {timeIn} - {timeOut}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Cpu size={14} className="text-indigo-500" />
                          {hours.toFixed(2)} hrs
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            status === "PAID"
                              ? "bg-blue-50 text-blue-700"
                              : status === "SALARY_CALCULATED"
                                ? "bg-purple-50 text-purple-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            approvalStatus === "APPROVED"
                              ? "bg-emerald-50 text-emerald-700"
                              : approvalStatus === "REJECTED"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <CheckCircle size={12} />
                          {approvalStatus}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        RWF{" "}
                        {calculatedSalary.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end gap-2">
                          {/* 1. LINE MANAGER CONTROLS */}
                          {approvalStatus === "PENDING" &&
                            (role === "LINE_MANAGER" || role === "ADMIN") && (
                              <>
                                <button
                                  onClick={() => handleApproveAttendance(id)}
                                  className="bg-blue-600 hover:bg-green-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleRejectAttendance(id)}
                                  className="bg-black hover:bg-red-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                          {/* 2. HR MANAGER ACTIONS - ALIGNED CONDITIONAL RULES */}
                          {approvalStatus === "APPROVED" &&
                            status !== "SALARY_CALCULATED" &&
                            status !== "PAID" &&
                            (role === "HR" || role === "ADMIN") && (
                              <button
                                onClick={() => handleCalculateSalary(id)}
                                className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-xs transform active:scale-95 duration-100"
                              >
                                <Calculator size={12} />
                                Calculate Salary
                              </button>
                            )}

                          {/* 3. FINANCE CONTROLS */}

                          {status === "SALARY_CALCULATED" &&
                            (role === "FINANCE" || role === "ADMIN") && (
                              <button
                                onClick={() => handlePaySalary(id)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-xs transform active:scale-95 duration-100"
                              >
                                <Wallet size={12} />
                                Pay Salary
                              </button>
                            )}

                          {/* Fallback Display State */}
                          {status === "PAID" && (
                            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 border border-emerald-200/50 px-2.5 py-1 rounded-md">
                              Paid ✓
                            </span>
                          )}

                          {status != "PAID" && role === "EMPLOYEE" && (
                            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 border border-emerald-200/50 px-2.5 py-1 rounded-md">
                              No Actions Available
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
