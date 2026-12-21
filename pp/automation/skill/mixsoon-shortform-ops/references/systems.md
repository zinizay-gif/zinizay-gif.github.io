# 시스템 지도 (2026-12-21 기준)

> 12/21 확인: 화면 파일은 공유 드라이브로 옮겨졌고, zini 구글 계정은 로그아웃돼 Apps Script 편집기는 ai@mixsoon.kr 등 다른 회사 계정으로 열어야 해.
> 12/17 퇴사일 예약 작업이 운영실·스크립트·화면 파일을 공유 드라이브로 옮기고 ai@mixsoon.kr로 재배포하도록 돼 있었어. 파일 ID는 이동해도 그대로지만, 실행 계정·폴더 위치는 바뀌었을 수 있으니 먼저 확인.

## 1. 구글 시트

| 이름 | ID | 소유 | 쓰는 탭 · 열 |
|---|---|---|---|
| 틱톡 발행 시트 ("tiktok 자동 업로드 발행일자 시트") | `1VeH9Hen9E4flb2s5RdB5JvaTaomF4Pq3DD9IUDeD1Xw` | hr_cho | 아래 참고 |
| 인스타 발행 시트 | `13KoOeE2QSZtOssFdViH7ZMvW-eqoMEUWdlqHi2Vq3aE` | hr_cho | 발행로그 (틱톡과 같은 열 구성) |
| [AI 파트] 변수 테스트 기록 | `1eIRFaWb_t6l_eLRZuy7OinLgKHrmKbvTIkeMptiZ0EM` | zini → 공유 드라이브 | 축별 변수 · 변수 · 담당 · 변형 |
| TTS 리메이크 시트 | `1NfM60JDK80jQJDVlicIiudc7UOyeYYSIegJnqLlMF2E` | | '[AI팀] 제작 영상 공유'(gid 101) · G4:G11 = 형식 1~8별 포스트 ID |
| 01_계정_페르소나 (13개) | `1ut8-QP5SFhIeUPwziU-okTbf0lt2WdSoDJImKzB1BUk` | | '핸들별 페르소나' (운영 담당 · 콘텐츠 축 열) |
| 마스터 계정 시트 | `1U6b31oJb1GMglViNkrL-sFcpMjiRdlknkbIyzU8SeB4` (gid 337861564) | | **B 자동화 · C 기종 · E 담당자 · F 계정명만 읽기. 비밀번호 열 금지** |
| 매출 시트 | `16nawH7i64CJDeXdPeZamIF7pTosoZ-6Ynt2-Z_DfOks` '매출 RAW 데이터' | shjang | 읽기만 |
| 모팩 광고 등록 현황 | `1oeIyGQruNOLRRQtI8SdMPZCad1IreRkgZVR9s3GlzLk` | 외부 업체 | 읽기만 |

### 틱톡 발행 시트 탭
- **계정**: A 계정 · B 담당자 · C 사용(Y=자동 발행, G=작업장 폰 발행, N=끔) · D 국가 · E 하루 발행 수 · F 시간대 · G/H 발행 시작·끝(시) · I 메모 · J 용도
- **영상**: A 발행일 · B 계정 · C 파일명 · D 캡션 · E 상품ID · F 제외 · G 예정시각_발행국가 · H 예정시각_한국 · I 상태(대기/예약됨/발행완료/실패/보류) · J 게시물ID · K 메모 · L 드라이브ID
- **발행로그**: A 기록시각 · B 계정 · C 파일명 · D 발행일 · E 예정시각_발행국가 · F 예정시각_한국 · G 발행시각 · H 상태 · I 게시물ID · J 게시물 URL · K 오류
- 규칙: **발행일 = 계정 시간대(F열)의 현지 날짜.** 지난 날짜 미발행분은 자동 보류("밀린 영상은 올리지 않음").

### 변수 테스트 기록 · '축별 변수' 탭
A 주차 시작일(월) · B 담당자 · C 축(밈/트렌드/매출) · D 변수(노션 🎬) · E 계정 · F 발행 · G 매출 · H 다음 · I 출처 · J 작성시각 · K 단계(계획 → 금 중간 → 월 '확정 (시각)')

## 2. 드라이브

- 공유 드라이브 `전략팀` › `AI컨텐츠파트` (ID `1Fd-zIeYyn-3nAhuU8S4Uo29YRrCXDWek`)
  - `tiktok 자동 업로드 컨텐츠/<US|MX|DE>/<계정>/<YYYY-MM-DD>/video_N_<상품ID>.mp4` + `caption_N_<상품ID>.txt` (N = 하루 번호 1~4)
    - `_incoming`, `_trash`, 계정 폴더 안 `_보관_…`, `_제외`
  - `숏폼 자동화` (`1r-V-QVJ73uYWNUyHuROEP9GwqS4TB7tQ`) › `ops_app` (`1J7ePQprhkLGaAo4Anoe3DTx-5SPIzkDK`)
  - `TTS_리메이크_2차_1217-1221.html` (영상까지 다 들어 있는 비교 페이지, 오프라인 열람용)
- **현재 위치(12/17 이전 완료)**: 공유 드라이브 `AI컨텐츠파트/숏폼 자동화/TikTok 소재 자동화/ops_app` (예전엔 zini 내 드라이브 `TikTok 소재 자동화/_pipeline/ops_app`, 폴더 ID `1Fla4G1WuhkxHigNsxlPeZra11W7VNTcK`)
  - `ops_ui.html` (`1nLc0LfIy-rUFzIW0DqgTlkgBlLkSJvq9`) = 운영실 화면
  - `board_ui.html` (`1o0lh_AKsm5mNTfPEmIcLaLiYRXPqSdSI`) = 성과보드 화면
  - `_backup/` 수정 전 백업, `HANDOFF_성과보드_자동화관리시트.md`, `Code.gs.txt`
- 드라이브 데스크톱 동기화 주의: 클라우드에만 있는 폴더는 로컬에서 비어 보임 → Drive API(검색 `parentId`)로 확인. 쓰기 중 "Resource deadlock" 나면 새 폴더로.

## 3. 자동화 운영실 · 성과보드 (Apps Script 웹앱)

- 프로젝트 "믹순 숏폼 운영실": `1SjWaTYU-PK9He2kTCDECoHj6biTar6E2-P0HSveaNAibCnW-oawAxGA_`
- 배포 ID: `AKfycbyaFx7nnb0uJHEZzBv40XHGQ_P0B7KZJ5RgoYh0U7BFruUNSx9qoqfjd1wY5CiFtGjmTQ`
  - 운영실: `https://script.google.com/a/macros/mixsoon.kr/s/<배포ID>/exec`
  - 성과보드: 같은 주소 + `?p=board`
- 화면은 드라이브 HTML 파일을 ID로 읽음(UI_FILE_ID · BOARD_FILE_ID) → **화면만 바꿀 땐 HTML 파일만 고치면 바로 반영(재배포 불필요).** Code.gs(서버) 바꾸면 배포 관리 → 수정 → 새 버전 → 배포.
- HTML 구조: `<script>(function(){var b="<base64>";…new Function(…)})();</script>` → JS는 base64 안에 있음. 고칠 땐 디코드 → 수정 → `node -e "new Function(...)"`로 문법 확인 → 다시 인코드.
  - 운영실 JS는 IIFE로 끝남(`load();\n})();`) → 새 함수는 그 안, `load();` 앞에.
- Code.gs 편집: 브라우저에서 Monaco 모델을 JS로 바꾸고(`monaco.editor.getModels()`), cmd+s 저장, 함수 선택 드롭다운 → 실행.
- 최신 Code.gs는 Apps Script 편집기에만 있음(저장소의 `ops_app/Code.gs.snapshot-1110.js`는 11/10 초기본). 편집기에서 열면 전체를 복사해 저장소 `ops_app/Code.gs`로 올려두기.
- 주요 함수 (Code.gs)
  - `getData` (화면 데이터, 캐시 키 `ops_v1`)
  - `alerts_()` 최근 48시간 발행로그에서 마지막 성공 이후 연속 실패 계정 (kind: cable/login/app/fail)
  - `snapAlerts()` 매일 08:00 → Script Properties `alerts_8am` 저장 → 운영실 상단 "오늘 확인 필요" 박스. 무속인 끝났는데 N인 계정도 같이. 26시간 넘게 안 돌면 화면에 빨간 경고.
  - `setupAlertSnapTrigger()` 08:00 트리거 재설치
  - `restoreMusokTT()` / `setupMusokRestoreTrigger()` 무속인 후 틱톡 '사용' 복구 (12/18 14:00 bareskin.stories→Y, 16:00 ka.yla.marie·soph.daily3→G)
  - `listTriggers()` 트리거 목록 + 실행 계정 로그
  - `checkPublishAlert` (메일 발송 — 함부로 실행 금지), `axisSnapMon`/`axisSnapFri` (축별 변수 월 확정·금 중간)
- 성과보드 월별 결산: `board_ui.html` 안 `MONTHS`(상세 결산) · `MONTHS_OLD`(추이 표만, 12월 진행 중 값은 손으로 갱신) · 수동 META 매출/광고비 배열(src별: meta-w3, meta-w4, meta-d1, meta-d2…).

## 4. 노션

- ★ 전략팀 성과 리뷰 › 데이터소스 '전략팀 주간 리뷰' `collection://3f709f09-b8f1-800e-b6b6-000bd6803ea7` (속성: 이름, 기간)
- 주차 페이지 이름: '26년 <월>월 <n>주차' (기간 안 목요일 기준 달·몇 번째 목요일)
- 페이지 안: 🔁 주간 리뷰 취합 표 · 🎬 이번 주 변수 테스트 계획 DB · 🧪 자동화 변수 테스트 표 · 담당자별 ①~⑤ (③ 주간 리뷰 DB: 이번 주 확인한 것 / 판단(가져감·새로 시도·뺌) / 다음 주 반영)

## 5. 계정 · 담당 (12/18 계정 탭 기준, 바뀔 수 있음)

- 자동(Y) 틱톡: seeyousoondi, by_valentina_55, ximena____solis, shopwithevelyn, mae__bennett, zoom.in.jumi, the.deal.counter, bareskin.stories, lexi.inthe.city, marcus.lifts77, danny.c.review0, sofia.glowrita, cami_rdz.03, andre_gnzlz.m, lucii.hdz_, ale.vzqz.98, sofi_mrls.00, mari_prz.01, regii.hrra_(12/17 추가), 무속인 끝나고 복구된 texturelab111·nyla_vibe·imdaisy111·_chris.orteo·ave_rynguyen
- 모팩(외부 업체): yoona.and.you, sunkissed_maria, ask.mateo, ethan.skinstop
- 작업장 폰(G): TTS 리메이크 8계정(maddie.reyes25, jakeyb.94, itsbrookelynn_0, tyler_does_stuff4, hannahgracexo_, emilyinbk_, ka.yla.marie, soph.daily3) + MX 작업장 계정들
- 인스타 무속인 8계정: ka.yla.marie, soph.daily3, _chris.orteo, ave_rynguyen, texturelab111, imdaisy111, nyla_vvibe, bareskin.story (틱톡 핸들과 다른 게 있음: nyla_vibe↔nyla_vvibe, bareskin.stories↔bareskin.story)

## 6. 슬랙

- #팀채널_ai프로젝트 `C0B8R2DRYTZ`
- 멤버 ID: 김세은 U0BBDJARK4N · 양주아 U0B8GUG8N10 · 홍유리 U0BEEDZUUKD · 이현진 U0B9XGUT49H · 김동욱 U090B70U5HU · 조혜리 U0BE5AMEE31

## 7. Claude 아티팩트 (현진 계정 소유 → 계정 정리되면 사라짐)

- 무속인 숏폼 3차 검수 보드 `https://claude.ai/artifact/1n2c7t4vXw4J4ZNEPezQoo` (status.js 매일 갱신)
- TTS 리메이크 비교 1차 `https://claude.ai/artifact/7tk8rS3iBY5CUYrfPK8FRt` · 2차 `https://claude.ai/artifact/5EtvSry3CPLjmAwwhtZsPH`
- 11월 결산 `https://claude.ai/artifact/XzqoM4j89uxehPuXPvMmHX` (원본은 성과보드 월별 결산)
- → 남기려면 HTML 파일로 받아 공유 드라이브에 두기 (2차 비교는 이미 드라이브에 있음).
