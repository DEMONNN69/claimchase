import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Plus, Edit2, FileEdit, ChevronRight, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useInsuranceCompanies, useInsuranceTypes, useCases } from "@/hooks/useApi";
import { useTranslation } from 'react-i18next';
import { NotificationBell } from "@/components/NotificationBell";
import { DashboardSkeleton } from "@/components/LoadingSkeletons";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";

const statusColor: Record<string, string> = {
  draft: '#F59E0B',
  submitted: '#3B82F6',
  in_review: '#F59E0B',
  resolved: '#3BAA73',
  rejected: '#EF4444',
};

const StatusTag = ({ status }: { status: string }) => {
  const map: Record<string, { label: string; bg: string; text: string; border: string; dot: string }> = {
    draft:      { label: 'Draft',     bg: '#FFFBEB', text: '#D97706', border: '#FDE68A', dot: '#D97706' },
    submitted:  { label: 'Submitted', bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE', dot: '#2563EB' },
    in_review:  { label: 'In Review', bg: '#FFFBEB', text: '#D97706', border: '#FDE68A', dot: '#D97706' },
    resolved:   { label: 'Resolved',  bg: '#E8F1EB', text: '#1B6B47', border: '#C8DDD0', dot: '#1B6B47' },
    rejected:   { label: 'Rejected',  bg: '#FEF2F2', text: '#DC2626', border: '#FECACA', dot: '#DC2626' },
  };
  const s = map[status] ?? { label: status, bg: '#F4F4F5', text: '#71717A', border: '#E4E4E7', dot: '#71717A' };
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border"
      style={{ background: s.bg, color: s.text, borderColor: s.border }}>
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: s.dot }} />
      {s.label}
    </span>
  );
};

export default function Dashboard() {
  const { t } = useTranslation(['dashboard', 'common']);
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const { data: allCompanies = [] } = useInsuranceCompanies();
  const { data: insuranceTypes = [] } = useInsuranceTypes();
  const { data: cases = [], isLoading: casesLoading } = useCases();

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editType, setEditType] = useState<"company" | "problem" | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    user?.insurance_company && typeof user.insurance_company === 'object' ? user.insurance_company.id : null
  );
  const [selectedProblem, setSelectedProblem] = useState<string>(user?.problem_type || "");
  const [isSaving, setIsSaving] = useState(false);

  const currentCompany = user?.insurance_company && typeof user.insurance_company === 'object'
    ? user.insurance_company
    : allCompanies.find(c => c.id === selectedCompanyId);
  const popularCompanies = allCompanies.slice(0, 6);
  const otherCompanies = allCompanies.slice(6);

  const activeCase = cases.length > 0 ? cases[0] : null;
  const caseStats = {
    total: cases.length,
    draft: cases.filter((c: any) => c.status === 'draft').length,
    active: cases.filter((c: any) => ['submitted', 'in_review'].includes(c.status)).length,
    resolved: cases.filter((c: any) => c.status === 'resolved').length,
  };

  const handleEditClick = (type: "company" | "problem") => {
    setEditType(type);
    if (type === "company") {
      setSelectedCompanyId(user?.insurance_company && typeof user.insurance_company === 'object' ? user.insurance_company.id : null);
    } else {
      setSelectedProblem(user?.problem_type || "");
    }
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    try {
      setIsSaving(true);
      const updateData: any = {};
      if (editType === "company") updateData.insurance_company_id = selectedCompanyId;
      else if (editType === "problem") updateData.problem_type = selectedProblem;
      await updateProfile(updateData);
      toast.success("Profile updated successfully!");
      setEditDialogOpen(false);
      setEditType(null);
    } catch {
      toast.error("Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (casesLoading) return <DashboardSkeleton />;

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

      <div className="max-w-3xl mx-auto px-5 py-6 lg:px-8 lg:py-8 space-y-6 animate-fade-in">

        {/* ── Greeting ── */}
        <div>
          <p className="text-xs font-semibold text-[#71717A] uppercase tracking-widest mb-1">Good morning</p>
          <h1 className="text-[28px] lg:text-[32px] font-semibold text-[#09090B] tracking-tight leading-none mb-1">
            {user?.first_name} {user?.last_name}
          </h1>
          <p className="text-sm text-[#71717A]">
            {caseStats.total} cases · manage your insurance grievances
          </p>
        </div>

        {/* ── Stat chips ── */}
        <div className="flex gap-3 flex-wrap">
          {[
            { v: String(caseStats.total), l: 'Total' },
            { v: String(caseStats.active), l: 'Active' },
            { v: String(caseStats.resolved), l: 'Resolved' },
            { v: String(caseStats.draft), l: 'Draft' },
          ].map(({ v, l }) => (
            <div key={l} className="bg-white border border-[#E4E4E7] rounded-xl px-4 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="text-lg font-semibold text-[#09090B] tracking-tight">{v}</div>
              <div className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mt-0.5">{l}</div>
            </div>
          ))}
        </div>

        {/* ── Active case highlight ── */}
        {activeCase ? (
          <div className="bg-[#0B1F17] rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(13,61,31,0.15)]">
            <div className="p-5 lg:p-6">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <StatusTag status={activeCase.status} />
                    <span className="text-[11px] text-white/40">Most recent</span>
                  </div>
                  <h3 className="text-base lg:text-lg font-semibold text-white tracking-tight mb-1 truncate">
                    {activeCase.insurance_company_name || activeCase.subject}
                  </h3>
                  <p className="text-xs text-white/50">{activeCase.case_number} · {formatDate(activeCase.created_at)}</p>
                </div>
                {activeCase.claim_amount && (
                  <div className="text-right flex-shrink-0">
                    <div className="text-xl font-semibold text-[#3BAA73] tracking-tight">₹{parseInt(activeCase.claim_amount).toLocaleString('en-IN')}</div>
                    <div className="text-[11px] text-white/40">claim amount</div>
                  </div>
                )}
              </div>

              {/* Progress steps */}
              <div className="flex items-center gap-2 mb-3">
                {['Drafted', 'Submitted', 'In Review', 'Resolved'].map((step, i) => {
                  const stepDone = ['submitted', 'in_review', 'resolved'].includes(activeCase.status) ? i <= 2 :
                    activeCase.status === 'resolved' ? true : i === 0;
                  return (
                    <span key={step} className={cn("text-[10px] font-bold", stepDone ? "text-[#3BAA73]" : "text-white/30")}>
                      {step}{i < 3 && <span className="ml-2 text-white/20">·</span>}
                    </span>
                  );
                })}
              </div>

              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#3BAA73] rounded-full transition-all"
                  style={{ width: activeCase.status === 'draft' ? '15%' : activeCase.status === 'submitted' ? '40%' : activeCase.status === 'in_review' ? '65%' : '100%' }}
                />
              </div>
            </div>
            <div className="px-5 pb-5 lg:px-6 lg:pb-6 flex flex-wrap gap-2">
              <button
                onClick={() => navigate(`/cases/${activeCase.id}`)}
                className="flex-1 py-2.5 bg-[#3BAA73] hover:bg-[#2e9461] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors"
              >
                View case details →
              </button>
              {activeCase.status === 'draft' && (
                <button
                  onClick={() => navigate(`/drafter/${activeCase.id}`)}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 text-sm font-semibold rounded-[10px] transition-colors"
                >
                  Edit Draft
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-8 text-center shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <div className="w-12 h-12 bg-[#E8F1EB] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FileEdit className="h-6 w-6 text-[#3BAA73]" />
            </div>
            <h3 className="font-semibold text-[#09090B] mb-1">No cases yet</h3>
            <p className="text-sm text-[#71717A] mb-4">Start your first grievance to begin tracking your insurance claim.</p>
            <button
              onClick={() => navigate("/start-grievance")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create First Case
            </button>
          </div>
        )}

        {/* ── New grievance CTA ── */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#09090B] mb-0.5">{t('dashboard:ready_to_file')}</h2>
              <p className="text-sm text-[#71717A]">{t('dashboard:start_documenting')}</p>
            </div>
            <button
              onClick={() => navigate("/start-grievance")}
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">{t('dashboard:new_grievance')}</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* ── Profile cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest mb-2">{t('dashboard:insurance_company')}</p>
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-[#09090B] text-sm">{currentCompany?.name || t('dashboard:not_selected')}</p>
              <button onClick={() => handleEditClick("company")} className="p-1.5 hover:bg-[#F4F4F5] rounded-lg transition-colors flex-shrink-0">
                <Edit2 className="h-3.5 w-3.5 text-[#71717A]" />
              </button>
            </div>
          </div>
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest mb-2">{t('dashboard:issue_type')}</p>
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-[#09090B] text-sm capitalize">{user?.problem_type?.replace(/_/g, " ") || t('dashboard:not_selected')}</p>
              <button onClick={() => handleEditClick("problem")} className="p-1.5 hover:bg-[#F4F4F5] rounded-lg transition-colors flex-shrink-0">
                <Edit2 className="h-3.5 w-3.5 text-[#71717A]" />
              </button>
            </div>
          </div>
        </div>

        {/* ── All cases list ── */}
        {cases.length > 1 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest">All Cases</span>
              <button
                onClick={() => navigate("/cases")}
                className="flex items-center gap-1 text-xs font-bold text-[#3BAA73] hover:underline"
              >
                View all <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
              {cases.slice(0, 5).map((c: any, i: number) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className={cn(
                    "flex items-center gap-3 px-5 py-3.5 cursor-pointer hover:bg-[#FAFAFA] transition-colors",
                    i < Math.min(cases.length, 5) - 1 && "border-b border-[#E4E4E7]"
                  )}
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: statusColor[c.status] ?? '#71717A' }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-bold text-[#09090B] truncate">{c.insurance_company_name || c.subject}</span>
                      <StatusTag status={c.status} />
                    </div>
                    <p className="text-xs text-[#71717A]">{c.case_number} · {formatDate(c.created_at)}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#A1A1AA] flex-shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Edit Dialog ── */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editType === "company" ? "Change Insurance Company" : "Change Issue Type"}</DialogTitle>
          </DialogHeader>

          {editType === "company" ? (
            <div className="space-y-4">
              <p className="text-sm text-[#71717A]">Currently: <span className="text-[#3BAA73] font-semibold">{currentCompany?.name || "None"}</span></p>
              <div className="grid grid-cols-2 gap-2">
                {popularCompanies.map((company: any) => (
                  <button
                    key={company.id}
                    onClick={() => setSelectedCompanyId(company.id)}
                    className={cn(
                      "p-3 rounded-xl border text-sm text-left transition-all",
                      selectedCompanyId === company.id
                        ? "border-[#3BAA73] bg-[#E8F1EB]"
                        : "border-[#E4E4E7] hover:border-[#C8DDD0]"
                    )}
                  >
                    <p className="font-semibold text-xs text-[#09090B]">{company.name}</p>
                    {selectedCompanyId === company.id && <CheckCircle className="h-4 w-4 mt-1.5 text-[#3BAA73]" />}
                  </button>
                ))}
              </div>
              {otherCompanies.length > 0 && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {otherCompanies.map((company: any) => (
                    <button
                      key={company.id}
                      onClick={() => setSelectedCompanyId(company.id)}
                      className={cn(
                        "w-full p-2.5 rounded-lg border text-sm text-left transition-all",
                        selectedCompanyId === company.id ? "border-[#3BAA73] bg-[#E8F1EB]" : "border-[#E4E4E7] hover:border-[#C8DDD0]"
                      )}
                    >
                      <p className="font-semibold text-sm text-[#09090B]">{company.name}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              <p className="text-sm text-[#71717A] mb-3">Currently: <span className="text-[#3BAA73] font-semibold capitalize">{user?.problem_type?.replace(/_/g, " ") || "None"}</span></p>
              {insuranceTypes.map((problem: any) => (
                <button
                  key={problem.value}
                  onClick={() => setSelectedProblem(problem.value)}
                  className={cn(
                    "w-full p-3 rounded-xl border text-sm text-left transition-all flex items-center justify-between",
                    selectedProblem === problem.value ? "border-[#3BAA73] bg-[#E8F1EB]" : "border-[#E4E4E7] hover:border-[#C8DDD0]"
                  )}
                >
                  <span className="font-medium text-[#09090B]">{problem.label}</span>
                  {selectedProblem === problem.value && <CheckCircle className="h-4 w-4 text-[#3BAA73]" />}
                </button>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSaveEdit}
              disabled={isSaving}
              className="bg-[#1B6B47] hover:bg-[#155c3c] text-white"
            >
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
