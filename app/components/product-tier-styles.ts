export type ProductTier = "basic" | "advanced" | "counseling";

export const productTierCardClass: Record<ProductTier, string> = {
  basic: "border border-[#D9E1EB] bg-white text-[#253247] shadow-[0_8px_28px_rgba(23,44,70,0.06)]",
  advanced:
    "border-2 border-[#2563EB] border-t-4 bg-white text-[#253247] shadow-[0_10px_30px_rgba(37,99,235,0.10)]",
  counseling:
    "border border-[#9FB2C7] border-t-4 bg-white text-[#253247] shadow-[0_8px_28px_rgba(23,44,70,0.07)]",
};

export const productTierTitleClass: Record<ProductTier, string> = {
  basic: "text-[#52657A]",
  advanced: "font-[750] text-[#172C46]",
  counseling: "text-[#172C46]",
};

export const productTierPriceClass: Record<ProductTier, string> = {
  basic: "text-[#253247]",
  advanced: "font-extrabold text-[#172C46]",
  counseling: "text-[#172C46]",
};

export const productTierDescriptionClass: Record<ProductTier, string> = {
  basic: "text-[#52657A]",
  advanced: "text-[#52657A]",
  counseling: "text-[#52657A]",
};

export const productTierButtonClass: Record<ProductTier, string> = {
  basic: "border border-[#B9C8DA] bg-white !text-[#172C46] hover:border-[#2563EB] hover:bg-[#EEF4FF]",
  advanced: "border border-[#2563EB] bg-[#2563EB] !text-white hover:bg-[#1D4ED8]",
  counseling: "border border-[#2563EB] bg-[#2563EB] !text-white hover:bg-[#1D4ED8]",
};

export function selectedTierClass(selected: boolean) {
  return selected
    ? "!border-[#2563EB] !bg-[#DCE7F5] ring-[3px] ring-[#2563EB]/25 ring-offset-2 ring-offset-[#F5F7FA]"
    : "";
}
