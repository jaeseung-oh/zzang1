"use client";

import { useState } from "react";
import SampleImage, { type Sample } from "@/app/components/home/sample-image";
import home from "@/app/components/home/home.module.css";
import styles from "./materials-gallery.module.css";

export type MaterialsCase = { slug: string; name: string; certificateTitle: string };
type Item = { title: string; description: string; when: string; sample?: Sample };

// Copies made by scripts/build-home-images.mjs; the original opens in the dialog.
const shared = (title: string, file: string, original: string, width: number, height: number): Sample =>
  ({ title, src: `/images/home/${file}.webp`, original: encodeURI(original), alt: `${title} 견본`, width, height });

const AFTER_PAYMENT = "결제 후 바로 쓰고 뽑아요";
const AFTER_LESSONS = "강의를 모두 들으면 나와요";
const AFTER_COUNSELING = "상담과 검토가 끝난 뒤 받아요";

function getPlans(course: MaterialsCase): { name: string; lead: string; items: Item[] }[] {
  // This case type's own documents (scripts/build-course-images.mjs).
  const own = (title: string, name: string, width = 720, height = 1018): Sample => {
    const src = `/images/course-samples/${course.slug}-${name}.webp`;
    return { title, src, original: src, alt: `${course.name} ${title} 견본`, width, height };
  };
  return [
    {
      name: "기본 수료과정",
      lead: "교육을 마친 사실을 증명하는 수료증과, 앞으로의 계획을 직접 쓰는 서류 3가지예요.",
      items: [
        { title: "교육 수료증", description: `${course.certificateTitle}입니다. 이름, 생년월일, 교육과정명, 수료일자, 발급번호와 기관 직인이 들어가요.`, when: AFTER_LESSONS, sample: own("교육 수료증", "certificate", 480, 691) },
        { title: "재발방지계획서", description: "왜 그런 일이 있었는지, 위험한 상황에서 어떻게 막을지를 구체적으로 써요.", when: AFTER_PAYMENT, sample: own("재발방지계획서", "plan") },
        { title: "실천계획서", description: "교육에서 배운 내용을 생활에서 어떻게 지킬지 행동으로 적어요.", when: AFTER_PAYMENT, sample: own("실천계획서", "action") },
        { title: "서약서", description: "같은 일을 반복하지 않겠다는 다짐을 정리하고 서명해요. 그림은 음주운전 서약서예요.", when: AFTER_PAYMENT, sample: shared("서약서", "sample-pledge", "/서약서 최종.jpg", 560, 719) },
      ],
    },
    {
      name: "심화이수과정",
      lead: "기본 수료과정 자료를 모두 받고, 아래 5가지를 더 받아요.",
      items: [
        { title: "교육이수 상세내역서", description: "어떤 강의에서 무엇을 배웠는지 장별로 자세히 적혀 나와요. 수료증만으로 부족한 교육 내용을 보여 줍니다.", when: AFTER_LESSONS, sample: own("교육이수 상세내역서", "detail") },
        { title: "인지행동기반 재발방지교육 이수증", description: "생각, 감정, 행동의 연결을 살피고 행동을 멈추는 방법을 배운 사실을 따로 증명해요.", when: AFTER_LESSONS, sample: shared("인지행동기반 재발방지교육 이수증", "sample-cbt-certificate", "/images/인지행동이수증 샘플.png", 502, 726) },
        { title: "준법의식 교육 수료증", description: "법을 지키는 기준과 책임을 배우는 교육을 마친 사실을 증명해요.", when: AFTER_LESSONS, sample: shared("준법의식 교육 수료증", "sample-legal-compliance", "/images/준법의식교육수료증.png", 560, 815) },
        { title: "교육소감문", description: "교육을 받고 느낀 점과 앞으로의 실천을 직접 써요. 작성 안내와 예시를 함께 드려요.", when: AFTER_PAYMENT, sample: shared("교육소감문", "sample-essay", "/images/교육소감문.jpg", 560, 698) },
        { title: "반성문 자기점검 및 작성 참고자료", description: "사건유형별 가상 사례를 참고해 내 행동과 책임을 스스로 점검하고, 반성문에 쓸 내용을 정리해요.", when: AFTER_PAYMENT },
      ],
    },
    {
      name: "심리상담 종합과정",
      lead: "심화이수과정 자료를 모두 받고, 상담을 바탕으로 쓴 서류와 매일 쓰는 기록지를 더 받아요.",
      items: [
        { title: "상담의견서", description: "서면이나 전화 상담에서 확인한 실제 상황, 생활환경, 재범방지 노력을 한 사람 한 사람에 맞춰 적어요.", when: AFTER_COUNSELING, sample: shared("상담의견서", "sample-counseling-opinion", "/images/심리상담의견서 샘플.png", 497, 727) },
        { title: "기관탄원서", description: "교육과 상담에서 확인한 변화와 노력, 앞으로의 실천계획을 바탕으로 센터가 써 드려요.", when: AFTER_COUNSELING, sample: shared("기관탄원서", "sample-petition", "/images/기관탄원서 샘플.png", 487, 692) },
        { title: "재범방지 실천·성찰 일일기록지", description: "매일 돌아본 내용과 실천한 일을 날짜별로 적고 A4로 정리해요. 그림은 가상으로 쓴 예시예요.", when: "결제 후 날마다 쓰고 뽑아요", sample: shared("재범방지 실천·성찰 일일기록지", "sample-daily-record", "/images/document-samples/daily-reflection-sample.svg", 560, 792) },
      ],
    },
  ];
}

// Every document of every plan with a picture and what it is for. The chosen case type changes the
// pictures of this page only; it is not stored, put in the address or sent anywhere.
export default function MaterialsGallery({ cases }: { cases: MaterialsCase[] }) {
  const [slug, setSlug] = useState(cases[0].slug);
  const course = cases.find((item) => item.slug === slug) ?? cases[0];
  return (
    <section id="materials" className={`${home.home} ${styles.gallery}`} aria-labelledby="materials-title">
      <div className={home.inner}>
        <h2 id="materials-title" className={home.title}>과정별로 받는 자료를 모두 보여 드려요</h2>
        <p className={home.lead}>실제로 나오는 서류의 견본이에요. 그림을 누르면 크게 볼 수 있어요.</p>
        <div className={styles.picker}>
          <label htmlFor="materials-case">내 사건을 고르면 그 사건의 서류로 바뀌어요</label>
          <select id="materials-case" value={slug} onChange={(event) => setSlug(event.target.value)}>
            {cases.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </div>
        {getPlans(course).map((plan) => (
          <section key={plan.name} className={styles.plan}>
            <h3>{plan.name}</h3>
            <p className={styles.planLead}>{plan.lead}</p>
            <ul className={plan.items.length === 4 ? `${styles.items} ${styles.four}` : styles.items}>
              {plan.items.map((item) => (
                <li key={item.title}>
                  {item.sample
                    ? <SampleImage key={item.sample.src} sample={item.sample} className={styles.picture} />
                    : <div className={styles.noPicture}>견본 그림은 공개하지 않아요. 결제 후 내 강의실에서 볼 수 있어요.</div>}
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                  <p className={styles.when}>{item.when}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className={styles.note}>견본의 이름, 날짜, 발급번호는 예시예요. 실제 서류에는 본인의 정보와 수강 기록이 들어갑니다. 준법의식 교육을 신청하면 준법의식 교육 수료증이 기본 수료증이라 따로 더해지지 않아요.</p>
      </div>
    </section>
  );
}
