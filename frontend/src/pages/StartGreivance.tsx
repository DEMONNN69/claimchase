import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, CheckCircle, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/contexts/AuthContext";
import { caseAPI } from "@/services/cases";
import { useTranslation } from "react-i18next";
import { DocumentUploadSection } from "@/components/DocumentUploadSection";

const formatIndianNumber = (num: number): string => {
  const numStr = num.toString();
  const lastThree = numStr.substring(numStr.length - 3);
  const otherNumbers = numStr.substring(0, numStr.length - 3);
  if (otherNumbers !== '') return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  return lastThree;
};

const numberToIndianWords = (num: number): string => {
  if (num === 0) return 'Zero Rupees Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const cvt = (n: number): string => {
    if (n === 0) return '';
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 > 0 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 > 0 ? ' ' + cvt(n % 100) : '');
  };
  const cr = Math.floor(num / 10000000);
  const lk = Math.floor((num % 10000000) / 100000);
  const th = Math.floor((num % 100000) / 1000);
  const rm = num % 1000;
  return [(cr > 0 ? cvt(cr) + ' Crore' : ''), (lk > 0 ? cvt(lk) + ' Lakh' : ''), (th > 0 ? cvt(th) + ' Thousand' : ''), (rm > 0 ? cvt(rm) : '')].filter(Boolean).join(' ') + ' Rupees Only';
};

const STEP_LABELS = ['Details', 'Documents', 'Review'];

export default function StartGreivance() {
  const { t } = useTranslation('grievance');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const MIN = 10000;

  const [data, setData] = useState({ incident_date: "", policy_number: "", claim_amount: "", description: "", insurance_type: "" });
  const [display, setDisplay] = useState("");
  const [words, setWords] = useState("");
  const [minToastShown, setMinToastShown] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState<any[]>([]);

  const amount = data.claim_amount ? parseInt(data.claim_amount) : 0;
  const amountValid = amount >= MIN;
  const canStep1 = data.incident_date && data.policy_number && data.description && data.insurance_type && amountValid;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value.replace(/[^0-9]/g, '');
    if (!input) { setData(p => ({ ...p, claim_amount: '' })); setDisplay(''); setWords(''); setMinToastShown(false); return; }
    const n = parseInt(input);
    setData(p => ({ ...p, claim_amount: n.toString() }));
    setDisplay(formatIndianNumber(n));
    setWords(numberToIndianWords(n));
    if (n > 0 && n < MIN && !minToastShown) { toast.error(`Minimum claim amount is ₹${MIN.toLocaleString()}`); setMinToastShown(true); }
    else if (n >= MIN && minToastShown) setMinToastShown(false);
  };

  const handleNext = async () => {
    if (step < 3) { setStep(s => s + 1); return; }
    try {
      setIsSaving(true);
      const caseData = {
        insurance_company: user?.insurance_company && typeof user.insurance_company === 'object' ? user.insurance_company.id : undefined,
        policy_number: data.policy_number,
        insurance_type: data.insurance_type,
        subject: `Insurance Grievance - ${data.policy_number}`,
        description: data.description,
        date_of_incident: data.incident_date,
      };
      const response = await caseAPI.create(caseData);
      const rd = response.data as any;
      const caseId = rd?.id || rd?.data?.id;
      if (!caseId) { toast.error('Case created but ID not found.'); return; }
      if (uploadedDocuments.length > 0) {
        toast.info(`Uploading ${uploadedDocuments.length} document(s)…`);
        try {
          await Promise.all(uploadedDocuments.map(doc => {
            const fd = new FormData();
            fd.append('file', doc.file);
            fd.append('document_type', 'support_document');
            fd.append('description', `${doc.requirementLabel} - ${doc.file.name}`);
            return caseAPI.uploadDocument(caseId, fd);
          }));
          toast.success(`Case created with ${uploadedDocuments.length} document(s)!`);
        } catch { toast.warning('Case created, but some documents failed to upload.'); }
      } else {
        toast.success("Grievance created successfully!");
      }
      setTimeout(() => navigate("/dashboard"), 1000);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create grievance.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => step > 1 ? setStep(s => s - 1) : navigate("/dashboard");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex w-[380px] flex-shrink-0 flex-col justify-between bg-[#0B1F17] p-10 sticky top-0 h-screen overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}
        />
        <div className="relative cursor-pointer" onClick={() => navigate("/dashboard")}>
          <BrandLogo size="md" inverted />
        </div>

        <div className="relative space-y-6">
          <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">File New Grievance</p>
          {/* Vertical stepper */}
          {STEP_LABELS.map((label, i) => (
            <div key={i} className="flex gap-4 items-start">
              <div className="flex flex-col items-center">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-all",
                  i + 1 < step ? "bg-[#3BAA73] text-white" :
                  i + 1 === step ? "bg-white text-[#0B1F17]" :
                  "bg-white/10 text-white/30"
                )}>
                  {i + 1 < step ? '✓' : i + 1}
                </div>
                {i < 2 && (
                  <div className={cn("w-0.5 h-10 mt-1 transition-colors", i + 1 < step ? "bg-[#3BAA73]" : "bg-white/10")} />
                )}
              </div>
              <div className="pt-1">
                <div className={cn("text-sm font-semibold transition-colors", i + 1 <= step ? "text-white" : "text-white/30")}>
                  {label}
                </div>
                <div className="text-xs text-white/30 mt-0.5">
                  {['Your insurance details', 'Required documents', 'Confirm & submit'][i]}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="relative bg-[#3BAA73]/10 border border-[#3BAA73]/20 rounded-2xl p-4">
          <div className="text-xs font-bold text-[#3BAA73] mb-1">🔒 Secure & Confidential</div>
          <div className="text-xs text-white/50 leading-relaxed">Your data is encrypted. AI drafts are reviewed by you before any submission.</div>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex flex-col">
        {/* Progress bar */}
        <div className="h-1 bg-[#E4E4E7]">
          <div className="h-full bg-[#3BAA73] transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        {/* Mobile header */}
        <div className="lg:hidden bg-white border-b border-[#E4E4E7] px-5 py-3 sticky top-1 z-30">
          <div className="flex items-center gap-3 mb-3">
            <button onClick={handleBack} className="p-1.5 hover:bg-[#F4F4F5] rounded-lg transition-colors">
              <ArrowLeft className="h-5 w-5 text-[#71717A]" />
            </button>
            <BrandLogo size="sm" />
          </div>
          <div className="flex gap-2">
            {STEP_LABELS.map((label, i) => (
              <div key={i} className="flex-1">
                <div className={cn("h-1 rounded-full mb-1 transition-colors", step > i + 1 ? "bg-[#3BAA73]" : step === i + 1 ? "bg-[#3BAA73]" : "bg-[#E4E4E7]")} />
                <span className={cn("text-[10px] text-center block font-semibold transition-colors",
                  step === i + 1 ? "text-[#3BAA73]" : step > i + 1 ? "text-[#3BAA73]/60" : "text-[#A1A1AA]"
                )}>
                  {step > i + 1 ? "✓ " : ""}{label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto bg-[#FAFAFA]">
          <div className="max-w-xl mx-auto px-5 py-8 lg:px-8 lg:py-10">
            <p className="text-[11px] font-bold text-[#71717A] uppercase tracking-widest mb-5">STEP {step} OF 3</p>

            {/* Step 1 */}
            {step === 1 && (
              <div className="animate-fade-in space-y-6">
                <div>
                  <h1 className="text-2xl lg:text-[28px] font-semibold text-[#09090B] tracking-tight mb-1">What's your insurance issue?</h1>
                  <p className="text-sm text-[#71717A]">Tell us the basics — we'll build your case from here.</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#71717A] mb-2">Insurance Type <span className="text-red-500">*</span></p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'health', label: 'Health', abbr: 'H' },
                      { value: 'life', label: 'Life', abbr: 'L' },
                      { value: 'motor', label: 'Motor', abbr: 'M' },
                      { value: 'home', label: 'Home', abbr: 'Ho' },
                      { value: 'travel', label: 'Travel', abbr: 'T' },
                      { value: 'consumer_dispute', label: 'Consumer', abbr: 'C' },
                    ].map(t => (
                      <button
                        key={t.value}
                        onClick={() => setData(p => ({ ...p, insurance_type: t.value }))}
                        className={cn(
                          "p-3 rounded-xl border-2 text-center transition-all",
                          data.insurance_type === t.value
                            ? "border-[#3BAA73] bg-[#E8F1EB]"
                            : "border-[#E4E4E7] bg-white hover:border-[#C8DDD0]"
                        )}
                      >
                        <div className={cn(
                          "w-8 h-8 rounded-lg mx-auto mb-1 flex items-center justify-center text-xs font-bold",
                          data.insurance_type === t.value ? "bg-[#3BAA73] text-white" : "bg-[#F4F4F5] text-[#71717A]"
                        )}>{t.abbr}</div>
                        <div className={cn("text-xs font-bold", data.insurance_type === t.value ? "text-[#1B6B47]" : "text-[#09090B]")}>{t.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="policy_number" className="text-xs font-semibold text-[#71717A] block mb-1.5">Policy Number *</Label>
                    <Input
                      id="policy_number"
                      placeholder="e.g., POL123456789"
                      value={data.policy_number}
                      onChange={(e) => setData(p => ({ ...p, policy_number: e.target.value }))}
                      className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="incident_date" className="text-xs font-semibold text-[#71717A] block mb-1.5">Date of Incident *</Label>
                    <Input
                      id="incident_date"
                      type="date"
                      value={data.incident_date}
                      onChange={(e) => setData(p => ({ ...p, incident_date: e.target.value }))}
                      className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="claim_amount" className="text-xs font-semibold text-[#71717A] block mb-1.5">Claim Amount (optional)</Label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-bold text-[#71717A]">₹</span>
                      <input
                        id="claim_amount"
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={display}
                        onChange={handleAmountChange}
                        className="w-full pl-9 pr-3 py-3 text-2xl font-bold bg-[#FAFAFA] border-[1.5px] border-[#E4E4E7] rounded-[10px] outline-none text-[#09090B] tracking-tight focus:border-[#3BAA73] transition-colors"
                      />
                    </div>
                    {words && (
                      <div className="mt-2 p-3 bg-[#E8F1EB] rounded-xl">
                        <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-0.5">Amount in words</p>
                        <p className="text-sm font-semibold text-[#1B6B47]">{words}</p>
                      </div>
                    )}
                    {data.claim_amount && !amountValid && (
                      <p className="text-xs text-red-500 mt-1.5">Minimum claim amount is ₹10,000</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="description" className="text-xs font-semibold text-[#71717A] block mb-1.5">Describe your grievance *</Label>
                    <Textarea
                      id="description"
                      placeholder="What happened? Why was the claim rejected? What resolution are you seeking?"
                      value={data.description}
                      onChange={(e) => setData(p => ({ ...p, description: e.target.value }))}
                      className="min-h-[120px] bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] text-sm resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <div className="animate-fade-in">
                <div className="mb-6">
                  <h1 className="text-2xl lg:text-[28px] font-semibold text-[#09090B] tracking-tight mb-1">Upload your documents</h1>
                  <p className="text-sm text-[#71717A]">
                    Required documents for <strong className="text-[#09090B]">{data.insurance_type}</strong> insurance claim.
                  </p>
                </div>
                <DocumentUploadSection
                  insuranceType={data.insurance_type}
                  onDocumentsChange={(docs, valid) => setUploadedDocuments(docs)}
                />
              </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <div className="animate-fade-in space-y-4">
                <div>
                  <h1 className="text-2xl lg:text-[28px] font-semibold text-[#09090B] tracking-tight mb-1">Review & Submit</h1>
                  <p className="text-sm text-[#71717A]">Everything looks good? Our AI will draft your professional grievance letter after submission.</p>
                </div>

                <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest">Case Details</p>
                    <button onClick={() => setStep(1)} className="text-[11px] font-semibold text-[#3BAA73] hover:underline flex items-center gap-1">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      ['Insurance Type', data.insurance_type.replace('_', ' ')],
                      ['Policy Number', data.policy_number],
                      ['Incident Date', data.incident_date],
                      ...(data.claim_amount ? [['Claim Amount', `₹${parseInt(data.claim_amount).toLocaleString('en-IN')}`]] : []),
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between py-2 border-b border-[#F4F4F5] last:border-0">
                        <span className="text-xs text-[#71717A]">{k}</span>
                        <span className="text-xs font-semibold text-[#09090B] capitalize">{v}</span>
                      </div>
                    ))}
                    <div className="pt-2">
                      <p className="text-xs text-[#71717A] mb-1">Description</p>
                      <p className="text-xs text-[#09090B] leading-relaxed">{data.description}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#E4E4E7] rounded-2xl p-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest">Documents</p>
                    <button onClick={() => setStep(2)} className="text-[11px] font-semibold text-[#3BAA73] hover:underline flex items-center gap-1">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  {uploadedDocuments.length > 0 ? (
                    <div className="space-y-2">
                      {uploadedDocuments.map((doc, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <CheckCircle className="h-3.5 w-3.5 text-[#3BAA73]" />
                          <div>
                            <p className="text-xs font-semibold text-[#09090B]">{doc.file.name}</p>
                            <p className="text-[10px] text-[#71717A]">{doc.requirementLabel}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#A1A1AA]">No documents uploaded</p>
                  )}
                </div>

                <div className="bg-[#E8F1EB] border border-[#C8DDD0] rounded-2xl p-4">
                  <p className="text-sm text-[#1B6B47] leading-relaxed">
                    <strong>What happens next:</strong> We'll generate a professional grievance letter using AI. You'll review and approve it before anything is sent to your insurance company.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Sticky footer ── */}
        <div className="bg-white border-t border-[#E4E4E7] px-5 py-4 lg:px-8 sticky bottom-0">
          <div className="max-w-xl mx-auto flex items-center justify-between">
            <button
              onClick={handleBack}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#71717A] hover:text-[#09090B] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {step === 1 ? 'Back to Dashboard' : 'Previous'}
            </button>
            <button
              onClick={handleNext}
              disabled={(step === 1 && !canStep1) || isSaving}
              className="flex items-center gap-2 px-6 py-3 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Submitting…' : step === 3 ? 'Submit Grievance →' : 'Continue →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
