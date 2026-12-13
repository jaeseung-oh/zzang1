import type { Metadata } from "next";
import CourseApplicationPage from "../../course-application/CourseApplicationPage";

export const metadata: Metadata = {
  title: "수강권 신청 | 리셋 재범방지교육센터",
  description: "선택한 온라인 재범방지교육 과정과 수강권 유형을 확인하고 신청하는 페이지",
};

export default function Page() {
  return <CourseApplicationPage />;
}
