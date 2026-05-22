import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  inverted?: boolean;
  className?: string;
}

export function BrandLogo({ size = "md", inverted = false, className }: BrandLogoProps) {
  const heightMap = {
    sm: "28px",
    md: "36px",
    lg: "52px",
    xl: "80px",
  };

  if (inverted) {
    return (
      <img
        src={logo}
        alt="AmicusClaims AI"
        className={cn(className)}
        style={{ height: heightMap[size], width: "auto", display: "inline-block", filter: 'brightness(0) invert(1)', objectFit: 'contain', objectPosition: 'left' }}
      />
    );
  }

  return (
    <img
      src={logo}
      alt="AmicusClaims AI"
      className={cn(className)}
      style={{ height: heightMap[size], width: "auto", display: "inline-block" }}
    />
  );
}