# 믹순 숏폼 자동화 운영 (mixsoon-shortform-ops)

TikTok · Instagram 숏폼 자동화 운영 방식과 코드 기록. 2026-11~12월, 이현진이 Claude와 함께 만든 것.

## 구성

| 경로 | 내용 |
|---|---|
| `skill/mixsoon-shortform-ops/` | Claude 스킬. 폴더째 zip → `.skill`로 바꿔 Claude에 추가하면 다른 계정·채팅에서 같은 방식으로 일함 |
| `skill/.../references/systems.md` | 시트·드라이브·운영실·노션·슬랙 ID와 구조 |
| `skill/.../references/workflows.md` | 발행 점검 · 주간 리뷰 · 포스트 ID · 성과보드 · 인스타 반응 집계 절차 |
| `skill/.../references/tts-remake.md` | TTS 리메이크 영상 제작 파이프라인 (Higgsfield seedance) |
| `skill/.../references/lessons.md` | 무속인 프로젝트 등에서 배운 것 · 사고 기록 |
| `skill/.../references/scheduled-prompts.md` | 예약 작업 프롬프트 원문 (주간 리뷰 금·월 등) |
| `skill/.../scripts/` | `plan.py` 영상 기획 · `render.py` 자막/오버레이 렌더 |
| `ops_app/ops_ui.html` | 자동화 운영실 화면 (Apps Script 웹앱이 드라이브에서 읽는 파일, 12/15 버전) |
| `ops_app/board_ui.html` | 성과보드 화면 (12/14 버전) |
| `ops_app/src/*.js` | 위 두 HTML 안 base64 JS를 풀어둔 것 (읽기·비교용) |
| `ops_app/Code.gs.snapshot-1110.js` | Apps Script 서버 코드 11/10 초기본. **최신본은 Apps Script 편집기에서 복사해 `ops_app/Code.gs`로 올릴 것** |
| `ops_app/HANDOFF_성과보드_자동화관리시트.md` | 12/1 성과보드 인수인계 문서 |

## 새 Claude 계정·채팅에서 이어서 하기

1. 이 저장소를 Claude(코드 세션)에 연결하거나, `skill/mixsoon-shortform-ops`를 zip해서 스킬로 추가.
2. 커넥터: Google Drive · Google Sheets · Notion · (영상 제작 시) Higgsfield.
3. Claude 데스크톱 앱에서 공유 드라이브 `전략팀/AI컨텐츠파트` 폴더 연결.
4. 첫 메시지 예: "mixsoon-shortform-ops 스킬 기준으로 오늘 발행 점검해줘" / "주간 리뷰 채워줘".

## 화면 파일 수정 흐름

`ops_app/src/ops_ui.js` 수정 → base64로 다시 감싸 `ops_ui.html` 생성 → 드라이브의 같은 파일(ID 유지)에 덮어쓰기 → 운영실 새로고침. 서버(Code.gs)를 바꾸면 Apps Script에서 새 버전으로 재배포.

## 주의

- 비밀번호·토큰은 이 저장소에 넣지 않음. 계정 마스터 시트는 B·C·E·F 열만 읽는 규칙.
- 시트·드라이브·SNS 계정 등 운영 데이터는 회사 자원이라 회사 계정 권한이 있어야 열림.
