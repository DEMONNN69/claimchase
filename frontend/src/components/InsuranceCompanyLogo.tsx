type InsuranceCompanyLogoProps = {
  name: string;
  logoUrl?: string | null;
  className?: string;
};

export function InsuranceCompanyLogo({ name, logoUrl, className = "" }: InsuranceCompanyLogoProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join("");

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={`object-contain bg-white ${className}`}
      />
    );
  }

  return (
    <div className={`flex items-center justify-center bg-[#E8F1EB] text-[#1B6B47] font-bold ${className}`}>
      {initials || "CO"}
    </div>
  );
}
