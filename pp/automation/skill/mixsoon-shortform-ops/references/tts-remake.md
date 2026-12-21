# TTS 리메이크 영상 제작

TTS 팀이 고른 고성과 영상의 **형식만** 따라 믹순 제품으로 새로 만드는 작업. 1차 12/3~6 32편, 2차 12/17~21 76편.

## 형식 8가지 (TTS 시트 순서 = G4:G11)
1. 댓글 답장 + 언박싱 (Reply to X's comment 말풍선)
2. 세 장소(집·회사·가방)
3. 두 개 들고 조명
4. 댓글 답장 + 얼굴에 바르기
5. 박스·튜브 돌려 보여주기
6. 손등 제형
7. "X, but make it Y"
8. 루틴 단계 설명

## 제품 (mixsoon.us 표기 사실만)
- 흑미백미 듀오 `1731961410723091240` — black rice seed water · black rice extract · soybean seed water · rice seed water · rice ferment filtrate · vegan · 100ml 두 병
- 시카히알 3개 번들 `1732810451653464872` — centella asiatica extract · 11 types of hyaluronic acid · bouncy gel · dewy non-sticky · 50ml
- 캡션: `"{훅}\n\n{제품명}. {티저}\n\n{해시태그 5개}"` · RICE `#ricepeeling #kbeauty #mixsoon #exfoliation #tiktokshop` · CICA `#cicacream #kbeauty #mixsoon #sensitiveskin #tiktokshop`

## 제작 파이프라인
1. **기획** `scripts/plan.py` → plan.json (계정·날짜·번호·상품·형식·훅/댓글·대사 4줄·티저·프롬프트·레퍼런스). 제품은 날마다 번갈아.
2. **Higgsfield** `seedance_2_0`, mode **fast**, 720p, 15초, 9:16 = 37.5크레딧/편 (std 67.5). 따옴표 대사 → 영상 속 음성. `image_references`에 제품·인물 media ID.
   - 레퍼런스 업로드: media_upload → curl PUT → media_confirm (520 나면 재시도)
   - 12개씩 `generate_video_batch` → `jobs_wait` → 결과 URL 받기
   - 76편 = 2,925크레딧. **먼저 잔액 확인하고 큰 지출은 승인받기.**
3. **자막·오버레이** `scripts/render.py <idx> <raw> <out>`
   - 상단 빨간 라벨 훅(Poppins-Bold 40px, y=250) 또는 댓글 말풍선(Inter, x=60 y=250)
   - 하단 가운데 흰 자막(Inter-SemiBold 40px 외곽선, y=1440), 타이밍은 ffmpeg silencedetect
   - 1080×1920, libx264 veryfast crf20, aac
   - ffmpeg를 while 루프에서 돌리면 stdin 먹음 → `</dev/null` 또는 xargs -P2
4. **QC**: 길이 ≥14.5초, 컨택트 시트로 눈 확인.
5. **드라이브 전달**: `<US>/<계정>/<날짜>/video_N_<상품ID>.mp4 + caption_N_<상품ID>.txt` (계정당 하루 2편).
   - 큰 묶음은 zip → 24MB 조각 → PC에서 합치고 md5 확인 → 압축 풀어 날짜 폴더째 복사 → 폴더마다 4파일 확인.
6. **비교 페이지**: 형식별 원본(빨강) vs 리메이크(초록). 계정 사라져도 남게 **영상까지 넣은 단일 HTML**(240×426 crf32)로 공유 드라이브에.

## 2차 형식 맵 (계정|날짜 → 번호별 형식)은 TTS 시트 + 캡션 훅으로 재구성 가능
- 12/11~13 36개 포스트 ID는 G4:G11에 반영 완료(형식별 4·5·5·4·3·7·4·4).
- 12/14 이후분은 발행 후 채우기(workflows.md C).
