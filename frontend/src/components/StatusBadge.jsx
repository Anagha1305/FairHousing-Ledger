import React from 'react';

export const StatusBadge = ({ status }) => {
  if (!status) return null;

  const s = status.toUpperCase();

  // GREEN: Compliant / Approved / Active / Verified / Rented
  if (['COMPLIANT', 'APPROVED', 'ACTIVE', 'VERIFIED', 'RENTED', 'RESOLVED'].includes(s)) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
        <span className="w-1.5 h-1.5 mr-1.5 bg-emerald-500 rounded-full"></span>
        {status}
      </span>
    );
  }

  // YELLOW: Under Review / Medium Risk / Pending / Submitted / Renewed / Investigating
  if (['UNDER REVIEW', 'UNDER_REVIEW', 'MEDIUM RISK', 'MEDIUM', 'PENDING', 'SUBMITTED', 'RENEWED', 'INVESTIGATING', 'FLAGGED - NEEDS REVIEW', 'UNDER_INVESTIGATION'].includes(s)) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
        <span className="w-1.5 h-1.5 mr-1.5 bg-amber-500 rounded-full"></span>
        {status}
      </span>
    );
  }

  // RED: Violation / High Risk / Critical / Rejected / Tampered / Inactive / Deactivated / Terminated / Withdrawn / Tamper Detected
  if (['VIOLATION', 'HIGH RISK', 'HIGH', 'CRITICAL', 'REJECTED', 'TAMPERED', 'TAMPER_DETECTED', 'TAMPER DETECTED', 'INACTIVE', 'DEACTIVATED', 'TERMINATED', 'WITHDRAWN', 'OPEN'].includes(s)) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 border border-rose-200">
        <span className="w-1.5 h-1.5 mr-1.5 bg-rose-500 rounded-full"></span>
        {status}
      </span>
    );
  }

  // Default neutral
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
      {status}
    </span>
  );
};

export default StatusBadge;

