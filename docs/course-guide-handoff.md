# 리셋재범방지교육센터 작업 인계

기준 작업공간은 `jaeseung-try-2`이고 기존 Git 기준점은 `main`의 `6f0f8ea`입니다. 소스 묶음은 이 시점의 로컬 작업 트리를 담으며, 이 작업 전에 작업공간에 있던 소스 변경도 포함합니다.

## 반영 사항

- 홈페이지 PC·모바일 교육과정 목록에서 기존 순서와 링크를 사용합니다. 화면에는 기업범죄와 준법의식 교육을 지정된 표시명으로 표기합니다.
- 21개 과정의 상세 안내를 PC 마우스 오버와 키보드 포커스에서 커스텀 툴팁으로 표시합니다. 과정명, 툴팁 문구와 사건유형 설정은 `lib/course/public-course-guide.ts`에서 관리합니다.
- 지정된 10개 과정의 대표 사건유형을 기존 ‘이런 분들이 신청합니다’ 첫 문장에 넣었습니다. 문구는 정적 HTML에 포함되고, 기존 메타 설명에는 대표 유형 두 개를 덧붙였습니다.
- 홈페이지 제공서류 갤러리에서 재발방지계획서, 실천계획서, 서약서를 각각 `public/`에 있는 같은 이름의 최종 JPG에 연결했습니다.
- 모바일 홈페이지는 로그인 상태에서 마이페이지 왼쪽에 서류 진위확인 링크를 표시합니다. 빠른 메뉴 순서는 교육과정, 수용자교육, 수강후기, 전문가 칼럼, 전체 메뉴입니다.
- PC 헤더는 기존 데스크톱 헤더가 표시되는 폭에서 최상단 오른쪽에 계정 메뉴를 배치합니다. 비로그인 상태는 로그인·회원가입, 로그인 상태는 서류 진위확인·마이페이지·로그아웃을 표시합니다. 교육 신청하기는 기존 주요 메뉴 줄에 있습니다.

## 작업 파일

| 경로 | 내용 |
| --- | --- |
| `app/page.tsx` | PC 과정 링크와 홈페이지 서류 이미지 연결 |
| `app/components/mobile-course-grid.tsx` | 모바일 과정 표시명과 링크 |
| `app/components/course-guide-link.tsx`, `course-guide-link.module.css` | 툴팁 동작과 스타일 |
| `lib/course/public-course-guide.ts` | 공개 안내 문구와 사건유형 데이터 |
| `app/components/course-detail-redesign.tsx` | 기존 상세페이지 신청 대상 문장에 사건유형 추가 |
| `app/courses/[slug]/page.tsx` | 대표 사건유형 메타 설명 |
| `app/components/global-site-header.tsx`, `auth-nav.tsx` | 모바일 빠른 메뉴·진위확인과 PC 계정 띠 |
| `app/globals.css` | 로그인 후 진위확인 링크가 있는 좁은 모바일 헤더 배치 |
| `public/재발방지계획서 최종.jpg`, `public/실천계획서 최종.jpg`, `public/서약서 최종.jpg` | 사용자 제공 예시 이미지 |

## 다른 컴퓨터에서 프리뷰 열기

압축을 별도 폴더에 풀고 Node.js 22를 사용합니다. 로컬 환경 파일은 필요한 경우 승인된 안전한 경로에서 받아 설정합니다. 공개 화면과 브라우저 동작은 정적 프리뷰에서 확인할 수 있습니다.

```sh
npm ci
npm test
npm run build
python3 -m http.server 3000 --directory out
```

브라우저에서 `http://localhost:3000/`을 엽니다. 결제와 수강 기록이 필요한 검증은 테스트 계정과 테스트 환경에서 수행합니다.

현재 프리뷰는 작업공간 접근 권한이 있는 계정에서 열 수 있습니다. [작업공간 프리뷰](https://3004-firebase-jaeseung-try-2-1773832533295.cluster-cd3bsnf6r5bemwki2bxljme5as.cloudworkstations.dev/)

## 검증 및 남은 확인

- 최종 Next.js 정적 빌드와 타입 검사 성공. 회귀 테스트 261개 통과.
- Chromium에서 21개 과정의 마우스 오버와 이탈, 키보드 포커스 및 Escape, PC 클릭, 모바일 한 번 터치를 검증했습니다. PC와 모바일의 갤러리에서 최종 JPG 3개의 확대 화면을 확인했습니다.
- 변경 전 빌드와 21개 과정의 경로, H1, 메타 제목, canonical, 가격, 구매 링크를 대조했습니다. 지정된 10개 과정의 대표 사건유형 문장과 메타 설명은 정적 HTML에서 확인했습니다. sitemap.xml과 robots.txt는 기존 파일과 동일합니다.
- `tmp-screenshots/course-guide/`의 사건유형 카드 캡처는 이전 버전 화면입니다. 로그인 상태 화면은 실제 계정 대신 브라우저에서 가상 로그인 상태를 재현해 PC와 모바일 320px·390px에서 확인했습니다.
- 운영 배포는 정적 코드와 경로 연결을 변경했습니다. 운영 데이터 작업 이력 없음. 회원가입·로그인·결제·수강·진도·수료증과 광고 추적 구현 파일에는 이 작업으로 인한 변경 없음.
- 실제 기존 발급번호로 일반 문서 조회를 확인했습니다. 결제·수강·수료증 발급·광고 전환의 실서비스 연동은 별도 테스트 환경에서 확인해야 합니다.
- 기존 작업공간 프리뷰는 권한이 있는 계정으로 접근합니다. 다른 컴퓨터에서는 위 명령으로 프리뷰를 다시 실행할 수 있습니다.

## 운영 배포

- 운영 범위는 홈페이지, 21개 과정 상세 경로와 서류 진위확인 페이지입니다. 다른 운영 페이지는 기존 배포가 제공합니다.
- Pages 정적 소스는 `668d1ce1.zzang1.pages.dev`입니다. Worker `resetedu-home-card-release`의 운영 버전은 `164d4236-4b31-408f-a155-fbc4abcf1ef0`입니다. 직전 버전은 `ff8c5d8e-c55f-4aa8-aadf-c9e6cb07ae3b`입니다.
- `releases/home-cards/worker.js`와 `wrangler.toml`이 정적 릴리스의 경로를 연결합니다. `RESETEDU_RELEASE_ASSET_PREFIX=/__course-guide-release`로 빌드하면 정적 파일이 독립 경로를 사용하고 운영 중인 푸터 링크 구성을 적용합니다.
- 일반 및 과거 발급번호 조회는 `releases/home-cards/verify-issued-document.js`를 엔트리로 사용한 `issued-document-lookup` Worker 버전 별칭에서 처리합니다. 인증·결제 Worker의 운영 버전은 그대로입니다. 수용자교육은 기존 수용자교육 조회를 사용합니다.
