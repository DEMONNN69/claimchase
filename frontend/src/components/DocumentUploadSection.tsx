import { useState } from "react";
import { Upload, FileText, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface DocumentRequirement {
  id: string;
  label: string;
  isMandatory: boolean;
  accepted?: boolean;
}

interface DocumentConfig {
  [key: string]: DocumentRequirement[];
}

// Document requirements based on insurance type
export const DOCUMENT_REQUIREMENTS: DocumentConfig = {
  health: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "claim_denial_letter", label: "Claim Denial Letter OR Partial Settlement Statement", isMandatory: true },
    { id: "correspondence", label: "Any Correspondence with Insurance Company or TPA", isMandatory: false },
  ],
  life: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "claim_denial_letter", label: "Claim Denial Letter", isMandatory: true },
    { id: "communication", label: "Any Representation / Communication with Insurance Company", isMandatory: false },
  ],
  motor: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "claim_denial_letter", label: "Claim Denial / Rejection Letter or Email", isMandatory: true },
    { id: "correspondence", label: "Any Correspondence with Insurance Company", isMandatory: false },
  ],
  other: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "support_document", label: "Supporting Documents", isMandatory: false },
  ],
  home: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "claim_denial_letter", label: "Claim Denial / Rejection Letter", isMandatory: true },
    { id: "correspondence", label: "Any Correspondence with Insurance Company", isMandatory: false },
  ],
  travel: [
    { id: "policy_copy", label: "Policy Copy", isMandatory: true },
    { id: "claim_denial_letter", label: "Claim Denial / Rejection Letter", isMandatory: true },
    { id: "correspondence", label: "Any Correspondence with Insurance Company", isMandatory: false },
  ],
  // Consumer Disputes
  consumer_dispute: [
    { id: "invoice_bill", label: "Invoice Copy / Bill Copy (with warranty clause mandatory)", isMandatory: true },
    { id: "dispute_correspondence", label: "Dispute Correspondence with Company", isMandatory: false },
    { id: "followup_email", label: "Follow-up Email / Letter with Company", isMandatory: false },
  ],
};

interface UploadedDocument {
  file: File;
  requirementId: string;
  requirementLabel: string;
  isMandatory: boolean;
}

interface DocumentUploadSectionProps {
  insuranceType: string;
  onDocumentsChange: (documents: UploadedDocument[], isValid: boolean) => void;
}

export function DocumentUploadSection({ insuranceType, onDocumentsChange }: DocumentUploadSectionProps) {
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  
  const requirements = DOCUMENT_REQUIREMENTS[insuranceType] || [];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, requirement: DocumentRequirement) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length === 0) return;
    
    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    const invalidFiles = files.filter(file => file.size > maxSize);
    
    if (invalidFiles.length > 0) {
      toast.error(`File size exceeds 10MB limit: ${invalidFiles.map(f => f.name).join(', ')}`);
      return;
    }
    
    // Treat all uploaded files as non-mandatory (optional)
    const newDocuments = files.map(file => ({
      file,
      requirementId: requirement.id,
      requirementLabel: requirement.label,
      isMandatory: false,
    }));
    
    const updatedDocuments = [...uploadedDocuments, ...newDocuments];
    setUploadedDocuments(updatedDocuments);
    
    // Check if all mandatory documents are uploaded
    // Documents are optional; always mark document list as valid
    onDocumentsChange(updatedDocuments, true);
    
    toast.success(`${files.length} file(s) uploaded successfully`);
  };

  const removeDocument = (index: number) => {
    const updatedDocuments = uploadedDocuments.filter((_, i) => i !== index);
    setUploadedDocuments(updatedDocuments);
    
    // Documents are optional; always mark document list as valid
    onDocumentsChange(updatedDocuments, true);
  };

  const getUploadedCountForRequirement = (requirementId: string) => {
    return uploadedDocuments.filter(doc => doc.requirementId === requirementId).length;
  };

  const isRequirementFulfilled = (requirementId: string) => {
    return uploadedDocuments.some(doc => doc.requirementId === requirementId);
  };

  if (!insuranceType) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Documents Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h3 className="font-semibold text-lg">Documents</h3>
        </div>

        <div className="space-y-4">
          {requirements.map((requirement) => {
            const uploadedCount = getUploadedCountForRequirement(requirement.id);

            return (
              <div 
                key={requirement.id}
                className="border rounded-lg p-4 bg-muted/30"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <Label className="text-base font-medium">{requirement.label}</Label>
                    {uploadedCount > 0 && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {uploadedCount} file(s) uploaded
                      </p>
                    )}
                  </div>
                </div>

                <input
                  type="file"
                  id={`upload-${requirement.id}`}
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, requirement)}
                  multiple
                  accept="*/*"
                />
                <label 
                  htmlFor={`upload-${requirement.id}`}
                  className="cursor-pointer block"
                >
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium">Click to upload</p>
                    <p className="text-xs text-muted-foreground mt-1">Max file size: 10MB</p>
                  </div>
                </label>

                {/* Show uploaded files for this requirement */}
                {uploadedDocuments
                  .filter(doc => doc.requirementId === requirement.id)
                  .map((doc, index) => {
                    const globalIndex = uploadedDocuments.indexOf(doc);
                    return (
                      <div 
                        key={globalIndex}
                        className="flex items-center justify-between p-3 bg-white border rounded-lg mt-2"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <p className="text-sm font-medium truncate">{doc.file.name}</p>
                          <span className="text-xs text-muted-foreground flex-shrink-0">
                            {(doc.file.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                        <button
                          onClick={() => removeDocument(globalIndex)}
                          className="ml-2 p-1 hover:bg-muted rounded transition-colors flex-shrink-0"
                          type="button"
                        >
                          <X className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
