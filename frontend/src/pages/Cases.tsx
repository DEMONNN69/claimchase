import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plus, Search, FileEdit, Eye, ChevronRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useCases } from "@/hooks/useApi";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "@/components/NotificationBell";
import { CasesListSkeleton } from "@/components/LoadingSkeletons";
import { cn } from "@/lib/utils";

const statusColor: Record<string, string> = {
  draft: '#F59E0B',
  submitted: '#3B82F6',
  in_review: '#F59E0B',
  resolved: '#3BAA73',
  rejected: '#EF4444',
};

const StatusTag = ({ status }: { status: string }) => {
  const map: Record<string, { label: string; bg: string; text: string; border: string }> = {
    draft:     { label: 'Draft',     bg: '#FFFBEB', text: '#D97706', border: '#FDE68A' },
    submitted: { label: 'Submitted', bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
    in_review: { label: 'In Review', bg: '#FFFBEB', text: '#D97706', border: '#FDE68A' },
    resolved:  { label: 'Resolved',  bg: '#E8F1EB', text: '#1B6B47', border: '#C8DDD0' },
    rejected:  { label: 'Rejected',  bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  };
  const s = map[status] ?? { label: status, bg: '#F4F4F5', text: '#71717A', border: '#E4E4E7' };
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border flex-shrink-0"
      style={{ background: s.bg, color: s.text, borderColor: s.border }}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: s.text }} />
      {s.label}
    </span>
  );
};

const getProgress = (status: string) => {
  const map: Record<string, number> = { draft: 10, submitted: 40, in_review: 65, resolved: 100, rejected: 0 };
  return map[status] ?? 0;
};

export default function Cases() {
  const navigate = useNavigate();
  const { t } = useTranslation('cases');
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: cases = [], isLoading } = useCases();

  const filteredCases = cases.filter((c: any) => {
    const ms = c.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.case_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.insurance_company_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const mf = statusFilter === "all" || c.status === statusFilter ||
      (statusFilter === "active" && ["submitted", "in_review"].includes(c.status));
    return ms && mf;
  });

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const tabs = [
    { k: 'all', l: 'All', count: cases.length },
    { k: 'draft', l: 'Draft', count: cases.filter((c: any) => c.status === 'draft').length },
    { k: 'active', l: 'Active', count: cases.filter((c: any) => ['submitted', 'in_review'].includes(c.status)).length },
    { k: 'resolved', l: 'Resolved', count: cases.filter((c: any) => c.status === 'resolved').length },
    { k: 'rejected', l: 'Rejected', count: cases.filter((c: any) => c.status === 'rejected').length },
  ];

  if (isLoading) return <CasesListSkeleton />;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* ── Mobile topbar ── */}
      <div className="lg:hidden bg-white border-b border-[#E4E4E7] px-5 py-3 sticky top-0 z-40">
        <div className="flex items-center justify-between">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              onClick={() => navigate("/settings")}
              className="w-8 h-8 rounded-full bg-[#E8F1EB] border border-[#C8DDD0] flex items-center justify-center text-[#1B6B47] text-sm font-bold"
            >
              {user?.first_name?.[0]?.toUpperCase() ?? "?"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Header ── */}
      <div className="bg-white border-b border-[#E4E4E7] sticky top-0 lg:top-0 z-30">
        <div className="max-w-3xl mx-auto px-5 lg:px-8 py-4 lg:py-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-[22px] lg:text-[28px] font-semibold text-[#09090B] tracking-tight">My Cases</h1>
              <p className="text-sm text-[#71717A] mt-0.5">{cases.length} cases</p>
            </div>
            <button
              onClick={() => navigate("/start-grievance")}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-xs font-bold rounded-[10px] tracking-tight transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Grievance</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>

          {/* Summary pills */}
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
            {[
              { v: String(cases.length), l: 'Total' },
              { v: String(cases.filter((c: any) => ['submitted', 'in_review'].includes(c.status)).length), l: 'Active' },
              { v: String(cases.filter((c: any) => c.status === 'resolved').length), l: 'Won' },
              { v: String(cases.filter((c: any) => c.status === 'draft').length), l: 'Draft' },
            ].map(({ v, l }) => (
              <div key={l} className="flex-shrink-0 flex items-center gap-1.5 bg-[#F4F4F5] border border-[#E4E4E7] rounded-full px-3 py-1.5">
                <span className="text-sm font-semibold text-[#09090B]">{v}</span>
                <span className="text-xs text-[#71717A]">{l}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Search + filter tabs */}
        <div className="max-w-3xl mx-auto px-5 lg:px-8 pb-0">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A1A1AA]" />
            <input
              type="text"
              placeholder="Search cases…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 bg-[#FAFAFA] border border-[#E4E4E7] rounded-[10px] outline-none text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#3BAA73] transition-colors"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-3 scrollbar-hide">
            {tabs.map(tab => (
              <button
                key={tab.k}
                onClick={() => setStatusFilter(tab.k)}
                className={cn(
                  "flex-shrink-0 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all",
                  statusFilter === tab.k
                    ? "bg-[#1B6B47] border-[#1B6B47] text-white"
                    : "border-[#E4E4E7] text-[#71717A] hover:border-[#D4D4D8]"
                )}
              >
                {tab.l} {tab.count > 0 && <span className="opacity-70 ml-1">{tab.count}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Cases list ── */}
      <div className="max-w-3xl mx-auto">
        {filteredCases.length === 0 ? (
          <div className="px-5 lg:px-8 py-16 text-center">
            <div className="w-12 h-12 bg-[#F4F4F5] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Search className="h-6 w-6 text-[#A1A1AA]" />
            </div>
            <h3 className="font-semibold text-[#09090B] mb-1">
              {searchQuery || statusFilter !== "all" ? "No cases found" : "No cases yet"}
            </h3>
            <p className="text-sm text-[#71717A] mb-4">
              {searchQuery || statusFilter !== "all" ? "Try a different search or filter" : "File your first grievance to get started."}
            </p>
            {!searchQuery && statusFilter === "all" && (
              <button
                onClick={() => navigate("/start-grievance")}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors"
              >
                <Plus className="h-4 w-4" />
                File first grievance
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white border-b border-[#E4E4E7]">
            {filteredCases.map((c: any, i: number) => {
              const progress = getProgress(c.status);
              return (
                <div
                  key={c.id}
                  className={cn(
                    "px-5 lg:px-8 py-4 cursor-pointer hover:bg-[#FAFAFA] transition-colors",
                    i < filteredCases.length - 1 && "border-b border-[#E4E4E7]"
                  )}
                  onClick={() => navigate(`/cases/${c.id}`)}
                >
                  <div className="flex items-start gap-3">
                    {/* Status dot */}
                    <div className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0" style={{ background: statusColor[c.status] ?? '#71717A' }} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-bold text-[#09090B] truncate">
                          {c.insurance_company_name || c.subject}
                        </span>
                        <StatusTag status={c.status} />
                      </div>
                      <p className="text-xs text-[#71717A] mb-2 truncate">{c.case_number} · {formatDate(c.created_at)}</p>
                      {c.subject && c.insurance_company_name && (
                        <p className="text-xs text-[#71717A] mb-2 line-clamp-1">{c.subject}</p>
                      )}

                      {/* Progress bar */}
                      <div className="h-1 bg-[#F4F4F5] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${progress}%`, background: statusColor[c.status] ?? '#71717A' }}
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5 flex-shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                      {c.status === 'draft' && (
                        <button
                          onClick={() => navigate(`/drafter/${c.id}`)}
                          className="p-2 hover:bg-[#F4F4F5] rounded-lg transition-colors"
                          title="Edit draft"
                        >
                          <FileEdit className="h-3.5 w-3.5 text-[#71717A]" />
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/cases/${c.id}`)}
                        className="p-2 hover:bg-[#F4F4F5] rounded-lg transition-colors"
                      >
                        <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA]" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredCases.length > 0 && (
          <p className="text-center text-xs text-[#A1A1AA] py-5">
            Showing {filteredCases.length} of {cases.length} cases
          </p>
        )}
      </div>
    </div>
  );
}
