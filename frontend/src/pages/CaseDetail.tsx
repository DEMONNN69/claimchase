import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Upload,
  FileText,
  Loader2,
  Building2,
  Calendar,
  X,
  ExternalLink,
  Plus,
  Send,
  Hash,
  Edit3,
} from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { caseAPI } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { CaseDetailSkeleton } from "@/components/LoadingSkeletons";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const documentTypes = [
  { value: "policy_document", label: "Policy Document" },
  { value: "claim_form", label: "Claim Form" },
  { value: "medical_report", label: "Medical Report" },
  { value: "bill_invoice", label: "Bill/Invoice" },
  { value: "correspondence", label: "Correspondence" },
  { value: "other", label: "Other" },
];

const statusMap: Record<string, { label: string; bg: string; text: string; border: string; dot: string; progress: number }> = {
  draft:                   { label: "Draft",        bg: "#FFFBEB", text: "#D97706", border: "#FDE68A", dot: "#D97706", progress: 15 },
  submitted:               { label: "Submitted",    bg: "#EFF6FF", text: "#2563EB", border: "#BFDBFE", dot: "#2563EB", progress: 40 },
  in_review:               { label: "In Review",    bg: "#FFFBEB", text: "#D97706", border: "#FDE68A", dot: "#D97706", progress: 65 },
  under_review:            { label: "Under Review", bg: "#FFFBEB", text: "#D97706", border: "#FDE68A", dot: "#D97706", progress: 65 },
  resolved:                { label: "Resolved",     bg: "#E8F1EB", text: "#1B6B47", border: "#C8DDD0", dot: "#1B6B47", progress: 100 },
  rejected:                { label: "Rejected",     bg: "#FEF2F2", text: "#DC2626", border: "#FECACA", dot: "#DC2626", progress: 0 },
  escalated_to_ombudsman:  { label: "Escalated",    bg: "#FFF7ED", text: "#C2410C", border: "#FED7AA", dot: "#C2410C", progress: 80 },
};

const StatusTag = ({ status }: { status: string }) => {
  const s = statusMap[status] ?? { label: status, bg: "#F4F4F5", text: "#71717A", border: "#E4E4E7", dot: "#71717A", progress: 0 };
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border flex-shrink-0"
      style={{ background: s.bg, color: s.text, borderColor: s.border }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
      {s.label}
    </span>
  );
};

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadingFiles, setUploadingFiles] = useState<File[]>([]);
  const [documentType, setDocumentType] = useState("other");
  const [docDescription, setDocDescription] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  const caseId = id ? parseInt(id) : null;

  const { data: caseData, isLoading, refetch } = useQuery({
    queryKey: ["case", caseId],
    queryFn: () => caseAPI.get(caseId!),
    enabled: !!caseId,
  });

  const { data: documentsData, refetch: refetchDocuments } = useQuery({
    queryKey: ["case-documents", caseId],
    queryFn: async () => {
      const response = await caseAPI.getDocuments(caseId!);
      return response.data;
    },
    enabled: !!caseId,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("document_type", documentType);
      formData.append("description", docDescription);
      return caseAPI.uploadDocument(caseId!, formData);
    },
    onSuccess: () => {
      toast.success("Document uploaded");
      refetchDocuments();
      refetch();
    },
    onError: () => {},
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) setUploadingFiles(files);
  };

  const handleUpload = async () => {
    if (uploadingFiles.length === 0) { toast.error("Select at least one file"); return; }
    for (const file of uploadingFiles) {
      try {
        await uploadMutation.mutateAsync(file);
      } catch (error: any) {
        toast.error(`"${file.name}": ${error.response?.data?.message || "Upload failed"}`);
      }
    }
    setUploadingFiles([]);
    setDocumentType("other");
    setDocDescription("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendEmail = async () => {
    if (!user?.gmail_connected) {
      toast.error("Connect Gmail in Settings first");
      navigate("/settings");
      return;
    }
    if (!caseData?.data.description) { toast.error("No email content available"); return; }
    try {
      setIsSendingEmail(true);
      const result = await caseAPI.sendEmail(caseId!, { email_body: caseData.data.description });
      if (result.data.success) {
        toast.success("Email sent!");
        refetch();
      } else {
        toast.error(result.data.message || "Failed to send email");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to send email");
    } finally {
      setIsSendingEmail(false);
    }
  };

  if (isLoading) return <CaseDetailSkeleton />;

  if (!caseData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-center px-5">
          <p className="text-[#71717A] mb-4">Case not found</p>
          <button
            onClick={() => navigate("/cases")}
            className="px-4 py-2.5 bg-[#1B6B47] text-white text-sm font-bold rounded-[10px]"
          >
            Back to Cases
          </button>
        </div>
      </div>
    );
  }

  const c = caseData.data;
  const status = statusMap[c.status] ?? statusMap.draft;
  const docs = documentsData?.documents ?? [];

  return (
    <div className="min-h-screen bg-[#FAFAFA]">

      {/* ── Sticky topbar ── */}
      <div className="bg-white border-b border-[#E4E4E7] px-5 py-3 sticky top-0 z-40">
        <div className="flex items-center gap-3 max-w-3xl mx-auto">
          <button
            onClick={() => navigate("/cases")}
            className="p-1.5 hover:bg-[#F4F4F5] rounded-lg transition-colors flex-shrink-0"
          >
            <ArrowLeft className="h-5 w-5 text-[#71717A]" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#71717A] uppercase tracking-widest truncate">
              {c.case_number}
            </p>
          </div>
          <StatusTag status={c.status} />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 py-5 space-y-4">

        {/* ── Hero card ── */}
        <div className="bg-[#0B1F17] rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(13,61,31,0.15)]">
          <div className="p-5">
            {/* Title row */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-semibold text-white tracking-tight leading-snug truncate">
                  {c.insurance_company_name || c.subject || "Insurance Case"}
                </h1>
                <p className="text-xs text-white/50 mt-0.5 truncate">{c.subject}</p>
              </div>
              {c.claim_amount && (
                <div className="text-right flex-shrink-0">
                  <div className="text-xl font-semibold text-[#3BAA73] tracking-tight">
                    ₹{parseInt(c.claim_amount).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-white/40">claim amount</div>
                </div>
              )}
            </div>

            {/* Progress steps */}
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {["Drafted", "Submitted", "In Review", "Resolved"].map((step, i) => {
                const done = status.progress >= [15, 40, 65, 100][i];
                return (
                  <span key={step} className={cn("text-[10px] font-bold", done ? "text-[#3BAA73]" : "text-white/30")}>
                    {step}{i < 3 && <span className="ml-1.5 text-white/20">·</span>}
                  </span>
                );
              })}
            </div>
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#3BAA73] rounded-full transition-all"
                style={{ width: `${status.progress}%` }}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="px-5 pb-5 flex flex-wrap gap-2">
            {c.status === "draft" && (
              <>
                <button
                  onClick={handleSendEmail}
                  disabled={isSendingEmail || !user?.gmail_connected}
                  className="flex-1 min-w-[140px] py-2.5 bg-[#3BAA73] hover:bg-[#2e9461] disabled:opacity-50 text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors inline-flex items-center justify-center gap-2"
                >
                  {isSendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {isSendingEmail ? "Sending…" : "Send Email"}
                </button>
                <button
                  onClick={() => navigate(`/drafter/${c.id}`)}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 text-sm font-semibold rounded-[10px] transition-colors inline-flex items-center gap-2"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Draft
                </button>
              </>
            )}
            {c.status === "escalated_to_ombudsman" && (
              <button
                onClick={() => navigate(`/cases/${caseId}/ombudsman-guide`)}
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors inline-flex items-center justify-center gap-2"
              >
                <FileText className="h-4 w-4" />
                Ombudsman Form Guide
              </button>
            )}
            {!["draft", "escalated_to_ombudsman"].includes(c.status) && (
              <div className="text-xs text-white/40 py-2">
                {status.label === "Resolved" ? "✓ Case resolved" : "Case is being processed"}
              </div>
            )}
          </div>
        </div>

        {/* ── Case info ── */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div className="px-5 py-4 border-b border-[#E4E4E7]">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest">Case Information</p>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-3 p-3 bg-[#FAFAFA] rounded-xl">
              <Building2 className="h-4 w-4 text-[#A1A1AA] flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-0.5">Insurer</p>
                <p className="text-sm font-semibold text-[#09090B] truncate">{c.insurance_company_name || "Not specified"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-[#FAFAFA] rounded-xl">
              <Calendar className="h-4 w-4 text-[#A1A1AA] flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-0.5">Filed On</p>
                <p className="text-sm font-semibold text-[#09090B]">{formatDate(c.created_at)}</p>
              </div>
            </div>
            {c.policy_number && (
              <div className="flex items-start gap-3 p-3 bg-[#FAFAFA] rounded-xl">
                <Hash className="h-4 w-4 text-[#A1A1AA] flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-0.5">Policy No.</p>
                  <p className="text-sm font-semibold text-[#09090B] truncate">{c.policy_number}</p>
                </div>
              </div>
            )}
            {c.date_of_incident && (
              <div className="flex items-start gap-3 p-3 bg-[#FAFAFA] rounded-xl">
                <Calendar className="h-4 w-4 text-[#A1A1AA] flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-0.5">Incident Date</p>
                  <p className="text-sm font-semibold text-[#09090B]">{formatDate(c.date_of_incident)}</p>
                </div>
              </div>
            )}
          </div>

          {/* Description / letter preview */}
          {c.description && (
            <div className="px-5 pb-5">
              <div className="border border-[#E4E4E7] rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-[#F4F4F5] border-b border-[#E4E4E7]">
                  <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest">Grievance Letter</p>
                  <button
                    onClick={() => setDescExpanded(v => !v)}
                    className="text-xs font-bold text-[#3BAA73] hover:underline"
                  >
                    {descExpanded ? "Collapse" : "Expand"}
                  </button>
                </div>
                <div
                  className={cn(
                    "px-4 py-3 text-xs text-[#4a4a4a] leading-relaxed whitespace-pre-wrap break-words overflow-hidden transition-all",
                    descExpanded ? "max-h-none" : "max-h-28 relative"
                  )}
                  dangerouslySetInnerHTML={{ __html: c.description }}
                />
                {!descExpanded && (
                  <div className="h-8 bg-gradient-to-t from-white to-transparent -mt-8 relative pointer-events-none" />
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Documents ── */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest">Documents</p>
            <span className="text-[11px] font-bold text-[#A1A1AA]">{docs.length} uploaded</span>
          </div>

          {/* Existing docs */}
          {docs.length > 0 ? (
            <div className="divide-y divide-[#F4F4F5]">
              {docs.map((doc: any) => (
                <div key={doc.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-8 h-8 rounded-lg bg-[#E8F1EB] flex items-center justify-center flex-shrink-0">
                    <FileText className="h-4 w-4 text-[#3BAA73]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#09090B] truncate">{doc.file_name}</p>
                    <p className="text-[10px] text-[#71717A] capitalize">
                      {doc.document_type?.replace(/_/g, " ")} · {(doc.file_size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <a href={doc.file_url} target="_blank" rel="noreferrer" className="p-2 hover:bg-[#F4F4F5] rounded-lg transition-colors flex-shrink-0">
                    <ExternalLink className="h-4 w-4 text-[#71717A]" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-[#A1A1AA] py-6">No documents yet</p>
          )}

          {/* Upload section */}
          <div className="px-5 pb-5 pt-4 border-t border-[#E4E4E7] space-y-3">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest">Upload Document</p>

            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger className="h-10 text-sm border-[#E4E4E7]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {documentTypes.map(t => (
                  <SelectItem key={t.value} value={t.value} className="text-sm">{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Textarea
              value={docDescription}
              onChange={e => setDocDescription(e.target.value)}
              placeholder="Notes (optional)"
              rows={2}
              className="text-sm border-[#E4E4E7] resize-none"
            />

            <input ref={fileInputRef} type="file" onChange={handleFileSelect} multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" className="hidden" />

            {uploadingFiles.length === 0 ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-10 border border-dashed border-[#C8DDD0] rounded-[10px] text-sm font-semibold text-[#3BAA73] hover:bg-[#E8F1EB] transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Select Files
              </button>
            ) : (
              <div className="space-y-2">
                {uploadingFiles.map((file, i) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 bg-[#F4F4F5] rounded-lg">
                    <FileText className="h-4 w-4 text-[#71717A] flex-shrink-0" />
                    <span className="text-xs font-medium text-[#09090B] truncate flex-1">{file.name}</span>
                    <span className="text-[10px] text-[#A1A1AA] flex-shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
                    <button onClick={() => setUploadingFiles(p => p.filter((_, j) => j !== i))} className="p-0.5 hover:bg-[#E4E4E7] rounded flex-shrink-0">
                      <X className="h-3.5 w-3.5 text-[#71717A]" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                  className="w-full h-10 bg-[#1B6B47] hover:bg-[#155c3c] disabled:opacity-50 text-white text-sm font-bold rounded-[10px] transition-colors flex items-center justify-center gap-2"
                >
                  {uploadMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploadMutation.isPending ? "Uploading…" : `Upload ${uploadingFiles.length} file${uploadingFiles.length > 1 ? "s" : ""}`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Gmail notice if not connected and draft */}
        {c.status === "draft" && !user?.gmail_connected && (
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 flex items-start gap-3">
            <svg className="w-5 h-5 flex-shrink-0 text-[#D97706] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
            <div>
              <p className="text-sm font-semibold text-[#D97706]">Gmail not connected</p>
              <p className="text-xs text-[#D97706]/80 mt-0.5">
                Connect Gmail in{" "}
                <button onClick={() => navigate("/settings")} className="underline font-bold">Settings</button>
                {" "}to send this grievance email.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
