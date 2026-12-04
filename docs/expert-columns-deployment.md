# 전문가 칼럼 운영 연결

칼럼 목록·상세·홈 노출·사이트맵은 Next.js 정적 빌드에서 같은 공개 칼럼 목록을 사용한다. 공개 사이트에는 비공개 또는 임시저장 원문을 빌드 산출물로 내보내지 않는다.

1. 미리보기에서는 운영 장부와 분리된 Supabase 프로젝트에 `supabase-expert-columns.sql`을 적용한다. 마이그레이션은 새 테이블과 인덱스만 생성한다. 공개 역할의 직접 읽기·쓰기는 차단되고 Worker만 서비스 역할로 연결한다.
2. 승인된 Worker 환경에 `COLUMN_SUPABASE_URL`과 `COLUMN_SUPABASE_SERVICE_ROLE_KEY`를 연결한다. API는 기존 Firebase 관리자 권한을 적용한다. 실제 발행을 검증할 때는 그 환경의 소스 브랜치만 빌드하는 Pages Deploy Hook을 만들고 Worker 시크릿 `COLUMN_DEPLOY_HOOK`에 연결한다.
3. 같은 Pages 환경에서 빌드용 `COLUMN_BUILD_API_URL`과 요청 시 공개 상태를 확인하는 `COLUMN_PUBLIC_API_URL`을 같은 Worker의 `/api/columns`로 설정한다. 빌드 훅의 브랜치에 이 기능의 소스가 포함돼 있어야 저장 후 자동 빌드가 적용된다. Preview와 Production의 설정 값을 각각 검증한다.
4. 관리자 등록·수정 후 Pages 빌드 성공과 목록·고유 URL·사이트맵을 확인한다. 발행 상태 변경 시 공개 페이지는 새 정적 배포에 반영된다. 공개 상태 확인이 연결된 Pages는 예전 상세 파일이 남아 있어도 비공개 및 임시저장 URL에 404를 반환한다.
5. 이미지 파일은 `public/images/`에 등록하고 관리 화면에서 경로와 대체 텍스트를 입력한다. 본문 이미지는 폼에서 안내하는 이미지 문법을 사용한다.

`NEXT_PUBLIC_COLUMN_EDITOR_DEMO=1`은 localhost와 격리된 `*.zzang1.pages.dev` 브라우저의 관리자 화면 데모에만 사용한다. 데이터는 해당 탭의 세션 저장소에 보관된다. 이 설정 없이 빌드하면 기존 관리자 인증을 사용한다. 운영에서 Google 및 네이버의 기존 설정값도 유지한다.
