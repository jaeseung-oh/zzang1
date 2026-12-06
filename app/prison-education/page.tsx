import type { Metadata } from "next";
import PrisonEducationRedesign from "@/app/components/prison-education-redesign";

export const metadata: Metadata = {
  title: "수용자 교육 안내 | 리셋 재범방지교육센터",
  description: "수용자가 교육자료를 직접 학습하고 학습서류를 작성하는 자료 기반 비대면 재범방지교육 과정입니다.",
  alternates: { canonical: "/prison-education/" },
};

export default function PrisonEducationPage() {
  return <PrisonEducationRedesign />;
}
