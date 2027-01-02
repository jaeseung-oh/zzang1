# ResetEdu production release records

Use this register for changes to `resetedu.kr`. A record should identify the exact source, artifact, active route, test evidence and rollback target for each deployment.

## Release entry

| Field | Record |
| --- | --- |
| Deployment time | UTC timestamp with date, or pending |
| Source | Full Git SHA, branch and release tag for each target |
| Scope | Purpose, changed files and excluded pending work |
| Build | Command, public build settings, artifact location or manifest and checksum |
| Pages | Project, production or fixed deployment ID, and public routes |
| Workers | Name, active version ID, traffic share and alias mapping where applicable |
| Tests | Commands, outcomes and checks requiring a live transaction or external approval |
| Rollback | Previous IDs, pinned Pages origins, aliases, rollback sequence and verification |
| Production verification | Current status, timestamp and observed routes or bundle fingerprints |

## 2027-01-02 Plan comparison cards on the home page (general jan02plan)

| Field | Record |
| --- | --- |
| Time | Router promote 2027-01-02 08:57:24 UTC (deployment `1fcf7e2d-edbc-419a-8c32-b2236cb0d8a0`). Claude Code, explicit user request. |
| Source | General Pages `94a160d70dc5de6782fba109288d20efe4a26544`, router config `99dea8f`, branch `home-redesign`, clean clone. |
| Scope | Plan step of the home page picker; three GA4 events; the GA4 purchase item of drug-addiction-premium is named under its plan. Prices, product IDs, payment and ad conversions unchanged. |
| Build | `prepare-pages --general-release-id jan02plan`, Node 22.21.1, browser 324 passed, 0 failed, 0 flaky, 0 skipped. Artifact SHA-256 `49072c27a0aefa10619451888d8c9cdb135372457fb99b91a52940dcc01fda68`. |
| Pages | `https://ba215a2b.zzang1.pages.dev` (`ba215a2b-1110-486e-8225-4fa67d511bfe`). Production alias `4c92e156` unchanged. |
| Workers | Router `51033c6e-5e19-4a21-8b69-a27f29884dc7` 100%. API Worker unchanged. |
| Tests | Static 560 passed. Live: 45 of 45 sitemap URLs 200; 360, 390, 768 and 1280px without overflow; the three plans lead to the matching order; `audit-live-routes.mjs` exit 0. |
| Rollback | Router `--promote-version 8cd55306-4127-4cee-9cce-458710c09f61` (jan02share). |

## 2027-01-02 Share images, more reviews, course menu, Naver guide (general jan02share)

| Field | Record |
| --- | --- |
| Time | Router promote 2027-01-02 06:08:36 UTC (deployment `b3fe23c9-4890-4872-9487-d5ccafab8576`). Claude Code, user request under the standing delivery directive. |
| Source | General Pages `600b31f197c11134e3536c3363c21d62c40c6261`, router code and config `5abbafc`, branch `home-redesign`, clean clone. |
| Scope | One share image per page that survives a square crop; home reviews newest first, up to 16; course menu in the header; breadcrumb names, course list data and the Naver blog as channel. The router adds the share image tags to the pinned `/prison-education/`. Titles, descriptions, course text, payment, certificates and stored records unchanged. |
| Build | `prepare-pages --general-release-id jan02share`, Node 22.21.1, browser 312 passed, 0 failed, 0 flaky, 0 skipped. Artifact SHA-256 `19aef5d1b64fbdb8f21f7975b8fe24b3e113cfa059af130308bab377312f3f67`. |
| Pages | `https://a8b7a5c1.zzang1.pages.dev` (`a8b7a5c1-a8f9-4295-9d82-8bc4efa14f02`). Production alias `4c92e156` unchanged. |
| Workers | Router `8cd55306-4127-4cee-9cce-458710c09f61` 100%. API Worker `55a97574` unchanged. |
| Tests | Static 559 passed. Live as Yeti: 45 of 45 sitemap URLs 200 with one og:image; 38 share images 200. Live browser: reviews 3 then 7, menu 21 courses, no page errors. `audit-live-routes.mjs` exit 0. |
| Rollback | Router `--promote-version a684eafe-48d4-44c7-a2b1-3cacfeba0169` (dec30macro). |

## 2026-12-29 Search word 업무방해매크로 (general dec30macro)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-29 17:26:25 UTC (deployment `bec9a88b-6877-4b2e-be51-7f1f00cc1213`). Claude Code, user approval ("응 다해"). |
| Source | General Pages `e8fb9f5c6b248a089f64eb892c5b31ab9dd85c97`, router config `8a50cd9`, branch `home-redesign`, clean clone. |
| Scope | `lib/course/course-search-terms.ts`: 업무방해매크로 and 매크로업무방해 lead to the digital crime course. Nothing else changed for visitors. |
| Build | `prepare-pages --general-release-id dec30macro`, Node 22.21.1, browser 292 passed, 0 failed, 0 flaky, 0 skipped. Artifact SHA-256 `d943159c07a0d3d910f7a119838cebcec424a44f525c4d79c123a936f860be51`. |
| Pages | `https://55ccb6a2.zzang1.pages.dev` (`55ccb6a2-5863-435e-b0aa-43f7e81feb43`). Production alias `4c92e156` unchanged. |
| Workers | Router `a684eafe-48d4-44c7-a2b1-3cacfeba0169` 100%. API Worker `55a97574` unchanged. |
| Tests | Static 554 passed. Live site with a fictional member and local fakes: 28 of 28 passed. `audit-live-routes.mjs` exit 0. |
| Rollback | Router `--promote-version 729fe432-f8c3-4296-b060-6963b8897b1f` (dec29body). |

## 2026-12-29 Full-text documents with guidance per case, home search (general dec29body)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-29 15:08:49 UTC (deployment `3246ee28-77c1-4875-aee8-4616f4d46fc2`). Claude Code, user approval ("지금까지 내가 시킨것들 이상없으면 바로바로 배포해"). |
| Source | General Pages `fbd6f64a9b7aaaa70f15efeecc762577fe47e659`, router config `045f750`, branch `home-redesign`, clean clone. |
| Scope | `/prevention-documents/`: the form to hand in carries the existing full text without its notes, places to write inside the text with guidance for each of 21 case types, blanks filled in on the screen, editable sentences. Home: search box for case names, change section in two columns. Certificates, payment, prices and stored records unchanged. |
| Build | `prepare-pages --general-release-id dec29body`, Node 22.21.1, browser 286 passed, 0 failed, 0 flaky, 0 skipped. Artifact SHA-256 `e00a4392bdb5110aae60c97e0af4d0f6275dd24941d3e4aacdd8e85656565cfa`. |
| Pages | `https://df29d1dd.zzang1.pages.dev` (`df29d1dd-780e-454a-9567-5d1cd6d4afda`). Production alias `4c92e156` unchanged. |
| Workers | Router `729fe432-f8c3-4296-b060-6963b8897b1f` 100%. API Worker `55a97574` unchanged. |
| Tests | Static 552 passed. Live site with a fictional member and local fakes: 139 of 140 passed, one stall traced to the test fake; sign-up, order, payment and member access 54 of 54; courses given by hand 96 of 96 after the fake was corrected (4 of 48 stalled before). `audit-live-routes.mjs` exit 0. |
| Rollback | Router `--promote-version 74ea0c57-78b2-4b9f-8da1-e81154296999` (dec29form). |

## 2026-12-29 Change section on the home page, forms to hand in (general dec29form)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-29 13:36:57 UTC (deployment `2c4447a4-28a5-4a9f-8798-a6da24a89562`). Claude Code, user approval ("이상없으면 바로 다 배포해"). |
| Source | General Pages `ec38d855ce7572f29a981e3e5ccdb29aaa642928`, router config `fa88cff`, branch `home-redesign`, clean clone. |
| Scope | Home hero wording and change section. `/prevention-documents/`: form to hand in, ruled sheet and marked example for the three written documents of 21 case types. Certificates, payment, prices and stored records unchanged. |
| Build | `prepare-pages --general-release-id dec29form`, Node 22.21.1, browser 243 passed, 1 passed on retry, 0 failed, 0 skipped. Artifact SHA-256 `7bc09b118ebb1f1be3338f49216aecbd1fb62f9e0f58f38f954373c650958272`. |
| Pages | `https://35f92a2a.zzang1.pages.dev` (`35f92a2a-9dda-48d8-82c6-098aef180510`). Production alias `4c92e156` unchanged. |
| Workers | Router `74ea0c57-78b2-4b9f-8da1-e81154296999` 100%. API Worker `55a97574` unchanged. |
| Tests | Static 545 passed. Live site with a fictional member and local fakes: 74 of 74 passed. `audit-live-routes.mjs` exit 0. |
| Rollback | Router `--promote-version 50147b82-22e6-4cf3-b45d-6caab1239f25` (dec29pay). |

## 2026-12-29 Slogan on the home page, payment window opens at once (API and general dec29pay)

| Field | Record |
| --- | --- |
| Time | API Worker promote 2026-12-29 10:12:44 UTC (deployment `6ef7d11f-c715-429e-b7fd-8641b0182f56`), router promote 10:16:50 UTC (deployment `3f59e5e9-5584-4941-b15b-cb4a9f748fab`). Claude Code, user approval ("응 제대로 확인하고 오류 없으면 바로 배포해"). |
| Source | General Pages and API Worker `140dcea208ec484c85b281e86185a3393c67074f`, router config `b88b446`, branch `home-redesign`, clean clone. |
| Scope | Home hero slogan and description. `/checkout/order/`: PortOne SDK loaded before the press, guidance after 8 seconds, status check of an unseen payment before another, support number under the button. API Worker: parallel reads and logs after the response in order creation, new `portone-status`, `attempt-event`, `admin/payment-attempts`, `admin/paid-without-access`. `/admin/payment-attempts/` served by the general build. Prices, products, terms and stored orders unchanged. Prison Worker, prison checkout and the main admin build not released. |
| Build | `prepare-pages --general-release-id dec29pay`, Node 22.21.1, browser 208 passed, 2 passed on retry, 0 failed, 0 skipped. Artifact SHA-256 `80213cd98140dfbc0a4a27515bc05f761206b065e067c8a4214b3b573d75cbc5`. |
| Pages | `https://2241c2be.zzang1.pages.dev`. Production alias `4c92e156` unchanged. |
| Workers | API Worker `55a97574-8581-4b11-b63e-637259400158` 100%. Router `50147b82-22e6-4cf3-b45d-6caab1239f25` 100%. |
| Tests | Static 540 passed, 0 failed. Order creation with 100 ms per upstream call: 810 ms before, 308 ms after. Press to window call with simulated delays: 1.5 s to 0.7 s, slow phone 3.5 s to 1.3 s. Live pages, fictional member and mocked payment: 44 of 48 passed; the other 4 had a local address written in the check and passed 4 of 4 with the live address. Codex review not done (usage limit). No real payment was made. |
| Rollback | Router `--promote-version 0135ee19-35f2-4a56-bb1c-63be833c6b96` (dec29save) first; the old pages work with the new API Worker. API Worker `--promote-version 9bd0900b-ce2f-4d95-83ae-2721441268cf` only after the router. |

## 2026-12-29 Lesson saves are not dropped on a slow connection (general dec29save)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-29 05:24:16 UTC (deployment `eb35cea4-39cb-41d2-b74e-24496804ebd6`). Claude Code, same user request (audit of similar faults). |
| Source | General Pages `b7d2e352323d860c5c9e90e76861cde643e3c261`, router config `61a2090`, branch `home-redesign`, clean clones. |
| Scope | `/course-room/` only: a pause, the end of a lesson and leaving the page are saved even while an earlier save waits for its answer; a Stream video pause saves at once. API Worker, rules, payment unchanged. |
| Build | `prepare-pages --general-release-id dec29save`, Node 22.21.1, browser 190 passed, 0 flaky, 0 failed. Artifact SHA-256 `cca68ff07bb2ad0cc52b814670bdd67a7df95c5d72994af7848bbd82ab08558d`. |
| Pages | `https://481ab571.zzang1.pages.dev`. Production alias `4c92e156` unchanged. |
| Workers | Router `0135ee19-35f2-4a56-bb1c-63be833c6b96` 100%. API Worker unchanged. |
| Tests | Static 507 passed, 0 failed. The dropped save was reproduced on the dec29done build. Live, mocked data: 14 of 16 passed right after the switch, while some routes still served dec29done; the 2 failed checks passed 12 of 12 once every route served dec29save. 19 of 19 basic courses with a fictional paid member. 14 routes 200. No real member record was read. |
| Rollback | Router `--promote-version e02f713c-0625-4c43-b2c7-c92527d10d6f` (dec29done). |

## 2026-12-29 A finished course stays finished (general dec29done)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-29 04:50:15 UTC (deployment `ccdc5e53-a541-4191-907f-65fcba880a31`). Claude Code, user request to fix and deploy. |
| Source | General Pages `c23900cf7981a59765afb207e7a48bd0fd2df114`, router config `eb8f2ab`, branch `home-redesign`, clean clones. |
| Scope | `/course-room/`: the save timers and the page-exit save use the member's own lesson list (they saved a finished basic course as unfinished for members who joined after 2026-12-01). `/dashboard/`: totals of such records are corrected when every lesson is done; watched lessons are not changed. API Worker, rules, payment unchanged. |
| Build | `prepare-pages --general-release-id dec29done`, Node 22.21.1, browser 187 passed, 1 flaky (passed on retry), 0 failed. Artifact SHA-256 `d3a2137ee2fce0ccfe33bd1658e1f07ff7e96d89562e14b76edf0a4348b701c6`. |
| Pages | `340df9ad-bea8-4dd4-925e-39e4908d451e`. Production alias `4c92e156` unchanged. |
| Workers | Router `e02f713c-0625-4c43-b2c7-c92527d10d6f` 100%. API Worker unchanged. |
| Tests | Static 506 passed, 0 failed, 25 skipped (no local build). The fault was reproduced on the dec27bday build. Codex review of the first version: 2 defects, both fixed before the build. Live pages with a fictional paid member and mocked data: 19 of 19 basic courses. 14 routes 200. No real member record was read. |
| Rollback | Router `--promote-version 7cb359cf-f63a-42ef-890b-5c679837146e` (dec27bday). Brings the fault back. |

## 2026-12-27 Checkout fills in the sign-up birth date (general dec27bday)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-27 13:07:38 UTC (deployment `e866b82c-529b-4509-8cb7-7c59e3640372`). Claude Code, user approval ("응 배포해"). |
| Source | General Pages `6d1bada769102bb0839442d08aa7e876e02a9d25`, router config `2e60dea`, branch `home-redesign`, clean clones. |
| Scope | `/checkout/order/` (`checkout-content.tsx`): the stored birth date is filled in one input; no separate edit and confirm steps. A changed date is saved to the profile when the pay button is pressed and used by that order; an untouched date writes nothing. API Worker, rules, prices and stored data unchanged. |
| Build | `prepare-pages --general-release-id dec27bday`, Node 22.21.1, browser 182 passed, 0 flaky. Artifact SHA-256 `3a2ab41968ae90408bebc7000e653f57e0a4222b165af4253ada417b40259f18`. |
| Pages | `c4737fff-7585-4e01-bf76-d3cbb80405d0`. Production alias `4c92e156` unchanged. |
| Workers | Router `7cb359cf-f63a-42ef-890b-5c679837146e` 100%. API Worker unchanged. |
| Tests | Static 0 failed, 25 skipped (no local build). Codex review: no defects. Live checkout with a fictional member and mocked payment 14/14 (desktop and mobile). 12 routes 200. No real payment was made. |
| Rollback | Router `--promote-version 5c5d2ffe-430a-49cd-ac14-d4cdffab103f` (dec27label). |

## 2026-12-27 Lesson progress label stays inside the screen (general dec27label)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-27 08:04:50 UTC (deployment `6f689177-c76b-4ff2-8b03-4c6fcf179239`). Claude Code, user approval ("응 배포해"). |
| Source | General Pages `7552aae47e4540f73b31b93fcfb12d6c37d481a3`, router config `380a53c`, branch `home-redesign`, clean clones. |
| Scope | `/course-room/`: the "80% 완료 기준" label under the progress bar no longer widens the page with enlarged text (`flow.module.css`, one line). New width tests for four member screens. API Worker, rules, payment and data unchanged. |
| Build | `prepare-pages --general-release-id dec27label`, Node 22.21.1, browser 182 passed, 0 flaky. Artifact SHA-256 `2c718dc66768ef33102f0fb04ed1c584c03834e9aceaa5cfbe922fa00207861b`. |
| Pages | `fb5a06a9-d023-486d-9400-4ecc62b4320b`. Production alias `4c92e156` unchanged. |
| Workers | Router `5c5d2ffe-430a-49cd-ac14-d4cdffab103f` 100%. API Worker unchanged. |
| Tests | Static 504 passed, 0 failed, 25 skipped (no local build). Live pages with a fictional member and mocked data 20/20 (desktop and mobile); before the promotion the same check failed on dec27certs (67px too wide at 200% text). 11 routes 200. |
| Rollback | Router `--promote-version 7816f7ab-45a3-4078-9097-4417a3109b93` (dec27certs). |

## 2026-12-27 Drug course included certificate, issued certificate list (API and general dec27certs)

| Field | Record |
| --- | --- |
| Time | API promote 2026-12-27 05:49:58 UTC (deployment `25a2e825-98c2-4b06-a943-08567012f079`), router promote 06:06:33 UTC (deployment `fb8eb6f5-62db-40e5-811e-3ecab1d7a913`). Claude Code, user approval after the audit report. |
| Source | API Worker and general Pages `e9927636d1e5b898205dc358d205f2f8bf75456c`, router config `db4ddbd`, branch `home-redesign`, clean clones. |
| Scope | `worker.js`: the legal-compliance certificate included in the drug course also reads the progress saved under `drug-addiction-premium` (it was refused after all lessons). `/dashboard/`: the certificates list names the owner and the readable document types, as `firestore.rules` requires (the list was always refused). Payment, webhook, rules and stored data unchanged. |
| Build | `prepare-pages --general-release-id dec27certs`, Node 22.21.1, browser 174 passed, 0 flaky. Artifact SHA-256 `1aef320afe0b1fe212fb63dcaff00ada58bbc042ed49405f74d918d46c240ccf`. |
| Pages | `4de49427-7663-4932-919e-3c34b7498237`. Production alias `4c92e156` unchanged. |
| Workers | API `reset-edu-kakao-auth` `9bd0900b-ce2f-4d95-83ae-2721441268cf` 100%. Router `7816f7ab-45a3-4078-9097-4417a3109b93` 100%. |
| Tests | Static 504 passed, 0 failed, 25 skipped (no local build). Real worker code with fictional data: 82 products, 912 certificate checks, 0 refused wrongly. Rules checked in a local Firestore emulator before the fix. Codex review: no defects. Live pages with a fictional member and mocked data 14/14; 11 routes 200. No real member certificate was issued. |
| Rollback | API `--promote-version 4c80ef7b-abde-440f-9333-6c46925d55d4`; router `--promote-version c6719675-8c6e-4130-8531-091fd2c0963d` (dec27newest). Each brings its fault back. |

## 2026-12-27 My classroom shows the education bought last first (general dec27newest)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-27 05:17:22 UTC (deployment `2ce7be14-d6d8-40c9-8421-7f3470641968`). Claude Code, user request. |
| Source | General Pages `8491e6fc70aabb64430f8d4f531234e2e70cd4d1`, router config `74d12ca`, branch `home-redesign`, clean clones. |
| Scope | `/dashboard/` card order: latest purchase first (advanced courses were always first); courses of one payment stay together. API Worker, rules, payment and data unchanged. |
| Build | `prepare-pages --general-release-id dec27newest`, Node 22.21.1, browser 172 passed, 0 flaky. Artifact SHA-256 `dc8a2dcff36f82713443e9f970e2f5649db438c5d3b1e908f118880aca79bd24`. |
| Pages | `d25bdf23-d105-4129-8b62-0c51aaf58be9`. Production alias `4c92e156` unchanged. |
| Workers | Router `c6719675-8c6e-4130-8531-091fd2c0963d` 100%. |
| Tests | The new test failed on the dec27first build. Live pages with a fictional member and mocked data 10/10 (desktop and mobile). 11 routes 200. The reporting account's own payment record was not looked at. |
| Rollback | Router `--promote-version b35bad67-6902-4f31-8481-d69035073296` (dec27first). |

## 2026-12-27 First lesson opens for new members, no refund notice before printing (general dec27first)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-27 04:52:14 UTC (deployment `2e3f3775-9fe6-4d2f-8a81-4763e5b3cbd7`). Claude Code, user report and request. |
| Source | General Pages `328531ead28b7662a6c9dd4cef7de86d06a058dc`, router config: the commit "Route general pages to dec27first", branch `home-redesign`, clean clones. |
| Scope | Since dec27room4 (2026-12-26 17:42 UTC) the lesson page stopped for a member without a lesson record: `firestore.rules` refuses reading a missing document by id. The page now lists the member's own records. The refund notice before print, PDF and share is removed; the order page consent is unchanged. API Worker, rules, payment and data unchanged. |
| Build | `prepare-pages --general-release-id dec27first`, Node 22.21.1, browser 170 passed, 0 flaky. Artifact SHA-256 `e84b810019c879560d5b17d83d88380368d72357083fe2e968b0c07c0dccebe9`. |
| Pages | `800df188-e0e7-41c9-9645-14972472280f`. Production alias `4c92e156` unchanged. |
| Workers | Router `b35bad67-6902-4f31-8481-d69035073296` 100%. |
| Tests | The new test failed on the dec27room4 build with the reported message. Live pages with a fictional member and mocked data: first lesson, unreadable record, certificate print, written document 8/8 (desktop and mobile). 11 routes 200. Real accounts and ad conversions were not checked live. |
| Rollback | Router `--promote-version 72d8984c-e448-44df-86d0-903449cc3cd6` (dec27room4; brings the error back). |

## 2026-12-26 Login, order and payment result screens, main page case order (general dec27order)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-26 15:41 UTC. Claude Code, user requests ("응 다 이어서 바로바로 배포해"; new order of the eight cases on the main page). |
| Source | General Pages `1f83e8c202775b76f2314dde9049411ec3cfbf0f`, router config `ee33815`, clean clones. |
| Scope | `/login`, `/signup`, `/auth/naver`, `/checkout`, `/payment` screens, their simple header, home picker order. Payment request, server confirmation, conversion code, API Worker, Firestore rules, prison pages and product data unchanged. |
| Build | `prepare-pages --general-release-id dec27order`, Node 22.21.1, browser 142 of 142 passed. Artifact SHA-256 `6b1f77b07c04f6b1caae8f033bd6837b3458dd92a64cdd50fba9667d85d5f51d`. |
| Pages | `aeafd213-5641-4744-80b3-ca49037a6eb1` (branch `general-dec27order`). Production alias `4c92e156` unchanged. |
| Workers | Router `56a8b470-5f55-4e79-a7e5-40026e8d02ec` 100%. API Worker unchanged. The router preview was not checked before promotion (wrong preview address); the live pages were checked right after. |
| Review | Codex: five findings. Four fixed (interrupted sign-up, `next` control characters, choices locked while saving, prison retry link). One rejected: `lastLoginAt` is already in the allowed profile keys. |
| Tests | Live, everything external mocked: order flow and member access 34/34, sign-up 4/4, 63 plans match, Naver and Google conversions passed (none for a waiting deposit), route audit passed. No real payment. Slow-phone LCP: main unchanged (2.90 vs 2.92 s), login 4.05 to 3.95 s, sign-up 4.03 to 4.00 s. |
| Rollback | Router `--promote-version 2c7cbf9c-7788-48a8-95ca-125711eb5889` (dec26detail2). |

## 2026-12-26 Main page and 21 course pages redesign (general dec26detail2)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-26 14:29:27 UTC (deployment `fd77acef-95d6-46bd-8242-002674382315`). Claude Code, user request ("미리보기 보낼필요없고 다 되면 바로 배포해"). |
| Source | General Pages `da8e34ae05089de5803cac57f8dc401ea663e23c`, router config `ee3b1a0a4464ba89b01fd735c84f13b1936845d1`, clean clones. Before: tag `home-before-redesign-20261226` (`f971745`). |
| Scope | Main page, shared header, `/courses/`, `/courses/[slug]/`, course sample and share images, sitemap dates. Checkout, payment, dashboard, course room, certificates, API Worker, Firestore rules and product data unchanged. |
| Build | `prepare-pages --general-release-id dec26detail2`, Node 22.21.1, browser 114 of 114 passed. Artifact SHA-256 `c9fea2bc62e15bc90312bed4692700c6d5e329d53cd30dbfbb1e4c9b20037310`. |
| Pages | `c9f031d2-b46f-49fe-b7da-e2ac48eefb1a` (branch `general-dec26detail2`). Production alias `4c92e156` unchanged. |
| Workers | Router `2c7cbf9c-7788-48a8-95ca-125711eb5889` 100%. API Worker unchanged. |
| Tests | Static 519/519 with the built pages. Live: main, 21 courses, `/courses/`, sitemap 200 without noindex; 63 plans match the order page; fictional member sees courses and classroom (6/6); route audit passed; mocked Naver and Google conversions passed. Slow-phone lab LCP, old to new: main 6.2 to 2.8 s, dui 3.3 to 2.6 s, list 2.7 to 2.3 s. |
| Rollback | Router `--promote-version b2a108b6-5e90-4eef-a662-9c2f89ed1b34` (dec26note). |

## 2026-12-26 Closing note removed from the court cases section (general dec26note)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-26 08:13:56 UTC (deployment `e5a24ced-e266-4b29-9b78-db45bd99f630`). Claude Code, user request. |
| Source | General Pages `bd1ef491c7ea2e6242bc7bdeb2650f8204d2c0eb` (change `802c724`), router config is the "Route general pages to dec26note" commit, branch `main`, clean clone. |
| Scope | `app/components/home-court-cases.tsx` and its CSS and test: the note under the press reports is removed. |
| Build | `prepare-pages --general-release-id dec26note`, Node 22.21.1, browser 103 passed and 1 flaky of 104 (passed on retry). Artifact SHA-256 `bb94b89cedbf4f2e527ef949df09cdab8ff4f54d07482786a9037abb1fcb3ed9`. |
| Pages | `7c1111d9-436f-49f4-9800-c5833d846dec` (branch `general-dec26note`). Production alias `4c92e156` unchanged. |
| Workers | Router `b2a108b6-5e90-4eef-a662-9c2f89ed1b34` 100%. API Worker unchanged. Version `601b4a5f-4ee2-48d5-bedb-4222c82164cb` was uploaded with an empty Pages address and never served traffic; do not promote it. |
| Tests | `npm test` 548/0 fail. Live: note gone, layout at five widths, route audit 24/24, mocked Naver conversion 28/28. |
| Rollback | Router `--promote-version 060163b7-1217-4cf5-8104-25fbaab38ddb` (dec26home). |

## 2026-12-26 Column band, court cases and FAQ answer on the home page (general dec26home)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-26 07:18:54 UTC (deployment `2a1b366b-c063-46f4-9eb8-62ba23deb64c`). Claude Code, user request and approval. |
| Source | General Pages `0b903f0767d10128002d0cf182af83334638cbbd`, router config `e7659875b538f34c2f0d2706657b71a42a3c35c5`, branch `main`, clean clone. |
| Scope | Home page only, between the reviews and the FAQ: three columns with a link to the list, and four judgments plus three press reports that credited voluntary education. Home FAQ answer on reduced sentences rewritten. Changed: `app/page.tsx`, `app/components/columns/home-column-guide.*`, `app/components/home-court-cases.*`, `lib/columns/home-picks.ts`, `lib/course/court-recognition.ts`, `lib/faq/faq-content.ts`, `public/images/columns/thumbs/`, tests. |
| Build | `prepare-pages --general-release-id dec26home`, Node 22.21.1, seo-audit 0 errors. Artifact SHA-256 `ac47aa6528cbcaf528083b3ced85a887955729e7a89a27366bb7d842f5c2b8ca`. |
| Pages | `149baaf4-0d4e-4d3e-878e-b284003f6c16` (branch `general-dec26home`). Production alias `4c92e156` unchanged. |
| Workers | Router `060163b7-1217-4cf5-8104-25fbaab38ddb` 100% (alias `dec26home`). API Worker unchanged. |
| Tests | `npm test` 548/0 fail, browser suite passed in prepare-pages. With the new band hidden, reviews and FAQ were pixel-identical to the previous live page on PC and mobile (checked before the FAQ answer changed). Live: links, layout at 360-1280px, no-JS content, route audit 24/24, mocked Naver conversion 28/28. Not verified: full text of the four judgments (database excerpts only). |
| Rollback | Router `--promote-version 4bc0ad1f-41a5-4e16-860c-1d215cc92a41` (dec24birth). |

## 2026-12-24 Member birth date on certificates opened by an admin (general dec24birth)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-24 11:19:52 UTC (deployment `5091d450-23ca-4f4a-8304-ca43c17e3be0`). Claude Code, user request. |
| Source | General Pages `e397860deb4b95a9690817a86a20bccc811c398a`, router config `537aee09468f8e9b1d7f8a0110faa421575a8aa5`, branch `main`, clean clone. |
| Scope | `/certificate/` printed the signed-in user's profile birth date before the certificate's, so an admin opening a member's document got the admin's own (1990-01-01). `app/certificate/page.tsx` now reads the certificate owner's profile; `lib/user-identity.ts` `getCertificateBirthDate`. Family education certificates use the family student's birth date on the record (as the API already does). Stored records, numbering and issuance unchanged. |
| Build | `prepare-pages --general-release-id dec24birth`, Node 22.21.1, browser 104/104 (0 skipped/flaky), seo-audit 0 errors. Artifact SHA-256 `47311fb395fb99ebcc77cf83776dc1b5fc20b74d43aa818164b66b0c26ccd442`. |
| Pages | `ffcdddb1-a914-4cb6-977f-722651faff7f` (branch `general-dec24birth`). Production alias `4c92e156` unchanged. |
| Workers | Router `4bc0ad1f-41a5-4e16-860c-1d215cc92a41` 100% (alias `dec24birth`). API Worker unchanged. |
| Tests | `npm test` 541/0 fail, tsc clean. Fake admin and member sign-in with fake Firestore: before the release live showed 1990-01-01 on completion, detail and family documents; after it, PC and mobile show the member's date on all of them, the member's own view is right and the PDF saves. Naver conversion 28/28, route audit exit 0. First check right after promotion had 34 of 137 assets 404 and one failed page load; the rerun returned 137/137 200 and passed. Not verified: a real admin session with a real member. |
| Rollback | Router `--promote-version b5d8d21a-297d-42dc-8556-a3ed0e742098` (dec23docs). |

## 2026-12-23 Education review title on six course pages (general dec23docs)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-23 07:20:25 UTC (deployment `89a6c4c2-3f73-4114-9635-7dad5d37d593`). Claude Code, user request to unify the document names. |
| Source | General Pages `f3a01860390b0f93e1ac5911ee9aa0c47ba4fe4b`, router config `b99230ddc8c08be4ea32cba555f5b9fa47aacbe4`, branch `main`, clean clone. |
| Scope | `app/components/course-detail-redesign.tsx`: the 소감문 row used the first advanced-only document, which is the reflection guide on property crime, school violence, domestic violence, obstruction, gambling venue and corporate crime. Now matched by `kind === "education-review"`. New `test/course-review-document-title.test.mjs`. Document counts, products, payment and issuance unchanged. |
| Build | `prepare-pages --general-release-id dec23docs`, Node 22.21.1, browser 104/104 (0 skipped/flaky), seo-audit 0 errors. Artifact SHA-256 `b18e5db49676562b8c463b35fafb2420b3dbefca7e86ad9c514b3530ff61a622`. |
| Pages | `5eb550d9-42ba-4654-9e02-cf7dfd8265e2` (branch `general-dec23docs`). Production alias `4c92e156` unchanged. |
| Workers | Router `b5d8d21a-297d-42dc-8556-a3ed0e742098` 100% (alias `dec23docs`). API Worker unchanged. |
| Tests | `npm test` 537: 512 pass, 0 fail, 25 skip. Live: 21/21 course pages show one 반성문 and one 소감문 name in the detail list, certificate guide and price cards, with the same counts as before. Naver conversion 28/28, sign-up exit 0. Route audit: first run right after promotion had one 404 on a home chunk; all 137 JS/CSS files then returned 200 and the rerun exited 0. |
| Rollback | Router `--promote-version 6fa8398e-4539-4bea-b518-fe355b6ad307` (dec22all). |

## 2026-12-22 Naver common script on every page, NaPm with newer fields (general dec22all, prison-dec22all)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-22 09:37:05 UTC (deployment `f4122b48-b46e-4fce-983a-aafa15b85b5a`). Claude Code, user request to audit everything against the Naver guides and pass inspection. |
| Source | General and prison Pages `244f5bee155e519f37c18bfbea6b98f850e73bdf`, router config `c092e9e`, branch `main`. Clean clones `/tmp/resetedu-dec22all/src`, `/tmp/resetedu-prison-dec22all/src`. |
| Scope | Live audit against naver.github.io/conversion-tracking and navercts.gitbook.io: 24 of 54 pages ran no Naver script (guide: common script on every page); NaPm check rejected keys outside a fixed list (real ads carry `nacn`) and tr other than sa/sa2, which would stop NA_SA. Now every non-admin page sends one page view (course/prison pages as `/courses/detail/`, columns as `/columns/detail/`, guides as `/guides/detail/`); NaPm accepted for short lowercase keys with id-like values (ci and tr required); old unsafe NA_SA cookies removed instead of blocking; failed ad landing retried; privacy policy text. Codex reviewed (4 findings fixed). |
| Build | General `prepare-pages --general-release-id dec22all`: browser 103 + 1 flaky passed on retry, artifact `20dc721396bac8b13c3b452aaf703e28b4fe1304d19d0ead485900a467c25bc1`. Prison `--prison-release-id dec22all` with the prison API base: 104/104, artifact `e31b7bfa16ec221f081228b8bd539fef3be4ea402537c500c157dfbadccbe86b`. |
| Pages | General `f4344c86-e60a-4441-b2be-760677d89aab` (branch `general-dec22all`); prison `6b5b38be-96b0-4321-accc-a0ed587ee4ff` (branch `prison-dec22all`), first in `PRISON_ASSET_ORIGINS`. Production alias `4c92e156` unchanged. |
| Workers | Router `6fa8398e-4539-4bea-b518-fe355b6ad307` 100% (alias `dec22all`). API Worker unchanged. |
| Tests | `npm test` 509/0 fail. Live crawl of 54 pages: every page runs wcslog.js with `s_282e28d6411b`; 51 send exactly one page view, 3 send two because they redirect logged-out visitors to /login/. Live general conversion 28/28, prison 32/32, sign-up 4/4, route audit exit 0. Real wcslog.js with NaPm containing `nacn`: NA_SA, NA_SAS, NVADID, NA_CO created on `.resetedu.kr` and kept; no course slug in NA_SA. Real `wcs.naver.com/b` 204 on column, about, prison and privacy pages. NaPm survives www/http/slash/index redirects unchanged. Not verified: a real ad click and real payment, Naver-side receipt. |
| Rollback | Router `--promote-version b6a9e293-f911-41f6-bfbb-8800d9d12aed` (prison-dec22naver). |

## 2026-12-22 Prison checkout and payment success on a new prison build: Naver purchase without a consent click (prison-dec22naver)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-22 08:23:42 UTC (deployment `7bbc3b5d-0efe-4913-8c62-f536cd2587b4`). Claude Code, user request "수용자교육도 nhnkcp를 통해 결제 완료되면 전환으로 잡게 해". |
| Source | Prison Pages `2e8a76216bed7fb5b4c7c0cea75dc7d0a0e2e133`, router code `780d48b`, router config `e5fd945`, branch `main`. Clean clone `/tmp/resetedu-prison-dec22naver/src`. |
| Scope | API already returned `naverVerifiedPurchase` for prison KCP payments; the old pinned build `4c92e156` only sent it with v1 opt-in. Router gains `PRISON_PAYMENT_PAGES_ORIGIN` (checkout + payment success together). `/prison-education/`, `/prison-education/checkout/`, `/prison-education/payment/success/` now served by the new prison build; admin stays on `81653146`, other prison routes on `4c92e156`. Prison checkout reported to Naver as `/checkout/`; Naver profile guard exempts `/prison-education/payment`. Codex reviewed (2 of 3 findings fixed; pre-deploy orders without a checkout marker are not counted). |
| Build | `prepare-pages --prison-release-id dec22naver` with `NEXT_PUBLIC_PRISON_API_BASE_URL=https://reset-edu-kakao-auth.cfv47.workers.dev`, Node 22.21.1, browser 104/104 (0 skipped/flaky), seo-audit 0 errors. Artifact SHA-256 `26708794a6ea61afd5c4e5bd0f601c56013d038352203063b475efa3cb5af2ee`. |
| Pages | `d6948579-f087-4e19-9419-414f8e811c10` (branch `prison-dec22naver`), first in `PRISON_ASSET_ORIGINS`. Production alias `4c92e156` unchanged. |
| Workers | Router `b6a9e293-f911-41f6-bfbb-8800d9d12aed` 100% (alias `prison-dec22naver`). API Worker unchanged. |
| Tests | `npm test` 504/0 fail. `scripts/verify-live-prison-naver-conversion.mjs` on artifact and live, PC and mobile, 32/32 (prison checkout page view as `/checkout/`, real pay button → one prison order, begin_checkout once, purchase once on prison success with paid amount, reload no duplicate, Google Ads kept, refusal stops, no private data). General `verify-live-naver-conversion.mjs` 28/28 live. Route audit exit 0. Live webpack: prison 3 pages `a36601db`, admin `c2f1b995` unchanged, home `92eede08` unchanged; success without paymentId 400. Real `wcs.naver.com/b` 204 on prison pages, no HTTP errors. Not verified: a real KCP payment, Naver-side receipt. |
| Rollback | Router `--promote-version d34ae2bc-a0ea-4406-92c1-c089c2a48dbb` (prison pages back to `4c92e156`/`1409df3e`). |

## 2026-12-22 Naver measurement on by default, no 허용 click (general dec22naver)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-22 07:01:19 UTC (deployment `70ed37a7-080e-4361-b5f1-5076073c8dd6`). Claude Code, user request including deployment. |
| Source | General Pages `e254609a1a441e4e47edcdd00fb764a793f2b905`, router config `4588bbf`, branch `main`. Clean clone `/tmp/resetedu-dec22naver/src`. |
| Scope | User directive: conversion tracking must not depend on pressing 허용. Naver measurement runs unless refused on the privacy policy page (key `consent:v2`); choice strip and sign-up checkboxes removed; v1 keys mirrored for the older prison deployment; ledger reads v2; privacy policy text. Codex reviewed twice, findings fixed. |
| Build | `prepare-pages --general-release-id dec22naver --release-dir /tmp/resetedu-dec22naver/release`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `b3a33c9a35b51b683e02591dbdf016229bbe0ef207a7271cdcbd61aace895d56`. |
| Pages | `82769ff8-7003-445f-9429-a30a51d95ab0` (branch `general-dec22naver`). Production alias `4c92e156` unchanged. |
| Workers | Router `d34ae2bc-a0ea-4406-92c1-c089c2a48dbb` 100% (alias `dec22naver`), dec22naver added to asset origins. API Worker unchanged. |
| Tests | `npm test` 502 pass / 0 fail / 25 skip. Browser regressions in prepare passed. `verify-live-naver-conversion.mjs` on artifact and live, PC and mobile, all passed (wcs without a click, page view, begin_checkout, purchase, reload, refusal, no private data). Sign-up 4/4 artifact and live. Route audit exit 0. Real `wcs.naver.com/b` 204 without interaction. Not verified: Naver-side receipt, a real payment, prison-only visitors (old opt-in). |
| Rollback | Router `--promote-version dfb63cf3-5c4e-4192-a0b6-42d3984de500` (dec22consent). |

## 2026-12-22 Naver measurement choice shown on every page (general dec22consent)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-22 05:26:51 UTC (deployment `d2df710b-7519-48be-9767-eec767cfd269`). Claude Code, user request including production verification. |
| Source | General Pages `502663f9cd80857fe7018299d8b3f97dafe8db4f`, router config `6a210af`, branch `main`. Clean clone `/tmp/resetedu-dec22consent/src`. |
| Scope | NHN DATA inspection failed: the consent choice appeared only on NaPm ad visits, so a direct visitor could not allow measurement and no wcs request was made. The choice now shows on every page until made, as an inline strip above the sticky header (not floating). Prior consent kept. `app/components/analytics/naver-analytics.tsx`, `scripts/verify-live-naver-conversion.mjs`. |
| Build | `prepare-pages --general-release-id dec22consent --release-dir /tmp/resetedu-dec22consent/release`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `94ded9ba74ac111d03cf54b198999246e8c8dc77b9ef0890a29beb0f4ed939ad`. Receipts in `/tmp/resetedu-dec22consent/` (home disk full). |
| Pages | `5daa9987-173a-4913-bb94-72ada67f861f` (branch `general-dec22consent`). Production alias `4c92e156` unchanged. |
| Workers | Router `dfb63cf3-5c4e-4192-a0b6-42d3984de500` 100% (alias `dec22consent`), dec22consent added to asset origins. API Worker unchanged. |
| Tests | Browser 104/104 (0 skipped/flaky). Artifact and live PC/mobile with real `wcslog.js`: `verify-live-naver-conversion.mjs` all passed (choice on a direct visit, static, above header; page view, begin_checkout, purchase with paid amount, reload, withdrawal, no private data). Sign-up 8/8 on the artifact. Route audit exit 0. One real page view per profile after 허용 got 204 from `wcs.naver.com/b`. `verify-general-cutover.py` fails at `/admin/index.txt` 307 (outdated for the separate admin origin; unrelated). Not verified: Naver-side receipt of conversions, a real payment. |
| Rollback | Router `--promote-version 31591e48-04dd-4700-9b29-e979be609c92` (dec18wcs). |

## 2026-12-18 Naver wcslog.js in the page, begin_checkout, checkout on the general release (general dec18wcs)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-18 09:25:06 UTC (deployment `dacfcb38-699e-407b-bf52-d0ba7bb4aab3`). Claude Code, user request including redeployment. |
| Source | General Pages `f959061568683dc7802feb81342cd59f4f3f7740`, router config `f66163f`, branch `main`. Clean clone. |
| Scope | Cause: SDK loaded only after consent and only in a hidden iframe, so `window.wcs` was always undefined; `begin_checkout` was never implemented for Naver. Now the SDK runs in the page after consent (user chose to keep prior consent); address, referrer and title are masked during SDK calls; `begin_checkout` added with its own consent record; consent copy and privacy policy list 결제 시작 여부. `/checkout/*` and `/payment/*` moved from pinned `9a7abc3b` to the general release (`GENERAL_PAYMENT_PAGES`), which also makes the empty-name checkout block live. `NaverProfileGuard` exempts `/payment`. |
| Build | `prepare-pages --general-release-id dec18wcs`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `2f351523900715fe1ad6d2d1f4e2e7ab03624a8d34406dd487d7165cc5b1affe`. Receipts in `~/.local/state/resetedu/release-evidence/dec18wcs*/`. |
| Pages | `bae1ea42-1d46-414e-bf06-b816e444622d` (branch `general-dec18wcs`). Production alias `4c92e156` unchanged. |
| Workers | Router `31591e48-04dd-4700-9b29-e979be609c92` 100% (alias `dec18wcs`), dec18wcs added to asset origins. API Worker unchanged (`1b9e86fc`). Codex review: 7 findings; withdrawal during load, Safari history limit, payment-page sign-out, cutover script fixed. |
| Tests | Browser 104/104 (0 skipped/flaky). Artifact and live, PC/mobile, real `wcslog.js`: `verify-live-naver-conversion.mjs` all passed (no SDK before consent, `window.wcs` after, page view, begin_checkout, purchase, reload, withdrawal, no private data), sign-up 8/8, Google Ads purchase 6/6, route audit exit 0, `seo:live` 45 URLs 0 findings. Sign-in, order API and PortOne were faked and conversion requests intercepted; one real page view got a success response from `wcs.naver.com/b`. Not verified: a real payment on the moved checkout, Naver-side receipt of conversions. |
| Rollback | Router `--promote-version a005963c-3d5c-4ae4-a3f7-ec386f5de786` (dec18intro; also returns checkout to `9a7abc3b`). |

## 2026-12-18 Home course grid intro: lead line, description, three service points (general dec18intro)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-18 02:20:02 UTC (deployment `72be48a5-8e87-4a95-a472-6fbad39a01bf`). Claude Code, user request with instruction to deploy. |
| Source | General Pages `5caedd55cafe895418caf5c3ad7c3407ab936010`, router config `6809e29`, branch `main`. Clean clone. |
| Scope | Home '사건유형별 온라인 재범방지교육' (PC `#courses`, mobile `#mobile-course-grid`): old intro replaced by lead '반성과 재범방지 의지, 구체적인 실천으로 보여주세요.', police-to-trial description, badges '24시간 온라인 수강' / '교육 수료조건 충족 시 수료증 즉시 발급' / '경찰·검찰·법원 제출용 자료 준비', note '심리상담과 제공자료는 신청한 교육과정에 따라 다릅니다.' (`app/components/home-course-intro.tsx`). Course links, icons, order, names, all-courses button kept; button no longer wraps on tablet. Includes dec18naver. |
| Build | `prepare-pages --general-release-id dec18intro`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `6f08608f86720ce8ab98500cb1eab07d5bc5aabd184a74044ec2d5b7bf6f8119`. Receipts in `~/.local/state/resetedu/release-evidence/dec18intro*/`. |
| Pages | `1372a979-37cd-424a-ade6-75885d30ab67` (branch `general-dec18intro`). Production alias `4c92e156` unchanged. |
| Workers | Router `a005963c-3d5c-4ae4-a3f7-ec386f5de786` 100% (alias `dec18intro`), dec18intro added to asset origins. API Worker unchanged (`1b9e86fc`). |
| Tests | Static 513 (488 pass, 25 skipped locally without `out/`; all run in prepare), browser 104/104 (0 skipped/flaky). Screenshots PC 1366 / tablet 820 / mobile 390 from the artifact: copy shown, 21 course links (+ all-courses), 0 console errors. Live: home serves `__general-dec18intro`, new copy in server HTML, canonical, Ads label and AW tag present, Yeti/Googlebot/AdsBot-Google 200, route audit 24/24 0 errors, `seo:live` 45 URLs 0 findings. |
| Rollback | Router `--promote-version 7da831fc-8bef-40d9-b89d-8bdf03be4038` (dec18naver). |

## 2026-12-18 Naver members who left the sign-up form: order block, site-wide guard (API Worker + general dec18naver)

| Field | Record |
| --- | --- |
| Time | API Worker promote 2026-12-18 01:13:29 UTC (deployment `088284b0-0665-4a69-8e70-8a072e86d27e`); router promote 01:45:37 UTC (deployment `55da0657-e05c-497b-91e2-b2e8e59e6143`). Claude Code, user approved fix and deployment. |
| Source | API Worker and general Pages `75f2d5608413a0e3f8ddf99506da5f8be9f41813`, router config `1740b45`, branch `main`. Clean clone. |
| Scope | A Naver member (uid `naver_…`) is signed in before the sign-up form is saved; one member left the form and paid with no `users` doc (admin shows 미입력, certificate issuance refuses USER_NOT_FOUND). Worker `portone-order` now refuses `naver_` uids without 실명·생년월일 (`NAVER_PROFILE_INCOMPLETE`). New `NaverProfileGuard` in the root layout signs out such a member and sends them to `/login?provider=naver&auth_error=naver_incomplete` (exempt: `/auth/naver`, policy pages, a form open in another tab; fail open). Profile edit no longer clears consent flags or a Naver member's email. Checkout empty-name block is in source but checkout stays on its pinned origin (not live). |
| Build | `prepare-pages --general-release-id dec18naver`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `370cb40cedb43adcdc7ff4992dab0365f534d3ced0d5291d80666c20dcde2637`. Receipts in `~/.local/state/resetedu/release-evidence/dec18naver*/`. |
| Pages | `b49faeb7-73f9-4fab-925b-d59bc78c1215` (branch `general-dec18naver`). Production alias `4c92e156` unchanged. |
| Workers | API `reset-edu-kakao-auth` `1b9e86fc-94e4-47a7-9068-80883aab2a71` 100% (alias `dec18naver`). Router `7da831fc-8bef-40d9-b89d-8bdf03be4038` 100% (alias `dec18naver`), dec18naver added to asset origins. Codex review: 2 P1 found and fixed before deploy. |
| Tests | Static 512/512. Browser in prepare 103 expected, 0 unexpected, 1 flaky (passed on retry; test name not logged); rerun on the same `out/` 82 passed, 0 failed, 22 skipped (Ads fixture tests need wrapper env). API preview: naver start 302, admin 403, order without auth 401. Live: route audit 24/24, 0 errors, `seo:live` 45 URLs 0 findings, Ads label and AW tag present, home serves `__general-dec18naver`. Not verified: a real incomplete Naver order attempt; the prison API path (separate base URL). |
| Rollback | Router `--promote-version 0b425a7c-c053-4d9a-a6a0-0947d7ece7c0` (dec15clean). API Worker `--promote-version 2d4acb5c-33c6-421e-b058-61599f190769`. |

## 2026-12-15 Remove the new 재발방지교육 content from home and course pages (general dec15clean)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-15 14:31:08 UTC (deployment `aedf97d1-d4bd-4a26-af4f-59064f10c8dc`). Claude Code, user request and approval to deploy. |
| Source | General Pages `0dc1ce5`, router config `9bbc6b8`, branch `main`. Clean clones. |
| Scope | Removed (user: pages looked cluttered): home bottom link list, home FAQ '재발방지교육과 재범방지교육은 무엇이 다른가요?', course section '○○ 재발방지교육 내용과 실천방법'. Kept: home icon labels, course '○○ 교육 이수증·이수 증빙서류 안내', `/education-certificates/`, home FAQ 이수증 item. |
| Build | `prepare-pages --general-release-id dec15clean`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `f1ddceb808f727e68a020e29484b7d2f4763ed397bc6537c5ffa21bedcda7e4c`. Receipts in `~/.local/state/resetedu/release-evidence/dec15clean/`. |
| Pages | `33c97b96-0fd4-4995-816f-65c9e26ec90b` (branch `general-dec15clean`). Production alias `4c92e156` unchanged. |
| Workers | Router `0b425a7c-c053-4d9a-a6a0-0947d7ece7c0` 100% (alias `dec15clean`), dec15clean added to asset origins. API Worker unchanged. |
| Tests | Static 508/508, browser 104/104 (0 skipped/flaky). Live: Yeti/Googlebot/AdsBot-Google × 3 URLs 200, removed text absent and kept sections present in server HTML; route audit 24/24, `seo:live` 45 URLs 0 findings, Ads label, AW tag and naver-site-verification present. |
| Rollback | Router `--promote-version b9a55c10-9b1d-4b40-9529-a39d59cc5fbe` (dec15links). |

## 2026-12-15 Home: bottom link list and two FAQ items replace the four-card intent section (general dec15links)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-15 14:07:27 UTC (deployment `e6577fd3-a0f1-452e-a8f6-c7e320d758d1`). Claude Code, user request and approval to deploy. |
| Source | General Pages `03833fd` (`c848337` link list, `03833fd` FAQ), router config `0085162`, branch `main`. Clean clones. |
| Scope | Home only: four-card 재범방지·재발방지·수료증·이수증 section removed; small visible link list at the bottom (each course's 재발방지교육 and 수료증·이수증 sections, /education-certificates/); two home FAQ items under 'more' (재발방지교육 vs 재범방지교육, 교육 이수증). User asked for hidden keywords; not done (Google spam policy, Naver guide); visible links and collapsed FAQ used instead. |
| Build | `prepare-pages --general-release-id dec15links`, Node 22.21.1, label present, seo-audit 45 + 46 pages 0 errors. Artifact SHA-256 `05031876f85e01f7d36e4fa0203981b500d9d9af749f32b91a39ae3270248a24`. Receipts in `~/.local/state/resetedu/release-evidence/dec15links/`. |
| Pages | `1b899df8-314d-4df5-b371-337567a7b30a` (branch `general-dec15links`). Production alias `4c92e156` unchanged. |
| Workers | Router `b9a55c10-9b1d-4b40-9529-a39d59cc5fbe` 100% (alias `dec15links`), dec15links added to asset origins. API Worker unchanged. |
| Tests | Static 508/508, browser 104/104 (0 skipped/flaky). Live: 5 robot UAs on `/` 200, no redirect or X-Robots-Tag, FAQ text and 41 course section links in server HTML, old section absent; route audit 24/24, `seo:live` 45 URLs 0 findings, Ads label, AW tag and naver-site-verification present. |
| Rollback | Router `--promote-version 27d7d077-20a1-4152-a7b6-12cae9b8430c` (dec15intent). |

## 2026-12-15 Search intent: course icon names, relapse and proof-of-completion sections, certificate guide page (general dec15intent)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-15 13:42:07 UTC (deployment `ddf09a02-c550-4a64-a889-9ab2f9ffb3f9`). Claude Code. Routine homepage change under the delivery principle; user asked to finish through deployment. |
| Source | General Pages `9289309` (code `f847001`, `e30d6a9`; docs), router config `813cbcd`, branch `main`, no tag. Clean clones. |
| Scope | Home icon labels '○○ 재범방지교육/재발방지교육' (PC and mobile), section title '사건유형별 온라인 재범방지교육', shared home section for 재범방지교육·재발방지교육·수료증·이수증; course pages gain '○○ 재발방지교육 내용과 실천방법' and '○○ 교육 이수증·이수 증빙서류 안내'; new public page `/education-certificates/` (sitemap 45 URLs, footer link). Course titles, descriptions, H1, certificate guide, FAQ, checkout, payment, auth and conversion code unchanged. |
| Build | `prepare-pages --general-release-id dec15intent`, Node 22.21.1, label present, seo-audit 45 sitemap + 46 other pages 0 errors. Artifact SHA-256 `1c2abd8ef41c9474df2735e18df5ece90fac9402047fabf84953dc817a5f976f`. Receipts in `~/.local/state/resetedu/release-evidence/dec15intent/`. |
| Pages | `861d338d-aae9-49a0-8888-6c454fd9ff96` (branch `general-dec15intent`). Production alias `4c92e156` unchanged. |
| Workers | Router `resetedu-home-card-release` `27d7d077-20a1-4152-a7b6-12cae9b8430c` 100% (alias `dec15intent`), dec15intent added to asset origins (others kept). API Worker unchanged (`2d4acb5c`). |
| Tests | Static 508/508, browser 104/104 (0 skipped/flaky) in prepare (an earlier prepare of `f847001` had 1 flaky test that passed on retry; not deployed). Live: route audit 24/24 exit 0, `seo:live` 45 URLs 0 findings, Yeti/Ads-Naver/Googlebot/AdsBot-Google/AdsBot-Google-Mobile × 5 URLs 200 without redirects or X-Robots-Tag, new sections in server HTML, Ads label in live bundle, AW tag, naver-site-verification and `allow_ad_personalization_signals: false` present. |
| Rollback | Router `--promote-version 46ed1c3f-fbac-497a-bc90-b0831192a311` (dec14gads). |

## 2026-12-14 Google Ads quality, lesson topics, light images, tag fix, Naver duplicate sign-up block (general dec14gads + API Worker)

| Field | Record |
| --- | --- |
| Time | API Worker promote 2026-12-14 12:48:05 UTC (deployment `91d53aef-addc-402b-b03f-e89aaa0740a8`); router promote 13:02:23 UTC (deployment `a7c7da92-1430-4393-93b2-e666f349c0c2`). Claude Code. User approved merge, deploy and tag fix on 2026-12-14. |
| Source | `593d340e5bc2c122705c914c06f0d8a5a2731a02` (API Worker and general Pages), router config `c402732`, branch `main` (fast-forward of `collab/google-ads-2026-12-14` + `f40e196` + `593d340`), no tag. Clean clone. |
| Scope | Six templated courses show real lesson topics; 96px header logo and 144px home icons (originals kept; `f40e196` commits the header logo that `.gitignore` had hidden); signup duplicate check (`/api/account/signup-check`, Naver↔email); router `/courses/` text without 시험평가결과서; Google tag: `allow_ad_personalization_signals:false` on every general page, custom events and manual page_view `send_to` GA4 only. Purchase conversion and label unchanged. Checkout, payment success, prison and admin stay on their pinned origins (their layout keeps the old tag config; payment pages already had personalization off). |
| Build | `prepare-pages --general-release-id dec14gads`, Node 22.21.1, label present, seo-audit 44 sitemap + 46 other pages 0 errors. Artifact SHA-256 `eeeda73f8aca4dbfc78e329ca67db73a51d4f4cb299f53d1a0003163f38142f4`. Receipts in `~/.local/state/resetedu/release-evidence/dec14gads/`. |
| Pages | `fe919b2b-2820-4d80-8472-c77e2e42c30f` (branch `general-dec14gads`). Production alias `4c92e156` unchanged. |
| Workers | API `reset-edu-kakao-auth` `2d4acb5c-33c6-421e-b058-61599f190769` 100% (alias `dec14signup`; secrets kept). Router `46ed1c3f-fbac-497a-bc90-b0831192a311` 100% (alias `dec14gads`), dec14gads added to asset origins (others kept). Codex review of `593d340`: no regressions. |
| Tests | Static 502/502, browser 104/104 (0 skipped/flaky) in prepare. API preview and live: signup-check 200, `/api/auth/naver/start` 302, `/api/admin/payments` 403. Live: route audit 24/24 exit 0 (first run right after promote saw 6 chunk 404s during edge propagation; same files 200 on recheck), `seo:live` 44 URLs 0 findings, Ads label in live bundle, `allow_ad_personalization_signals: false` in live HTML, header logo 200. Not verified: real Naver/email duplicate sign-up attempt, PageSpeed score. |
| Rollback | Router `--promote-version 084e3ac2-590c-455a-b94c-55beda07b713` (dec13btn). API Worker `--promote-version 68ce6ddd-7d23-4626-af5b-6281f25cf20f`. |

## 2026-12-13 Signup "내 강의실 열기" button text white (general dec13btn)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-13 10:01:27 UTC (Claude Code), deployment `1cd39bf2-340b-4f4c-bd09-ded826c438a4`. User request: make the signup page "내 강의실 열기" button text white. |
| Source | General Pages `a263b8cc492faad6ae213235ca7a7f31300615b9`, router `1c92438`, branch `main`, no tag. |
| Scope | `app/components/auth-page.tsx`: `text-white` → `!text-white` (+ `hover:!text-white`). The unlayered global `a` colour beat Tailwind's layered utility (live measured rgb(37,50,71) → rgb(255,255,255)). Nothing else changed. |
| Build | `prepare-pages --general-release-id dec13btn`, Node 22.21.1, label present, seo-audit 0 errors. Artifact SHA-256 `ea22832e3b11fc7dea11223ac440fd3ecbc81576b3630043a21e2a28624d27b9`. Receipts in `~/.local/state/resetedu/release-evidence/dec13btn/`. |
| Pages | `ae4d4091-0ade-4c0a-b658-ec7384d32eb5` (branch `general-dec13btn`). Production alias `4c92e156` unchanged. |
| Workers | Router `084e3ac2-590c-455a-b94c-55beda07b713` 100% (alias `dec13btn`), asset origins kept + dec13btn. |
| Tests | Static 486/486, browser 104/104 in prepare. Live: button computed colour white on resetedu.kr; route audit 24/24; `seo:live` 44 URLs 0 findings (www now 301s to the apex: route `www.resetedu.kr/*` bound). |
| Rollback | Router `--promote-version faef5e51-0f0a-4a1b-8a16-0e5e2f830171` (dec13seo). |

## 2026-12-13 Naver Search Advisor fixes: titles, noindex, single H1, http→https (general dec13seo)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-13 09:27:34 UTC (Claude Code), deployment `d94e740f-9f9b-4871-b580-69c9b3241004`. User request: Naver Search Advisor findings (duplicate title/description, multiple H1, noindex, inaccessible page, alt). |
| Source | General Pages `5e0c86065e4204bd8af989c513e055a2cd046224`, router `d5caaa8` (includes `4432da1` redirect host fix), branch `main`, no tag. |
| Scope | Own title/description for private and utility routes; noindex for `/education-documents/`, `/family-education/documents/`, `/print/`, `certificate.html`; one H1 on login/signup/course application (hidden copy → H2, same classes). Router: plain-http apex GET/HEAD 301 to https; redirect target host fixed for `//host` paths; prison payment return without payment number keeps 400 + `X-Robots-Tag: noindex, nofollow`. Course pages (ad relevance work `8373216`) unchanged. Checkout, payment success, prison, admin stay on their pinned origins (their new titles are source-only). |
| Build | `prepare-pages --general-release-id dec13seo`, Node 22.21.1, label `8QAaCN7_lMUdENTr1slE`, prefix `/__general-dec13seo`, seo-audit 44 sitemap + 46 other pages 0 errors. Artifact SHA-256 `a6a23d9a6c36fce07e7fda7081139027adec1da96ec96df84f2450dfdeb31e3f`. Receipts in `~/.local/state/resetedu/release-evidence/dec13seo/`. |
| Pages | `0af55ae0-e982-4608-a325-6e554efd16a7` (branch `general-dec13seo`). Production alias `4c92e156` unchanged. |
| Workers | Router `faef5e51-0f0a-4a1b-8a16-0e5e2f830171` 100% (alias `dec13seo`), dec13seo added to general asset origins (others kept). API Worker unchanged. Codex review of `5e0c860`: 1 high (open redirect via `//host`, fixed `4432da1` before upload), 3 recorded. |
| Tests | Static 485/485, browser 104/104 (0 skipped/flaky) in prepare. Live: `seo:live` 44 URLs 0 findings except 10 www host checks (route not bound, operator); `seo:render` 44×PC/mobile 0 findings; route audit 24/24 200, 0 page errors; Ads label in live bundle; course pages Ads-Naver/Yeti 200. |
| Rollback | Router `--promote-version 4d98aa72-380c-4c19-8db5-9b81370aa621` (dec13cert). |

## 2026-12-13 Course page certificate guide, course titles, 80% lesson completion (general dec13cert)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-13 06:19:19 UTC (Claude Code), deployment `01b658ec-03f3-4ca2-9b4f-2d975302f7cb`. User request: Naver Powerlink ad relevance for "○○재범방지교육"/"○○수료증", and lessons complete at 80% watched. |
| Source | General Pages `30c5e1fc2a40df211afd2c314c821b35cb23556b` (feature `8373216` + register test `-B` fix), router `4e095c1`, branch `main`, no tag. |
| Scope | 21 course pages: "○○ 수료증 발급 안내" section, titles/descriptions "○○ 재범방지교육·수료증", Course JSON-LD `educationalCredentialAwarded`. Lesson completion threshold 95% → 80% (course room, progress service; Functions source only, not redeployed). FAQ wording. Checkout, payment success, prison, admin stay on their pinned origins. |
| Build | `prepare-pages --general-release-id dec13cert`, Node 22.21.1, Next.js from lockfile, `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE`, prefix `/__general-dec13cert`. Artifact SHA-256 `b17e3dca50ad0081ecca5fac194b08a3d66c46a75115a6bc7564ec051f5cb3c4`. Receipts in `~/.local/state/resetedu/release-evidence/dec13cert/`. |
| Pages | `d3b53043-2afb-4783-9b6d-eb80a93c6350` (branch `general-dec13cert`). Production alias `4c92e156` unchanged. |
| Workers | Router `4d98aa72-380c-4c19-8db5-9b81370aa621` 100% (alias `dec13cert`), 30 general asset origins (dec13cert added, others kept). API Worker unchanged. |
| Tests | Static 476/476, browser 104/104 (0 skipped/flaky) in prepare. Live: 21 course pages × Ads-Naver/Yeti/mobile UA 63/63 (200, no redirect, guide present, dec13cert); `seo:live` 44 URLs 0 findings; route audit 24 checks exit 0 (2 `ERR_FAILED` console lines on every route incl. unchanged origins: blocked third-party requests in the audit); `/course-room/`, `/certificate/` on dec13cert. Not verified: real account 80% watch → completion → certificate; Naver ad index change. |
| Rollback | Router `--promote-version 205aaa19-6ff8-4b58-9766-9e597227e9a8` (dec10nsu2). |

## 2026-12-12 API Worker: admin rights require a verified email

| Field | Record |
| --- | --- |
| Time | Upload 05:49:12 UTC (alias `adminverify`), promote 05:50:14 UTC (Claude Code), deployment `cfc97a0f-d048-45b6-90ac-a1a46ef2c3ee`. User approval: "배포해". |
| Source | `69c9c3d2948419f6097b9920d6b0387d192dde89`, branch `main`, no tag, clean detached worktree. Worker change is `c0f0b01` only. |
| Scope | `isWorkerAdminUser` and `requireFirebaseAdmin` grant email-based admin rights only when `emailVerified === true`; role-based admin (`users/{uid}.role`) unchanged. `x-admin-key` compared with `timingSafeEqual`. Firestore rules change `69c9c3d` committed but NOT deployed (live rules not yet compared). |
| Workers | API `reset-edu-kakao-auth` `076886bb-4568-4d68-8555-f292d7f048ca` 100% (alias `adminverify`). Router unchanged. Codex review of the change: ok (2026-12-12 05:24 UTC). |
| Tests | `npm test` passed inside the wrapper before upload and before promote (Node 22.21.1). Preview and live after promote: `/api/auth/naver/start` 302, `/api/admin/payments` 403 (no key and wrong key), `/api/admin/counseling` without login "로그인이 필요합니다.", same as previous version. resetedu.kr `/`, `/login/`, `/courses/` 200. Real admin sign-in not run by Claude. |
| Rollback | `python3 scripts/cloudflare-deploy.py workers --release-dir <new dir> --rollback-id 076886bb-4568-4d68-8555-f292d7f048ca --promote-version 97add7ca-b6cd-4d52-9d62-2cbd979e060f`. Receipts: `/home/user/resetedu-releases/api-dec12-adminverify-{upload,promote}/`. |

## 2026-12-10 Naver consent on sign-up forms (general dec10nsu2)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-10 10:24:29 UTC (Claude Code), deployment `bd2f8e25-90ee-4043-a4b1-ee5dce56c5ef`. User request: make the Naver sign-up conversion collectable (NHN DATA inspection). |
| Source | General Pages `ba256f2`, router `c233200`, branch `main`, no tag. |
| Scope | Direct visitors (no `NaPm`) never saw the consent box, so `sign_up` was never sent for them. Both sign-up forms (`/signup/`, `/auth/naver/`) now have an unticked, optional `[선택] 네이버 광고 측정 동의`, sharing one choice with the ad-visit box. Nothing is sent without it. Purchase logic unchanged. |
| Pages | `a0eef5a4-96bc-41ab-9858-7e61d26a8c7e` (branch `general-dec10nsu2`), artifact SHA-256 `ae8b66de11dc4a408ef9a542b3713719012c05d14fc26267ddfb56d8b3c653e1`, browser 104/104. |
| Workers | Router `205aaa19-6ff8-4b58-9766-9e597227e9a8` 100% (alias `dec10nsu2`). API Worker unchanged. |
| Tests | Static 464/464. `scripts/verify-live-signup-conversion.mjs` on the artifact and live: email and Naver sign-up, PC/mobile, ticked → one sign_up with the account key, unticked → no Naver request (8/8; servers faked, real `wcslog.js`). Live purchase check passed (Google and Naver). Route audit 24 checks, exit 0. Codex review: 2 findings; cross-tab checkbox state fixed in `ba256f2`, the other recorded in HANDOFF. Receipt by Naver not verified. |
| Rollback | Router `--promote-version 4c243717-9e06-4964-ad23-2d45027f44ed` (dec10nsu). |

## 2026-12-10 Naver sign_up conversion (general dec10nsu)

| Field | Record |
| --- | --- |
| Time | Router promote 2026-12-10 07:30:32 UTC (Claude Code), deployment `c60e4846-a3ff-4a49-875e-60a3ba7c04f6`. User request: fix the NHN DATA inspection failure (sign-up conversion not collected). |
| Source | General Pages `49cc74e`, router `cb7ff2d`, branch `main`, no tag. |
| Scope | Cause: only `purchase` was ever sent. `trackNaverSignup()` sends `wcs.trans({ type: "sign_up" })` once after an email or Naver sign-up completes. Consent text and privacy policy section 11 list 회원가입 여부; separate record `resetedu:naver:consent:signup:v1`, earlier consenters are asked again on an ad visit. `/auth/naver/` is reported as `/login/`. Purchase logic unchanged. |
| Pages | `ebcdd908-a66e-4ace-a0c7-30babbcb0313` (branch `general-dec10nsu`), browser 104/104. |
| Workers | Router `4c243717-9e06-4964-ad23-2d45027f44ed` 100% (alias `dec10nsu`), 28 general origins. API Worker unchanged. |
| Tests | Static 462/462. Live PC/mobile with the real `wcslog.js`, mocked auth/API and intercepted collection: consent → one sign_up with account key and ad click ID; refused or old consent → none. Purchase check: Google and Naver still sent. Route audit 24/24. Email sign-up not run end to end (static test only). Codex review unavailable (usage limit). Receipt by Naver not verified. |
| Rollback | Router `--promote-version ed6fc1b6-d6a8-476c-a918-0e52e6ae52ab` (dec09wd2). |

## 2026-12-09 Member withdrawal (API withdraw endpoint, general dec09wd2)

| Field | Record |
| --- | --- |
| Time | API promote 15:59:24 UTC (deployment `42dc672a-bbce-47b6-abe9-f36810ebc7ee`); router promote 16:27:58 UTC (deployment `4d8f8c18-d878-4400-ae9b-9a2d490d2e9a`). Claude Code. User request: test Naver member to be withdrawn and a 회원탈퇴 feature. |
| Source | API `6157cc2`; general Pages `bdad522`; router `657c755`. |
| Scope | `POST /api/account/withdraw`: ID token, typed 회원탈퇴, login within 30 minutes, admin accounts refused; clears personal fields of `users/{uid}` and marks it withdrawn; deletes the Firebase Authentication account; Supabase member row marked withdrawn without personal fields. Payments, enrollments, progress, certificates untouched. Withdrawn Naver members re-join as new. Member page (`/login` when signed in) has a 회원탈퇴 panel; privacy policy section 9 explains it. |
| Workers | API `reset-edu-kakao-auth` `97add7ca-b6cd-4d52-9d62-2cbd979e060f` 100% (alias `withdraw`; Naver secrets carried over, start 302). Router `ed6fc1b6-d6a8-476c-a918-0e52e6ae52ab` 100% (alias `dec09wd2`), 27 general origins. Intermediate router `680c89d6` (dec09wd, `dddd9e32`) showed the withdrawal panel but the completion message was hidden by the immediate sign-out; fixed in `bdad522`. |
| Pages | General `de02b9aa-a4a3-41af-b458-0cdb1c038534` (branch `general-dec09wd2`), browser 104/104. |
| Tests | Static 459/459. Worker handler with stubbed Google APIs: missing confirmation 400, old login 403, admin 403, success writes users marker then `accounts:delete`. Live (mocked sign-in and API): panel, disabled until 회원탈퇴 typed, completion message, return home; Naver buttons PC/mobile reach `nid.naver.com`. Route audit 24/24. Real-account withdrawal not run by Claude. |
| Rollback | API `--promote-version 1675ab09-bd52-4d7e-b427-c79f14bb6f73`; router `--promote-version 4387cfe8-baf4-4389-bcfd-02af0ab7603f`. |

## 2026-12-09 Naver login live (general dec09naver; API secrets)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 15:11:48 UTC router promote (Claude Code), deployment `f7bce47c-b5f2-4f85-8cc8-4775ec9bbf6b`. |
| Source | General Pages `6658d55` (button default on, `NEXT_PUBLIC_NAVER_LOGIN_ENABLED=false` hides it), router `0b10cb1`. |
| API Worker | The operator added `NAVER_CLIENT_ID` and `NAVER_CLIENT_SECRET` in the dashboard (14:52–14:54 UTC; a mis-named first secret was deleted). Active API version is the dashboard version `1675ab09` (code of `dd537008` plus secrets). Next wrangler deploys keep the secrets. |
| Pages | General `0e4e1dd0-5668-42ac-8198-8f60b1fa9c19` (branch `general-dec09naver`), browser 104/104. Prison public page unchanged (`1409df3e`). |
| Workers | Router `4387cfe8-baf4-4389-bcfd-02af0ab7603f` 100% (alias `dec09naver`), 25 general origins. (A first attempt re-promoted `5e731e00` unchanged because the preview release directory name already existed.) |
| Tests | Static 455/455. Live PC and mobile: login and signup show the Naver button; it reaches `nid.naver.com` "NAVER 로그인" for the 리셋재범방지교육센터 app; `/auth/naver-callback/` has no analytics tags and a forged link is refused (nonce); privacy policy lists the Naver items. Route audit 24/24, `seo:live` 44/0. A real Naver account sign-up was not tested by Claude (needs the operator). |
| Rollback | Button only: router `--promote-version 5e731e00-ce97-456e-92a1-981e84d14b4a`. API: `--promote-version 8e423b16-b81a-41d5-9c4a-f670f93dbbb3`. |

## 2026-12-09 API Worker: Naver login into Firebase members (button not yet shown)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 14:42:57 UTC promote (Claude Code), deployment `e49854b8-0731-4964-aaa0-fc3fff986464`. User approval: "배포해". |
| Source | `0fdf94e` (Naver code `a240027`, `f5700dc`), clean clone. Also carries `lib/columns/initial.ts` wording (2026-12-08) into the Worker seed column. |
| Scope | `/api/auth/naver/callback` signs a Firebase custom token (uid `naver_<id>`) and returns to `/auth/naver-callback/`; new `/api/auth/naver/session` and `/api/auth/naver/complete`; `NAVER_REDIRECT_URI` var. Kakao unchanged. Pages not deployed: the button needs `NEXT_PUBLIC_NAVER_LOGIN_ENABLED=true` and the Worker secrets. |
| Workers | API `reset-edu-kakao-auth` `dd537008-b21e-46b4-9b98-39e02de1b5c6` 100% (alias `naver`). |
| Tests | Static 455/455. Local flag build Playwright 6 scenarios pass (button PC/mobile, new member, returning member, nonce mismatch, error notice; 0 token leaks). Live: kakao start 302, prison courses 200, naver session without login 401, document verify 400 (no body), naver start 1101 because `NAVER_CLIENT_ID`/`NAVER_CLIENT_SECRET` are not set yet. Route audit 24/24. Codex review unavailable (usage limit). |
| Rollback | `npm run cf:deploy -- --promote-version 8e423b16-b81a-41d5-9c4a-f670f93dbbb3 ...` |

## 2026-12-09 Header course menu (all 21) and per-course certificate samples (general dec09cert, prison-dec09menu)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 13:58:17 UTC router promote (Claude Code), deployment `d85b7785-aa01-468b-a62f-988b0b66bae6`. User requests: main page/header course menu missing courses; course pages all showed the 음주운전 certificate. |
| Source | General Pages `48e5210`, prison public `3108192`, router `0096457`, clean clones. |
| Scope | PC header course dropdown lists all 21 courses (was 15). Course detail hero shows that course's certificate: 19 images in `public/images/certificate-samples/` rendered from `CertificatePaper` with each course's certificate title and body; 음주운전 and 준법의식 keep their existing images. The main page icon grids already listed all 21. |
| Build | General browser 103 + 1 flaky (passed on retry), 0 failed; prison 104/104. |
| Pages | General `8b10ad7f-dcfa-4216-a6bf-691c81b91bca` (branch `general-dec09cert`); prison public `1409df3e-b507-473c-be15-294163b8828a` (branch `prison-dec09menu`). |
| Workers | Router `5e731e00-ce97-456e-92a1-981e84d14b4a` 100% (alias `dec09cert`), 24 general origins; `cb45e894` kept in prison asset origins. |
| Tests | Static 450/450. Live: header menu 23 items (전체 + 21 + 가족교육); six course pages load their own certificate image; prison 360px scrollWidth 360 and apply link to prison checkout; checkout and admin prison webpack unchanged. Route audit 24/24, `seo:live` 44/0. |
| Rollback | Router `--promote-version 3b712b1e-ed08-4943-b66e-ed8105b004c6` (dec09mob). |
| Production verification | Live 2026-12-09 14:00 UTC. |

## 2026-12-09 Mobile polish (general dec09mob, prison-dec09mob)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 13:03:38 UTC router promote (Claude Code), deployment `3dfd30f0-b7e2-4dde-92c4-c4850a2e511c`. User request: "모바일에서도 어색함 없게 잘 최적화 해줘". |
| Source | Pages (general and prison) `8e6c42d`, router `d41ffe7`, clean clones. |
| Scope | Home sticky AI button one line at 360-375px; prison selects no longer widen the page at 360px; course hero price fact spans a full row on phones; doubled blank band before the mobile course switcher removed; document carousel snaps to the page margin. Header untouched (its blue/gold quick links are fixed emphasis, not an active state). |
| Build | General `e9586cc45bad…` browser 104/104; prison `2751bf9a4900…` browser 104/104. |
| Pages | General `bb530fc6-869e-49a6-848b-05f352cd4f8e` (branch `general-dec09mob`); prison public `cb45e894-f6d9-4361-916c-ba2fe6dd99ab` (branch `prison-dec09mob`). Canonical unchanged. |
| Workers | Router `3b712b1e-ed08-4943-b66e-ed8105b004c6` 100% (alias `dec09mob`), 23 general origins; `PRISON_PUBLIC_PAGES_ORIGIN` cb45e894, `cbefe00b` kept in prison asset origins. |
| Tests | Static 448/448. Live 360px: AI button 44px tall (was 48, wrapped), price card 320px wide, CTA-to-switcher gap 48px (was 80), first document card at 20px (was 0), prison scrollWidth 360 (was 362) and apply link `/prison-education/checkout/…`; checkout and admin prison webpack unchanged. Route audit 24/24, `seo:live` 44/0. |
| Rollback | Router `--promote-version 763e35bb-0e00-43e2-b541-fc54d4fded8a` (dec09list). |
| Production verification | Live 2026-12-09 13:04 UTC. |

## 2026-12-09 PC course list shows all 21 courses (general dec09list)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 12:24:27 UTC router promote (Claude Code), deployment `89af29e6-af9f-45b6-8eb2-837c1be84746`. User request: "/courses/ 페이지에 과정 안보이는 과정이 많아". |
| Source | Pages `ea2218a`, router `122b92a`, clean clones. |
| Scope | `desktop-course-finder.tsx`: removed `max-h-[570px] overflow-y-auto` from the PC sidebar list (only 11 of 21 were visible without an inner scroll). Mobile grid already showed all 21. |
| Build | Artifact `464b23ca3370…`. Browser 103 + 1 flaky (passed on retry), 0 failed. |
| Pages | Fixed origin `d92c3ed2-a8ae-4aa8-bb9b-72470ce502ec` (branch `general-dec09list`). Canonical unchanged. |
| Workers | Router `763e35bb-0e00-43e2-b541-fc54d4fded8a` 100% (alias `dec09list`), 22 general origins. Prison settings unchanged from dec09adall. |
| Tests | Static 448/448. Live PC: 21 sidebar links, 0 clipped. Route audit 24/24, `seo:live` 44/0, prison page still on prison-dec09seo. |
| Rollback | Router `--promote-version dacd1517-fa8f-4986-afb9-aa118a7cd233` (dec09adall). |
| Production verification | Live 2026-12-09 12:24 UTC. |

## 2026-12-09 Ad landing FAQs for 13 more courses + public prison page on its own pinned build (general dec09adall, prison-dec09seo)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 11:56:51 UTC router promote (Claude Code), deployment `5b690d07-d562-4e32-89dd-09fc47934423`. User directive: "니가 할 수 있는거 다 진행하고 … 배포할거 있으면 다 배포해". |
| Source | General `1f33533`, prison `4a0225d` (same code), router `49ace74`; all from clean clones. |
| Scope | 13 course FAQs (sentencing materials, certificate, 이수증, real document names). Router `PRISON_PUBLIC_PAGES_ORIGIN` serves only `/prison-education/` from prison build `cbefe00b` (built with `NEXT_PUBLIC_PRISON_API_BASE_URL` = the API host already in the pinned 4c92e156 bundle, so the apply button opens `/prison-education/checkout/`). Checkout and payment success stay on `4c92e156`, admin on `81653146`. Prison page now shows the source title "수용자 재범방지교육·구치소 교도소 서면교육", Course JSON-LD and the 9 prison FAQs. |
| Build | General artifact `8b843841ffc4…` browser 104/104; prison artifact `ae225df5c2c9…` browser 104/104 (release dirs rel-dec09adall, rel-prison-dec09seo). |
| Pages | General fixed origin `1f94a94d-bab8-4a67-87d6-d1326426d4eb` (branch `general-dec09adall`); prison fixed origin `cbefe00b-c049-455d-b841-f11ff4c9558c` (branch `prison-dec09seo`). Canonical `4c92e156` unchanged. |
| Workers | Router `dacd1517-fa8f-4986-afb9-aa118a7cd233` 100% (alias `dec09adall`), 21 general origins, `cbefe00b` first in `PRISON_ASSET_ORIGINS`. |
| Tests | Static 447/447 (router test: only the public prison page moves; prison Flight forces full loads). Live: 15 course pages show the new FAQ with Ads-Naver UA + NaPm; prison page 200, scoped header, canonical, no X-Robots-Tag; checkout webpack `3f37fbc7` and admin `c2f1b995` unchanged; new prison chunks 200. Live browser PC and mobile: product + course selection gives `/prison-education/checkout/?…` links; clicking lands on `/login/?next=/prison-education/checkout/…` (not logged in), no page errors. Route audit 24/24, `seo:live` 44/0. No real payment. |
| Rollback | Router `--promote-version c9cc65ab-cdc3-4a37-9936-f22a4feeeb71` (dec09adrel; prison page back on 4c92e156). |
| Production verification | Live 2026-12-09 11:57 UTC. |

## 2026-12-09 Ad landing relevance FAQs (general dec09adrel)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 10:55:31 UTC router promote (Claude Code), deployment `33cbfa71-5ef5-4022-abd6-82b9082ae772`. User approved ("배포해"). |
| Source | Pages artifact built from `821c2cb` (branch `ad-relevance-dec09`), merged into main `a25c035`; non-docs tree identical, so the tested preview artifact was reused. Router `4bafd7c`, deployed from a clean clone. |
| Scope | `lib/faq/faq-content.ts`: new sentencing-material FAQs for DUI, sexual offence, drug, voice phishing; 성추행/성폭행 and 카촬죄 named in existing answers; home answer names 재범방지 서약서. Report `docs/investigations/2026-12-09-naver-ad-relevance.md`. No title, H1, price, layout, payment, auth or tracking change. |
| Build | Artifact SHA-256 `526c7df2649f…` (see release dir rel-dec09adrel). Browser 104/104, 0 flaky. |
| Pages | Fixed origin `e12d24f8-a1a1-4a5a-b92f-2553f4aee0a1` (branch `general-dec09adrel`). Canonical `4c92e156` unchanged. |
| Workers | Router `c9cc65ab-cdc3-4a37-9936-f22a4feeeb71` 100% (alias `dec09adrel`), 20 general asset origins. |
| Tests | Static 446/446. Live: 6 landing pages 200 with Ads-Naver UA + NaPm, new FAQ text present, account bar present; route audit 24/24 no errors; `seo:live` 44/0; Ads label present in live checkout bundle. |
| Rollback | Router `--promote-version c70296b6-026d-4d08-9835-bb2876ba65e0` (dec09col). |
| Production verification | Live 2026-12-09 10:55 UTC. |

## 2026-12-09 Expert column links hidden (general dec09col)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 10:27:57 UTC router promote (Claude Code), deployment `630fe909-b447-4540-8cc9-773c70d71d46` |
| Source | Pages `9418d5f`, router `334d925`. Router deployed from a clean clone (main checkout held the user's untracked keyword CSV). |
| Scope | User request: hide columns from menus, links only. `lib/columns/visibility.ts` `COLUMNS_LINKED=false`: header PC/mobile menu, home column section, course related columns and list link, FAQ answer links, prison page link (source only). Home mobile quick menu shows 가족교육 in the freed slot. Column pages, sitemap (11 column URLs) and RSS unchanged. |
| Build | `prepare-pages --general-release-id dec09col`. Artifact SHA-256 `2ef779e3fbdfbd80d244e31a13475f98cfee45a9498dc101d93307db6dd27b07`. Browser 104/104 (0 flaky). |
| Pages | Fixed origin `a6ecdc1f-1051-4371-be2b-0b1bb77b482f` (branch `general-dec09col`). Canonical `4c92e156` unchanged. |
| Workers | Router `c70296b6-026d-4d08-9835-bb2876ba65e0` 100% (alias `dec09col`), 19 general asset origins. |
| Tests | Static 445/445. Live: 0 `/columns` links on home, courses, 2 course pages, about, reviews, family, login, signup; `/columns/`, a column page, sitemap, RSS 200. `/prison-education/` (pinned prison build) and `/checkout/` (pinned older origin) still show one column link. Route audit 24/24, `seo:live` 44/0, Naver file identical. |
| Rollback | Router `--promote-version beb40a4f-49e6-4652-9561-790771ba682c` (dec09signup). |
| Production verification | Live 2026-12-09 10:28 UTC. |

## 2026-12-09 Signup layout: form first, one PC screen, sticky submit (general dec09signup)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 09:35:37 UTC router promote (Claude Code), deployment `7af020c7-6c61-4ff6-94f6-2279a4711f12` |
| Source | Pages `4b548a7`, router `d4966e8`. Clean clone of `main`. |
| Scope | `app/components/auth-page.tsx` signup mode only: mobile shows the form before the promotion intro; PC card has no inner scroll; fields in two columns; login/signup tabs, eyebrow and default notice hidden on signup; "필수 약관 전체 동의" toggles the same `termsAccepted`/`privacyAccepted`; submit sticky on mobile (54px, "회원가입하고 바로 시작하기") with a hint while consent is missing; autocomplete/inputMode on fields. Handlers, validation, Firebase, consent records, analytics and login layout unchanged. |
| Build | `prepare-pages --general-release-id dec09signup`. Artifact SHA-256 `558bb9e7a530f5ad966c0148c78fedbd1a1663aa9bc97973fe7534302a85048f`. Browser 104/104 (0 skipped, 0 flaky). |
| Pages | Fixed origin `5e2fc4d3-4c0f-44d3-96e4-9161fcc33226` (branch `general-dec09signup`). Canonical `4c92e156` unchanged. |
| Workers | Router `beb40a4f-49e6-4652-9561-790771ba682c` 100% (alias `dec09signup`), 18 general asset origins. |
| Tests | Static 444/444. Live signup (iPhone 13, iPhone SE, 1366x768): button on first screen (before: mobile 1558px, PC hidden in inner scroll; after: mobile sticky at 572px, PC 696px), first input 259px (was 731px); fill without submit: date formats, all-agree and single boxes sync, button disabled→enabled→disabled. Firebase blocked: form still renders. Login positions within 4px of previous. Route audit 24/24, `seo:live` 44/0, Naver file 200 identical, AW tag present. |
| Rollback | Router `--promote-version 87e120de-57c6-46ab-8436-5bdc4cd2a493` (dec09meta), then `6becd09a-…` (dec09ad). |
| Production verification | Live 2026-12-09 09:35 UTC (propagation < 15 s). |

## 2026-12-09 SEO metadata 40/80 and course layout-shift fix (general dec09meta)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 07:27:46 UTC router promote (Claude Code), deployment `616fb1b5-4e15-4a21-8589-9b56f5d3a778`. Previews uploaded 07:08–07:12 UTC. |
| Source | Pages `0364d1c` (`8a240c2` readability classes before paint, `0364d1c` metadata), router `0b3c651`. Clean clone of `main`. |
| Scope | Naver Search Advisor: description/og:description over 80 characters. Home description = approved wording (75 chars), title unchanged. 21 course descriptions (`lib/seo/course-seo.ts`, 5 titles shortened), 10 column search descriptions (`lib/seo/column-seo.ts`, 2 titles shortened; in-page summaries unchanged), about/reviews/verify-document/terms/privacy/refund/family/courses via `lib/seo/page-metadata.ts` (own og:description instead of layout default). Prison description shortened in source only (served from pinned prison build `4c92e156`). Course page CLS fix: `body.readability-boost` set by inline script before paint (`lib/readability-route.ts`). |
| Build | `prepare-pages --general-release-id dec09meta`, Node 22.21.1. Artifact SHA-256 `5dbc7463c6dab334d5cb96938707139efdc4d094d1dd76bb18dc2db59c568204`. Browser 103 expected + 1 flaky (passed on retry), 0 skipped, 0 failed; wrapper accepted. Rerun of the same artifact with the report kept: 104/104 expected, 0 flaky, 0 skipped, 0 failed (one-off retry, not reproduced). |
| Pages | Fixed origin `a190a16c-da45-4c37-9a09-33da485f8660` (branch `general-dec09meta`). Canonical `4c92e156` unchanged. |
| Workers | Router `87e120de-57c6-46ab-8436-5bdc4cd2a493` 100% (alias `dec09meta`), 17 general asset origins. API unchanged. |
| Tests | Static 443/443. Built HTML of 44 sitemap URLs: title ≤40, description and og:description ≤80, 44/44 descriptions unique, og = description, one tag each. Pages preview: new descriptions on home/course/column/about. Local `wrangler dev`: home, NaPm, gclid identical new metadata; prison → prison release; checkout/payment old origin noindex; account bar; Naver file byte-identical; dec09meta, dec09ad, dec08faq2 chunks 200. Local CLS course pages 0.218 → 0.002. |
| Rollback | After promotion: `--promote-version 6becd09a-d069-4f28-96ea-23b969cca238` (dec09ad), then `320f76c7-e370-4f04-a36e-b877fe42cfca` (dec08faq2). |
| Production verification | Live 2026-12-09 07:27 UTC (propagation < 15 s). Home `cache-control: no-store`. 44 sitemap URLs fetched live: one title/description/og/canonical each, title ≤40, description ≤80, og = description, 44 unique — except `/prison-education/` (pinned prison build: lengths 23/53 but og:description is the old layout default; needs a prison build). Home, NaPm, gclid, course, column, about pages: identical metadata for PC, mobile and Yeti UAs. Naver file 200 byte-identical; meta verification and AW-18408125908 present. `seo:live` 44 URLs 0 findings. Route audit 24/24 200, account bar, 0 page errors, 0 failed assets. Live mobile CLS: course pages 0.002 (was 0.218), home 0.002. |

## 2026-12-09 Ad relevance: home H1/key facts, course H1/FAQ, Naver ownership file (general dec09ad)

| Field | Record |
| --- | --- |
| Time | 2026-12-09 06:37:10 UTC router promote (Claude Code), deployment `829b1559-6a0e-4873-bc2d-4b1342fedd15` |
| Source | Pages `5c67b9f` (`daa276b` home, `5c67b9f` courses), router `3608b83` (includes `9bcdb83` Naver ownership file route). |
| Scope | Home H1 "온라인 재범방지교육 및 양형자료 준비", key facts (price, ~1h, certificate, 21 types), single shared reviews/columns/FAQ (duplicate PC/mobile text 136 → 59 lines). Course H1 `{course} 온라인 과정`, study time/how to apply, keyword-intent FAQ. `/navere19d2541b21449aba7bb0c8cbfa1202a.html` served by router. |
| Build | `prepare-pages --general-release-id dec09ad`. Artifact SHA-256 `4762ed11bb8be2d2b16fdcb4f4a5f523757847a84619b253eadf01aa1cadc231`. Browser 104/104 (0 skipped, 0 flaky). |
| Pages | Fixed origin `8af63e99-f038-42d2-a5b3-a416bb613e21` (branch `general-dec09ad`). Canonical `4c92e156` unchanged. |
| Workers | Router `6becd09a-d069-4f28-96ea-23b969cca238` 100% (alias `dec09ad`), 16 general asset origins. |
| Tests | Static 438/438. Live: Naver file 200, body byte-identical (67 B), also Yeti/AdsBot-Naver/HTTP 200; meta `naver-site-verification` kept. `seo:live` 44 URLs 0 findings. Route audit 24/24 200, account bar, 0 page errors, 0 failed assets. NaPm/gclid 200, AW-18408125908 present. Regression found: mobile course CLS 0.218 (was 0.098) → fixed in dec09meta. |
| Rollback | Router `--promote-version 320f76c7-e370-4f04-a36e-b877fe42cfca` (dec08faq2). |
| Production verification | Live 2026-12-09 06:37 UTC, propagation < 20 s. |

## 2026-12-08 FAQ rebuild: home, 21 courses, family (general dec08faq2)

| Field | Record |
| --- | --- |
| Time | 2026-12-08 14:29:52 UTC router promote (Claude Code) |
| Source | Pages `1ca388d` (`524d916` content+accordion, `2a50060` home, `72f6ee5` courses, `148ca4f` family, `d93eec6` prison source only, `1ca388d` live mobile/family fix), router `37455c9`. Clean clone of `main`. Preview dec08faq (`d93eec6`) built and checked but not uploaded: its family FAQ sat in an unused component and the mobile home FAQ in a `{false && ...}` block. |
| Scope | `lib/faq/faq-content.ts` (145 Q&A: home 18, 21 courses x 5-6 = 106, common 7, family 5, prison 9). `app/components/faq-accordion.tsx` `<details>` accordion: all answers in initial HTML (PC home previously rendered answers only on click; phones had no home FAQ). Home: 10 shown, 8 under "질문 더 보기". No FAQPage markup. |
| Build | `prepare-pages --general-release-id dec08faq2`, Node 22.21.1. Artifact SHA-256 `8d1b9dfad12a0b91674827f81ab4996738472667c4e8453d13b426f17f4fcbd8`. Browser 104/104 (0 skipped, 0 flaky). `seo-audit` 44 URLs 0/0. Receipts `~/.local/state/resetedu/release-evidence/general-dec08faq2-receipts`. |
| Pages | General fixed origin `e15c1667-df6d-4bd9-ba7d-9e1de64a9993` (branch `general-dec08faq2`). Canonical `4c92e156` unchanged. |
| Workers | Router `320f76c7-e370-4f04-a36e-b877fe42cfca` 100% (alias `dec08faq2`), 15 general asset origins. API unchanged. |
| Tests | Static 406 pass/0 fail (+25 on release out/). Live HTML (Yeti UA): every FAQ question and answer present on home and 22 pages. `seo:live` 44/44, 0 findings. Route audit 24/24. 25 FAQ link targets 200. PC/mobile: 10 questions at load, "더 보기" closed, tap opens answer, no overflow, no JS errors. |
| Rollback | Router `--promote-version 78227318-7ff8-47c6-9424-d34ee485aa63` (dec08trust2), then `fccde558-1946-43b3-be36-c90d8f3809d2` (dec08tbl3). |

## 2026-12-08 Trust facts, support hours, course curriculum, review states (general dec08trust2)

| Field | Record |
| --- | --- |
| Time | 2026-12-08 13:49:21 UTC router promote (Claude Code) |
| Source | Pages `1209eea` (`5bd60c9` reviews, `7e594e6` hours, `19b3e72` trust line, `d72ce35` course facts/curriculum, `f251e45` prison title (source only), `22f81c8` tests, `0781391` column fallback, `1209eea` column ranking), router `2abbea4`. Clean clone of `main`. Preview dec08trust (`bf07106d`) uploaded and checked, never routed. |
| Scope | Home reviews: loading/error states no longer say "no reviews". Home and checkout show official hours (연중무휴 10:00-23:00) instead of "24시간 상담". Home trust line: 심리상담사 1급 운영, 발급번호 진위확인, 수용자 서면교육. Course hero: price/수강방법/수료증/운영 facts. Course curriculum (whyNeeded, learningPoints) for the 15 courses with their own data; the 6 templated courses are excluded. Related columns: course-specific first, then the three general guides (14 courses had none). |
| Build | `prepare-pages --general-release-id dec08trust2`, Node 22.21.1. Artifact SHA-256 `781ea4da932b268c9c8fc45f63fa0e0d7ef7ff780515e7b2827442ed8fd119f8`. Browser 104/104 (0 skipped, 0 flaky). `seo-audit` on out/ 44 URLs 0/0. Receipts `~/.local/state/resetedu/release-evidence/general-dec08trust2-receipts`. |
| Pages | General fixed origin `3ff3d507-f53d-4349-9fb5-87668f95394c` (branch `general-dec08trust2`). Canonical `4c92e156` unchanged. |
| Workers | Router `78227318-7ff8-47c6-9424-d34ee485aa63` 100% (alias `dec08trust2`), 14 general asset origins. API unchanged. |
| Tests | Static 398 pass/0 fail (+25 HTML-output on release out/). Live `seo:live` 44/44, 0 findings. Route audit 24/24. Live PC/mobile: reviews render (7 approved), hours, trust line, course facts, curriculum, DUI column first, Ads tag and Naver verification present. |
| Rollback | Router `--promote-version fccde558-1946-43b3-be36-c90d8f3809d2` (dec08tbl3). |

## 2026-12-08 Column table column widths (general dec08tbl3)

| Field | Record |
| --- | --- |
| Time | 2026-12-08 11:39:00 UTC router promote (Claude Code) |
| Source | Pages `d123925` (table fix `18834e8`, `db2d7d1`, `d123925`), router `f080afa`. Clean clone of `main`. Intermediate previews dec08tbl (`3c910b34`) and dec08tbl2 (`d767a8d2`) were uploaded and checked but never routed. |
| Scope | `app/columns/[slug]/page.tsx` `ColumnTable`: every header cell was `w-1/2`, so three-column tables squeezed the last column to one word per line. Short label columns (≤10 characters) now shrink to content, other two-column tables split evenly, wider tables size by content, four-column tables keep 640px and scroll on phones, Korean words do not break. |
| Build | `prepare-pages --general-release-id dec08tbl3`. Artifact SHA-256 `544a445095a34adea45d3730da9d8897c49eb36a18c2cfcfe8c5e0bc0273ee67`. Browser 104/104. Receipts `~/.local/state/resetedu/release-evidence/general-dec08tbl3*-receipts`. |
| Pages | General fixed origin `20c705fe-f27a-4d2a-bc99-10293c2589bb` (branch `general-dec08tbl3`). Canonical `4c92e156` unchanged. |
| Workers | Router `fccde558-1946-43b3-be36-c90d8f3809d2` 100% (alias `dec08tbl3`), 13 general asset origins. API unchanged. |
| Tests | Static 419 (394 + 25 HTML-output on release `out/`). Every column table measured on PC and mobile on the preview. Live `seo:live` 44/44 indexable, 0 findings. Route audit 24/24. |
| Rollback | Router `--promote-version c2e0e745-1229-455f-8959-7331f3172eb0` (dec08col). |

## 2026-12-08 Columns with real document samples (general dec08col) and /verify-document/ on the general build

| Field | Record |
| --- | --- |
| Time | 2026-12-08 10:05:57 UTC router `020b05c5` (dec08verify); 10:36:31 UTC router `c2e0e745` (dec08col). Claude Code. |
| Source | Router `3d01ace` (dec08verify), Pages `7471543`, router `d93a9df` (dec08col). Clean clones of `main`. |
| Incident | 10:00:39 UTC router `f32ff363` (source `40b622f`) also moved `/prison-education/` to the general build. That build's apply button opens `/checkout/order/` instead of `/prison-education/checkout/` (`NEXT_PUBLIC_PRISON_API_BASE_URL` is set only in the pinned prison build 4c92e156). Found in the post-promote browser check; router back to `50933182` at 10:02:25 UTC (~2 min). Prison checkout, payment success and admin were never moved. `3d01ace` limits the code allow-list to `/verify-document/` and a test pins the prison page. |
| Scope | dec08verify: `GENERAL_PUBLIC_PAGES=["/verify-document/"]` serves the verification page from the general build (same form code and lookup API as 9a7abc3b; canonical and description now live). dec08col: three new columns (certificate issuance, family application for inmates, legal compliance education), `[[figure:doc-*]]` document-sample figures and covers made from admin preview samples (`public/images/columns/documents/`). |
| Build | `prepare-pages --general-release-id dec08col`, Node 22.21.1. Artifact SHA-256 `786b8e5e8b65a0079994bf222f90f0f48dfb4cf189d0196df6e4a7f91b4a5ad1`. Browser 104/104 (0 skipped, 0 flaky). Release directory on /tmp (home disk full); receipts copied to `~/.local/state/resetedu/release-evidence/general-dec08col*-receipts`. dec08verify evidence `~/.local/state/resetedu/release-evidence/general-dec08pub-*`, `general-dec08verify-*`. |
| Pages | General fixed origin `6fcacdcd-3b01-41fb-933c-73e737a3019e` (branch `general-dec08col`). Canonical `4c92e156` unchanged. |
| Workers | Router `c2e0e745-1229-455f-8959-7331f3172eb0` 100% (alias `dec08col`), 12 general asset origins. API `8e423b16` unchanged. |
| Tests | Static 418 (393 + 25 HTML-output tests run on the release `out/`). `seo:check` 44 URLs 0/0. Live `seo:live` 44/44 indexable for four User-Agents, 0 findings; private pages keep noindex. Route audit 24/24 PC+mobile. Verification lookup on PC and mobile shows the not-found message for an unknown number. Codex review: usage limit. |
| Rollback | Router `--promote-version 020b05c5-d49f-4555-8bfa-109a44e4a0fc` (dec08verify), then `50933182-0ac3-4e81-beed-4890433d17fd` (dec08seo2). |

## 2026-12-08 SEO follow-up and /courses/ noindex fix (general dec08seo2)

| Field | Record |
| --- | --- |
| Time | 2026-12-08 09:29:57 UTC router promote (Claude Code) |
| Source | Pages `f5323ad90afe0f6f374a93000e78bc64dcd1e9f2`, router `f7d5960b3b18b9e449b5c3f76c3ee78de06e786d` (config `7b458e6`, noindex fix `6210e41`). Clean clone, `main`. |
| Cause fixed | Every hashed Pages deployment URL answers `X-Robots-Tag: noindex`. The router removed it in `rewriteAccountBar`, but the home/course-list branch of `releases/home-cards/worker.js` returned the upstream headers unchanged, so `https://resetedu.kr/courses/` sent `noindex` to every crawler (Search Console URL inspection 2026-12-08 18:10 KST: "색인 생성 허용 여부: 아니요"). The branch exists since at least `cac5460` (2026-12-04); `/courses/` was the only sitemap URL affected. Fix: `withoutPreviewNoindex` in `general-release.mjs`, used by both branches; it removes only the exact value `noindex` on production general routes, so `noindex, nofollow, noarchive` from `public/_headers` and the router's admin header stay. |
| Scope | Router noindex fix; hero image as committed WebP (`public/images/home/justice-scales-hero.webp`, 60 KB); descriptions for terms, privacy, refund, reviews, verify-document; hidden mobile course-list title h1 → h2; About expertise line and differentiators; RSS headings/lists/links and lastBuildDate; column cross-links; prison page metadata/JSON-LD (source only, see below); `scripts/seo-live-audit.mjs`. No change to checkout, payment, auth, admin, prison routing or ad conversion code. |
| Build | `prepare-pages --general-release-id dec08seo2`, Node 22.21.1. Artifact SHA-256 `a00c3ff8bf1da6b1990a4eb3d52722d7c8629705da60e4773a4fc59968253049`. Browser 104/104 (0 skipped, 0 flaky). Evidence `~/.local/state/resetedu/release-evidence/general-dec08seo2{,-router-preview,-router-promote}`. |
| Pages | General fixed origin `deb409e0-4f95-4ffe-acd7-3d5a753a0306` (branch `general-dec08seo2`). Canonical `4c92e156` unchanged. |
| Workers | Router `50933182-0ac3-4e81-beed-4890433d17fd` 100% (alias `dec08seo2`), before `00cb3476` 100%. `GENERAL_ASSET_ORIGINS` 11 origins (all prior kept). API `8e423b16` unchanged. |
| Tests | Static 415/415 (25 HTML-output tests run against the release `out/`). `seo:check` on artifact: 41 URLs, 0 errors, 0 warnings. Live `seo-live-audit`: 41/41 HTTP 200, no `noindex`/`none` in header or meta for browser, Googlebot Smartphone, Google-InspectionTool and Yeti User-Agents; 10 private paths keep noindex; fixed preview origins keep noindex; ad-parameter URLs canonicalize to the clean URL. One finding: `/verify-document/` short description and no canonical (prison build). Route audit 24/24 PC+mobile, checkout/payment/prison/admin/verify on their prior builds. Home hero 200, CLS 0.0005 PC / 0.0018 mobile. |
| Not live | `/prison-education/` and `/verify-document/` come from the prison fixed origin (`PRISON_PAGES_ORIGIN` 4c92e156) together with prison checkout and payment success; their SEO source changes wait for a dedicated prison release. |
| Rollback | Router `--promote-version 00cb3476-7145-4458-bce2-327ff8c88809` (dec08seo), or `017f482d-b7ee-4605-9fc5-a1ca038eda47` (dec07home2). |

## 2026-12-08 Organic search SEO (general dec08seo)

| Field | Record |
| --- | --- |
| Time | 2026-12-08 08:33 UTC router promote (Claude Code) |
| Source | Pages `1bf333a9e633647c567cfcda0997b51fac5f2842` (SEO commits `9f8ccb6`..`c1b179b`), router `1ff4bab82468b6c38f6a1258fb3239faca3af8d4`. Clean clone, `main`. |
| Scope | Removed claims of 시험평가결과서 and 충동조절교육; replaced 국내 최대 규모 intro line; favicon/icon/logo; home title, description, EducationalOrganization + WebSite JSON-LD; per-course titles/descriptions (`lib/seo/course-seo.ts`), Course + BreadcrumbList JSON-LD and related-column links on course pages; five new columns; `seo:check` and content tests; `docs/seo/`. No change to checkout, payment, auth, admin, prison or ad conversion code. |
| Build | `prepare-pages --general-release-id dec08seo`, Node 22.21.1. Artifact SHA-256 `a9d55f2cc64cf52a375903cf50ce5b3882b3daf0f2a0322143fb18599b24abe3`. Browser 104/104, no retries. Evidence `~/.local/state/resetedu/release-evidence/general-dec08seo{,-router-preview,-router-promote}`. |
| Pages | General fixed origin `038dc6c5-fcd0-4442-958c-3065195f3ab6` (branch `general-dec08seo`). Canonical `4c92e156` unchanged. |
| Workers | Router `00cb3476-7145-4458-bce2-327ff8c88809` 100% (alias `dec08seo`); `GENERAL_ASSET_ORIGINS` keeps all prior general origins and adds dec08seo. API `8e423b16` unchanged. |
| Tests | Static 412/412. `seo:check` on artifact: 41 URLs, 0 errors, 6 warnings (short legal-page descriptions, two H1 on `/courses/`). Live: 41/41 sitemap URLs 200, RSS 7 items, favicon/icon/logo 200, title, intro line, `AW-18408125908`, naver-site-verification present. Route audit 24/24 PC+mobile, general routes on dec08seo webpack, checkout/payment/verify/prison/admin on their prior builds. |
| Known | `/images/resetedu-justice-scales-hero-v1.png` 404 (also 404 on dec07home and dec07home2): file is excluded by `.gitignore` `resetedu-*.png`, so clean builds lack it. Decorative, aria-hidden. Not fixed in this release. |
| Rollback | Router `--promote-version 017f482d-b7ee-4605-9fc5-a1ca038eda47` (dec07home2). |

## 2026-12-07 Main page course icon order and intro line (general dec07home, dec07home2)

| Field | Record |
| --- | --- |
| Time | dec07home ~12:05 UTC, dec07home2 ~12:25 UTC (Claude Code) |
| Source | Pages `d3008ad` then `8495651`; router `13f199f` then `1944fd8`. Clean clones. |
| Scope | Main page 사건유형별 교육 안내: intro line now 국내 최대 규모, 21개 사건유형별 재범방지교육과정을 운영합니다. 내 사건 유형을 선택해 교육내용을 확인하세요. PC and mobile icon grids share `lib/course/home-course-order.ts` (estimated demand; first eight keep the mobile grid's earlier priority). Prison course order restored (`fd7bc07`; API back on `8e423b16`, same code). |
| Build | `prepare-pages --general-release-id dec07home2`. Artifact SHA-256 `706f233c11068b96a7f513d684e0686b72e5d32189ae5ae93c86f48b3f7bcaa1`. Browser 104/104, no retries. (dec07home `79395c96…`, 104/104.) |
| Pages | General fixed origin `5a51b599-7b5a-4c63-ad14-bca215f966f2` (dec07home2). dec07home `f3f4bda6` kept as asset origin. Canonical `4c92e156` unchanged. |
| Workers | Router `017f482d-b7ee-4605-9fc5-a1ca038eda47` 100% (alias `dec07home2`), `GENERAL_ASSET_ORIGINS` adds dec07home and dec07home2. API `8e423b16` 100%. |
| Tests | Static 407/407. Live main page PC and mobile: new intro, same 21-icon order, no page errors. Route audit 24/24. |
| Rollback | Router `--promote-version 129cf902-647b-4d8e-b91e-f48b714188c6` (dec07home) or `bb7a516f-81e1-43cb-85c5-8308a8652fd7` (dec07col main page). |

## 2026-12-07 Prison course order by estimated demand (dec07order, reverted)

| Field | Record |
| --- | --- |
| Time | 2026-12-07 ~12:10 UTC (Claude Code) |
| Source | `d835a5a` (`lib/prison/workflow.js` `PRISON_DEFAULT_COURSES` order only), clean `main`. |
| Scope | Prison application screens list courses in the API order; reordered to an estimate of demand (payment records were not readable from this workspace). Pages and router unchanged; the prison page swaps to the API order after load. |
| Workers | API `reset-edu-kakao-auth` `4f5718a8-2f61-4758-8480-d415a9bea5bd` 100% (alias `prison-order`). |
| Tests | Static 407/407. Preview: courses 21 in new order, admin 403 without auth, `/api/me` 200. Live `/prison-education/` PC and mobile show the new order. |
| Rollback | API `--promote-version 8e423b16-b81a-41d5-9c4a-f670f93dbbb3`. |

## 2026-12-07 Google Ads purchase conversion review (no deployment)

| Field | Record |
| --- | --- |
| Source | `5ef0df8`: `docs/google-ads-conversion.md`, `scripts/verify-live-ads-conversion.mjs`. No production change. |
| Result | Live general (`9a7abc3b`) and prison (`4c92e156`) completion bundles already send `AW-18408125908/8QAaCN7_lMUdENTr1slE` (the "구매 (2)" snippet). Live check PC and mobile: one event, label/value/KRW/SHA-256 transaction ID match, no repeat on reload or revisit, none for unpaid virtual accounts, Naver purchase beacon once. Google requests were answered locally and never reached Google Ads. |

## 2026-12-07 Prison reissue uses current course text; plain confirmation line (dec07re)

| Field | Record |
| --- | --- |
| Time | 2026-12-07 10:30 UTC (Claude Code) |
| Source | API `26013db` + `42b9bb0` (deployed at `42b9bb07e121e51eaa241830104166029ec5cf70`), Pages `42b9bb0`, router `821ccc18549aba33218c0359d67736768fdc5bc4`, clean `main`. |
| Scope | (1) A first automatic issuance stores the text as a draft with `automatic: true`, and reissues reused it, so dec07txt wording never reached reissued documents. `getOfficialPrisonDraft` now returns the current course template for automatic drafts, and the upload handler records the issued text on them. Admin-saved drafts (no marker) keep their text. (2) Detail confirmation lines replaced by one line 서면교육 및 작성내용 확인 완료 (확인 전 before approval), `lib/prison/document-paper.tsx`. |
| Build | `prepare-pages --prison-release-id dec07re`, Node 22.21.1. Artifact SHA-256 `60a10a07e5ccf54eb6aa9d11e160ca40111dfd5aa391fceb681dbb84437c11bf`. Evidence `~/.local/state/resetedu/release-evidence/{api-dec07re-*,prison-dec07re-*}`. |
| Pages | Prison admin fixed origin `81653146-468e-4b51-9a73-6ac32c8ccfaf` (branch `prison-dec07re`). Canonical `4c92e156` unchanged. |
| Workers | API `8e423b16-b81a-41d5-9c4a-f670f93dbbb3` 100% (alias `prison-re`). Router `bb7a516f-81e1-43cb-85c5-8308a8652fd7` 100% (alias `prison-dec07re`), admin origin `81653146`, asset fallback adds it before fd90084d. |
| Tests | Static 407/407 (new reissue test fails on the previous code). Browser 104 (103 + 1 retry), 0 skipped or failed. Live route audit 24/24, new and previous admin chunks 200. Codex review not run: usage limit. No real issuance. |
| Rollback | Router `--promote-version 1d8d1c66-f5ad-4b71-b69c-ce7023fe398c`, API `--promote-version 440adfaf-007d-4c4e-9440-77f65a2e78d1`. |

## 2026-12-07 Prison completion detail wording for written self-study (dec07txt)

| Field | Record |
| --- | --- |
| Time | 2026-12-07 09:36 UTC (Claude Code) |
| Source | API and Pages `dc0d63e642c3218e0c64cdf88fb5f56522423203`, router `be0101acfe4205861796b7a18b593bb4dbc8bd3d`, clean `main`. |
| Scope | Prison completion detail text no longer says the center taught or explained in person (교육하였음, 설명하였음, 교육을 실시하였음, ~교육에서). 재산범죄 text reworded by hand in `lib/prison/course-content.js`; the other 20 prison courses convert the online-course verbs in `writtenEducation` (`lib/prison/course-templates.js`). Online course documents unchanged. Already issued documents and saved drafts keep their stored text. |
| Build | `prepare-pages --prison-release-id dec07txt`, Node 22.21.1. Artifact SHA-256 `a02e60915c62ceea9db561f6f9ff87553a3ec93269f13260b66062886f7aef40`. Evidence `~/.local/state/resetedu/release-evidence/{api-dec07txt-preview,api-dec07txt-promote,prison-dec07txt-pages,prison-dec07txt-router-preview,prison-dec07txt-router-promote}`. |
| Pages | Prison admin fixed origin `fd90084d-ebaf-4538-aa81-80caa1a396f9` (branch `prison-dec07txt`). Canonical and prison public origin `4c92e156` unchanged. |
| Workers | API `reset-edu-kakao-auth` `440adfaf-007d-4c4e-9440-77f65a2e78d1` 100% (alias `prison-txt`). Router `resetedu-home-card-release` `1d8d1c66-f5ad-4b71-b69c-ce7023fe398c` 100% (alias `prison-dec07txt`), `PRISON_ADMIN_PAGES_ORIGIN=fd90084d`, asset fallback adds fd90084d before 7093f01e. |
| Tests | Static 407/407. Browser 104 (103 + 1 passed on retry), 0 skipped, 0 failed. API preview: public 200 and admin 403 without auth, same as production. Live: route audit 24/24 (only `/admin/prison-education/` moved to webpack `253d9ac26abbe692`), new admin chunk 200 and 304 on revalidation, prior `7093f01e` admin chunk still 200. No real issuance. |
| Rollback | Router `--promote-version a41886d6-a9ac-45f8-9f8a-398034c53daf` (admin `7093f01e`; config `releases/home-cards/wrangler.prison-dec07txt-rollback.toml` also keeps the new assets), then API `--promote-version db2c6e6a-9050-4af2-8c87-f60d86d8322e` if needed. |

## 2026-12-06 Prison admin issuance and reload stability (dec07iss)

| Field | Record |
| --- | --- |
| Time | 2026-12-06 14:51 UTC |
| Source | Pages `3866d674e4a0413d4a1c458dcd4eedd3ecc56495`, router `169638e86bd6be554e10fd7a5e4d2fb42636cfd6`, clean main-based checkout. |
| Scope | Align the prison admin UI with the already deployed direct-registration issuance rules. Compact prison certificates keep the one-page A4 margin. Browser fixtures cover an unpaid direct registration with a future end date and the existing online restriction. |
| Build | `prepare-pages --prison-release-id dec07iss` using Node 22 and the established public settings. Artifact SHA-256 `b98dfe85d3fda0a4b0d33c7cb443240eaf318dc21bfc47979507e379b7a4bcce`. Receipts `/tmp/resetedu-dec07iss-approved` and `/tmp/resetedu-dec07iss-router-prod`. |
| Pages | Prison admin fixed origin `7093f01e-eeae-4b29-8d4a-82645facd9d2`; Pages canonical and prison public origin `4c92e156-da16-4898-8be7-beb7530794f5`; general origin `09406e9d`. |
| Workers | Router `a41886d6-a9ac-45f8-9f8a-398034c53daf` serves 100%, deployment `f2cdf7b1-e4e5-4a83-80c9-75c1277d7ada`, alias `prison-dec07iss`. API stays at `db2c6e6a-9050-4af2-8c87-f60d86d8322e` at 100%. |
| Rollback | Router version `a3391fb9-fd2d-4239-975b-24eddaae2e9d` restores admin origin `4dc9be23` and retains new and old assets. Prior active `d9819189-5ceb-4c4c-bf82-7856c0c49971` also remains available. |
| Tests | Static 407/407. Browser 104/104, no skipped or flaky. Production public route audit 24/24, admin 18 routes × 2 viewports 36/36, first load plus two normal reloads per viewport, new admin assets 24/24 with 304 and prior admin assets still available. General asset audit 21/21. Sitemap, RSS and robots 200. No real payment or production document issuance. |

## 2026-12-06 Router: 304 for prison asset revalidation (router-304)

| Field | Record |
| --- | --- |
| Deployment time | ~14:25 UTC (Claude Code) |
| Source | Router `f25d934`, clean `main`. |
| Scope | `servePrisonAsset` treats 304 as a hit. A normal reload revalidated `/__prison-release` assets; the pinned build's 304 was treated as a miss and the request fell through to a build without the file, returning a 404 HTML page, so `/admin/prison-education/` worked only after Ctrl+Shift+R. No origin or binding change. |
| Workers | `resetedu-home-card-release` `d9819189-5ceb-4c4c-bf82-7856c0c49971` 100% (alias `router-304`). |
| Tests | `npm test` 407/407 (new revalidation test fails on the old code). Live: 24/24 admin assets answer If-None-Match with 304 (before: 404); prison admin page opens on first load and two normal reloads on desktop and mobile. |
| Rollback | `--promote-version 8f696cfa-d3f5-40bc-aa94-44ff381806a0`. |

## 2026-12-06 Prison direct registration with only printed fields (dec07reg)

| Field | Record |
| --- | --- |
| Deployment time | API Worker ~13:37 UTC; Pages and router ~13:55 UTC (Claude Code) |
| Source | API Worker and Pages `0c62ea1` (clean clone `/tmp/resetedu-reg.E4b1W6`), router config `234b73b`. |
| Scope | Direct registration and admin edits use `normalizeAdminPrisonApplication` (course, name, birth date, education period required; malformed email or date kept in notes). Issuance requires name and birth date instead of facility and prisoner number. Paid manual entries need an amount. Public checkout validation unchanged. Codex review: no P1; three P2 fixed in `0c62ea1`, two recorded (shipment completion without delivery info, API-only create without productId). |
| Build | `prepare-pages --prison-release-id dec07reg`. Artifact SHA-256 `a258339c47f6515df3c8a2ce9c8db1db1f32ae3da2445a6fe3f0738de9a48ad7`. Browser 104/104, no skips or flaky. |
| Pages | `zzang1` fixed deployment `4dc9be23`. Production alias `4c92e156` unchanged. |
| Workers | API `reset-edu-kakao-auth` `34e5129a-27da-4fa6-90c7-8c9ea87aeaad` 100% (alias `prison-reg`). Router `8f696cfa-d3f5-40bc-aa94-44ff381806a0` 100% (alias `prison-dec07reg`), `PRISON_ADMIN_PAGES_ORIGIN=4dc9be23`, asset fallback adds 4dc9be23 before f39ffb96. |
| Tests | `npm test` 406/406. API preview: admin route 403 without login, public routes 200. Live: prison legacy record and official issue specs pass, 18 admin pages open, admin bundle carries the new form text. |
| Rollback | API `--promote-version bb9e5cae-d4bd-4168-87dd-903a48dd1bc1`; router `--promote-version cce2552d-8a25-4881-bfcd-500b408f15d0`. |
| Production verification | 2026-12-06 ~14:00 UTC. Serving production traffic. |

## 2026-12-06 Expert column 음주운전 재발방지계획서 (general Pages dec07col)

| Field | Record |
| --- | --- |
| Deployment time | Pages upload ~13:35 UTC; router ~13:40 UTC (Claude Code) |
| Source | Pages `a33c3ff` (clean clone `/tmp/resetedu-col.lTCHBJ`), router config `cc3f81a`. |
| Scope | New built-in column `/columns/dui-relapse-prevention-plan/` (text, tables, HTML chart, steps, self-made SVG illustrations, example form, related courses, references, related columns, Article/BreadcrumbList JSON-LD, sitemap and RSS). Column list shows category. Existing column unchanged. No payment, auth, Ads or Naver code touched. |
| Build | `prepare-pages --general-release-id dec07col`. Artifact SHA-256 `439eee55e364bce1f8bf96e7564f6108f76ca6610ff215715b503f0e7a9d5dca`. Browser 104 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `09406e9d-e7f9-488f-a43d-2123eae88ebd`. Production alias `4c92e156` unchanged. |
| Workers | `resetedu-home-card-release` `cce2552d-8a25-4881-bfcd-500b408f15d0` 100% (alias `dec07col`), `GENERAL_RELEASE_ID=dec07col`, `GENERAL_ASSET_ORIGINS` adds dec07col and keeps dec05b–dec06seo. Prison origins unchanged at this step. |
| Tests | `npm test` 404/404 at `a33c3ff`. Live: column spec 4/4 (desktop, mobile), live route audit 24/24 with no errors, sitemap lists both columns. |
| Rollback | Router `--promote-version 9b560c7e-0ef9-4b29-8618-2ddc3bcb58a6`. |
| Production verification | 2026-12-06 ~13:45 UTC. Serving production traffic. Cover is an interim self-made illustration; the supplied photo was not received. |

## 2026-12-06 Prison document issuer 리셋에듀센터 (dec07issuer)

| Field | Record |
| --- | --- |
| Deployment time | Pages upload ~12:40 UTC; router ~12:42 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. Pages `7e4f3f6`, router config `da92055`. Clean isolated checkout. |
| Scope | Prison certificate and detail issuer line and the detail 교육기관 row read 리셋에듀센터 (matches the seal). API Worker unchanged (`bb9e5cae`). |
| Build | `prepare-pages --prison-release-id dec07issuer`. Artifact SHA-256 `febef31b8c29d34ddc5f903f800bab54ddd4af50623decae7f6a861475ad30b5`. Browser 100 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `f39ffb96`, preview branch `prison-dec07issuer`. |
| Workers | `resetedu-home-card-release` `9b560c7e-0ef9-4b29-8618-2ddc3bcb58a6` 100% (alias `prison-dec07issuer`), `PRISON_ADMIN_PAGES_ORIGIN=f39ffb96`, `PRISON_ASSET_ORIGINS=[f39ffb96, f54b9bcd, 294bad65, 27adbbbd, 153f52b5, f9c7a1ed]`. |
| Tests | `npm test` 400/400. Before this release, live document flows 12/12 (desktop and mobile) on `f54b9bcd` and every served admin asset byte-identical to its build. After: live flows 6/6, issued certificate shows 리셋에듀센터; 18 admin pages opened with a mocked login, none crashed or stayed on the permission check. |
| Rollback | Router `--promote-version c43111ef-4945-476c-9a2c-a29000b66dec`. |
| Production verification | 2026-12-06 ~12:50 UTC. Serving production traffic. |

## 2026-12-06 Prison admin crash fix for records without document fields (dec07fix)

| Field | Record |
| --- | --- |
| Deployment time | API Worker ~12:12 UTC; Pages upload ~12:13 UTC; router ~12:15 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. API Worker and Pages `6a4fdd2`, router config `dfd57d9`. Clean isolated checkout. |
| Incident | User report: `/admin/prison-education/` showed "Application error: a client-side exception". Reproduced on the live bundle: `Cannot read properties of undefined (reading 'completion')` in the list filter (`row.documents[kind]`, present since `0971a35`) when an application record has no `documents` field. |
| Scope | `normalizePrisonApplicationRecord` reads missing documents, materials, required types, product and applied date as empty in the admin list, detail and API actions; stored records are not rewritten. Browser regression `prison-admin-legacy-record.spec.ts`. |
| Build | `prepare-pages --prison-release-id dec07fix`. Artifact SHA-256 `2829f2ce6c5dc923af02c0ff7e821314bb36e3519ac5af3db8e43886128c0f86`. Browser 100 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `f54b9bcd`, preview branch `prison-dec07fix`. |
| Workers | `reset-edu-kakao-auth` `bb9e5cae-d4bd-4168-87dd-903a48dd1bc1` 100% (alias `prison-fix`). `resetedu-home-card-release` `c43111ef-4945-476c-9a2c-a29000b66dec` 100% (alias `prison-dec07fix`), `PRISON_ADMIN_PAGES_ORIGIN=f54b9bcd`, `PRISON_ASSET_ORIGINS=[f54b9bcd, 294bad65, 27adbbbd, 153f52b5, f9c7a1ed]`. Lookup alias unchanged (`f7c9e0dd`). |
| Tests | `npm test` 400/400. Live: the same repro with a record lacking those fields renders the list without a page error; admin flight requests 307 to a full load. |
| Rollback | Router `--promote-version ce7e3a4e-1f8b-4057-bcdc-f6ac2ad255a4` (brings the crash back for such records), API `--promote-version abc5bd49-44a0-4314-86c9-948ef7560524`. |
| Production verification | 2026-12-06 ~12:16 UTC. Serving production traffic. |

## 2026-12-06 Prison document footer without contact details (dec07footer)

| Field | Record |
| --- | --- |
| Deployment time | Pages upload ~11:44 UTC; router ~11:46 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. Pages `f080dc5`, router config `8fb4dc2`. Clean isolated checkout. |
| Scope | Prison certificate and detail footer: business registration number and verification address only (institution phone and email removed). Online documents, API Worker and other routes unchanged. |
| Build | `prepare-pages --prison-release-id dec07footer`. Artifact SHA-256 `10df75c09335e031f764b8af23f44705713de65bb939c7fe702bc802b655141a`. Browser 98 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `294bad65-3d8d-40db-9b20-92b492a339af`, preview branch `prison-dec07footer`. |
| Workers | `resetedu-home-card-release` `ce7e3a4e-1f8b-4057-bcdc-f6ac2ad255a4` 100% (alias `prison-dec07footer`), `PRISON_ADMIN_PAGES_ORIGIN=294bad65`, `PRISON_ASSET_ORIGINS=[294bad65, 27adbbbd, 153f52b5, f9c7a1ed]`. API Worker unchanged (`abc5bd49`). |
| Tests | `npm test` 399/399. Live: audit 24/24, live bundle 5/5; issued certificate and detail PDFs from the live bundle show the new footer and date-digit numbers. |
| Rollback | Router `--promote-version e6b4ebb3-c11b-48dd-a797-f6c1de213bb5`. Keep `27adbbbd` and earlier origins. |
| Production verification | 2026-12-06 ~11:47 UTC: `/admin/prison-education/` `webpack-473d3a071d392962`; other fingerprints unchanged. Serving production traffic. |

## 2026-12-06 Issue numbers without course words (issue-number)

| Field | Record |
| --- | --- |
| Deployment time | Lookup alias ~11:29 UTC; API Worker ~11:31 UTC (Claude Code) |
| Source | Branch `prison/official-documents`, commit `054f9b1` (number change `d907892`, DIG-A/B lookup fix `054f9b1`). Clean isolated checkout. |
| Scope | New issue numbers carry only the issue date and digits: online certificates issued by the API Worker `YYYYMMDD-` + 10 digits from the certificate ID; prison documents `YYYYMMDD-` + 12 random digits. Earlier numbers unchanged and verifiable (now including RESET-DIG-A/B). New `wrangler.lookup.toml` uploads the `issued-document-lookup` alias that serves `/verify-document/`. No Pages, router or data change. Not covered: Firebase Functions `saveCourseProgress`/`issueCertificate` still issue `CERT-DUI-…` (not deployed; no verified release path). |
| Workers | `reset-edu-kakao-auth` `abc5bd49-44a0-4314-86c9-948ef7560524` 100% (alias `issue-number2`). Lookup alias `issued-document-lookup` → `f7c9e0dd-67bb-4be4-b1b8-ac1de97eaa8f` (previous lookup version ID not listed by the API; it was older than the five most recent versions). |
| Tests | `npm test` 398/398. Codex review of `d907892`: P1 DIG-A/B lookup fixed; P1 Firebase path recorded; P2 (10-digit hash uniqueness, rollback, alias path) addressed by live alias checks. Live: lookup alias accepts new 10/12-digit and old formats (200), rejects malformed (400), other paths 404, CORS preflight 204 for resetedu.kr; API routes 200/403 as before. |
| Rollback | API Worker `--promote-version 30cdd834-a466-43ff-93c0-e40698c46be9` (new issuance returns to prefixed numbers; numbers already issued stay verifiable through the lookup alias). Lookup alias: keep `f7c9e0dd`; it verifies every format. |
| Production verification | 2026-12-06 ~11:32 UTC. Serving production traffic. |

## 2026-12-06 Direct registrations approved at registration (dec07manual)

| Field | Record |
| --- | --- |
| Deployment time | API Worker ~11:09 UTC; Pages upload ~11:10 UTC; router ~11:12 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. API Worker and Pages `a52a342`, router config `73b5b25`. Clean isolated checkout. |
| Scope | User directive: applications an administrator registers directly count as 교육 이수 승인 at registration. New ones store `registration=admin`, approved stage, `approvedAt` and an audit entry; earlier ones (no payment ID or non-online source) are treated as approved without data writes and labelled "교육 이수 승인 · <stage>" in the admin list and header. Material review no longer gates their issuance; paid status, a finished period (now checked for every document format), facility details and content still do. The detail confirmation prints the material-review line only when materials were submitted and reviewed. Online checkout applications unchanged. |
| Build | `prepare-pages --prison-release-id dec07manual`. Artifact SHA-256 `d560850e3f5ea609d300c47824fbf956cad73d35e47db9e2378c74c4c603082b` (`~/.local/state/resetedu/release-evidence/prison-dec07manual-pages-c/build.json`). Browser 98 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `27adbbbd-9a9f-414c-88fc-737115f59c21`, preview branch `prison-dec07manual`. Production alias remains `4c92e156`. |
| Workers | `reset-edu-kakao-auth` `30cdd834-a466-43ff-93c0-e40698c46be9` 100% (alias `prison-manual`). `resetedu-home-card-release` `e6b4ebb3-c11b-48dd-a797-f6c1de213bb5` 100% (alias `prison-dec07manual`) with `PRISON_ADMIN_PAGES_ORIGIN=27adbbbd`, `PRISON_ASSET_ORIGINS=[27adbbbd, 153f52b5, f9c7a1ed]`. |
| Tests | `npm test` 397/397. Codex review of `8a35b5c`: 2 P1 (material-review line printed without review; legacy format skipped the period check) and 1 P2 (stage rewrite hid rows from filters) fixed in `a52a342`; 1 P2 recorded (rollback). Live: audit 24/24, live bundle 5/5, admin chunk contains the direct-registration note. |
| Rollback | Router `--promote-version 4281cbb8-0fe3-4532-8394-a01609d55198`, API Worker `--promote-version 619d8bb6-266c-488f-a51b-eb76de8d3191`. After an API rollback, direct registrations without reviewed materials need the old approval steps again before issuance; issued numbers stay verifiable. |
| Production verification | 2026-12-06 ~11:13 UTC: `/admin/prison-education/` chunk `page-e18b71eb7103c760`; other route fingerprints unchanged. Serving production traffic. |

## 2026-12-06 Prison document auto-generation and rollback safety (dec07auto)

| Field | Record |
| --- | --- |
| Deployment time | API Worker 2026-12-06 ~10:27 UTC; Pages upload ~10:33 UTC; router ~10:36 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. API Worker and Pages `901d30a`, router config `d497fde`. Clean isolated checkout. |
| Scope | Official prison documents generated without manual input: supplied 재산범죄 certificate text and 8 detail areas, supplied 마약중독 certificate text (detail from the online course document until the 11 areas are supplied), other 19 courses from the online course documents; reviewed workbook templates still take precedence. Certificate uses the online heading and spacing (compact only on overflow), never clips blocks; preview shows SAMPLE number, seal position and verification line. Issuance requires start <= end <= today (KST) and uses the KST issue date. API keeps `officialDraftBackups` and refills fields an older API save drops; admin refuses draft saves against an API without `api.officialDrafts`. Public prison pages, payment, other admin, general Pages and Ads/Naver tags unchanged. No data writes. |
| Build | `prepare-pages --prison-release-id dec07auto`, Node 22, approved Ads label. Artifact SHA-256 `cc98ee946ee82fe1630c7a6f0941a1c6b002cc06b8322be71183393374179c53` (`~/.local/state/resetedu/release-evidence/prison-dec07auto-pages-b/build.json`). Browser 98 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `153f52b5-f8a7-47fe-8df4-e1f3324c18fc`, preview branch `prison-dec07auto`. Production alias remains `4c92e156`. |
| Workers | `reset-edu-kakao-auth` `619d8bb6-266c-488f-a51b-eb76de8d3191` 100% (alias `prison-auto2`). `resetedu-home-card-release` `4281cbb8-0fe3-4532-8394-a01609d55198` 100% (alias `prison-dec07auto`) with `PRISON_ADMIN_PAGES_ORIGIN=153f52b5`, `PRISON_ASSET_ORIGINS=[153f52b5, f9c7a1ed]`, `PRISON_PAGES_ORIGIN=4c92e156`. Unused upload `648cd347` (alias `prison-auto`) never received traffic. |
| Tests | `npm test` 396/396. Release browser 98/98. Rollback test runs the real previous API source (`4406f3e`) against the same store. Codex review: 2 P1 (auto-issued drafts without backup, mobile skips in the new spec) fixed before release. Live: route fingerprints as intended, `audit-live-routes.mjs` 24/24, live bundle 5/5 (재산범죄·마약중독 preview and issue, period block, 21-course fit, issuance with merged PDF and ZIP) with mocked authentication and API. |
| Rollback | Router `--promote-version 62ca0751-bb8e-465e-8ca8-40d09fe2b61e` (dec06docs admin) then, if needed, API Worker `--promote-version 17210794-1f1f-4b56-8f85-b08eeca23b19` or `c4d5914b-28c4-438b-b6a3-d70f8ce9263f`. Keep `153f52b5`, `f9c7a1ed`, `4c92e156`. |
| Production verification | 2026-12-06 ~10:37 UTC: `/admin/prison-education/` `webpack-aa4ae40a5f658b7a`; prison pages and other admin `3f37fbc72c5aba0d`; general `7a13a92041ee9a04`; checkout and verify-document `667c4189145f785a`. Serving production traffic. |
| Pending | 마약중독 11 detail areas not received. Real administrator check with a real application. |

## 2026-12-06 Prison education admin official documents (dec06docs)

| Field | Record |
| --- | --- |
| Deployment time | API Worker 2026-12-06 ~09:18 UTC; Pages upload ~09:24 UTC; router 2026-12-06 ~09:26 UTC (Claude Code) |
| Source | Branch `prison/official-documents`. API Worker from `c45e5f8` (worker.js identical at `c074297`), Pages artifact `c074297`, router config `405b36d`. Clean isolated checkout. |
| Scope | Prison admin official certificate and detail documents (shared online renderer, assigned workbook templates, inmate number and facility, selective issuance, merged PDF and ZIP), capture race and issue-number fixes, automatic-draft correction and legacy-save preservation, router pin for the prison admin document only, wrapper prison preview mode and Worker version listing. Public prison pages, prison checkout and payment, other admin pages, general Pages and Ads/Naver tags unchanged. No data writes. |
| Build | `prepare-pages --prison-release-id dec06docs`, Node 22, approved Ads label, `RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release`. Artifact SHA-256 `b6ef88df95080f9e…` (full value in `~/.local/state/resetedu/release-evidence/prison-dec06docs-pages/build.json`). Browser 90 expected, 0 skipped, 0 unexpected, 0 flaky. |
| Pages | `zzang1` fixed deployment `f9c7a1ed-76f9-46cc-a34a-cf717b5f03db` on preview branch `prison-dec06docs`. Production alias remains `4c92e156`. |
| Workers | `reset-edu-kakao-auth` `17210794-1f1f-4b56-8f85-b08eeca23b19` 100% (alias `prison-docs`). `resetedu-home-card-release` `62ca0751-bb8e-465e-8ca8-40d09fe2b61e` 100% (alias `prison-dec06docs`) with `PRISON_ADMIN_PAGES_ORIGIN=f9c7a1ed`, `PRISON_ASSET_ORIGINS=[f9c7a1ed]`, `PRISON_PAGES_ORIGIN=4c92e156`. |
| Tests | Node 22 `npm test` 393/393 at deploy commit. Release browser 90/90. Codex review: 2 P1 found and fixed; re-review of the fixes not run (Codex usage limit). Live: 14 route fingerprints as intended, old/new prison chunks 200, admin RSC 307, `audit-live-routes.mjs` 24/24, live bundle preview, selective issue, merged PDF and ZIP 4/4 with mocked authentication and API. No real admin login, issuance or payment. |
| Rollback | Router: `--promote-version b375a6d9-530e-4e2a-88ee-395a1fc181b4`. API Worker: `--promote-version c4d5914b-28c4-438b-b6a3-d70f8ce9263f` (see runbook note on v2 drafts). Keep `f9c7a1ed` and `4c92e156`. |
| Production verification | 2026-12-06 ~09:30 UTC: `/admin/prison-education/` `webpack-9073ba4c9b156789`; prison pages and other admin `3f37fbc72c5aba0d`; general `7a13a92041ee9a04`; checkout/payment/verify-document `667c4189145f785a`. Serving production traffic. |
| Pending | Workbook templates: 0 registered (no source text available). Real-account check of applicant data and issuance by an administrator. |

## 2026-12-06 General Pages dec06seo

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-06 07:32 UTC |
| Source | Pages `6e947631b7898c1a5f972d45639e314546da10f4`, router `cece186ad0420881aa9b27046db79354162c7ac1`. Release ID `dec06seo`, built and uploaded from clean source. |
| Scope | Course-derived sitemap, public column RSS and discovery, canonical metadata, SEO regression checks and isolated browser test server. The router advances the general Pages pin and retains earlier asset mappings. |
| Build | `prepare-pages --general-release-id dec06seo`, Node 22, approved Ads label, workspace public configuration reviewed through hashed provenance. Artifact SHA-256 `3b9b4c59a9dc97a73193cc6b4c43b89394e80fc664f824e10e5d281ec6bb319f`. Build and deployment receipts under `/tmp/resetedu-dec06seo-verified` and `/tmp/resetedu-dec06seo-production`. |
| Pages | New fixed deployment `21f7b564-060b-4ca2-8b9b-8d728c7ebba3` on `zzang1` preview branch `general-dec06seo`. Production alias remains `4c92e156-da16-4898-8be7-beb7530794f5`. Legacy checkout and success remain on `9a7abc3b`. |
| Workers | `resetedu-home-card-release` `b375a6d9-530e-4e2a-88ee-395a1fc181b4` receives 100%, deployment `5f8ccebd-21bf-4f90-b3b5-9051a92b3213`, version alias `dec06seo`. API Worker `c4d5914b-28c4-438b-b6a3-d70f8ce9263f` remains at 100%. Dedicated router preview alias `dec06seo` was verified before promotion. |
| Tests | Node 22 static tests 385/385. Release browser 86/86, no skips or flaky results. Preview 9 document and Flight routes, 83 assets, 29 previous general assets preserved, ledger assets verified, and 28/28 browser route checks. |
| Rollback | Promote `9947be9f-103b-4190-a749-9836632a8f8a` (`dec06seo-back`, dec06b documents with all asset mappings including dec06seo). Previous active version `cbd08d38-f8e8-4af5-b804-4c21bb0b0344` is available. |
| Live verification | Public sitemap lists 35 URLs, including 21 course details and 1 published column. RSS and robots respond with HTTP 200 and valid content. Desktop/mobile 28/28 with no audit errors. Nine document and Flight routes and 83 assets matched pinned origins. |
| Pending | Column API still returns HTTP 503. Both column-specific database bindings and the publish hook are absent on the active API Worker, and Pages has no column API settings. Static releases continue to serve the existing committed article. |

## 2026-12-06 General Pages dec06b: Google search ads shown in blue in the admin ledger

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-06 05:25:56 UTC (Claude Code) |
| Source | Pages `67568d6` (`main`). Router `bedf1c0` (`main`). Clean worktree. |
| Scope | `payment-attribution-ledger.tsx`: "구글 검색광고" badge and summary card use a blue tone (`border-blue-300 bg-blue-100 text-blue-900`); Naver PowerLink stays green. No other change. API Worker unchanged (`c4d5914b`). |
| Build | `prepare-pages --general-release-id dec06b`. Artifact SHA-256 `5325a74015b95a280b59c70b8cd0ab17617781b008b0e21bdca2a60a24e08419`, receipt `~/.local/state/resetedu/release-evidence/general-dec06b/build.json`. Browser regression 84 expected, 0 unexpected, 0 skipped. |
| Pages | `zzang1` preview `d9ee4241-38fe-4498-99e7-05e2fa870b66`. Production alias `4c92e156` unchanged; earlier fixed deployments retained. |
| Workers | `resetedu-home-card-release` `cbd08d38-f8e8-4af5-b804-4c21bb0b0344` 100% (deployment `85ae3ef6`), alias `dec06b`, promoted with `--promote-version`. `GENERAL_ASSET_ORIGINS` maps dec05b–dec06b. |
| Tests | `npm test` 367/367. Dedicated preview: verifier 9 documents / 83 assets identical, ledger page dec06b, other admin on prison, dec06a live assets 21/21 identical. Live: routes 200 with expected fingerprints, admin menu injected, blue style in ledger CSS, Ads label in 2 dec06b chunks. |
| Rollback | `--promote-version c48a72d6-a1b9-437f-8317-24de53e34883` (alias `dec06b-back`: dec06a documents, all assets kept) or `251200e2-8538-49e4-8176-46da91a89492`. |
| Production verification | 2026-12-06 ~05:27 UTC: general and `/admin/supabase-ledger/` `webpack-bdb1ee200280b129.js?dpl=dec06b`; checkout/payment `667c4189145f785a`; prison/admin `3f37fbc72c5aba0d`. Serving production traffic. |

## 2026-12-06 Ad payment ledger visit sources: API Worker, general Pages dec06a, router

| Field | Record |
| --- | --- |
| Deployment time | API Worker 2026-12-06 ~04:58 UTC; router (general dec06a) 2026-12-06 05:08:34 UTC (Claude Code) |
| Source | Code `4406f3e` (`main`); router config `2a141b1` (`main`), `releases/home-cards/wrangler.toml`. Built and deployed from clean worktree `git worktree` of those commits. |
| Scope | Visit-source model `lib/marketing/attribution-model.js` (10 channels, evidence-based, NaPm captured), browser capture keeping first/latest/last-ad/last-non-direct visits (`lib/marketing/attribution.ts`), application page no longer copies ad params into the checkout URL, Worker stores visit history in `payment_completed` activity metadata (insert-only) and admin endpoint returns per-basis stats, new admin ledger UI (`payment-attribution-ledger.tsx`), router `GENERAL_ADMIN_PAGES` serving only `/admin/supabase-ledger/` from the general release. Checkout, payment completion, prison education, other admin pages, Ads/Naver tags unchanged. No Supabase schema change, no data writes. |
| Build | `prepare-pages --general-release-id dec06a`. Artifact SHA-256 `7cf66d6c71460d565ac03113490c65f36fab3955ea8d5331e9cd4374bb789a0e`, receipt `~/.local/state/resetedu/release-evidence/general-dec06a/build.json`. Browser regression 84 expected, 0 unexpected, 0 skipped. |
| Pages | `zzang1` preview `c4a053f5-b2b4-413e-9eca-4fc91080ed84` (branch `general-dec06a`). Production alias `4c92e156` unchanged. `707610b3`, `f5fa12ec`, `7a0f847a`, `9a7abc3b`, `4c92e156` retained. |
| Workers | `reset-edu-kakao-auth` `c4d5914b-28c4-438b-b6a3-d70f8ce9263f` 100% (deployment `c0030b70`), uploaded with alias `attr-dec06` then promoted. Before upload the live `355ce878` script was byte-identical to a dry-run bundle of `1fd0606`. `resetedu-home-card-release` `251200e2-8538-49e4-8176-46da91a89492` 100% (deployment `996eddb0`), alias `dec06a`, promoted with `--promote-version` (exit 0, routes untouched). `GENERAL_ASSET_ORIGINS` maps dec05b, dec05c, dec05d, dec06a. |
| Tests | `npm test` 367/367 (22 new in `test/payment-attribution-regression.test.mjs`). Dedicated preview router `288b4bd6`: verifier 9 documents / 83 assets identical; ledger page from dec06a with prison admin menu, other admin pages on prison build, cross-build RSC 307; 63 live dec05b–d assets identical; PC/mobile capture flow. Live: `audit-live-routes.mjs` 24/24 HTTP 200, no page errors; PC/mobile capture flow; legacy checkout/payment pages keep the shared object. No real payment, login or ad-conversion transaction. |
| Rollback | Router: `--promote-version 59d18183-347a-41e9-9e63-b191167cba95` (alias `dec06a-back`: dec05d documents, ledger page back to prison origin, all assets kept) or `f5f3d244-9d48-48db-ba96-26db62b57046`. API Worker: `--promote-version 355ce878-caec-4da1-a8b0-9a1589ab3544` (accepts both formats; only the new activity metadata stops being written). |
| Production verification | 2026-12-06 ~05:10 UTC: general routes `webpack-48f07f8ac5d09cf6.js?dpl=dec06a`; `/admin/supabase-ledger/` dec06a; `/admin/`, `/admin/payments/`, prison `3f37fbc72c5aba0d`; checkout/payment success/verify-document `667c4189145f785a`. Ads label in 2 dec06a home chunks and the legacy checkout. Serving production traffic. |

## 2026-12-05 General Pages dec05d: header course search visible on desktop and labeled on mobile

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-05 05:34:29 UTC (Claude Code) |
| Source | Pages `dcfb78b` (`main`). Router `401eeb6` (`main`), config `releases/home-cards/wrangler.toml`. |
| Scope | Root cause: the router's legacy account-bar CSS (`.desktop-header-row > div:last-child button { display:none !important }`) hid the desktop search toggle below 1440px and the clear button at all widths. Desktop (>=1280px) now always shows the search field; the clear button is re-shown with a more specific rule in `app/globals.css`. Mobile/tablet toggle reads "교육 검색" ("닫기" when open). Header heights unchanged (116/117/119/138px). Router and account-bar injection untouched. |
| Build | `prepare-pages --general-release-id dec05d`, clean worktree. Artifact SHA-256 `1a37ebea5849576118e589b324a374dd4f66e49fe2f8ba1d7addde9d6203016a`, receipt `~/.local/state/resetedu/release-evidence/general-dec05d/build.json`. Browser regression 84 expected, 0 unexpected, 0 skipped (new test injects the router legacy CSS). |
| Pages | `zzang1` preview `7a0f847a-3c70-4ed5-8d86-b1c94f33a8af`. Production alias `4c92e156` unchanged. `707610b3`, `f5fa12ec`, `9a7abc3b`, `4c92e156` retained. |
| Workers | `resetedu-home-card-release` `f5f3d244-9d48-48db-ba96-26db62b57046` at 100% (deployment `1ea2bdcc-8e57-444f-8d95-70ae65f80707`), uploaded with alias then promoted via `--promote-version` (Wrangler exit 0; routes untouched). `GENERAL_ASSET_ORIGINS` maps dec05b, dec05c, dec05d. |
| Tests | `npm test` 345/345. Dedicated preview: verifier 9 documents / 82 assets identical; dec05b+dec05c assets 40/40 identical; browser flow, step 2. Live: search field visible at 1280/1366/1440/1920; mobile "교육 검색" button; 15 keywords unchanged, no layout shift; flow PC/mobile pass; Ads label in 2 dec05d chunks; older assets 40/40. |
| Rollback | Preferred `--promote-version 2e02fb59-9200-4e5d-a42c-2cf70a05104f` (alias `dec05d-back`, dec05c documents, all assets kept). Alternative `18b5bb9d-be1a-44c2-9862-017c4ca8ae02`. |
| Production verification | 2026-12-05 ~05:40 UTC: general `webpack-72bdf92452e3e80b.js?dpl=dec05d`; checkout/payment success/verify-document `667c4189145f785a`; prison/admin `3f37fbc72c5aba0d`. `www.resetedu.kr` route still pending (operator). |

## 2026-12-05 General Pages dec05c: mobile step 2 link and www redirect code

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-05 04:58:07 UTC (Claude Code) |
| Source | Pages `e2e024e1723df09696ba95d54f99a3197e61956c` (`main`). Router `91d79540` (`main`), config `releases/home-cards/wrangler.toml`. Both pushed to `origin/main`. |
| Scope | Mobile how-to step 2 keeps `href="#courses"` and, when `#courses` is hidden, scrolls to `#mobile-course-grid` below the sticky header (PC unchanged). Router: `canonical-host.mjs` 301s `www.resetedu.kr` GET/HEAD to the apex with path and query; other methods pass through. No payment, auth, prison, admin or Ads code changed. |
| Build | `prepare-pages --general-release-id dec05c` from a clean worktree of `e2e024e`; public settings identical to dec05b (24 `NEXT_PUBLIC_*` SHA-256 match). Artifact SHA-256 `0bcd09245098062c090f7dcf7c8b1bf611024a99297beab630c6d798e745a83a`, receipt `~/.local/state/resetedu/release-evidence/general-dec05c/build.json`. Browser regression 82 expected, 0 unexpected, 0 skipped. |
| Pages | `zzang1` preview `f5fa12ec-a1dd-4b97-9c13-099807557886` (`https://f5fa12ec.zzang1.pages.dev`). Production alias `4c92e156` unchanged. `707610b3` (dec05b), `9a7abc3b`, `4c92e156` retained. |
| Workers | `resetedu-home-card-release` `18b5bb9d-be1a-44c2-9862-017c4ca8ae02` at 100% (deployment `1639979e-7d64-430f-8fc6-de974c9af068`). Wrapper reported Wrangler exit 1: version deployed, but adding route `www.resetedu.kr/*` failed because the Worker token lacks Workers Routes edit (direct API check: HTTP 403). Route `resetedu.kr/*` unchanged. Records in `~/.local/state/resetedu/release-evidence/router-dec05c/`. |
| Tests | `npm test` 345/345. Dedicated preview `dec05c-resetedu-home-card-release-preview` (version alias): `verify-general-cutover.py` 9 documents / 82 assets byte-identical; dec05b assets 20/20 identical; PC/mobile browser flow; step 2; search. Live after promotion: 15 routes × PC/mobile all 200 or expected login redirect, 0 page errors, 0 `/_next/` 4xx; step 2 mobile lands at grid top 146px under header bottom 138px (Pixel 5, 320px), PC still `#courses`; 15 search keywords; Ads label in 2 live dec05c chunks; dec05b assets 20/20 still served. |
| Rollback | Preferred: `--promote-version 3945f097-719a-4ed8-b4f7-980553ae39f2` (alias `dec05c-back`, config `wrangler.general-dec05c-rollback.toml`): dec05b documents, dec05b and dec05c assets kept. Alternative: `aae45977-3f2c-4003-8365-5aa2a0b1ec08`. |
| Production verification | 2026-12-05 ~05:05 UTC: general routes `webpack-0e912279a07f4938.js?dpl=dec05c`; checkout/payment success/verify-document `667c4189145f785a`; prison/admin `3f37fbc72c5aba0d`. `www.resetedu.kr/` still 200 with prison build until the route is added by an operator. Serving production traffic. |

## 2026-12-05 General Pages dec05b: mobile how-to redesign and header course search

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-05 04:16:37 UTC (Worker promotion by Codex; session ended before this record. Recorded and verified by Claude Code at ~04:40 UTC) |
| Source | General Pages: `12b1a287cd74d07baeee6aa4af399a9f6576242a` (detached release checkout). Router: `eaadf48e8c016e4d4988b58f6b03155b8918f996` on `release/general-dec05b-router`, config `releases/home-cards/wrangler.general-dec05b.toml`. `main` carries the same worker.js (`6f4b3e7`) and, from `15964f5`, the same router vars in `wrangler.toml`. |
| Scope | Mobile how-to 4-step section with “약 1시간 이내 교육 수료 및 즉시 발급” (`9489298`, `ecb3cf0`); header course search (`8c3d4a1`, `483dce4`); isolated general release routing `/__general-dec05b/` (`fffa7ce`, `12b1a28`); no home-card cloning before hydration (`6f4b3e7`). Checkout, payment success, verify-document, API and naver-tracking stay on the legacy general origin; admin and prison education stay on the prison origin. |
| Build | `prepare-pages --general-release-id dec05b`; settings `RESETEDU_GENERAL_RELEASE_ID=dec05b`, `RESETEDU_RELEASE_ASSET_PREFIX=/__general-dec05b`, approved Ads label. Node v22.16.0, Next 15.5.14. Artifact SHA-256 `e11fcac7d0a33ce5ad55a3c332911b596ded5b7e4052b501a86027c36b5eef94`, receipt `~/.local/state/resetedu/release-evidence/general-dec05b/artifact/build.json`. Build browser regression 82 expected, 0 unexpected, 0 skipped. |
| Pages | `zzang1` preview deployment `707610b3-5156-4682-8eef-399bc682a39a` (`https://707610b3.zzang1.pages.dev`). Pages production alias unchanged. Legacy general `9a7abc3b` and prison `4c92e156` retained and still bound. |
| Workers | `resetedu-home-card-release` `aae45977-3f2c-4003-8365-5aa2a0b1ec08` at 100% (deployment `cd0bdc12-9acd-4d0f-b4e9-da06de717052`). Codex check record `cutover-approved-checks.json` lists verified preview version `d0c0ecac-1f7d-4f7c-859b-f70c67ba2d35`; its relation to the final hydration-fix upload was not re-verified by Claude Code. API Worker `reset-edu-kakao-auth` unchanged. |
| Tests | Pre-promotion (Codex): router preview equivalence 9 documents / 82 assets, PC and mobile browser flow. Post-promotion (Claude Code): `npm test` 341/341; live read-only Chromium PC and mobile on 13 routes each, all HTTP 200 or expected login redirect, no page errors or `/_next/` 4xx; search → course detail → back/forward/reload, prison entry and back; Ads label `8QAaCN7_lMUdENTr1slE` present in live `/__general-dec05b/` chunks. No real payment, login or ad-conversion transaction. |
| Rollback | Fast: redeploy previous Worker version `7109944f-077b-4c06-aa1f-d72cf5d69da4` (old tabs on dec05b would lose `/__general-dec05b/` assets). Preferred: promote uploaded rollback version `3173d7a8-8d04-494f-9ec4-5ac5610759d0` (config `wrangler.general-dec05b-rollback.toml`, commit `d3e7eed`): documents return to `9a7abc3b` while dec05b assets stay served. Keep `707610b3` and `9a7abc3b` undeleted. |
| Production verification | 2026-12-05 ~04:40 UTC: `resetedu.kr/`, `/courses/`, `/login/`, `/signup/`, course detail use `webpack-322b80a35f67994d.js?dpl=dec05b`; `/checkout/`, `/payment/success/`, `/verify-document/` use legacy `webpack-667c4189145f785a.js`; `/prison-education/`, `/admin/prison-education/` use prison `webpack-3f37fbc72c5aba0d.js`. `www.resetedu.kr/` still serves the prison build at its root (pre-existing, unchanged). Serving production traffic. |

## 2026-12-04 Homepage layout recovery

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-04 11:10 UTC |
| Scope | Emergency fix: homepage layout broken after routing Worker was pointed to full workspace build (`9c74606f`). Reverted `COURSE_GUIDE_PAGES_ORIGIN` to `adedb104.zzang1.pages.dev` (Naver release Pages). |
| Workers | `resetedu-home-card-release` — new version `27af94a4` at 100%. Route bindings unchanged from prior version. |
| Root cause | A prior routing Worker deploy (session context break) changed `COURSE_GUIDE_PAGES_ORIGIN` from `adedb104` to `9c74606f` (a Pages build containing all workspace working-tree features). The routing Worker's legacy CSS injection conflicted with the full new homepage HTML. |
| Rollback | `d1dc6345` → `3cbc51c9` → `9aac516b` in reverse order if needed. `adedb104.zzang1.pages.dev` remains the correct Pages origin. |
| Production verification | `resetedu.kr` HTML: `site-account-bar` ×18, `resetedu-account-bar` ×3, `온라인 재범방지` ×10, `naver` ×15, `gtag` ×6, `AW-` ×3, `/verify-document/` ×4, `/certificate` ×2, `/dashboard` ×6. Homepage layout normal. |

## 2026-12-04 Site account bar restoration

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-04, ~10:45 UTC |
| Source | `ebd3c03` (`main`), committed from workspace working tree |
| Scope | Restore top account bar (site-account-bar) lost in prior Naver deployment. Add header regression tests, feature preservation rules in AGENTS.md, CLAUDE.md. No data or Worker changes. |
| Build | `npm run build` from workspace root; `out/` updated 2026-12-04 10:45 UTC; 383 output files |
| Pages | `zzang1` — new production deployment via `npm run cf:deploy:pages` |
| Workers | No Worker changes |
| Tests | `npm test` — 287/287 pass (22 new header regression tests added) |
| Rollback | Previous `zzang1` production: `adedb104-926b-4fa1-a084-6694c0929e1d` |
| Production verification | `resetedu.kr` HTML contains `site-account-bar`, `site-account-bar-inner`, `site-account-bar-tagline`, `온라인 재범방지교육 전문기관`, `site-account-menu`, `/verify-document/`. Naver (`naver`, `wcslog`) and Google Ads (`gtag`, `AW-`) tracking preserved in deployed bundle. Dynamic auth menu items (로그인/회원가입/마이페이지/로그아웃) render client-side after Firebase Auth resolves — not visible in static HTML fetch, correct behavior. |
| Root cause | account-bar.css was untracked; auth-nav.tsx and global-site-header.tsx account bar changes were uncommitted. The 2026-12-04 Naver release used an isolated git snapshot that excluded working-tree changes. |

## 2026-12-04 Naver purchase conversion release investigation

The initial investigation ended without a deployment. The subsequent authorized production rollout completed on 2026-12-04. Cloudflare reported the new general Worker active at 09:40 UTC, the new primary Pages deployment at 09:42 UTC, and the new routing Worker active at 09:45 UTC.

| Target | Active deployment or version | Rollback reference |
| --- | --- | --- |
| `zzang1` production and course guide origin | `adedb104-926b-4fa1-a084-6694c0929e1d` | Previous production `c8c2e078-6eb8-4971-b73e-16a43874252f`, previous guide origin `668d1ce1-c231-4b97-be94-fe8ed561cb91` |
| `zzang1` prison origin | `ab56b12b-0388-429a-a423-1a2bd49517e9` | `b24556ec-1de0-45ad-a297-c1184cc62776` via the previous router |
| `reset-edu-kakao-auth` general API | `355ce878-caec-4da1-a8b0-9a1589ab3544` at 100% | `4847cbac-394f-44ae-a103-1b0f735636fc` |
| Prison API version URL | `prison-naver-release` at `fbf63c42-3b22-42aa-a503-674856dd071c` | Old `prison-scoped-release` alias at `d04883d8-ea8c-4ebe-85b6-58b991080aa7` retained |
| `resetedu-home-card-release` | `9aac516b-0093-41c5-b62d-4301bc7806f3` at 100% since 09:51 UTC | `9212283d-0ce4-43ad-b32e-752c48119619` for full rollback or `b8d8bd6c-f543-4489-b6b1-726b7b6c158a` for the last routing version |

The isolated source checkout is `/tmp/resetedu-naver-prod-base-gz94xvt0`, branch `release/naver-prod-20261204`. Pages source snapshot `22dd06826a950af4597a5501542302ea8a97c038` and router snapshot `169593fd018df13c3e332d42c09158781b9fb7a1` have local tags `resetedu-naver-production-20261204-pages` and `resetedu-naver-production-20261204-router`. The snapshots were not pushed. Build command was `npm run build` for both exports, with `RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release` and the new prison API alias set for the prison export. The general artifact manifest SHA-256 is `f3fb4aa3700a159fe9e60e21ddd47f1a129ac93f38287c8f98a008d02269eb93`. The prison upload manifest SHA-256 is `bf6f04a5208e4946f57a934532b324a267778e08980510791b1111583c5a08be`.

General and prison Pages builds and the four focused Naver tests passed. The previously recorded suite remains 264 passing tests. Production returned HTTP 200 for the new homepage, showcase, checkout, login, payment completion, prison routes and admin shell. The general API rejected an unauthenticated confirmation with HTTP 401. The prison API returned 21 public courses. The PortOne queue retained the general Worker consumer and dead-letter queue. Both direct Worker commands returned exit code 1 after promotion. The deployment API subsequently showed the listed active versions and the live routes served the new bundles. No production data operations or real purchases were performed. An actual purchase packet and NHN DATA approval remain pending.

The routing follow-up source is `385d0fe9599f33feef457f07d732765d9aaa4249`, locally tagged `resetedu-naver-production-20261204-router-scoped`. It fixed a scoped prison route prefetch that requested a chunk from the general build namespace. The live RSC request now redirects with HTTP 307 to the prison document, and the resulting document references its own asset prefix.

Production desktop Chromium confirmed the privacy-page opt-in, the same-origin tracking frame, `wcslog.js` HTTP 200, account `s_282e28d6411b` and a page-view `b` request with HTTP 204 and no `trans` field. Direct navigation used no ad click or order. The Google Ads purchase-label lookup was retained. Neither the preceding public bundle nor the new local build had an inlined purchase label, so the Google Ads purchase path remains unverified.

## 2026-12-04 Google Ads 구매 전환 추적 운영 배포

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-04 15:37 UTC |
| Source | `3978841c987d9d60543491fcf1105a261f167c04` (`main`) |
| Scope | Google Ads 구매 전환 레이블 `8QAaCN7_lMUdENTr1slE` 운영 적용. `lib/analytics/ga.ts`: async trackGoogleAdsPurchaseConversionOnce, SHA-256 거래번호 해시, gtag 초기화 폴링(40×250ms), event_callback으로 markTracked, _conversionInProgress 중복 방지. `app/payment/success/page.tsx`: GA4 items 익명화(item_id: course-{tier}, item_name: 수료유형). `.env.local`에 `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE` 설정 후 빌드. 주요 소스 커밋: `3daef06`(Codex), `dded24c`(Claude). |
| Build | `npm run build` with `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE` in `.env.local`. Label confirmed in 9 bundle files locally and in `55-770242124d771c39.js` on production. |
| Pages | `zzang1` — new production deployment `9a7abc3b-eb93-4c77-96a0-abca9de277e1` (2026-12-04T15:37:05Z) |
| Workers | `resetedu-home-card-release` — new version `31a1d8b6-6372-4413-9266-6594dcaaaa99` (COURSE_GUIDE_PAGES_ORIGIN updated to `9a7abc3b.zzang1.pages.dev`) |
| Tests | `npm test` — 336/336 pass |
| Rollback | Previous Pages: `857611f3-3f86-4aa7-a1a2-34e0372c746f`. Previous Worker: `d5821c23-cc27-462c-8504-45de9b10c577` with `COURSE_GUIDE_PAGES_ORIGIN = fc3385a4.zzang1.pages.dev`. |
| Production verification | `resetedu.kr` HTTP 200. `resetedu.kr/courses/` HTTP 200. `resetedu.kr/payment/success` HTTP 308(→200). Bundle `55-770242124d771c39.js` contains `8QAaCN7_lMUdENTr1slE`. Webpack hash `667c4189145f785a` matches local `out/`. Full end-to-end purchase conversion unverifiable without real payment. |

## 2026-12-04 수용자교육 Pages Google Ads 전환 레이블 반영 및 라우팅 회귀 복구

| Field | Record |
| --- | --- |
| Deployment time | 2026-12-04 17:00–18:30 UTC |
| Source | `11c52bb` (`main`) — routing Worker fix commit |
| Scope | (1) 수용자교육 Pages `4c92e156` 에 Google Ads 전환 레이블 `8QAaCN7_lMUdENTr1slE` 반영. (2) 라우팅 Worker 일반 경로 passthrough가 prison 빌드를 반환하는 회귀를 `COURSE_GUIDE_PAGES_ORIGIN` 명시 forward로 수정. |
| Build | 수용자교육 Pages: `npm run build` with `RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release` and `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE`. |
| Pages | `zzang1` — 수용자교육 고정 배포 `4c92e156-da16-4898-8be7-beb7530794f5`. 일반 Pages 고정 배포 `9a7abc3b` 유지. |
| Workers | `resetedu-home-card-release` — 버전 `7109944f-077b-4c06-aa1f-d72cf5d69da4` (일반 경로 passthrough를 `COURSE_GUIDE_PAGES_ORIGIN` forward로 고정). `PRISON_PAGES_ORIGIN = 4c92e156`, `COURSE_GUIDE_PAGES_ORIGIN = 9a7abc3b`. |
| Tests | `npm test` — 337/337 pass |
| Rollback | 라우팅 Worker: `a728ecb0` (이전 버전). Prison Pages: `b24556ec` (전환 레이블 없는 이전 버전). |
| Production verification | `resetedu.kr/`: webpack `667c4189145f785a` ✅. `resetedu.kr/courses/`: webpack `667c4189145f785a` ✅. `resetedu.kr/prison-education/`: webpack `3f37fbc72c5aba0d` ✅. `resetedu.kr/prison-education/payment/success/`: webpack `3f37fbc72c5aba0d`, prison prefix ✅. 수용자교육 bundle `5758-4662ac25e76a4f26.js` 에 `8QAaCN7_lMUdENTr1slE` 확인 ✅. `/dashboard/`, `/checkout/`, `/payment/success/`: 일반 빌드 ✅. account-bar 주입: 전 경로 ✅. |

## 2026-12-05 Mobile process release readiness audit

| Field | Record |
|---|---|
| Audit time | 2026-12-05T03:28Z |
| Promotion | Pending. Candidate failed shared asset preservation |
| Candidate | Application source `ecb3cf0`. Clean diagnostic checkout `ca12dff` |
| Current fixed general Pages | `9a7abc3b-eb93-4c77-96a0-abca9de277e1`, reported source `3978841c` dirty |
| Canonical Pages and fixed prison | `4c92e156-da16-4898-8be7-beb7530794f5` |
| Payment Pages | `a5a7cae8-5807-453c-9868-3a6448ec4db0` at its direct project URL. Public payment success currently uses the fixed general Pages origin |
| Worker state | Router `7109944f-077b-4c06-aa1f-d72cf5d69da4` at 100%. API `355ce878-caec-4da1-a8b0-9a1589ab3544` at 100% |
| Verification and rollback references | [Release runbook](release-runbook.md). Existing fixed origins and Worker versions remain active |
