import type { Metadata } from "next";
export const metadata:Metadata={title:"심리상담 | 리셋 재범방지교육센터",robots:{index:false,follow:false,nocache:true}};
export default function CounselingLayout({children}:{children:React.ReactNode}){
  return <div className="counseling-page">{children}</div>;
}
