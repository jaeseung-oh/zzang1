export type ButtonVariant = "primary" | "secondary" | "darkPrimary" | "darkSecondary" | "outline" | "danger" | "warning";
export type ButtonSize = "sm" | "md" | "lg";

export const buttonBase =
  "inline-flex cursor-pointer items-center justify-center font-semibold shadow-sm transition-all duration-200 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/20 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:shadow-none";

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "border border-[#2563EB] bg-[#2563EB] !text-white shadow-[0_6px_18px_rgba(37,99,235,0.16)] hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:!text-white hover:shadow-[0_10px_24px_rgba(37,99,235,0.20)] disabled:border-gray-300 disabled:bg-gray-300 disabled:!text-gray-700",
  secondary: "border border-[#B9C8DA] bg-white !text-[#172C46] shadow-none hover:border-[#2563EB] hover:bg-[#EEF4FF] hover:!text-[#172C46] disabled:border-gray-300 disabled:bg-gray-100 disabled:!text-gray-500",
  darkPrimary: "border border-[#2563EB] bg-[#2563EB] !text-white shadow-[0_6px_18px_rgba(37,99,235,0.16)] hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:!text-white hover:shadow-[0_10px_24px_rgba(37,99,235,0.20)] disabled:border-gray-300 disabled:bg-gray-300 disabled:!text-gray-700",
  darkSecondary: "border border-[#B9C8DA] bg-white !text-[#172C46] shadow-none hover:border-[#2563EB] hover:bg-[#EEF4FF] hover:!text-[#172C46] disabled:border-gray-300 disabled:bg-gray-100 disabled:!text-gray-500",
  outline: "border border-[#B9C8DA] bg-white !text-[#172C46] shadow-none hover:border-[#2563EB] hover:bg-[#EEF4FF] hover:!text-[#172C46] disabled:border-gray-300 disabled:bg-gray-100 disabled:!text-gray-500",
  danger: "border border-red-700 bg-red-600 !text-white shadow-[0_6px_18px_rgba(185,28,28,0.14)] hover:border-red-800 hover:bg-red-700 hover:!text-white disabled:border-gray-300 disabled:bg-gray-300 disabled:!text-gray-700",
  warning: "border border-[#2563EB] bg-[#2563EB] !text-white shadow-[0_6px_18px_rgba(37,99,235,0.16)] hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:!text-white hover:shadow-[0_10px_24px_rgba(37,99,235,0.20)] disabled:border-gray-300 disabled:bg-gray-300 disabled:!text-gray-700",
};

export const buttonSizes: Record<ButtonSize, string> = {
  sm: "min-h-10 rounded-[10px] px-4 py-2 text-sm",
  md: "min-h-12 rounded-[10px] px-5 py-3 text-sm",
  lg: "min-h-[52px] rounded-[10px] px-6 py-4 text-base",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className = "") {
  return [buttonBase, buttonVariants[variant], buttonSizes[size], className].filter(Boolean).join(" ");
}

export const selectableCardClass =
  "cursor-pointer rounded-[14px] border border-[#D9E1EB] bg-white text-left text-[#253247] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#B9C8DA] hover:bg-[#F5F7FA] hover:!text-[#172C46] hover:shadow-[0_10px_30px_rgba(23,44,70,0.08)] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2";

export const selectedCardClass =
  "cursor-pointer rounded-[14px] border border-[#2563EB] bg-[#DCE7F5] text-left !text-[#172C46] shadow-[0_10px_30px_rgba(37,99,235,0.12)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#1D4ED8] hover:bg-[#DCE7F5] hover:!text-[#172C46] hover:shadow-[0_12px_34px_rgba(37,99,235,0.16)] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2";
