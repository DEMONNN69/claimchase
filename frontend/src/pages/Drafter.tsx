import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Check, Building2, FileText, Send, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCreateCase, useInsuranceCompanies } from "@/hooks/useApi";
import { BrandLogo } from "@/components/BrandLogo";
import { InsuranceCompanyLogo } from "@/components/InsuranceCompanyLogo";
import { caseAPI } from "@/services/cases";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import type { InsuranceCompany } from "@/services/types";

const emailSubject = "Formal Grievance: Claim Rejection";

const emailBody = `Dear Grievance Officer,

I am writing to formally register my grievance regarding the rejection of my insurance claim.

Claim Details:
- Date of Submission: [Date]
- Amount Claimed: [Amount]
- Reason for Rejection: [Reason]

I strongly contest this rejection on the following grounds:

1. [Your reason 1]
2. [Your reason 2]
3. [Your reason 3]

I request you to:
1. Review my claim afresh with the enclosed documents
2. Provide a detailed explanation if rejection is maintained
3. Process the claim within 15 days as per IRDAI guidelines

Please acknowledge receipt of this grievance within 24 hours.

Regards,
[Your Name]`;

const looksLikeHtml = (value: string) => /<[^>]+>/.test(value);

const plainTextToHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");

const htmlToPlainText = (html: string) => {
  if (typeof document === "undefined") return html;
  const temp = document.createElement("div");
  temp.innerHTML = html;
  return temp.textContent || temp.innerText || "";
};

export default function Drafter() {
  const { t } = useTranslation('drafter');
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  const [isCreatingCase, setIsCreatingCase] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const bodyEditorRef = React.useRef<HTMLDivElement>(null);

  const handleBodyPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const clipboardData = (e.clipboardData || (window as any).clipboardData) as DataTransfer;
    const html = clipboardData.getData('text/html');
    const text = clipboardData.getData('text/plain');
    const toInsert = html && html.trim() ? html : plainTextToHtml(text || '');

    // Try to insert HTML at caret
    try {
      if ((document as any).queryCommandSupported && (document as any).queryCommandSupported('insertHTML')) {
        document.execCommand('insertHTML', false, toInsert);
      } else {
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount) {
          bodyEditorRef.current && (bodyEditorRef.current.innerHTML += toInsert);
        } else {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          const frag = range.createContextualFragment(toInsert);
          range.insertNode(frag);
          range.collapse(false);
        }
      }
    } catch (err) {
      // Fallback: append as text-converted HTML
      bodyEditorRef.current && (bodyEditorRef.current.innerHTML += toInsert);
    }

    // Update formData after paste
    setTimeout(() => {
      handleInputChange('description', bodyEditorRef.current?.innerHTML || '');
    }, 0);
  };
  
  const caseId = id ? parseInt(id) : null;
  
  // Fetch existing case data if editing
  const { data: caseData, isLoading: loadingCase } = useQuery({
    queryKey: ["case", caseId],
    queryFn: () => caseAPI.get(caseId!),
    enabled: !!caseId,
  });
  
  // Form fields - initialize with existing case data or defaults
  const [formData, setFormData] = useState({
    insurance_company: null as number | null,
    policy_number: "",
    insurance_type: "health",
    subject: emailSubject,
    description: plainTextToHtml(emailBody),
    date_of_incident: new Date().toISOString().split("T")[0],
  });
  
  // Update form when case data loads
  React.useEffect(() => {
    if (caseData?.data) {
      const case_info = caseData.data;
      const normalizedCompanyId =
        typeof case_info.insurance_company === "number"
          ? case_info.insurance_company
          : case_info.insurance_company?.id ?? null;

      setFormData({
        insurance_company: normalizedCompanyId,
        policy_number: case_info.policy_number || "",
        insurance_type: case_info.insurance_type || "health",
        subject: case_info.subject || emailSubject,
        description: case_info.description
          ? looksLikeHtml(case_info.description)
            ? case_info.description
            : plainTextToHtml(case_info.description)
          : plainTextToHtml(emailBody),
        date_of_incident: case_info.date_of_incident || new Date().toISOString().split("T")[0],
      });
    }
  }, [caseData]);

  React.useEffect(() => {
    if (bodyEditorRef.current && bodyEditorRef.current.innerHTML !== formData.description) {
      bodyEditorRef.current.innerHTML = formData.description;
    }
  }, [formData.description]);

  // Fetch insurance companies
  const { data: companies = [], isLoading: loadingCompanies } = useInsuranceCompanies();
  const selectedCompany = companies.find((c: InsuranceCompany) => c.id === formData.insurance_company);

  // Create case mutation
  const createCaseMutation = useCreateCase();

  const copyToClipboard = async (text: string, type: "subject" | "body") => {
    await navigator.clipboard.writeText(text);
    if (type === "subject") {
      setCopiedSubject(true);
      setTimeout(() => setCopiedSubject(false), 2000);
    } else {
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    }
    toast.success(`${type === "subject" ? "Subject" : "Body"} copied!`);
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmitCase = async () => {
    if (!formData.insurance_company || !formData.policy_number) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!user?.gmail_connected) {
      toast.error("Please connect your Gmail account to send emails");
      navigate("/settings");
      return;
    }

    try {
      let finalCaseId = caseId;
      
      // If editing existing case, just send email
      if (caseId) {
        setIsSendingEmail(true);
      } else {
        // Create new case if no caseId
        if (Object.keys(createCaseMutation).length === 0) {
          toast.error("Unable to create case at this time");
          return;
        }
        
        setIsCreatingCase(true);
        const caseResult = await createCaseMutation.mutateAsync(formData);
        finalCaseId = caseResult.id;
        toast.success("Case created successfully!");
        
        setIsCreatingCase(false);
        setIsSendingEmail(true);
      }
      
      // Send the email
      const emailResult = await caseAPI.sendEmail(finalCaseId!, {
        email_body: formData.description
      });
      
      if (emailResult.data.success) {
        toast.success("Grievance email sent successfully!");
        navigate("/dashboard");
      } else {
        toast.error(emailResult.data.message || "Failed to send email");
        navigate(`/cases/${finalCaseId}`); // Navigate to case detail even if email failed
      }
      
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || "Failed to process case and send email";
      toast.error(errorMessage);
    } finally {
      setIsCreatingCase(false);
      setIsSendingEmail(false);
    }
  };

  const handleGenerateDraft = async () => {
    if (!caseId) {
      toast.error("Save the case first to generate an AI draft");
      return;
    }
    setIsGeneratingDraft(true);
    try {
      const result = await caseAPI.generateDraftEmail(caseId);
      if (result.data.success && result.data.email_body) {
        // AI returns HTML directly — use as-is, no plain-text conversion
        const html = result.data.email_body;
        handleInputChange("description", html);
        if (bodyEditorRef.current) {
          bodyEditorRef.current.innerHTML = html;
        }
        toast.success(
          result.data.documents_used > 0
            ? `Draft generated using ${result.data.documents_used} document(s)`
            : "Draft generated"
        );
      } else {
        toast.error("Failed to generate draft");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "AI draft generation failed");
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case 'life': return 'bg-green-500/10 text-green-600 border-green-200';
      case 'health': return 'bg-green-500/10 text-green-600 border-green-200';
      case 'general': return 'bg-orange-500/10 text-orange-600 border-orange-200';
      default: return 'bg-[#FAFAFA]0/10 text-[#71717A] border-[#E4E4E7]';
    }
  };

  return (
    <div className="min-h-screen">
      {/* Mobile Navbar - Only visible on mobile */}
      <div className="lg:hidden bg-white border-b border-[#E4E4E7] px-4 py-3 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/cases")}
            className="p-1.5 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <BrandLogo size="sm" />
        </div>
      </div>

      <div className="p-5 lg:p-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button 
            onClick={() => navigate("/cases")}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl lg:text-2xl font-bold">
              {caseId ? t('edit_title') : t('title')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {caseId ? t('edit_subtitle') : t('subtitle')}
            </p>
          </div>
        </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Show loading state while fetching case data */}
        {caseId && loadingCase ? (
          <div className="lg:col-span-3 flex justify-center py-12">
            <div className="text-muted-foreground">{t('loading')}</div>
          </div>
        ) : (
          <>
        {/* Left: Case Details */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                {t('case_details.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Insurance Company */}
              <div>
                <Label className="text-sm">{t('case_details.insurance_company')} *</Label>
                <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between mt-2 h-11"
                    >
                      {selectedCompany ? (
                        <span className="truncate">{selectedCompany.name}</span>
                      ) : (
                        <span className="text-muted-foreground">{t('case_details.select_company')}</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[min(300px,90vw)] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search..." />
                      <CommandList>
                        <CommandEmpty>
                          {loadingCompanies ? t('loading') : t('case_details.no_companies')}
                        </CommandEmpty>
                        <CommandGroup>
                          {companies.map((company: InsuranceCompany) => (
                            <CommandItem
                              key={company.id}
                              value={company.name}
                              onSelect={() => {
                                handleInputChange("insurance_company", company.id);
                                setCompanySearchOpen(false);
                              }}
                            >
                              <div className="flex items-center justify-between w-full gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <InsuranceCompanyLogo
                                    name={company.name}
                                    logoUrl={company.logo_url}
                                    className="h-8 w-8 rounded-md border border-border p-1 flex-shrink-0"
                                  />
                                  <span className="truncate">{company.name}</span>
                                </div>
                                <Badge variant="outline" className={getCategoryBadgeColor(company.category)}>
                                  {company.category_display}
                                </Badge>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                
                {selectedCompany?.grievance_email && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    📧 {selectedCompany.grievance_email}
                  </p>
                )}
              </div>

              {/* Policy Number */}
              <div>
                <Label className="text-sm">{t('case_details.policy_number')} *</Label>
                <Input 
                  placeholder={t('case_details.policy_placeholder')}
                  value={formData.policy_number}
                  onChange={(e) => handleInputChange("policy_number", e.target.value)}
                  className="mt-2 h-11"
                />
              </div>

              {/* Date */}
              <div>
                <Label className="text-sm">{t('case_details.incident_date')}</Label>
                <Input 
                  type="date"
                  value={formData.date_of_incident}
                  onChange={(e) => handleInputChange("date_of_incident", e.target.value)}
                  className="mt-2 h-11"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Email Template */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  {t('email_draft.title')}
                </CardTitle>
                {caseId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateDraft}
                    disabled={isGeneratingDraft}
                    className="gap-2 text-xs"
                  >
                    {isGeneratingDraft ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                    )}
                    {isGeneratingDraft ? "Generating…" : "Generate with AI"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Subject */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm">{t('email_draft.subject')}</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(formData.subject, "subject")}
                    className="h-8 gap-1 text-xs"
                  >
                    {copiedSubject ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    Copy
                  </Button>
                </div>
                <Input 
                  value={formData.subject}
                  onChange={(e) => handleInputChange("subject", e.target.value)}
                  className="h-11"
                />
              </div>

              {/* Body */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm">{t('email_draft.body')}</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() =>
                      copyToClipboard(
                        bodyEditorRef.current?.innerText || htmlToPlainText(formData.description),
                        "body"
                      )
                    }
                    className="h-8 gap-1 text-xs"
                  >
                    {copiedBody ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    Copy
                  </Button>
                </div>
                <div
                  ref={bodyEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) =>
                    handleInputChange("description", (e.currentTarget as HTMLDivElement).innerHTML)
                  }
                  onPaste={handleBodyPaste}
                  className="min-h-[200px] lg:min-h-[400px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button — sticky on mobile */}
          <div className="sticky bottom-0 bg-background pt-3 pb-4 mt-4 border-t lg:static lg:border-t-0 lg:mt-6 lg:pb-0">
            {/* Gmail status */}
            <div className="flex items-center gap-2 mb-3 text-sm">
              {user?.gmail_connected ? (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                  <span className="text-green-600 truncate">Gmail: {user.gmail_email}</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0" />
                  <span className="text-orange-600">{t('gmail.connect_prompt')}</span>
                </>
              )}
            </div>
            <Button
              size="lg"
              className="w-full lg:w-auto h-12 px-8 gap-2"
              onClick={handleSubmitCase}
              disabled={isCreatingCase || isSendingEmail || createCaseMutation.isPending}
            >
              <Send className="h-4 w-4" />
              {isCreatingCase ? "Creating case…" :
               isSendingEmail ? "Sending email…" :
               caseId ? "Send Email" : "Create Case & Send Email"}
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              {!user?.gmail_connected ?
                "Please connect Gmail in Settings first" :
                caseId ? "Sends via your connected Gmail" :
                "Creates case & sends via your connected Gmail"}
            </p>
          </div>
        </div>
        </>
        )}
      </div>
      </div>
    </div>
  );
}
