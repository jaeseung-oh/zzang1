# 전문가 칼럼 운영 연결

칼럼 목록·상세·홈 노출·사이트맵·RSS는 Next.js 정적 빌드에서 같은 공개 칼럼 목록을 사용한다. 공개 사이트에는 비공개 또는 임시저장 원문을 빌드 산출물로 내보내지 않는다.

1. 미리보기에서는 운영 장부와 분리된 Supabase 프로젝트에 `supabase-expert-columns.sql`을 적용한다. 마이그레이션은 새 테이블과 인덱스만 생성한다. 공개 역할의 직접 읽기·쓰기는 차단되고 Worker만 서비스 역할로 연결한다.
2. 승인된 Worker 환경에 `COLUMN_SUPABASE_URL`과 `COLUMN_SUPABASE_SERVICE_ROLE_KEY`를 연결한다. API는 기존 Firebase 관리자 권한을 적용한다. 실제 발행을 검증할 때는 그 환경의 소스 브랜치만 빌드하는 Pages Deploy Hook을 만들고 Worker 시크릿 `COLUMN_DEPLOY_HOOK`에 연결한다.
3. 같은 Pages 환경에서 빌드용 `COLUMN_BUILD_API_URL`과 요청 시 공개 상태를 확인하는 `COLUMN_PUBLIC_API_URL`을 같은 Worker의 `/api/columns`로 설정한다. 빌드 훅의 브랜치에 이 기능의 소스가 포함돼 있어야 저장 후 자동 빌드가 적용된다. Preview와 Production의 설정 값을 각각 검증한다.
4. 관리자 등록·수정 후 Pages 빌드 성공과 목록·고유 URL·사이트맵을 확인한다. 발행 상태 변경 시 공개 페이지는 새 정적 배포에 반영된다. 공개 상태 확인이 연결된 Pages는 예전 상세 파일이 남아 있어도 비공개 및 임시저장 URL에 404를 반환한다.
5. 이미지 파일은 `public/images/`에 등록하고 관리 화면에서 경로와 대체 텍스트를 입력한다. 본문 이미지는 폼에서 안내하는 이미지 문법을 사용한다.

## 운영 반영 확인

운영 도메인의 라우터는 검증된 고정 Pages 배포를 사용한다. Deploy Hook 응답은 빌드 요청 접수로 기록한다. 공개 도메인 반영은 [운영 릴리스 절차](release-runbook.md)의 고정 배포 프리뷰, HTML·RSC·자산 검사와 라우터 승격을 거친다. 최신 Pages 별칭을 자동으로 따라가면 관리자와 결제에서 사용하는 원본 및 일반 페이지의 자산 버전이 섞일 수 있다.

공개 API가 200을 반환하고 저장소 연결이 확인된 환경에서 신규 발행, 글 수정, 비공개 전환을 각각 검증한다. 공개 상세 URL, 목록, `/sitemap.xml`, `/rss.xml`이 같은 공개 상태를 표시해야 한다. 상세페이지의 요청 시점 공개 상태 확인과 별도로, 이전 배포의 정적 목록·사이트맵·RSS에는 이전 내용이 남을 수 있다. 비공개 전환의 완료는 공개 도메인에서 네 곳을 확인한 시점으로 기록한다.

## 검색 노출 회귀 검사

- 과정 상세의 정적 경로와 사이트맵은 `platformCourseCategories`에서 생성한다. 새 공개 안내 페이지는 해당 페이지의 대표 URL과 `app/sitemap.ts`를 함께 갱신한다.
- `npm test`는 과정 전체 포함, 발행 상태 필터, 대표 URL, RSS 본문 및 인코딩을 확인한다. Pages 준비 단계의 `npm run test:browser`는 실제 XML, 과정·칼럼 상세 응답과 canonical을 데스크톱·모바일로 확인한다.
- Google Search Console의 사이트맵과 네이버 서치어드바이저의 사이트맵에는 `https://resetedu.kr/sitemap.xml`을 사용한다. 네이버 RSS에는 `https://resetedu.kr/rss.xml`이 운영에서 200을 반환하고 발행 항목이 있을 때 제출한다.

`NEXT_PUBLIC_COLUMN_EDITOR_DEMO=1`은 localhost와 격리된 `*.zzang1.pages.dev` 브라우저의 관리자 화면 데모에만 사용한다. 데이터는 해당 탭의 세션 저장소에 보관된다. 이 설정 없이 빌드하면 기존 관리자 인증을 사용한다. 운영에서 Google 및 네이버의 기존 설정값도 유지한다.
