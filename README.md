# Road to Legend

Copero식 **축구 선수 커리어 시뮬레이션**과 **세계 관전 모드**를 합친 웹게임입니다.
빌드 단계 없이 정적 HTML + 순수 JavaScript로 돌아가며, 진행 상황은 브라우저(IndexedDB)에 저장됩니다.

- 배포: https://roadtolegend-beige.vercel.app/
- 현재 버전: **v83** (2026-12-19)

| 규모 (새 세계 기준) | |
|---|---|
| 리그 | 201개 (1~4부, 나라별 실제 승강 구조) |
| 구단 | 3,382개 (실제 2군 16개 포함) |
| 선수 | 약 86,500명 (FC27 실선수 18,137명 + 유스 174명 + 가상 선수, 생성 이름 중복 0) |
| 국내 컵 | 45개 · 대륙 대회 UCL/UEL/UECL/ACL · 국가대표 대회 |
| 실제 임대 | 269건 적용 (2026/27 시즌 초 기준) |

---

## 목차
1. [주요 기능](#1-주요-기능)
2. [실행과 배포](#2-실행과-배포)
3. [폴더·파일 구조](#3-폴더파일-구조)
4. [구조 한눈에 보기](#4-구조-한눈에-보기)
5. [데이터 모델](#5-데이터-모델)
6. [시뮬레이션 흐름](#6-시뮬레이션-흐름)
7. [데이터 갱신 방법](#7-데이터-갱신-방법)
8. [개발과 검증](#8-개발과-검증)
9. [코드 작성 규칙](#9-코드-작성-규칙)
10. [릴리스 체크리스트](#10-릴리스-체크리스트)
11. [알려진 한계](#11-알려진-한계)
12. [로드맵 — 현실감을 위한 추가 예정 기능](#12-로드맵--현실감을-위한-추가-예정-기능)
13. [변경 이력](#13-변경-이력)
14. [출처와 라이선스](#14-출처와-라이선스)

---

## 1. 주요 기능

**커리어 모드**
- 유스 아카데미 선택 → 1군 데뷔 → 이적·임대·재계약 → 은퇴까지 한 선수의 일생
- 실축 모드(FC27 실선수·실구단) / 가상 모드, 난이도별 성장
- **데이터셋 선택 (v38)**: 새 게임(커리어·실존 선수·관전)마다 `FC27 ver.` / `FC27+TFMKT ver.` — TFMKT는 현재(명단·능력치·계약)는 FC27, 게임 이전 경력·이적·부상·시장가치·구단 역사는 Transfermarkt
- 경기 단위 출전·평점·골·도움, 결정적 순간(N지선다), 이벤트, 시즌 목표, 상점·개인 코치·특성
- 발롱도르(30인)·골든보이·골든슈 시상식, 도전과제, 은퇴 일대기·명예의 전당

**월드 커리어 (v40)**
- 관전 모드의 세계(모든 리그·대회·이적시장·감독 경질·뉴스)에 내 선수 한 명을 넣는 모드. 기존 커리어 모드는 그대로 둔다
- 시작: 새 선수(14~34세 선택 — 아카데미·U18·U21·프로 단계) 또는 실존 선수, 시작 구단 자유, 성격 두 가지, 자동 정지 빈도·경기 중계 설정
- 훈련·상점·시즌 목표·결정적 순간(경기 중 개입)은 없다. 능력치는 6개 대분류(골키퍼는 GK 6개)만 움직이고, 성장은 AI 선수와 같은 방식(출전·활약·나이·시즌 갈림길)
- 감독(실제 감독·스타일 궁합·교체 시 첫 면담)·동료(친구·경쟁자·멘토·후배)·팬·대표팀 감독과의 관계. 숫자는 보여 주지 않고, 효과는 확률로만
- 이적 제안마다 현 구단의 수락 여부: 수락된 제안을 거절하면 입지가 흔들리고, 거절된 제안은 이적 요청으로 밀어붙일 수 있지만 막힐 수 있다. 라이벌 이적은 팬 반발
- 진행 중 대화·사건(감독실 면담·인터뷰·응원가와 야유·이적설·주장 대행·더비 도발 등)과 FotMob식 라이브 중계(시계·이벤트·실시간 통계·내 평점, ×1~×8)
- 내 선수 화면은 일반 선수 프로필과 같은 형식(기본 정보·경기 통계·히트맵·슈팅 맵·시즌 성적·경력·트로피·부상)에 커리어 탭(관계·성장·커리어 일지)을 더한 것. 홈에 이번 시즌 내 경기(출전·선발/교체 시간·골·도움·평점), 진행 중에는 내가 뛴 경기를 따로 표시 (v41)
- 선택지는 결과·확률·색 없이 갈림길만 보여 주고, 선택하면 보이지 않는 확률로 갈린다 (v41)
- 이적 협상(v42): 받은 제안마다 역할·주급·계약 기간을 요구 → 합의·수정안·결렬(보이지 않는 확률). 원하는 구단에 직접 조건을 보내는 제안(이적시장마다 3번)
- 주급의 의미(v42): 구단 기준보다 높게 받으면 출전 기대·팬의 눈높이가 오르고, 낮게 받으면 스쿼드 자원 취급. 협상에서 약속받은 역할과 실제 출전이 다르면 문제가 된다. 주급으로 지원 스태프(의료·홍보·에이전트·가족 지원)를 고용
- 유스 리그(v42): 같은 나라 12팀 U18/U21 리그 순위와 내 유스 기록을 홈에, 프로필 경력은 1군·유스를 나눠 표시
- 출전 판단(v43): 경기마다 따로 굴리는 확률 대신 같은 자리 경쟁자와의 서열(능력치·흐름·최근 평점·감독 시각·직전 선발 관성)로 선발 / 교체 명단 / 명단 제외를 정한다. 콜업되면 몇 경기 연속 명단에 남고, 좋은 활약 뒤에는 기회가 이어진다. 이적 때 약속받은 역할은 그 시즌 동안 실제로 보장하고(최근 5경기 평균 6.25 미만이면 끝), 감독이 약속한 기회는 다음 경기들에 선발로 지킨다
- 경기 중계 '출전 경기'(v43): 교체 명단에 든 경기(벤치 미출전 포함)를 모두 중계하고, 내 출전 시간·골·도움·슈팅·패스·키패스·드리블·경합·수비·터치가 시간에 맞춰 쌓인다. 벤치에 있는 동안 투입 여부는 미리 알리지 않는다
- 선택이 쌓이면 성격이 새로 붙거나 옅어진다. 은퇴는 언제든, 찾는 구단이 없으면 강제 은퇴. 은퇴 뒤 같은 세계를 관전 모드로 이어 볼 수 있다

**세계(관전) 모드**
- 공통(v42): 프로필 포지션 그림을 줄 맞춘 격자로(ST / LW AM RW / LM CM RM / LWB DM RWB / LB CB RB / GK), 리그 우승 경력은 경기 수의 15%(최소 3경기) 출전해야, 뉴스 속 감독 이름 → 감독 프로필, 경기 탐색 검색 칸 팝업 목록, 리그 순위 미니 표가 겹치던 문제 수정
- v42: `S.wc.sup{med,pr,agent,family}` 지원 스태프, `S.wc.dir{연도: 횟수}` 직접 제안, `S.wc.promise{club,role,y,chk}` 약속받은 역할, `S.wc.star` 고액 주급 입단, 제안 `o.ng`(협상 상태)·`o.cnt`(구단 수정안)·`o.promise`, 경기 `m.evm`/로그 `em` = [[분, 'g'|'p'|'a'|'y'|'r']] 내 골·도움·카드 시간, `ss.ylg{u,c,name,teams,tab,r,sched}` 유스 리그, `ss.trophyMiss[]`·기록 `trophyMiss` 출전 부족으로 빠진 우승
- 공통(v43): 구단마다 시즌 주전 명단을 기억한다(직전 두 경기 선발 관성 + 감독의 고정된 선호 + 선수 흐름). 리그는 거의 고정(피로·부상·징계·부진일 때 바뀜, 1부 기준 경기당 선발 변화 약 1.4명), 대륙 대회는 정예, 국내 컵은 로테이션
- 흐름(v43, 숨은 값): 모든 선수는 기대(기본 능력치·팀 기대 득점·결과) 대비 활약이 이어지면 실력이 서서히 오르고(최대 약 +4~5), 부진이 이어지면 서서히 내려간다. 구단은 전력 차이로 정한 기대 승점보다 잘하면 경기 전력이 오른다(최대 ±2.4) — 강팀의 무패보다 약팀의 무패가 크게 오른다. 감독이 바뀌면 가라앉던 흐름이 끊긴다. 시즌이 바뀌면 대부분 사라진다
- 평점(v43): 교체 선수는 뛰는 동안의 실점만 반영하고, 짧게 뛰면 실수(카드·PK 실축·수비수 실점)가 없는 한 6점대 초반으로 모인다
- 유망주(v43): 21세 이하가 1군 전력보다 낮은 능력치로 기대 이상 활약하면 경기마다 성장 보너스가 쌓여 시즌 끝에 더해진다(최대 +4 상당). 프로 계약 전환·재계약은 추정 잠재력·1군/유스 활약을 함께 본다
- 감독대행 (v41): 시즌 도중 경질되면 코치가 대행을 맡는 경우가 많고, 4~9경기 뒤 성적이 좋으면 정식 감독이 되기도 하지만 구단이 원하는 이름값과 차이가 크면 성적이 좋아도 새 감독을 데려온다
- 모든 리그가 실제 일정(유럽식 8~5월 / 캘린더식 2~11월)으로 하루 단위 진행
- 국내 컵 전 라운드, UEFA 리그 페이즈(포트 추첨), 녹아웃, 국가대표 A매치·대회
- 이적시장(여름·겨울) 타임라인: 빅 사이닝, 임대, 자유계약, 2군↔1군 이동, 은퇴
- 조추첨 연출(오픈 추첨, 상·하위 리그 두 포트, UEFA 포트 추첨)
- 세계 뉴스(해트트릭·이변·감독 경질·이적 등), 팔로우(리그·대회·구단·선수·국가대표)

**경기·데이터베이스 화면 (FotMob 스타일)**
- 경기 팝업 탭: 경기(타임라인: 골·VAR 골 취소·카드) / 라인업(포메이션) / 통계(점유율·슈팅맵·xG·선수별 지표) / 순위·대진 / 상대전적
- 선수 경기 상세(하이라이트·히트맵), 선수 프로필(기본 정보·이적 가치 그래프·시즌 지표·커리어·트로피)
- 선수·구단 검색(구단 로고 표시), 구단 스쿼드(1군/2군), 연도별 성적

---

## 2. 실행과 배포

### 로컬 실행
빌드가 없으므로 아무 정적 서버로 폴더를 열면 됩니다.
`file://`로 직접 열면 IndexedDB·일부 브라우저 정책 때문에 저장이 안 될 수 있으니 서버를 쓰세요.

```bash
python3 -m http.server 8080      # 또는 npm start
# 브라우저에서 http://localhost:8080
```

### 배포 (Vercel / GitHub Pages)
- **Vercel**: 저장소 연결 → Framework Preset `Other`, Build Command 비움, Output Directory `.`(루트).
- **GitHub Pages**: Settings → Pages → Branch `main` / `/ (root)`.
- 캐시 주의: 파일 이름에 해시가 없으므로 배포 후 강력 새로고침(Ctrl+Shift+R)으로 확인합니다.

### 클라우드 저장 설정 (Supabase, v44)
Vercel ↔ Supabase 연동으로 환경 변수(`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` 또는 `SUPABASE_ANON_KEY`)가 들어가 있으면 게임이 `/api/config`로 자동 연결합니다. 한 번만 하면 되는 작업:
1. Supabase 대시보드 → **SQL Editor**에 `tools/supabase_saves.sql`을 붙여 넣고 Run (비공개 `saves` 버킷 + 본인 폴더만 읽고 쓰는 정책).
2. **Authentication → URL Configuration**: Site URL = `https://roadtolegend-beige.vercel.app`, Redirect URLs에 같은 주소 추가 (미리보기 배포도 쓰려면 `https://*.vercel.app/**`).
3. (선택) **구글 로그인**: Google Cloud Console → API 및 서비스 → OAuth 동의 화면(외부, 앱 이름·이메일) → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션). 승인된 JavaScript 원본 `https://roadtolegend-beige.vercel.app`, 승인된 리디렉션 URI `https://<프로젝트>.supabase.co/auth/v1/callback`. 받은 클라이언트 ID·보안 비밀을 Supabase **Authentication → Sign In / Providers → Google**에 넣고 켠다. 켠 방식만 게임 로그인 화면에 버튼이 보인다(`/auth/v1/settings`로 확인)
4. (선택) **Authentication → Sign In / Providers → GitHub** 켜기: GitHub → Settings → Developer settings → OAuth Apps에서 앱을 만들고 Callback URL에 `https://<프로젝트>.supabase.co/auth/v1/callback`, Client ID·Secret을 Supabase에 입력. 이메일 로그인 링크는 기본으로 켜져 있다.
5. Vercel에서 다시 배포(Redeploy) → 게임 설정 → 클라우드 저장에서 로그인.
- Vercel 밖(claude.ai 아티팩트 등)에서는 설정 화면에 프로젝트 URL과 공개 키를 직접 넣는다. 비밀 키(service role / secret)는 어디에도 넣지 않는다.
- 저장 내용은 '저장 파일 내보내기'와 같고 gzip으로 압축해 올린다 (`saves/<사용자 id>/slot1~3.json.gz`, `auto.json.gz` + `.meta.json`).

### GitHub 첫 업로드
```bash
git init
git add .
git commit -m "Road to Legend v30"
git branch -M main
git remote add origin https://github.com/<계정>/road-to-legend.git
git push -u origin main
```
> `data_fc27.js`(약 1.9MB), `logos_pack.js`(약 2.6MB)는 100MB 제한보다 훨씬 작아 Git LFS 없이 올라갑니다.

---

### 화면 폭 규칙 (모든 새 박스·화면에 적용)

- 휴대폰(≤700px)에서 어떤 박스도 화면 폭을 넘지 않는다. 새 박스를 만들 때 모바일 폭을 항상 먼저 맞춘다.
- 격자 열은 `1fr` 대신 `minmax(0,1fr)`을 쓴다. 격자·플렉스 안의 박스(`.sec`, `.panel` 등)는 `min-width:0`으로, 안쪽의 긴 버튼 줄·표 때문에 늘어나지 않게 한다.
- 버튼이 많은 줄(`.seg` 등)은 휴대폰에서 여러 줄로 감싸거나 그 줄 안에서만 가로로 넘긴다. 표는 `.hscr` 안에서만 가로로 넘긴다.
- 폭에 `vw` 단위를 쓰지 않는다(`100%`·`minmax(0,1fr)` 사용). 설정의 '화면 배율'이 `html` zoom이라, 사파리에서는 zoom 안의 `100vw`가 줄지 않아 오른쪽이 비거나 넘친다.
- 배포 전 `tools/mobile_audit.py`를 화면 배율 90%·110%(`ZOOM=0.9`)까지 포함해 390px·360px 폭으로 돌려 넘치는 요소가 0인지 확인한다.

## 3. 폴더·파일 구조

```
/
├─ index.html          화면 뼈대 + 전체 CSS(인라인) + 스크립트 로드 순서
├─ data_*.js           데이터 (선수·구단·유스·임대·국가·확장 리그)
├─ *.js (엔진)         시뮬레이션 (UI 없음, Node에서도 동작)
├─ ui*.js              화면
├─ logos_pack.js 등    이미지 팩 (WebP base64)
├─ tools/              검증·데이터 생성 도구 (배포에는 불필요)
│  ├─ load.js          Node에서 엔진 불러오기
│  ├─ verify.js        회귀 검사 (N시즌 시뮬레이션)
│  ├─ mobile_audit.py  휴대폰 폭 넘침 점검 (브라우저, v81.2)
│  ├─ ratecal.js       평점 경기력 환산 보정값(REV) 측정 (v81.5)
│  ├─ check.sh         전체 JS 문법 검사
│  └─ data/            유스·임대 데이터 생성 스크립트와 원본
├─ package.json        npm 스크립트 (start / check / verify)
└─ README.md
```

### 스크립트 로드 순서 (index.html)
순서가 곧 의존성입니다. **새 파일은 반드시 이 목록의 알맞은 자리에 추가**하고, `tools/load.js`에도(엔진 파일이면) 같은 순서로 넣어야 합니다.

```
데이터   data_fc27 → data_fa → data_yth → data_loans → data_mgr → data_rank → data_crank → data_legends → data_rivals → data_world → data_names → data_ext → profiles
엔진     core → world → market → cups → season → history → tactics → matchdb → puskas → lrec → rank → crank → legends → tm → matchstats → calendar
         → wnews → events → moments → game → shop → wcareer → wclife → wcstory → achievements → bio
이미지   logos_pack → flags_pack → logos → extras
화면     ui → ui_pages → ui_world → ui_match → ui_motion → ui_replay → tl_data → tl_engine → tl_render2d → hl_direct → ui_draw → ui_db → ui_mfind → ui_pprof → ui_explore
         → ui_cal → ui_news → ui_cer → ui_wsim → ui_pk → ui_lrec → ui_viz → ui_charts → ui_games → cloud → ui_boxes → ui_settings → ui_extra → ui_wcareer → ui_wclife → ui_wcstory → ui_conv → ui_dc → ui_club → ui_dc → ui_club
시작     <script>TCUI.boot();</script>
```

> v38: `data_names.js`는 `data_world.js` 바로 뒤, `tm.js`는 `legends.js` 바로 뒤. `data_tm.js`·`data_tmh.js`·`data_tmp0~7.js`는 index.html에 넣지 않는다 (TFMKT 게임에서만 `C.TM.load`가 늦게 불러온다).

### 파일별 역할

| 파일 | 크기 | 역할 |
|---|---|---|
| **데이터** | | |
| `data_fc27.js` | 1.9MB | FC27 선수 DB 자동 생성본 (스냅샷 2026-09-12). `FC27.P` 선수 행, `FC27.clubs` 구단 |
| `data_fa.js` | 4K | 실제 무소속 선수 (`F.FA`)와 시즌 초 이동 (`F.FA_MOVE`) |
| `data_s2526.js` | 103K | `G.S2526` 2025/26 유럽 5대 리그 선수 리그 기록 2,427명 (FBref, `tools/tm/fbref2526.js`로 생성) |
| `data_yth.js` | 13K | 빅클럽 유스·유망주(FC27에 없는 선수만), 실제 2군 목록 `F.BTEAMS` |
| `data_loans.js` | 11K | 2026/27 실제 임대 `F.LOANS` = `[이름, 원소속ID, 임대처ID]` |
| `data_mv26.js` | 580K | 2025/26 겨울·2026 여름 실제 이적 반영 `F.MV26` = `[FC27 번호, 도착 구단ID, 종류, 원소속]` · 게임에 없던 선수 행 `F.NEW26` (세계 생성 때 `C.mv26`이 적용) |
| `data_world.js` | 15K | 국가·이름 풀 (국적 표시, 가상 선수 생성) |
| `data_ext.js` | 576K | 확장 리그·구단 (football-logos.cc 목록 기반) |
| `profiles.js` | 5K | 포지션·OVR 구간별 평균 능력치 (성장 방향 기준) |
| **v34 추가** | | |
| `tactics.js` | 22K | 실제 포메이션 11종(슬롯 좌표), 자리 적합도·자리별 능력치, 선발 배치(중요도·로테이션), AI 감독 전술 성향, 베스트 11, 전술 보정 |
| `market.js` | 17K | 이적 조항(바이아웃·셀온·바이백·임대 옵션/의무), 분할 지급·에이전트 수수료, 선수 성격, EPL 25인 명단·세리에 A 비EU 한도·영국 취업 허가 |
| `puskas.js` | 10K | 푸스카스상 후보 수집·마감, 2D 재현 좌표 생성 |
| `ui_pk.js` | 13K | 푸스카스상 화면·재현 애니메이션 |
| **v35 추가** | | |
| `data_mgr.js` | 18K | 유럽 5대 리그 실제 감독(2026/27 시즌 시작 시점), 시즌 중 실제 교체 일정(2026-11-24까지), 무직 실제 감독 시장 |
| `data_rank.js` | 3K | FIFA 남자 랭킹 점수 211개국 (2026-10-07 발표) |
| `lrec.js` | 4K | 대회 기록 수집 (경기 기록·선수 통산·단일 시즌) |
| `rank.js` | 4K | 국가대표 랭킹 (FIFA SUM 방식), 월별 발표 |
| `ui_lrec.js` | 21K | 리그·컵·대륙·국가대표 대회 '기록' 탭, 국가대표 랭킹 화면 |
| **v36 추가** | | |
| `ui_viz.js` | 11K | 공용 차트 (꺾은선·막대·요약 타일·폼·범례, 호버 툴팁, 실제 너비로 다시 그림), `C.lgTrack` 라운드별 순위 계산 |
| `ui_charts.js` | 14K | 화면별 차트: 구단 순위 흐름·경기별 득실·해마다 최종 순위·개요 타일, 리그 순위 흐름·승점 레이스, 감독 명성 추이, FIFA 랭킹 추이, 선수 시즌별 골·도움·평점 |
| **v37 추가** | | |
| `data_crank.js` | 10K | 세계 구단 랭킹 시작값 약 230개 구단: Opta 파워 지수(2026-08·11), 역대 우승(리그·대륙·컵·대륙 2군 대회), 팬·브랜드 지수, 최근 5시즌 대륙 성적, 시대 보정 |
| `crank.js` | 8K | 세계 구단 랭킹 종합 지수 (경기력 Elo 40% · 대륙 성적 12% · 역사 20% · 팬·브랜드 16% · 재정 12%), 매달 1일 발표, 구단별 추이 |
| `data_legends.js` | 12K | 역사 속 구단 레전드(약 60개 구단) · 게임 시작 시점 현역 장기 근속 선수의 이전 기록(근사) |
| `legends.js` | 10K | 구단 레전드 판정 (구단 위상별 문턱, 주역 우승·승격, 원클럽맨, 기량), 해마다 갱신 |
| **v40 추가** | | |
| `wcareer.js` | 103K | 월드 커리어 엔진 `C.WC` (v54 에이전트 `AGENTS`·`agOf`·`agA`·`agSet`): 생성(`create` 나이·단계·구단·성격), 6개 대분류 정규화(`initOff`·`norm`·`six`), AI식 성장(`grow`, 갈림길 `GEV`), 관계(`mgrCheck`·`mgrV`·`fansV`·동료 `addMate`), 경기 뒤 처리(`onMatch`), 사건(`WEV`, 기존 사건 선별 `KEEP`, 칩 문구 `qual`), 이적 수락 여부(`markOffers`)·거절·강행, 은퇴(`retireNow`)·관전 전환(`toWorld`). 기존 `GM`/`C` 함수를 감싸 S.wc일 때만 동작 |
| `ui_wcareer.js` | 155K | 월드 커리어 화면: 시작 화면(`viewWCNew`), 홈(`wcHub`: 선수 카드·진행·관계·설정 + 그날 경기·리그 순위·뉴스·커리어 표), 관계 페이지(`pages.rel`), 시즌 결산 능력치(`wcGrowBox`), 진행 중 대화(`wcEvent`)·라이브 중계(`wcLive`), 내 선수(`wcProfile`: 일반 선수 프로필 카드 `pfSeason`·`pfCareer`를 'ME' 기록으로 재사용 + 관계·성장·일지 탭), 내 경기 줄(`wcMyRow`)·홈 패널(`wcMyPanel`) |
| `ui_retire.js` | 9K | v81 은퇴식 화면(`U.pages.retcer`): 은퇴 후 관전 모드에서 커리어 요약·구단별 발자취·트로피·남긴 기록·사람들·여담 |
| **v39 추가** | | |
| `data_rivals.js` | 11K | 구단 라이벌 254쌍 `F.RIVALS` [A, B, 더비 이름, 강도 1~3] (유럽 주요·하부 리그, 남미, 북중미, 아시아) |
| `ui_mfind.js` | 19K | 경기 탐색 탭: 시즌·대회·팀 A/B 맞대결·선수 출전·날짜·결과·홈/원정·이벤트·정렬로 보관된 모든 경기 검색 |
| **v38 추가** | | |
| `tm.js` | 17K | FC27+TFMKT 데이터셋 엔진 `C.TM`: 조각 불러오기(`need`·`prefetch`), 생년월일 적용·되돌리기(`apply`), 새 세계 심기(`seed`: 시장가치 보정 `w.vf`, 레전드 실제 기록), 선수 기록 해석(`rec`·`prePath`·`preSeasons`·`preInj`·`preVal`·`preTrophies`·`caps`), 구단(`clubSeasons`·`honours`·`club26`) |
| `data_tm.js` | 1.6MB (gzip 0.5MB) | `G.TMD` 핵심: 생년월일 보정 152명, 최신 시장가치 11,826명, A매치 3,036명, 2025/26~2026 여름 이동 추정 4,782명, 구단 레전드 게임 이전 기록(602개 구단, 은퇴 선수 약 6,800명 포함), 리그별 게임 이전 우승, 2025/26 시즌 결과 |
| `data_tmh.js` | 1.9MB (gzip 0.8MB) | `G.TMH` 팀 색인·팀 이름(유스·게임 밖 팀), 구단 시즌 기록 1,150개 구단 약 4만 시즌(순위·전적·감독) |
| `data_tmp0~7.js` | 각 0.8MB (gzip 0.35MB) | 선수 기록 조각 (선수 번호 % 8): 시즌별 공식전 합계, 이적·임대, 부상, 시장가치 추이 |
| `data_names.js` | 199K | 국적별 가상 선수 이름 풀 135개국 (Transfermarkt 이름 빈도 상위, 한국·북한·중국은 성 먼저) |
| `tools/tm/` | | TFMKT 자료 가공 스크립트 (아래 7장) |
| **엔진** | | |
| `core.js` | 34K | 난수, 능력치, 포지션 OVR, 성장·노화, 시장 가치 |
| `world.js` | 128K | 세계 생성(리그·구단·스쿼드), 승강, 노화·은퇴, AI 이적, 2군·임대 적용 |
| `cups.js` | 8K | 국내 컵 구성과 추첨 (오픈 / 두 포트) |
| `season.js` | 93K | 커리어 시즌: 일정, 출전, 경기별 기록·평점, 징계, 시즌 종료 |
| `history.js` | 38K | 세계 기록: 순위·득점/도움 순위·우승 이력 |
| `matchdb.js` | 55K | AI 경기 기록(명단·득점·도움·카드·평점), 경기 단위 압축 저장 |
| `matchstats.js` | 45K | 경기 세부 통계 (슈팅·xG·패스·선수 지표). 결정적(같은 경기 = 같은 통계). v54: 기대 득점 모델 `C.XG`(거리·골문 각도·부위·압박·1대1·역습·직접 프리킥 로지스틱, xGOT = xG + 골문 도착 위치), 슈팅마다 골문 도착 위치 `gy·gz`·막힌 거리 `bd`·압박 `pr`, 내가 뛴 경기는 내 경기 기록(`C.MS.mineOf`)의 슈팅·세부 기록을 그대로 써서 커리어 기록과 일치 |
| `calendar.js` | 126K | 세계 달력: 하루 단위 진행, 리그·컵·대륙·A매치 일정, 이적시장, 조추첨 |
| `wnews.js` | 49K | 세계 뉴스 생성 |
| `events.js` / `moments.js` | 106K / 12K | 커리어 이벤트·이적 제안·시상 / 결정적 순간 |
| `game.js` | 40K | 진행 컨트롤러 `TCG`: 새 게임, 시장, 시즌 단계, 저장·불러오기, v62 큰 저장 조각 쓰기·흘려 읽기 |
| `shop.js` / `achievements.js` / `bio.js` / `extras.js` | | 상점, 도전과제, 은퇴 일대기, 시즌 목표·마일스톤 |
| **이미지** | | |
| `logos_pack.js` | 2.6MB | 구단·국가대표 로고 (88px WebP) |
| `comp_pack.js` | 609K | 대회·리그 로고 팩 (football-logos.cc SVG → 96px WebP, 리그·컵 ID 매칭) |
| `flags_pack.js` | 307K | 국기 (flag-icons, 60×45 WebP) |
| `logos.js` | 17K | 사용자가 올린 PNG/ZIP 로고를 이름으로 매칭 |
| **화면** | | |
| `ui.js` | 199K | 공용 유틸·아이콘·홈·생성·허브·상단 검색 |
| `ui_pages.js` | 62K | 커리어 FotMob식 페이지 |
| `ui_world.js` | 80K | 리그·컵·대륙 대회 페이지 |
| `ui_match.js` | 102K | 경기 상세 팝업 (탭·라인업·통계·선수 경기 상세) |
| `ui_tick.js` | 15K | 티커 해설·경기 전 소개 (경기 상세 티커·실시간 중계 공용) |
| `ui_draw.js` | 15K | 조추첨 연출 |
| `ui_db.js` | 158K | 선수·구단 데이터베이스, 검색 |
| `ui_pprof.js` | 65K | 선수 프로필 (가치 그래프·시즌 지표·커리어·트로피) |
| `ui_wsim.js` / `ui_cal.js` | 38K / 17K | 관전 모드 진행 / 달력·이적시장 타임라인 |
| `ui_news.js` / `ui_cer.js` | 24K / 12K | 팔로우·뉴스 / 시상식 |
| `ui_explore.js` / `ui_games.js` / `ui_settings.js` / `ui_extra.js` | | 내 경기 탐색 / 결정적 순간 / 설정 / 상점·도전과제·일대기 |
| `wclife.js` | 37K | 월드 커리어 개인 생활·에이전트 `C.WCL`: 생활 지출(`OPT` 개인 트레이너·멘탈 코치·자선 재단·화려한 생활), 투자(`invest`), 스폰서(`sponAccept`), 관심 구단(매달 `month` → 주시·관심·영입 검토)·문의(`ask`)·이적시장 제안(`windowOffers`), 시즌 끝 정산(`settle`), 사건 `agentCall` |
| `wcstory.js` | 41K | 월드 커리어 이야기 `C.WCS`: 라이벌 선수(`pickRival`·`rvNow`·맞대결·시즌 비교), 라커룸 사건(주장 선거·외국인 동료·몸싸움·친구의 이적 고민·훈련 내기·연승 회식·베테랑 은퇴), 라이벌 사건(맞대결 예고·비교 기사), 국가대표 서사(데뷔·데뷔골·메이저 대회 최종 명단·명단 탈락 사건), 미디어·팬 반응 피드(`feed`) |
| `ui_wclife.js` | 33K | 내 선수 '에이전트·생활' 탭(`U.wcAgentTab`)·홈 요약(`U.wcLifeMini`) |
| `ui_wcstory.js` | 8K | 내 선수 '스토리' 탭(`U.wcStoryTab`: 라이벌 비교·대표팀 기록·피드)·홈 요약(`U.wcStoryMini`) |
| `ui_motion.js` | 45K | 2D 움직임 엔진 `U.MOT` (v46): 선수 22명 조향 이동(최고 속도 7.7~8.6m/s·가속 한계, 순간이동 없음), 실제 포메이션 자리(`C.FORMS` + 출전 명단의 자리 번호), 팀 대형·압박·커버·대인 마크·침투, 그 순간 위치로 고르는 빌드업(7~28m 패스, 받고 0.6~1.4초 뒤 판단, 장면 중 가로채기 없음), 공 물리(패스 거리별 속도·감속, 크로스·로빙 포물선, 슈팅), 각본 장면 `scene`(빌드업 → 마지막 패스 타이밍 → 슈팅 → 골·선방·빗나감·골대·막힘, 코너킥·프리킥·PK 배치, 퇴장 반칙, 골 세리머니), 각본 없는 흐름 `ambientStep`, 캔버스 그리기 `draw`·보간 `lerpF` |
| `ui_shot.js` | 17K | 슈팅 맵 (v54, `U.shotViz`): 경기 상세(가로 전체)·선수 프로필·데이터센터(세로 반 코트) 공용. 가장 가까운 슈팅을 누르면 선택 원이 옮겨 가고 골문 도착 지점까지 선이 그려짐, 슛 유형·상황·결과·수비 압박·거리·키 패스, 골문 그림(도착 위치)·xG·xGOT, ‹ ›·방향키로 앞뒤, `U.shotReplayBtn` 장면 다시보기 |
| `ui_replay.js` | 22K | 골 장면 다시보기(`U.goalReplay`, `U.replayData`), 경기장 위 점수판(`U.scoreboard`), 장면 다시보기 팝업(`U.scenePopup`: 중계 이벤트 줄의 ▶ → 그 장면 하나를 엔진으로 재현, v50 · v51 재생 목록 `o.list`·이전/다음·연속 재생·☆ 명장면 저장 `U.favToggle`). `U.liveField`(v47~v49 중계 자동 하이라이트)는 더 이상 쓰지 않음 |
| `tl_data.js` | 51K | 터치라인 데이터 도우미(`FMDATA`: 능력치 키·포지션 템플릿·`genStats`·`calcOvr`) — 하이라이트 엔진용, 터치라인 원본 그대로 |
| `tl_engine.js` | 130K | 터치라인 경기 엔진(`FMEngine`, 0.1초 단위 에이전트 시뮬레이션: 선수별 속도·가속·판단, 공 물리·공중볼·태클·슈팅·세트피스) — 원본에 연출용 고리 `M.dirAdj`(판단 가중치)·`M.dirShot`/`M.dirPen`(슈팅 결과를 기록대로)·`M.dirSafe`(연출 중 공격 팀 보호)·`M.dirMove`(득점자 침투)·`M.dirAerial`(공중볼 경합)과 내부 함수 내보내기 `_d`만 더함 |
| `tl_render2d.js` | 9K | 터치라인 2D 렌더러(`Render2D`: 등번호 원·방향 점·공 그림자·이름표) — 원 크기 키움, 패스 받는 선수 이름도 |
| `hl_direct.js` | 25K | 하이라이트 연출 `U.HLX` (v49): 그 경기 출전 명단·포메이션으로 터치라인 엔진 경기를 만들고(FC27 선수는 실제 능력치, 그 밖은 OVR·포지션으로 생성), 상황(열린 플레이·역습·단독 돌파·코너킥·프리킥·PK·퇴장)에 맞춰 시작한 뒤 엔진이 그대로 움직이게 하고 기록된 득점자·도움·슈팅 지점·결과로 유도. 공을 빼앗기거나 끊기면 다른 난수로 다시(최대 60번·1.8초), 슈팅 14초 전부터 재생, 결과는 그 순간에만 알림 |
| `dc.js` | 19K | 데이터센터 계산 (v53, `C.DC`; v54 범위 `DC.scopes` — 리그·대륙 대회·국내 컵·국가대항전, `DC.teamsOf`, 허용 슈팅 `shotsA`): 상세 기록 경기마다 경기 세부 통계 엔진을 돌려 팀·선수 지표 합산(`DC.league`, 메모리 캐시), 팀 지표 목록 `DC.TM`·선수 지표 `DC.PM`, 리그 순위·백분위 `DC.rank`, 자동 코멘트 `DC.comments` |
| `ui_dc.js` | 37K | 데이터센터 화면 (v53, `U.pages.dc`·`U.dcView`; v54 팀 검색 `searchBox`, 대회 범위 선택, 허용 슈팅 지도): 개요(레이더·코멘트·공수 사분면) · 공격(득점 루트 도넛·슈팅 지도·시간대·팀 내 순위) · 수비 · 빌드업 · 체력(활동량·최고 속도·스프린트) · 선수(축 고르기 산점도·정렬 표) · 리그 비교(사분면·열지도 표), 모든 점·막대 마우스 올림 말풍선 |
| `ui_club.js` | 31K | 내 구단 (v53, `U.pages.club`): 구단 현황, 감독·구단 요청(출전 시간·포지션 변경·불만 표출 즉시 / 재계약·포지션 보강·이적·임대 며칠 뒤 `U.clubReqDay`), 보강 수락 시 실제 영입(`trySign`), 포지션별 선수층, 팀 데이터 |
| `tx.js` | 56K | 이적 협상 엔진 `C.TX` (v56): 구단 신뢰 `ctOf`·`ctV`, 구단 간 협상 `ask`·`initClub`·`clubRound`·`clubSettle`·`pressure`·방어적 재계약 `maybeDefend`, 개인 협상 `ITEMS`·`negInit`·`cost`·`ask2`·`applyTerms`, 메디컬 `medical`, 합류 `onJoin`·시즌 수입 `seasonPay`, 매일 처리 `day`(수시 제의·가로채기·사전 계약·바이아웃), 직접 제의 `direct`, 확정 `finish`·`GM.midMove`, 이적시장 연결 `markAll`·`toWindow`·강등 조항 `relFree` |
| `ui_tx.js` | 24K | 이적센터 UI (v56, v62 탭 `U.pages.txc`): 구단 협상 상자 `U.txClubBox`(요청서·언론 플레이), 개인 협상 표 `U.txNeg`, 거래 목록 `U.txPanel`, 직접 제의 `U.txDirect`, 매일 알림 `U.txDay`, 알림 목록 `U.txTodo` |
| `neg.js` | 77K | 개인 협상 엔진 `C.NEG` (v57): 항목 정의 `GROUPS`, 기본안 `TX.defTerms`, 비용 `TX.cost`, 구단 허용치 `TX.negInit`·`NEG.tol`, 제시·수정안 `TX.ask2`, 메디컬·등록 일정 `TX.schedule`·`NEG.step`·`NEG.complete`, 조항 적용 `TX.onJoin`·`TX.seasonPay`·`TX.windowOpen`·바이아웃 대상 `NEG.boOK` |
| `ui_neg.js` | 18K | 개인 협상 화면 (v57) `U.txNeg`: 직접 입력, 현재 계약·구단 안·내 요구 비교, 수정 항목 빨간 표시, 인내심 막대, 합의 후 잠금 |
| `fonts/anton.woff` | 20K | 선수 카드 글꼴 (Anton, SIL OFL — `fonts/anton-OFL.txt`) |
| `ui_theme.js` | 22K | 테마 (v72): 테마 정의 `U.UITHEMES`, 글꼴 목록 `U.EN_FONTS`·`U.KR_FONTS`, 적용 `U.themeApply`, 색 계산(배경→상자·선·글자), 설정 화면의 테마 고르기·색·글꼴 줄 |
| `agents.js` | 23K | 에이전트 (v73): 무작위 명단 `C.WC.agPool`·생성 `agGen`, 영역 단계 `agL`·`agSetLv`, 계약·해지·위약금, 업무 단계 조건, 생활 지출·지원 스태프 7단계 |
| `hier.js` | 13K | 선수단 계층 (v73): `C.HI.of`·`me`·`bonus`·`damp`, 요청·팬·재계약·주장 연결, 라커룸 사건 3종 |
| `ui_hier.js` | 3K | 계층 화면 (v73): 피라미드 `U.hierPyr`, 구단 계층 탭, 내 계층, 선수 칩 |
| `posplan.js` | 6K | 감독 포지션 구상 (v74): `C.WC.posPlanOf`·`mgrExp`, 사건 `mgrPlan` |
| `ui_album.js` | 7K | 선수 앨범 (v74): IndexedDB에 사진, 저장 파일에는 목록만 · 시즌별 격자·보기·설명·내려받기 |
| `perf.js` | 11K | v78 활약 평가: 팀 평균 평점 대비 활약·리그·팀 수준·선발 비중 → 몸값·이적 제의·역할·재계약, 매달 OVR 조정 |
| `devel.js` | 10K | v81 선수 성장: 포지션별 전성기·나이별 곡선·나이 대비 상한으로 모든 선수 OVR을 매달 조금씩 (`C.DEV`), 몸값용 활약 섞기 `C.perfBlend`, 유리몸 |
| `ui_fm.js` | 6K | v77 FotMob식 경기 화면 부품: 선수 원(이니셜·국기·이벤트·평점), 평점 색, 카드, 아이콘 범례, 가상 기자 코멘트, 슈팅 그림·골문 |
| `ui_card.js` | 107K | 선수 카드 (v57): 카드 발급 `C.cardIssue`·목록 `C.cards`, 카드 데이터 `U.cardData`, 3D 카드 `U.card3d`(두께·베벨·각도 반사), 사진 편집 `U.cardPhoto`, 보기 창 `U.cardView`, 카드 모음 `U.cardSec` |
| `rules.js` | 42K | 실제 규정·제도 (v66): 이적 조항·워크퍼밋·비EU·명단 등록·컵 출전 제한·이중국적·해외 적응·월간·협회상·재정 규정 |
| `ui_rules.js` | 10K | 규정 화면 (v66): 거래 카드 조항, 이적센터 규정·조항, 국적·대표팀, 해외 적응 |
| `ui_ai.js` | 25K | AI 프로필 사진 (v65): Gemini 호출, 만들기 창, 알림 제안, 설정 카드 |
| `ui_conv.js` | 51K | 편의 기능 (v51): 프로필 사진(`U.avatar`·`U.pickPhoto`·`U.setPhoto`·`U.photoMenu`, 256px 정사각 JPEG 자르기; v54 사진 기록 `U.photoHistory`·`U.photoHistSec`), 옆 메뉴 내 선수(`U.sideMe`), 알림 모아보기(`U.bellBtn`·`U.openBell`: 관계·언론·팬 + 처리할 제안), 경기 전 브리핑(`U.wcBrief`), 내 하이라이트 모음(`U.wcReel`·`U.wcReelBar`), 명장면 목록(`U.wcFavSec`), PC 단축키(`U.keyHelp`) |
| `ui_boxes.js` | 13K | 상자 접기·펴기(모든 화면) + 홈 화면 상자를 끌어서 왼쪽·오른쪽 칸 어디로든 옮기기 (같은 화면의 칸은 `data-dz` 앞 두 글자로 한 무리, 상자 열쇠는 제목에서 날짜·요일을 뺀 것, `localStorage['rtl-boxes']`) |
| `cloud.js` | 14K | 클라우드 저장 (`U.cloud`): Supabase 로그인(이메일 링크·구글·GitHub)·Storage 슬롯 3개 + 시즌 끝 자동 저장, v54 프로필 사진 원본(`putPhoto`·`getPhoto`·`delPhoto`, `saves/<id>/photos/`) |
| `api/config.js` | 1K | Vercel 서버리스 함수: Supabase 공개 URL·공개 키만 돌려준다 (환경 변수에서) |

---

## 4. 구조 한눈에 보기

```
            ┌───────────── 데이터 (전역 FC27) ─────────────┐
            │ FC27.P, FC27.clubs, F.FA, F.YTH, F.LOANS ... │
            └──────────────────────┬───────────────────────┘
                                   ▼
  TC (엔진, window.TC, 파일 안에서는 C) ──── 순수 계산, DOM 없음 → Node에서 검증 가능
                                   ▼
  TCG (진행 컨트롤러, window.TCG, 파일 안에서는 GM) ── 상태 S를 만들고 바꾸고 저장
                                   ▼
  TCUI (화면, window.TCUI, 파일 안에서는 U) ── S를 읽어 그리기, 사용자 입력 → TCG 호출
```

- **엔진(TC)은 DOM을 건드리지 않습니다.** 그래서 `tools/load.js`로 Node에서 수십 시즌을 돌려 검증할 수 있습니다. 이 경계를 지켜 주세요.
- 각 파일은 `(function (G) { const C = G.TC; ... })(window)` 형태로 전역 객체에 함수를 덧붙입니다.

### 주요 진입점 (TCG)
| 함수 | 용도 |
|---|---|
| `newGame` / `newGameReal` | 커리어 새 게임 (가상 / 실축) |
| `newWorld` | 관전 모드 새 세계 |
| `C.WC.create`, `C.WC.tick`, `C.WC.onMatch`, `C.WC.toWorld` | 월드 커리어 새 게임 · 단계 자동 처리 · 경기 뒤 관계·사건 · 은퇴 뒤 관전 전환 |
| `worldStartDay`, `worldRun(S, day)` | 세계를 특정 날짜까지 진행 |
| `simTo`, `simHalf`, `halfDone`, `endSeason`, `nextSeason` | 커리어 시즌 진행 |
| `openWindow`, `decideWindow`, `negotiate`, `requestMove`, `winterMove` | 이적시장 |
| `retire`, `hof`, `saveHof` | 은퇴, 명예의 전당 |
| `serialize`, `parse` | 저장·불러오기 |

---

## 5. 데이터 모델

### FC27 선수 행 `FC27.P[i]`
```
[fcid, 이름, 주포지션, 포지션비트, 구단인덱스, 국적, 주발, 약발, 개인기,
 생일(2000-01-01부터 일수), 특성, OVR, 가치(EUR), 능력치문자열]
```
- 포지션비트 순서: `GK CB LB RB LWB RWB DM CM AM LM RM LW RW ST`
- 능력치문자열: 각 글자 = (값 + 32)의 문자 코드. 순서는 `pace, accel, finishing, … , gkPositioning`

### 구단 행 `FC27.clubs[i]`
`[id, 한글이름, 약칭, 색1, 색2, 국가, 영문이름, OVR]`

### 스쿼드 항목 `e` (구단 `c.sq[]`의 각 선수)
| 인덱스 | 의미 | 인덱스 | 의미 |
|---|---|---|---|
| 0 | 선수 id | 11 | 지난 시즌 출전 |
| 1 | 포지션 | 12 | 지난 시즌 평점 ×100 |
| 2 | OVR | 13 | 임대 복귀 시점 |
| 3 | 나이 | 14 | 부상 복귀일 |
| 4 | 잠재력(POT) | 15 | 큰 부상 여부 |
| 5 | 국적 | 16 | 성장 이벤트(브레이크아웃 등) |
| 6 | 계약 만료 연도 | 17 | 부상 일수 |
| 7 | 임대 원소속 구단 (없으면 비어 있음) | 18 | 무소속 시작일 |
| 8 | 주급 | 19 | 무소속 직전 구단 |
| 9 | 폼 | 20 | 이번 시즌 출전 |
| 10 | 장수(노화 속도) | | |

> **e[7] 규칙**: 임대생은 `e[7] = 원소속 ID`. 이적 대기(아직 이동 날짜 전)인 임대는 원소속에 있는 동안 `e[7]`을 비워 둡니다. `e[7] === 현재 구단`이면 버그(자기 구단 임대)이며 `tools/verify.js`가 잡아냅니다.

### 세계 상태 추가 필드 (v31)
- `w.susp[pid] = { dom, lg, cont }` 남은 출전 정지 경기 (국내 전체 / 리그만 / 대륙 대회), `w.ycnt[pid]` 이번 시즌 리그 경고 수, `w.lastPl[pid]` 마지막 출전일(피로)
- `w.hof[]` 명예의 전당, `w.poHist[]` 승강 플레이오프 결과
- `w.crec[구단]` 구단 기록 (매 경기 갱신: 최다 점수 차 승·패, 연속 기록 `st`, 최단 시간 득점, 최연소·최고령 출전/득점, 최다 관중, 연속 경기 득점, 최고 이적료 영입·판매), `w.pstk[선수]` 진행 중 연속 경기 득점
- `w.mgr[구단]` 현재 감독 `{n, nat, d0, g, w, dr, l}`, `w.mgrH[구단]` 지난 감독 · `P.inj = '시작일,기간,종류,구단;'` 부상 이력 (`C.INJT` 종류 이름)
- 선수 기록 `P.c0 = [시작 구단, 임대 원소속]`, `P.mv = '날짜,종류,출발,도착,이적료(만 유로);…'` (경력 화면·이적 가치 그래프의 구단 구간)
- 스쿼드 항목 `e[21]` 마지막 이적 창(시즌×2, 겨울 +1), `e[22]` 떠나온 구단 — 막 이적한 선수 재판매·직전 구단 복귀 방지
- `e[23]` 부상 종류, `e[24]` 바이아웃(만 유로, 0 = 없음), `e[25]` 셀온 `[구단, %]`, `e[26]` 바이백 `[구단, 금액(만), 만료 창]`, `e[27]` 임대 조항 `['o'|'b', 금액(만)]`, `e[29]` 육성 국가(홈그로운 판정), `e[31]` 출전 시간 불만
- 구단 `c.dues` 남은 분할 이적료 `[받을 구단, 해마다 금액, 남은 해]`, `c.recv` 받을 분할금, `c.agent` 이번 시즌 에이전트 수수료, `c.tac` 감독·포메이션 전력 보정(매달), `w.mkq.ne[구단]` 세리에 A 비EU 해외 영입 수
- 감독 `w.mgr[구단]`에 전술 성향 `f`(주 포메이션) `f2` `press` `line` `tempo` `width` `build` `def` `rot` `yp` `q`(지도력) — 이름 시드로 고정
- 경기 라인업 기록: 팀마다 앞에 `~포메이션 번호`, 선수마다 `@슬롯(36진수)` → 해석 결과 `d.fm[팀]`, 선수 `sl`(슬롯)·`sp`(자리)
- 이적 기록 행 `r[11]` 조항 메타 (`i3:40` 3년 분할·선지급 40%, `ag:` 에이전트, `so:` 셀온, `sp:` 셀온 지급, `bb:` 바이백, `bx` 바이백 행사, `op:`/`ob:` 임대 옵션/의무, `ox`/`oy` 행사, `bo` 바이아웃, `rq` 이적 요청, `ne` 비EU, `esc`/`gbe:` 취업 허가) — `C.mkt.metaText`로 표시
- 감독 `w.mgr[구단]` = `{n, nat, b(출생 연도), d0, g, w, dr, l, r(실제 감독), src(데이터 출처 — 실제 교체 일정 적용 대상), f, f2, build, def, q, …}`, `w.mgrFree` 무직 감독 시장(경질된 감독 포함), `w.mgrV` 2 = 실제 감독 배치 완료, `w.mgrCi` 실제 교체 일정 진행 위치. `C.mgrCareer(w, 이름)` 감독 한 명의 전체 경력
- 감독 명성 `rep`(0~100, 단계: 무명 <25 · 지역적 25~44 · 국내적 45~64 · 대륙적 65~82 · 세계적 83+)·실력 `q`(경기력 보정, 별 1~5로 표시)·선수 시절 `pc`(I 국가대표 · P 프로 · S 하부 · N 없음)·라이선스 `lic`·명성 추이 `rh [[시즌 시작 해, 명성]]`·우승 수 `tro`. 리그가 끝나면 기대 순위(전력 순) 대비 성적·우승·강등으로 오르내림 (`C.mgrLeagueEnd`, `C.mgrTrophy`). 해마다 `C.mgrYear`: 무직 1년 넘으면 명성 하락, 은퇴, 성적 부진·눈높이 차이 교체, 반년 넘게 쉰 명성 75+ 감독 재취업
- 구단이 원하는 감독 명성 `C.mgrWant` (전력 기준). 빅클럽은 그보다 10 이상 낮은 감독을 데려오지 않고, 마땅한 무직 감독이 없으면 같은 대륙의 더 작은 구단 감독을 데려온다(연쇄 선임). 세계적 감독은 무직 기간이 길어질수록 눈높이를 낮춘다
- 벤치 콜업: 부상·징계로 규정 벤치 인원이 모자라면 2군 구단 선수 → 아카데미 유망주(`c.acad`, 해마다 6명)로 채움
- 교체 인원: 5명 54.9% · 4명 25.1% · 3명 13.0% · 2명 6.4% · 1명 0.6% (유럽 4대 리그 실측)을 기준으로, 점수 차가 크면 더, 접전·얇은 벤치면 덜. 교체 시점은 하프타임 + 경기 중 3번 이하
- `w.lrec['L:리그'|'C:국가:cup|lcup'|'K:대륙대회'|'I:국제대회'|'A:UNL|AM']` 대회 기록 — `n` 경기 수, `g` 골, `bw`/`hs` 최다 점수 차·최다 골 경기, `fg` 최단 시간 골, `pl[선수] = [출전, 골, 도움, 해트트릭]`(주요 18개국 1부 리그·컵·대륙·국가대표 대회만, 상위 100명씩), `cs` 진행 중 시즌, `sG`/`sA` 단일 시즌 기록
- `w.rank = {p: {국가: 점수}, pub: [{d, r: [국가 순서], v: [점수]}], top: [[날짜, 1위]], n}` 국가대표 랭킹
- 경기 라인업 기록에 `!선수` = 교체 명단에 있었지만 안 뛴 선수 → 해석 결과 `d.bn[팀]`. 교체 명단 인원 `MD.benchN` (EPL·분데스·리그 1 9명, 라리가 12명, 세리에 A 15명, UEFA 대회 12명, 국제 대회 본선 15명, A매치 12명, 하부 리그 7~9명)
- `MD.ctx`는 경기 한 번에만 쓰이고 바로 비워진다 (`ck` 대회 키, `sl` 시즌, `tier`)
- `w.pusk = {y, c: [후보]}` 올해 푸스카스상 후보, `w.pkHist = [{y, top: [10골]}]` — 후보 한 개 `[점수, 선수, 이름, 구단, 상대, 날짜, 분, 종류, 대회 종류, 거리, 좌우, 홈, 대회 이름]`
- 이벤트 시간 `m > 90` = 후반 추가시간 (`U.fmtMin`으로 `90+3'` 표시)

### v37 추가 필드
- `w.cr = { e: {구단: Elo}, h: {구단: 역사 원점수}, f: {구단: 팬 지수}, co: {구단: [최근 5시즌 대륙 승점]}, pub: [{d, r: [구단 순서 400], v: [점수]}], ser: {구단: [[날짜, 순위]]}(상위 200위), top: [[날짜, 1위]], tl: {구단: 지난 시즌 등급} }` 세계 구단 랭킹. `C.crCalc(w)` 현재 지수, `C.crRankOf(w, id)` 최근 발표 순위
- `w.legPre[구단][선수] = [입단 연도, 출전, 골, 우승 점수, 시작 OVR]` 게임 이전 기록(근사), `w.leg[구단] = [[선수, 등급 1~3]]` 해마다 갱신되는 레전드 명단 (1 컬트 히어로 · 2 레전드 · 3 아이콘), `w.promoH[구단] = [승격 시즌]`
- `w.coachQ` 지도자 수업 중인 은퇴 선수 `{pid, n, nat, b, pk(전성기 OVR), rep, pc, leg(레전드 구단), last, ready(데뷔 해), q}`, `w.coachR` 수업을 마치고 하위 구단 자리를 기다리는 지도자. 감독 객체 `pid`(선수 기록 연결)·`ex`(선수 출신)·`leg`
- 선수 성격 추가: `pt` 출전 시간 우선 · `money` 돈 · `brand` 명문 선호 (`C.mkt.persona`)
- 이적 기록 메타 추가: `vt` 출전 시간 확보용(베테랑) 임대, `ws:60` 임대 구단 주급 60% 부담, `pt` 출전 시간을 찾아 이적, `br` 구단 이름값에 끌린 이적

### v79 추가 필드
- 평점: `C.calibR(role, r, min)` 내 평점을 세계 경기 평점과 같은 척도로 (역할별 평균·편차) · `S.rcal` 새 척도가 시작된 날 · MOM은 세계 경기 기록(`MD.play`)이 함께 정한다 (`rec.motm`)
- 경기 통계: 선수마다 뛰던 시간의 팀 실점 `st.cOn` (평점 이유 '무실점'·'출전 중 N실점')
- 시장가치 상한 `C.valSat` (1억 2천만 유로 위로 완만, 약 2억 6천만에 수렴) · 요구 이적료 배수 최대 2.2(재계약 직후 2.6)·3억 5천만 유로, 더 지키려면 `o.nfs` 판매 불가
- 협상력 `ng2.parts.lev` (활약 수준 − 구단 수준, 재계약 남은 기간·주축 여부, 노리는 구단 수) · 상황별 기본 조항(하부 리그 승격 시 주급 인상·자동 연장, 23세 이하 연간 인상·출전 후 인상)
- 팀 내 계층: 매달 다시 계산, 근속·원클럽 비중↑, 지난 계층 가산, 내 계층은 한 칸씩(오를 때 30일·내려갈 때 60일) `S.wc.hiLv`
- 카드: `card.lg` 레전드 시즌 직접 지정(1·0·자동) · `S.wc.spArc` 특별 카드 보관함 · 수상 `a.o` 받을 때 OVR · `hist[].pfl` 지난 시즌 매달 OVR 변화 · 카드 모양·효과·장식 `SPLOOK`/`TLOOK`
- 재무: `L.recPlan(S, mode)`·`L.applyPlan` 추천 세팅 · `L.ONE`·`L.oneDo` 일회성 지출(`life.one`, `camp`·`mediaY`·`house`) · 의료팀(`sup.med`) 폐지 → 에이전트 '부상 예방'(`agL(S,'inj')`)
- 저장: 분할 저장 `sc:<리그>`(구단 명단)·`sw:<항목>` + 본 저장 `_split` 목록, 조각 해시가 같으면 쓰지 않음 · `C.cfg.autosave` (`often`·`week`·`manual`)
- 홈 위젯 v2 `rtl-widgets` = `{ v: 2, order, size: {k: s|m|l|f}, off, opt, cols: { d, m } }` · 아이콘 바로가기 위젯
- 테마 `mag`(매거진)·`bcast`(중계 그래픽)·`game`(게임 메뉴)·`pro`(프로 분석)

### v78 추가 필드
- `perf.js` (새 파일): `C.PV` 활약 평가 — `teamR(m)` 그 경기 팀 평균 평점 추정 · `form(S, n)` 최근 n경기 팀 평균 대비 활약(`rel`)·선발 비중 · `level(S)` 활약 OVR(팀 수준 + 활약 × 6.5 + 선발 보정 + 수상) · `view(S)` 시장·구단이 보는 수준(`v`, 신뢰도 `conf`) · `ratingEq(S)` 평점 환산 · `monthly(S, d)` 매달 1일 OVR 조정 · `roleTick(S)` 경기마다 역할 재평가·시즌 중 재계약 · `seasonDelta(S)`
- `S.wc.pfY = { y, up, dn, acc, log: [{ d, n, dv, lv }] }` 이번 시즌 활약 OVR 변화 · `S.ss.roleD` 역할이 바뀐 날
- `C.marketValue(p, { ovr })` 활약 수준으로 몸값 계산 · `perceived`·`perfEdge`·`curValue`·`genOffers`·`TX.ask`가 활약 평가를 쓴다
- 경기 생성: 퇴장 선수는 이후(추가 시간 포함) 골·도움 없음 · 골 직후 4분 안 골은 대부분 다시 뽑는다 (`quickMatch`·`MD.play`)
- 경기 화면 선수 원 `U.fm.av({ lab })` 포지션 표기

### v77 추가 필드
- `ui_fm.js` (새 파일): `U.fm` — `av({ name, col, size, nat, rt, ev, me })` 선수 원(이니셜·국기·이벤트·평점) · `rt(r)` 평점 배지(9+ 파랑 · 7+ 초록 · 5+ 주황 · 미만 빨강) · `ic(k)` 이벤트 아이콘 · `card` · `legend` · `reporter(key)` 가상 기자 이름 · `quote` · `shotPitch(z)` · `goalMouth(gy, gz)`
- 경기 상세 보기 상태 `o._v.lm` 라인업 표시 항목(`rt`·`km`·`top`·`val`·`age`) · `o._v.pall` 플레이어 통계 전체 표 · `o._v.hfL`·`o._v.hfH` 상대 전적 필터
- 새 테마 `fmapp` (FotMob 앱) · `U.HLX.makeAsync(spec)` 나눠서 장면 계산 · 장면 인자 `og` 자책골 선수
- 엔진: 하이라이트(`M.dirSafe`) 데드볼은 걸어서 자리 잡기 → 모두 서면 0.9초 멈춤 → 재시작 (`M.restart.readyT`)

### v76 추가 필드
- 평점 이유 `C.rateParts(pos, st, res) → { up: [..], dn: [..] }` (matchRating과 같은 항목을 묶음) · 경기 상세용 `U.rateWhy(p, res, cards)` · 칩 `U.rateChips(r)`
- 홈 위젯 localStorage `rtl-widgets = { v: 1, L: [열쇠], R: [열쇠], off: { 열쇠: 1 }, opt: { 열쇠: { 옵션: 값 } } }` · `U.wOpt(열쇠, 옵션)` · `U.widgetSettings()` · `U.widgetsReset()`
- 화면 구조 `C.cfg.struct` = `theme`(테마 기본) | `box` | `line` | `wire` | `flat` → `<html data-struct>` · 새 테마 `paper`(줄 구분)·`wire`(테두리만)·`tile`(면) · 테마 정의 `st`
- `C.cfg.fs`·`C.cfg.uiScale`은 5% 단위(글자 80~140, 배율 75~140) · `U.stepper(값, 최소, 최대, 단위, 바꿈)`
- 유스 인원 `C.youthFill(w, c)` · 구단 `c.yf` 마지막으로 채운 해 · 목표 인원 명성 78+ 12명 · 70+ 10명 · 60+ 9명 · 50+ 8명 · 그 밑 7명
- 도전과제 `only: 'L'|'W'` · `C.ach.okFor(a, S)` · `C.ach.listFor(S)` · 통계 `S.stats.rivG`·`ntG`·`caps`
- 클라우드 `CL.SLOTS` 8칸 (`slot1`~`slot8`)

### v75 추가 필드
- 특별 카드 종류 추가 (모두 경기·시즌 기록에서 계산, 저장 필드 없음): `totw` 이주의 팀 · `motm` 컵 경기 최우수 · `hat` 해트트릭 · `debut` 프로 데뷔골 · `cent` 센추리온 · `fstar` 퓨처 스타 · `shape` 셰이프시프터 · `eoae` 한 시대의 끝 · `globe` 글로브트로터 · `ntc` 국가대표 시즌 카드 · `ntdeb` A매치 데뷔 · `ntgoal` A매치 첫 골 · `ntcap` A매치 50·100·150경기 · `rtg` 영광의 길(국가대표 대회 4강 이상)
- 특별 카드 키에 경기 날짜 `종류|시즌|이름|날짜` (경기 카드)

### v74 추가 필드
- 만들기 `o.pl = [[포지션, 'p'|'f'|'m'], …]` (1~3개, 능숙·가능·미숙) · `S.p.versa` 고른 자리 수 · `S.p.famIdle[포지션]` 연속으로 안 뛴 시즌 수 (3시즌, 자연스러운 자리는 4시즌이면 지움)
- 감독 구상 `C.WC.posPlanOf(S)` · `C.WC.mgrExp(S)` 감독 실험 성향 · 사건 `mgrPlan` · `S.wc.posPlan.until` 구상 기간 · `S.wc.mpD` 마지막 구상 날
- 출전 시간 요청 조건 `S.wc.req.cond = { k: 'mins', d, until, need, n, got, club }`
- 특별 카드 사진·설정 `S.wc.spc[종류|시즌|이름]` · 카드 사진 원본 참조 `imgSrc = '@src' | '@photo' | '@h:id:md'` · `S.wc.cardRef`
- 앨범 `S.wc.album = { id, list: [{ id, d, y, age, club, cap, kb }] }` · 사진은 IndexedDB `alb:앨범id:사진id`(긴 변 1600px)·`albt:…`(360px)
- `U.cardPng(s, D, 'front'|'back')` · `U.spData` · `U.spList` · `U.encImg` · `U.hasAlpha` · `U.kvDel`

### v73 추가 필드
- 에이전트 `S.wc.agD` (고용한 에이전트 전체 정보: `n`·`nat`·`star` 1~5·`lv`/`cap` 영역별 기본·상한 단계·`sp` 전문·`rel` 구단 관계 성향·`base`·`pct`·`rep`) · 명단 `S.wc.agPool = { k: 이적시장 키, list }` · 계약 `S.wc.agC.up`(돈 주고 올린 단계)·`upMon`(매달 추가비) · 영역 `C.WC.AGAREA` (ct 계약·tr 이적·fin 재무·rep 명성·spn 스폰서·inj 부상·life 생활) · `C.WC.agL(S, 영역)` 지금 단계 · `C.WC.agPenalty` 해지 위약금 · 예전 고정 에이전트는 `C.WC.agFromOld`로 변환
- 업무 `C.NEG.AGSV` 6·7번째 칸 = 필요한 영역·단계 · `C.NEG.agSvOn(S, k)`
- 생활 지출·지원 스태프 7단계 `C.WC.TIER[1..7]` (예전 1·2·3 → 5·6·7, `S.wc.tv7` 표시)
- 선수 계층 `C.HI.of(w, c, S)` → `{ list, by, cap }` · `C.HI.me(S)` 1 팀 리더 ~ 4 기타 · `C.HI.bonus` · `C.HI.damp` · 선수 항목 `e[23]` 계층 계산용 구단 id · `e[24]` 그 구단에 온 해 · `c.his` 처음 계산 표시 · `S.wc.hiK` 계층 변화 알림
- `C.TX.freeNow(S)` 지금 자유 이적 신분인가 · `C.RL.langOK`·`C.RL.adaptV`·`C.RL.langList` · 카드 가이드 `s.p.cardGuides = [{ o: 'h'|'v', p: 0~1 }]` · 카드 `imgA`(투명 배경 사진)
- 프로필 탭 `U.st.wcpt`: pf · fin · agent · inj · rel · grow · story · log

### v72 추가 필드
- 설정 `cfg.theme` (base·fotmob·figma·framer·lambo·spacex·nike·apple) · `cfg.tc['테마:모드'] = { ac, bg }` 테마·모드마다 따로 기억하는 강조색·배경색 · `cfg.fontEn`·`cfg.fontHd` ('theme' | 'kr' | 글꼴 키) · 예전 `cfg.skin`은 처음 열 때 기본 테마 + 색으로 옮긴다 (`U.themeMigrate`)
- `ui_theme.js`: `U.UITHEMES`(테마별 dark·light 색, 모서리, 제목 대소문자·자간·굵기, 버튼 모양) · `U.EN_FONTS`·`U.KR_FONTS` · `U.themeApply()`가 `<html>`에 `data-theme`·`data-mode`·`data-sharp`·`data-btn`·`data-lblstyle`·`data-hero`와 CSS 변수(`--bg`·`--panel*`·`--gold`·`--on-gold`·`--r*`·`--h-*`·`--font-body`·`--font-head`)를 넣는다 · 배경색을 바꾸면 상자·선·글자 색은 밝기에 맞춰 계산
- 설정 화면 탭 `U.st.setTab` ('look' 화면 · 'game' 게임 · 'save' 저장 · 'etc' 기타)

### v71 추가 필드
- 이적 시장 지리 `C.TX.geo(S, c, kind)` (지금 리그 나라 > 같은 대륙 큰 리그·준척급 리그 > 국적 나라 · 해외 하부 리그·다른 대륙은 거의 0) · 투자 가치 `C.TX.invest(S)` = `{ gap, tgt, est }` · 임대 행선지 `C.TX.pickLoan(S, have)` · `C.TX.loanOffer(S, c)` · `mk(S, cid, { loan })`
- 카드 컬렉션 `U.pages.cards` (메뉴 '카드 컬렉션') · 특별 카드는 `S.hist`의 우승·수상·발롱도르 순위에서 만든다 · `U.st.pccol = { sort, club }`
- 커리어 홈 `st.hubInfo` ('fx'·'last'·'prog') · `st.msOpen` 고비까지 진행 펼침 · 대륙 대회 리그 페이즈 일정에 `opp`·`home`

### v70 추가 필드
- 모든 선수 포지션 숙련도 `w.pf[pid] = { 포지션: 0~100 }` (뛰어서 달라진 자리만 저장, 나머지는 `C.famBase`: FC27 소화 포지션 95 · 생성 선수 88/70/55) · `w.pfs[pid]` 이번 시즌 자리별 출전 · `C.famAt(x, slot)` · `C.famList(w, id, pos)` · `C.PF.learn(w, list)` 경기 뒤 · `C.PF.season(S)` 시즌 끝 포변·감소 · 자리 적합도 `C.posFit`가 숙련도 기준
- 내 선수: `C.posCands(S)`·`C.posBias(S, q)`·`C.effAt(p, q)`·`C.famPenAt` — 서열이 가장 나은 자리에 선다 · 경기 기록 `rec.pp`·`rec.pos` 선 자리 · `ss.posN` 시즌 자리별 출전 · `C.famSeason(S)` · `S.wc.posPlan` / `S.wc.posPref` = `{ q, club, y }`
- 생성 옵션 `subs = { 포지션: 'p'(능숙 75) | 'f'(익숙 50) }` 최대 2개
- 주장 `S.wc.cap = { club, k: 'full'|'acting', d0, d1, y }` · `S.wc.capH` 기록 · `S.wc.vcap` 부주장 · `C.WC.capOn(S)` · `C.WCS.capSet(S, k)`
- 사건 결과 `log.fx = [[글, ±1]]` (`C.WC.fxOf`) · 새 사건 `capOffer`·`posUse`·`posSwitch`·`posTry`·`clubNum`·`mateInj` · 결과 키 `capSet`·`num`·`famAdd`·`posPlan`·`posPref`·`posMain`·`capVY`
- 에이전트 수수료 대납 `NEG.agentPaid` → `S.wc.agCr` 크레딧 · 주장단 조항 `NEG.captTerm` · 항목 설명 `NEG.TIP`
- AI 사진: `U.ai.kitSpec(cid, year, kind, roll)` 시즌 유니폼·스폰서 · `s.p.kitRoll` · 옵션 `bg: 'white'`·`comp`·`design`·`spon`·`sponN`

### v69 추가 필드
- 일정 항목(`C.userFixtures`) 리그 `rd`(라운드)·`nR`(정규 라운드 수)·`po`(스플릿·플레이오프) · 대륙 대회 `md`·`nMd`(리그 페이즈 차전), 토너먼트는 `stage`에 '16강 1차전' 식
- `C.rdLabel(LS, i)` '9라운드 / 38'·'최종 라운드 (38R)'·'스플릿 n라운드' · `C.rdOf(w, lid, i)` 리그 id로 같은 표기
- `U.myFx(S)` 내 일정 캐시 · `U.fxTag(f)` 경기 단계 글자 · `U.mTag(S, m)` 지난 경기 기록에 단계 붙이기 · `U.seasonProg(S)` 커리어 시즌 진행 · `U.wProgress(s, today)` 관전 모드 시즌 진행 · `U.contStage(cs, i)`
- `U.logo(size, cls)` / `U.logoSvg(id)` 엠블럼 SVG (상단 바·타이틀·파비콘)

### v68 추가 필드
- `U.liveMatch(o, m)` 어떤 경기든 중계 (m 없으면 내 선수 칸 없이) · `U.wcLive(m)`는 이것을 부름 · 경기 상세 '▶ 중계로 보기'
- 관전 모드 명장면 `S.wfav` (`U.favArr(s)`) · 관전 진행 `runTo(toDay, label, auto)` auto면 큰 행사 배너·결승 하이라이트

### v67 추가 필드
- 설정 `cfg.font` (`pretendard` 기본 · `suit` · `wanted` · `plex`) · `cfg.fs` 글자 크기 % · `cfg.hint` 긴 설명 줄이기 (기본 켬)
- CSS 단위: 글자 `--t-xs`~`--t-2xl` (rem, `--fs`로 함께 조절) · 굵기 `--w-reg/med/semi/bold` · 간격 `--sp-1`~`--sp-6` · `--font-body`·`--font-brand` · `<html data-font>`
- `.hint` / `.hint1` 긴 설명 한 줄 (누르면 펼침, 렌더마다 `tidy`)

### v66 추가 필드
- `rules.js` (`C.RL`): 상태 `S.wc.rl = { adds[], fin[], bb, so, ad, lang{}, psr, wM }`
  - 이적 조항 `o.ft = { base, add[{k:'apps'|'title'|'ucl', n, v}], inst, bb{club, fee, y0, y1}, so{club, pct} }` (거래·`clubsJoined[].ft`) · 분할금 `fin[{y, from, to, v}]`(7월 1일) · 옵션 `adds[{at, from, k, n, v, d0, done}]` · 바이백 `bb{at, club, fee, y0, y1, tried}` · 셀온 `so{club, pct, base, at}`
  - 막힘 `o.blk[{k:'wp'|'neu'|'lcpd', why}]` · 워크퍼밋 `o.wp{tot, auto, res}` · `o.wpEsc` 예외 심사 · `o.qFree` 비EU 자리 정리 · `RL.gbe(S)` · `RL.quota(S, c)` · `RL.psr(S, c)` → `{lv 0~3, wr, loss, rule, lcpd}`
  - 등록 `S.ss.reg{e, b, late, d}` · 컵 출전 `S.ss.cupT{C|LC: {club, nat}}` · `RL.block(S, kind)`
  - 국적 `S.p.nat2[]` 여권 · `S.p.elig[{n, why}]` 자격 국가 · `S.p.eligSet` · `S.p.ntc{n, lastAge, lastY, maj, nat}` 공식 A매치 · `S.p.switched{from, y}`
  - 적응 `ad{club, nat, lang, v, d0, mo, same, sameL, lv, fluent}` · 언어 진도 `lang{코드: 0~100}` · 원장 분류 `edu`
  - 이달의 상 `S.ss.mAw[]` (k `potm`·`gotm`) · 시즌상 k `pfa`·`pfaY`·`fanv`
  - 사건 `WC.WEV.homesick`·`fedCall`·`psrTalk` (결과 `x.rl`)
- 임대 `car.loan.buy = 3` 조건부 의무 영입 · `buyApps`
- AI 사진: 키 없이 '프롬프트 복사' → Gemini 앱에서 만든 사진 올리기

### v65 추가 필드
- 화면 유지: 이 기기 localStorage `rtl_nav` = `{scr, tab, y, st, sid}` (화면·탭·화면별 선택 상태·스크롤). 같은 커리어(`sid` = 이름|모드)일 때만 되살림
- AI 프로필 사진 (`ui_ai.js`, `U.ai`): 키 `rtl_gem_key`·모델 `rtl_gem_model`·제안 `rtl_gem_ask`는 localStorage에만 (저장 파일·클라우드에 없음)
- `S.p.aiRef = {src, age}` 기준 얼굴 사진(직접 올린 사진, 1024px) · `S.p.photoAI` 지금 사진이 AI 사진인지 · `S.p.aiAt`/`S.p.aiSkip` = `구단|연도` (만든·넘긴 시즌) · `S.p.aiOpt` 마지막 옵션 · `photoHist[].ai`
- Gemini `generateContent` (v1, 404면 v1beta), `responseModalities: [TEXT, IMAGE]`, `imageConfig: {aspectRatio: '4:5', imageSize: 1K|2K}`

### v64 추가 필드
- 내보내기 JSON 줄 나눔: `TCG.jsonChunks(o, '', pretty)` — 깊이 2까지의 객체·배열과 조각 경로(구단·선수 기록·경기 기록·시즌 보관 등)는 항목마다 한 줄·들여쓰기, 항목 안은 한 줄
- `U.exportSave(obj, gz)` gz=true면 `.json.gz` 압축 파일
- 사진 기록 `photoHist[].cr` 프로필용 원형 자른 사진(512px, 최근 12장) — 클라우드 없이 예전 사진으로 되돌릴 때 사용

### v63 추가 필드
- 기기 저장 선수 기록 조각: `psk` = `<세대 a|b>:<조각 수>`, 조각 `psa:<번호>`·`psb:<번호>` (약 4MB씩, 예전 `ps` 한 덩어리는 읽기만)
- 불러오기 진행 표시 `ldg` — 남아 있으면 처음 화면에서 기기 저장을 열지 않음
- `U.loadFrom(get, title)` 불러오기 공통 흐름 · `U.beginLoad` 지금 게임을 메모리에서 내리고 불러오는 중 화면 · `U.failLoad` 실패 시 새로고침

### v62 추가 필드
- 클라우드 저장 `meta.fmt: 2`(조각 쓰기) · `meta.raw` 압축 전 크기 · `CL.PART` 조각 크기(40MB)
- `TCG.serObj(S, full)` 저장 객체 · `TCG.jsonChunks` 조각 JSON 쓰기 · `TCG.saveBlob(o, gz)` · `TCG.JP` 흘려 읽기 파서 · `TCG.parseStream(stream, gz)` · `TCG.parseBlob(blob)` (.json·.json.gz 자동 판별)
- 내보내기·클라우드 저장에서 피로 기록 `w.lastPl` 제외 (기기 저장과 같게)
- 이적센터 탭 `txc` (`U.pages.txc`), `U.clubTxReq(s)` 재계약·이적·임대 요청 버튼·도착한 재계약 제안·요청 기록, `U.wcIntSec(s)` 나를 지켜보는 구단

### v61 추가 필드
- 시즌 기록 `ratingW` 출전 시간 가중 평균 평점(평가용) · `C.ratingW(matches)`
- 부상 `ss.injT` 이번 부상 치료 방법 · `ss.injD` `ss.injDays` · `injHist[].safe` 최고 병원 치료(재발 위험 기간 감소) · `C.trainInj` 훈련 중 부상
- 지원 스태프 `S.wc.sup[k]`·생활 지출 `life.opt[k]` = 등급 1~3 (기본·고급·최고급, 비용 1·2.6·6.5배, 효과 1·1.6·2.3배)
- 클라우드 저장 `meta.parts` 40MB 조각 수 (`<슬롯>.json.gz.p0…`)
- 사진 기록 `photoHist[].md` 카드용 중간 해상도(긴 변 900px, 최근 12장)
- `S.retired.after` 은퇴 후 진로 · `cfg.mode` 'dark' | 'light' | 'auto' · `w.faV` 무소속 선수 보충 버전

### v60 추가 필드
- 거래 `o.type = 'renew'` 재계약 제안 (지금 구단 · 이적료 0 · `o.why` 이유 · `o.def` 방어용) — 이적 센터에서 개인 협상, `TX.finish` → `NEG.renewDone`
- `S.wc.renewD` 마지막 재계약 날짜(330일 동안 웬만한 제의 거절) · `S.wc.renewL = { d, role, val, wage }` 반복 재계약 판단 · `S.wc.renewN`
- `T0.cool[club]` 거절·결렬된 구단이 다시 오기까지 날짜 · `S.car.noPlay` FIFA(두 구단 출전) 출전 불가 기한
- 가계부 `S.wc.led = [[day, 분류, 내용, 금액]]` · `S.wc.finM` 월별 정산 사용 · `ss.wagePaid` `ss.wageMonths` `ss.mPay` `ss.payLive`
- 에이전트 계약 `agC.mon` `agC.total` 매달 수수료 · 스폰서 `spon[].ag` 에이전트가 따온 계약, `spon[].paidM`
- 발롱도르 기록 `bdHist[].top[i][11] = [클럽 활약, 무대 가중치, 트로피, 대표팀 대회, 퇴장]` · 카드 `type: 'season' | 'back'`
- 사진 기록 `photoHist[].age/club` 직접 수정 가능

### v59 추가 필드
- 임대 신분 `S.car.loan = { club, lw, cut, buy(0·1 옵션·2 의무), buyFee, buyWage, buyYears, ct{ app, win, goal, ast }, role, y }` (임대 구단 주급 부담 %·자진 삭감 %·완전 이적 조항·임대 보너스)
- 임대 거래 `o.type = 'loan'`의 개인 협상 항목(역할·출전 비전, 주급 분담, 보너스, 완전 이적 옵션·의무) — 이적과 다른 묶음 `NEG.LGROUPS`
- 거래 `o.ppN` 최종 확정 연기 횟수(최대 2), 협상 `ng2.firmN` 같은 요구를 버틴 횟수
- `S.wc.agS = { renew, ad, injury, futY, fut, tax }` 에이전트 업무 마지막 시점·은퇴 후 진로 단계
- 시즌 기록 `stints[].loan` 그 구단에 임대로 있었는지, 경기 맥락 `cx.react` 감독 성향(부진한 주전을 얼마나 빨리 바꾸는지)
- `S.ss.reserve` 리저브 경기 일정 유무(1군 선수 전원), 유스·리저브 대회 이름 `U-12·U-15·U-18·리저브 리그`
- `S.wc.bHid` 알림에서 지운 항목

### v58 추가 필드
- 거래 `o.at` 도착 예정일(그전에는 보이지 않음), `o.late` 마감 직전 제의
- `S.wc.rnY` 계약 마지막 해 봄 재계약 통보를 한 시즌
- `S.p.famV = 58` 새 숙련도 생성 여부, `S.p.photoSrc` 프로필 원본(긴 변 1400px)
- 카드 `imgCut`·`imgT` 배경 지우기·세기
- 설정 `cfg.skin`(base·navy·pitch·royal·red·ice·oled), `cfg.uiScale`(90·100·110·120)

### v57 추가 필드
- 내 경기 기록 `rec.club` 그 경기를 뛴 구단, 시즌 기록 `log[].cl`, `S.ss.mv = [{ club, to, lgId, type, d }]` 시즌 중 이동, 시즌 기록 `stints = [{ club, lgId, lgName, lgPos, total, rating, apps, type }]`·`moves`
- `S.wc.moved = { d, club, y, type }` 마지막 이동(같은 이적시장 재이적 차단)
- `S.wc.inbox = [{ id, d, k: tx·req·card, t, go, ci, ack, shown, big }]` 받은 소식, `S.wc.inN`
- `S.wc.cards = [{ id, d, y, club, type, fee, age, ovr, pos, six, ovr1, six1, age1, d1, img, imgSrc, imgZ, imgX, imgY, imgB, imgG }]` 선수 카드
- 거래 `o.ng2 = { v: 57, w0, r0, head, parts, P, pat, pat0, locks{ num, capt, boMin }, n, hist, base, club, mine, ch }`, `o.cnt2` 구단 수정안, `o.negRes` deal·gone, `o.stg` med·reg·fin, `o.medD`·`o.regD`, `o.hold`
- `S.car.ct` 계약 조항 묶음(수당·보너스·주급 조항·연장·코치·판매 불가), `car.boK` 바이아웃 대상, `car.relF`·`car.npF` 방출 조항 이적료, `car.sellOn`, `car.lgAt` 지난 이적시장 때 리그, `car.relOpen`

### v56 추가 필드
- `S.wc.ct = { 구단: 0~100 }` 구단 신뢰 (감독 신뢰 `S.car.trust`와 별도)
- `S.wc.tx = { deals: [거래], ban: { 구단: 날짜 }, n: 거래 번호, log: [끝난 거래] }` 이적 센터. 거래 `o.cs = { st: talk·ok·no, ask, max, bids, n, req, press, free, bo }` 구단 간 협상, `o.ng2 = { head, pat, pat0, locks, n, hist }` 개인 협상, `o.terms = { role, wage, years, sign, bon, bo, num, kick, img, rel }` 합의 조건
- `S.wc.pre` 사전 계약(다음 여름 자유 이적), `S.wc.dir2 = { 이적시장: 횟수 }` 내가 먼저 한 제의
- `S.car.bo` 바이아웃, `car.kick` 전담 키커(1 PK · 2 PK·프리킥), `car.img` 초상권 비율, `car.bon` 성과 보너스 단계, `car.relC`·`car.relLg` 강등 조항과 기준 리그
- 재계약 요청 기록 `def: 1` 구단이 먼저 낸 방어적 재계약
- `S.wc.start0` 시작 역할(auto·ptop·pnorm·backup·starter·key)

### v55 추가 필드
- 경기 기록 행 `r[9] = 1` 연장전을 치른 경기(점수는 120분 기준, `r[7]` 승부차기 승자). 연장 골은 이벤트 분 +100으로 저장(`MD.decode`가 `et: 1`과 91~120분으로 풀고, 끝까지 뛴 선수 `off = 120`)
- 내 경기 기록 `rec.et` 연장, `rec.pp` 실제로 선 자리(포지션 숙련도), `rec.ppd` 숙련도 반영 완료
- `S.p.fam = { 포지션: 0~100 }` 포지션 숙련도 (80 능숙 · 50 익숙 · 20 미숙). 기본 포지션이 80 미만이면 `C.famPen` 만큼 OVR −(최대 6)
- `S.ss.ntForm`·`ntEvalD` 대표팀 재평가(폼), `S.ss.nt.md` 23명 매치데이 명단에 들 확률
- `S.wc.agC = { id, from, until, pct, yr, paid, term }` 에이전트 계약(기간 선납), `S.wc.agBan` 협상 결렬로 30일 협상 불가, `S.wc.supPd`·`life.pd` 이번 시즌 비용을 낸 지원 스태프·생활 항목
- `S.bigHl` 결승 하이라이트를 연 기록, 설정 `cfg.bigBan`(큰 행사 멈춤·배너) · `cfg.bigFinal`(결승 하이라이트 자동)
- 경기 상세 슈팅 `fk` 직접 프리킥, `at` 키 패스 종류(크로스·컷백·스루패스·짧은 패스·코너킥 크로스·프리킥 크로스), 선수 `crsKp`·`crsAs`, 팀 `crsG`·`crsGo`·`fkG`·`crsSh`

### v54 추가 필드
- 경기 상세 슈팅(저장 안 함, 시드 고정): `gy`·`gz` 골문 도착 위치(m, 골문 중앙 기준 좌우·높이), `bd` 막힌 거리, `pr` 수비 압박 0~1, `one` 1대1, `fk` 직접 프리킥, `weak` 약발, `rec` 내 경기 기록에서 온 슈팅
- `S.wc.agId` 고른 에이전트 (`loc`·`rel`·`med`·`neg`·`net`·`sup`). 예전 저장의 `sup.agent`만 있으면 `net`
- `S.wc.intSeen` 알림에서 확인한 관심 구단(구단:단계)
- `S.p.photoHist = [{id, d, y, age, club, ts, th(112px 사본), cl(클라우드 원본 있음)}]`(최대 30장), `S.p.photoId` 지금 사진

### v53 추가 필드
- `S.bigSeen = { key: 1 }` 큰 행사 배너를 본 기록 (이적시장 개장·마감, 리그 개막·최종 라운드, 대륙 클럽 대회 개막·결승, 국가대항전 개막·결승)
- `S.wc.req = { log: [{id, k, d, st: 'pend'|'ok'|'no'|'cond'|'offer', due, sub, res, offer:{wage, years, exp}, done:{pid, from, fee}}], last: {k: d}, grace: [{d, sub}], sign: {sub, d, id} | null, promise: {d, n} }` 내 구단 요청
- 선발: 골키퍼 자리는 골키퍼만, 필드 자리는 같은 계열 우선 (`C.pickLineup`), 대표팀 명단은 포지션 균형 (`C.MD.balance`: GK 3·수비 9·미드 8·공격 6)
- 팝업 `opts.keep`(진행 중 사건·중계: 화면 이동 때 닫지 않음), `opts.theme`(대회 테마 조명, `U.compTheme`)

### v51 추가 필드
- `S.p.photo` 프로필 사진 (256×256 JPEG data URL, 저장 파일 안에만 — 순위표 등 공개 정보에는 쓰지 않음)
- `S.wc.fav = [{fk, key, title, sub, ev, teams:[{col,name,fm,ln:[22명]}], names:{id:이름}, d, age}]` 명장면 (최대 30개, 그 순간 그라운드의 22명만)
- `S.wc.nN` 알림 일련번호, `S.wc.log[].n`·`S.wc.feed[].n` 항목 번호, `S.wc.nSeen` 마지막으로 본 번호 (종 아이콘의 새 알림 수)
- localStorage `rtl-boxes.preset` 홈 배치 프리셋 ('match' 경기 위주 · 'tx' 이적 위주, 끌어서 바꾸면 뒤에 `*`)
- 장면 인자 `kind: 'yellow'` (경고 반칙, `U.HLX`·`U.MOT`)

### v46 추가 필드
- (v50에서 사용 안 함) `S.wc.hl` 중계 하이라이트 'off' 끔 · 'key' 핵심(골·자책골·퇴장, 기본) · 'all' 주요(핵심 + 결정적 기회·선방·빗나감·골대·막힌 슈팅·내 슈팅) (v47, 예전 `S.wc.slow`는 처음 열 때 옮김). 중계 대상에 A매치·국제 대회(`comp: 'nt'`) 포함 — 대표팀 경기 기록은 그날 `w.cal.intl`·`A:` 행에서 찾는다

### v45 추가 필드
- 월드 커리어 `S.wc.life = { opt:{trainer,mental,charity,lux}, inv(투자액), spon:[{n,cat,inc,y0,y1}], spOff:[{n,cat,inc,yrs,exp,img}], int:[{c,s,lv,d,why}](관심 구단, lv 1 주시·2 관심·3 영입 검토), ask:{c,d,lv}(문의 중), askK(이적시장 키), lastAsk, last(지난 정산), hist }`
- `S.wc.rv = { id, n, nat, pos, y0, c0, h2h:{w,d,l,L:[]}, hist:[{y, me, rv, rc, ro, mo}] }` 라이벌, `S.wc.rvOld` 지난 라이벌, `S.wc.feed = [{d, k:'media'|'fan', t, s(-1~1), src, big}]` (최근 60건), `S.wc.ntS = { debut, fg, tours:[{k,n,y,apps,g,num,last}], snub:[] }`, `S.wc.capT` 주장 선출 연도, `S.wc.vetY`
- 엔진 도우미: `C.liveLgStats(w, 선수)` 진행 중 리그 시즌 기록 합계, `C.findE(w, 선수)` 선수 위치, `C.perceived(S)` 구단이 보는 내 선수 수준, `C.contractYears(나이)`, `C.contDayAdj`·`C.contBusy` 대륙 대회 요일·바쁜 날

### v44 추가 필드
- 구단 대회 우선순위 `C.focusOf(w, 구단) → {lg, cup, cont, tag}` (tag: title 우승 경쟁 · euro 대륙권 경쟁 · euroSafe 대륙권 안정 · mid 중위권 · rel 강등 싸움), 경기 중요도 `impPair(…, fk)`에 더해진다
- 퇴장: `C.quickMatch` 결과에 `.tl = {mins: [[분]], reds: [[팀, 분]]}` (`C._qm`으로 바로 뒤 `C.MD.play`에 전달), 내 선수 퇴장 `rec.st.red`와 `rec.on`(교체 투입 분), `playerMatch` 결과 `redOff`
- 내 선수 가치 매달 기록 `S.vm = [{d, v, club}]` (`C.curValueLive`), 클라우드 저장 설정은 브라우저 `localStorage['rtl-cloud']`
- 게임 이전 유스·2군 경력 `C.TM.preYouthPath(w, pid)` → 경력 칸 `{youth:1, ylab:'U19'|'유스'|'2군', b2}`

### v43 추가 필드
- `w.mo[선수] = [e, m]` 선수 흐름(e 기대 대비 활약 지수 평균, m 능력치 보정) · `c.mo`·`c.moE` 구단 흐름 · `w.lxi[구단] = '직전 선발|그 전 선발'` 주전 명단 기억 (`C.MD.moOf`, `C.MD.prefOf`, `C.MD.prevXI`, `C.MD.flowReset`)
- 내 선수: `ss.mo = [e, m]` 흐름, `ss.xs` 직전 리그·대륙 경기 상태(S 선발·B 명단·O 제외·R 교체 MOM), `ss.cu` 남은 콜업 기간, `ss.keep` 활약 뒤 명단 유지, `ss.chance` 감독이 약속한 선발, `ss.ygb` 유망주 성장 보너스, `S.car.prom{club, role, n, y, lb, off}` 이적 때 약속받은 역할
- 경기 기록 `m.bench` 교체 명단(미출전), `m.why` '벤치' · '명단 제외' · '부상' · '징계'. 월드 커리어 출전 점 `U` 벤치(미출전). 중계 설정 `S.wc.watch = 'mine'` 출전 경기

### v40 추가 필드 (월드 커리어)
- `S.wc = { per[성격], lean{성격: 기울기}, pause, watch, speed, rel, sel[], q[], log[], rb, age0, stage0, lastGrow, recent[], ntMet, capY }`
  - `rel.mgr = { n, c, v, fit, d0, past }` 감독과의 관계(숨은 값 -1~1). `rb` = v × 2.2가 `squadRole`의 역할 판단에 작은 치우침으로 들어간다 (±3 제한)
  - `rel.mates[] = { id, n, k(friend·rival·mentor·mentee·cold), v, c, pos, y, gone }`, `rel.fans[구단] = v`, `rel.nt = v` (`setupNational`에서 ±2)
  - `sel` 최근 1군 경기 출전 기록 문자열(S 선발·B 교체·X 결장·I 부상), `q` 다음 경기 뒤에 꼭 띄울 사건(새 감독 면담 등), `log` 관계 변화 기록
- 선수 `p.wc6{대분류}`·`p.wcOff{세부}`·`p.wcA`·`p.wcPos`: 세부 능력치 = 대분류 + 고정 편차. 엔진이 세부를 바꾸면 `WC.norm`이 대분류로 모은다 (같은 대분류 안에서 바뀐 항목 평균 50% + 전체 평균 50%)
- 이적 제안 `o.acc`(현 구단 수락)·`o.sell`(정리 대상)·`o.freeA`(계약 만료·무소속)·`o.rival`(라이벌 강도)·`o.blocked`
- 사건 `b.wc = 1`, `b.e`(관련 동료 명단 항목), 결과 `out.wc = { mgr, fans, nt, rb, mate{k, v}, mates, lean{}, cap, ntMet }`. 함수는 저장하지 않는다 (`C.resolveEvent` 감싸개가 적용)
- `S.wcDone = { name, y, club }` 은퇴 뒤 관전 모드로 넘어간 세계
- `S.wc.sixH[] = { label, y, age, ovr, six[], ev, v }` 시즌별 대분류·갈림길·가치 (성장 탭, v41)
- 감독대행 (v41): 감독 객체 `ct = 1`(대행)·`ctN`(평가까지 경기 수), 정식 승격 시 `ctUp = 날짜`. 재임 기록 `why: '대행 종료'`. `C.mgrSack(w, 구단, 날짜, 남은 라운드)`가 대행/즉시 선임을 정하고, `C.mgrJudge`가 라운드마다 대행을 평가 (`ctDecide`)

### v39 추가 필드
- 감독 객체 `pr` 경질 압박(라운드마다 기대 승점 대비 부진·강등권·연패로 쌓이고 좋은 결과로 풀림), `fm` 최근 결과 6경기 문자열, `vnt` 대표팀에서 데려온 감독. `w.mgrSk[구단:시즌]` 그 시즌 경질 횟수 (`C.mgrJudge`)
- `w.ntm[나라] = 감독` 대표팀 감독 (구단 감독과 같은 형식 + `nt`), `w.ntmH[나라] = [지난 감독]`. 감독 경력의 대표팀 재임은 `club = 'NT:나라'` (`C.isNTKey`)
- 라이벌: `C.rivalOf(a, b)` 강도, `C.rivalsOf(구단)`, `C.rivalBlock(w, e, 출발, 도착, 종류)` 직거래 차단 판정 (2군은 1군 기준, 선수·구단·해마다 시드 고정)

### v38 추가 필드
- `S.ds` 데이터셋 (`'tm'` = FC27+TFMKT, 없으면 FC27), `w.ds` 같은 값
- `w.vf[선수] = 배율×100` TFMKT 시장가치 보정 (Transfermarkt 최신 가치 ÷ 게임 공식 가치를 0.4~2.5로 자르고 0.8제곱). 이적료(`feeOf`)·바이아웃·화면 가치에 곱하고, 시즌이 바뀔 때마다 1 쪽으로 35% 줄어든다 (`C.TM.vfYear`)
- TFMKT의 `w.legPre`는 저장하지 않는다 (숨은 속성, 불러올 때 `C.TM.legSeed`로 다시 만든다). 값 = `[첫 시즌, 출전, 골, 도움, 우승 점수, 시즌 가중, 시즌 수, 마지막 시즌, 원클럽]`, 선수 키 = 게임 선수 번호 또는 `'tm'+Transfermarkt id`(게임에 없는 은퇴 선수, `C.TM.legP`로 이름·국적·포지션·생일)
- 팀 키: 게임 구단 ID / `'y'+id` 게임 구단의 유스·2군 팀(부모 구단 엠블럼) / `'t'+id` 게임에 없는 팀
- `G.TMH.p[선수 키]` 문자열 `시즌|이적|부상|가치`: 시즌 `해(36진수, 2000 기준).s|c.팀.출전.골.도움`, 이적 `날짜(일, 36진수).출발.도착.t|l|r|d.이적료(만 유로, 36진수)`, 부상 `날짜.일수.종류(C.INJT)`, 가치 `월(2000-01 기준).가치(만 유로)`

### 구단 추가 필드
- `parent` (2군이면 1군 ID), `bteam` (1군이면 2군 ID)
- `C.sqN(c)` — 1군 인원 계산 (≤19세 유망주 중 POT ≥ OVR+6이고 OVR이 팀 수준−8 미만인 선수는 제외). 인원 초과 상한 31 + min(16, 유스 수)

### 이적 기록 행 (tx)
`[선수id, 출발구단, 도착구단, 종류, 이적료(만 유로), OVR, 나이, 주급, 계약, 이전주급, 날짜]`

| 종류 | 뜻 | 종류 | 뜻 |
|---|---|---|---|
| `buy` | 이적 | `ret` | 은퇴 |
| `free` | 자유계약 | `yth` | 유스 승격 |
| `loan` | 임대 | `new` | 신규 생성 |
| `lret` | 임대 복귀 | `ext` | 재계약 |
| `rel` | 방출 | `bt` / `bu` | 2군으로 이동 / 1군 승격 |

### 경기 기록
- `MD.play` / `MD.decode` → `{ ev: [{k, m, s, p, a}], ln }` (k: 이벤트 종류, m: 분, s: 팀 0/1, p: 선수, a: 도움)
- `C.MS.gen(o)` → `{ PL, P, shots, H, tot, POS, vars, key }`
  - `C.MS.keyOf`(경기 내용 기반 키)와 `C.MS.strOf`(FC27 기본 OVR 평균)로 **어느 화면에서 열어도 같은 통계**가 나옵니다. 호출부에서 임의 키를 만들지 마세요.
  - `o.nc = 1`이면 캐시를 건너뜁니다 (검증용).
- `C.MS.team(ms, side, half)` — half 0 전반 / 1 후반 / 2 전체

### 저장소
- IndexedDB: DB `touchline-career`, 스토어 `kv`
  - `save` 현재 게임 (시즌 보관 기록·피로 기록 제외), `ps` 선수 시즌 기록, `mx:<시즌>` 경기 기록, `tx:<시즌>` 이적 기록
  - `chk` + `ch:<대회>` 진행 중 경기 기록 (대회별, 바뀐 대회만 다시 씀), `ark` + `ar:<시즌>` 시즌 보관 기록 (시즌별). 예전 `calh` 형식은 불러올 때 옮긴다
- localStorage: 명예의 전당(HOF)
- 저장 형식이 바뀌면 `S.v`를 올리고 `GM.parse`에서 이전 버전을 변환하세요. 세계 생성 단계(유스·2군·임대 적용)가 바뀐 기능은 **새 세계에서만** 반영됩니다.

---

## 6. 시뮬레이션 흐름

### 세계 하루 (`calendar.js` · `playDay`)
```
dayEvents → lgRound(리그 라운드) → cupDay(국내 컵) → contDay(대륙 대회)
          → intlDay(A매치) → amDay(시상식) → 부상·무소속 처리(injTick, faTick)
이적시장 기간이면 applyWindow → runQueue (이동 날짜가 된 이적·임대 실행)
```

### 시즌 경계 (`world.js`)
```
시즌 종료 → applyPromotion(승강, 2군은 1군과 같은 리그·상위 리그 불가)
          → 노화·성장·은퇴 → 유스 생성(youth) → worldTransfers(AI 이적·임대·2군 이동)
          → 새 일정 생성(calInit) → 컵 1차 추첨(개막 21일 전)
```

### 조추첨 (`cups.js` · `calendar.js`)
- `cupDraw(st, d)`: 오픈 추첨 또는 두 포트(1부 구단이 처음 들어오는 라운드에서만 하위 리그 홈)
- UEFA 리그 페이즈: `potSchedule` + `perfectMatch`로 포트별 상대 배정
- 추첨 결과는 `st.draws`에 남아 달력·뉴스·대회 페이지에서 다시 볼 수 있습니다.

---

## 7. 데이터 갱신 방법

### FC27+TFMKT 데이터셋 (`tools/tm/`)
원본: [salimt/football-datasets](https://github.com/salimt/football-datasets) Transfermarkt 자료 (선수 프로필 2025-10 기준, 경기 기록·이적은 Git LFS 파일, 부상 2026-09-29 갱신).
1. `clubs_tm.py` → `match_clubs.py`(이름·국가) → `club_vote.py`(선수 겹침 투표) → `club_final.py` : 게임 구단 ↔ TM 구단 (`club_final.json`, 높음/보통/낮음). 잘못 이어진 구단은 `build_tm.py`의 `FIX`에서 바로잡는다
2. `match_players.py` : FC27 선수 ↔ TM 선수 (이름+생년월일 일치 → 이름+같은 출생 연도·구단 → 검토 대상). 1~4단계만 쓴다
3. `build_tm.py` → `build_clubs.py` : 경력(2024/25까지, `CUT`)·이적(2025-11 전)·부상(2026-07 전)·가치·A매치·구단 시즌
4. `s2526.py` → `s26map.py` : 2025/26(캘린더 리그 2025) 실제 결과 (순위표·우승·승격·컵·대륙·월드컵·수상·득점왕, 겨울 이적 명단)
5. `build_data.py` → `data_tm.js`·`data_tmh.js`·`data_tmp0~7.js`, `build_names.py` → `data_names.js`
- 2025/26 사이 이동: TM 소속(2025-10)과 FC27 소속(2026-09)이 다르면 이동. 유명 겨울 이적 명단에 있으면 2026년 1월, 아니면 2026-06-20~07-31 임의 날짜. TM 임대 중이던 선수는 2026-06-30 복귀 후 판단, FC27 임대(`F.LOANS`)는 7월 임대
- 레전드: 그 구단 경기 기록(임대 시즌 제외)·리그 우승(그 시즌 10경기 이상, 25경기 이상이면 주역). 배경(X) 구단은 세계 구단 랭킹 자료가 있는 곳만

### 유스 추가 (`data_yth.js`)
**확인된 현재 명단만** 넣습니다 (2026/27 시즌, 2026년 11월 기준: UEFA 유스리그 등록 명단, 구단 U18 명단, 2026/27 임대 목록).
한 줄 형식:
```
이름|포지션|구단ID|국적|yyyy-mm|OVR|POT|주발
```
- 원본 명단은 `tools/data/youth_src.txt` (`#구단ID` 다음 줄부터 `이름|GK/DF/MF/FW|국적|나이`), 변환은 `python3 tools/data/gen_youth.py tools/data/youth_src.txt data_yth.js > new.txt` (출력된 줄로 `data_yth.js`의 명단 블록을 바꿉니다. 예전 기록에 있는 선수는 포지션·출생 월·능력치를 이어받습니다).
- 나이는 명단 기준(출생 연도 확정, 월은 예전 기록이 있으면 그 값, 없으면 추정). OVR·POT는 나이·소속 수준으로 맞춘 추정치입니다.
- FC27에 이미 있는 선수는 이름+출생연도(±1)로 걸러집니다. 구단당 상한 30명.
- 시즌이 바뀌면 명단을 다시 받아 교체하세요 (졸업·이적한 선수가 남지 않도록).

### 2군 추가 (`F.BTEAMS`)
- 실제 3부 이하 리그에 속한 2군만 대상입니다. 구단 ID, 1군 ID, 소속 리그를 넣으면 세계 생성 시 팀이 만들어지고 로스터는 유스 위주로 채워집니다.
- 2군은 국내 컵에서 빠지고, 1군과 같은 리그나 그 위로 승격할 수 없습니다.

### 실제 임대 (`data_loans.js`)
1. 원본 목록을 `tools/data/loans_raw.txt`에 `선수|원소속 구단명|임대처 구단명` 형식으로 넣습니다.
2. `node tools/data/resolve_loans.js` — 구단명을 ID로 바꿉니다 (`ALIAS` 표로 별칭 보정, `STOP` 단어로 일반 단어 오매칭 방지, 점수 0.99 이상만 채택).
3. 결과를 확인해 `data_loans.js`에 반영합니다. 18세 미만은 임대가 적용되지 않습니다.

### 최신 이적시장 로스터 패치 (`data_mv26.js`)
1. `cd tools/data/mv26 && python3 parse.py <이적 목록 CSV>` — CSV를 사건 목록(`events.json`, 저장소에는 넣지 않음)으로 바꿉니다.
2. `node resolve.js` — 구단 이름을 ID로(별칭 `ALIAS`·같은 이름 선수들의 도착 구단 투표·이름/접두어 토큰 매칭), 선수를 FC27 행과 맞춥니다(나이 ±1, 지금 구단이 사건에 나와야 함). 2026 여름 기록이 있으면 그것이 최신, 겨울 기록만 있으면 지금 구단과 비교해 다를 때만 이동. 겨울 임대는 종료일이 2026-07-15 이후일 때만 유지. 결과는 `moves.json`, 판단 근거는 `log.txt`.
3. `node build.js` — `data_mv26.js`를 만듭니다(새 선수 행은 고정 시드로 만들어 불러올 때마다 같은 F.P 번호). 게임에 없는 구단으로 간 선수는 옮기지 않습니다.
4. 새 게임을 만들 때만 적용됩니다(`world.js` `mv26`). 끄려면 `G.SKIP_MV26 = 1`.

### FC27 선수 DB (`data_fc27.js`)
자동 생성 파일이므로 직접 고치지 말고 원본 스크립트(`realdb/fc27.py`)로 다시 만드세요. 구단 인덱스가 바뀌면 `data_yth.js`·`data_loans.js`의 구단 ID는 그대로 쓰이지만, 새 구단이 생기면 로고 매칭을 확인해야 합니다.

### 무소속 선수 (`data_fa.js`)
`F.FA`에 실제 무소속 선수를, `F.FA_MOVE`에 시즌 초 이동을 넣습니다. 근거 기사 출처를 주석으로 남깁니다.

---

## 8. 개발과 검증

```bash
npm run check          # 모든 JS 문법 검사 (sh tools/check.sh)
npm run verify         # 2시즌 시뮬레이션 회귀 검사 (node tools/verify.js 2)
node tools/verify.js 5 # 더 길게
```

`tools/verify.js`가 확인하는 것:
- OVR 분포 (90+ / 86+ / 80+ 인원, 10위·100위 OVR) — 시즌이 지나며 인플레이션·디플레이션이 없는지
- 경기당 교체 인원 분포 (대부분 3~5명)
- 경기 통계 정합성: 골 수 = '골' 슈팅 수, 선방 = 상대 유효 슈팅 − 실점
- 자기 구단 임대 0건, 2군 컵 참가 0건

### 화면 확인
Playwright로 주요 화면을 데스크톱·모바일(390px) 폭에서 캡처해 봅니다. 확인할 곳:
- 경기 팝업 각 탭, 선수 경기 상세
- 선수 프로필(가치 그래프, 시즌 드롭다운), 구단 스쿼드(1군/2군)
- 조추첨 연출, 달력·이적시장 타임라인
- **모바일 가로 넘침**: 그리드는 `minmax(0, 1fr)`, 자식에 `min-width: 0`

### 콘솔에서 바로 보기
브라우저 개발자 도구에서 전역 객체로 상태를 볼 수 있습니다.
```js
TCUI.S()          // 현재 게임 상태 S
TC.liveStore(S)   // 이번 시즌 리그·컵 진행 상황
```

---

## 9. 코드 작성 규칙

- **엔진과 화면 분리**: `core·world·cups·season·calendar·matchdb·matchstats` 등 엔진 파일에서는 `document`/`window` UI 접근 금지.
- **결정적 난수**: 시뮬레이션 진행(경기 결과·이적 등)은 일반 난수를 쓰지만, **나중에 다시 계산해서 보여 주는 값**(경기 세부 통계, 유스 이름·능력치 등)은 반드시 시드 난수 `C.seeded('<접두사>|' + 키)`를 써야 합니다. 그래야 저장/불러오기 후나 다른 화면에서 열어도 값이 바뀌지 않습니다.
- **저장 크기**: 상태 `S`는 IndexedDB에 통째로 저장됩니다. 큰 배열(경기 이벤트 등)은 `mx:`/`tx:` 키로 시즌별 분리 저장하고, 스쿼드 항목은 객체 대신 배열(`e`)을 유지합니다.
- **새 필드 추가 시**: `e[]`에 인덱스를 늘릴 때는 `C.ensureE`에서 기본값을 채우고 이 README의 표를 갱신하세요.
- **CSS**: 모두 `index.html` 안에 있습니다. 새 컴포넌트는 짧은 접두사 클래스(예: `.pf2`, `.mtabs`, `.drpot`)로 묶고, 모바일 미디어쿼리를 같이 작성합니다.
- **문구**: 화면 문구는 한국어. 선수 이름은 원어 표기 유지(검색은 악센트 제거 비교).
- **파일 머리 주석**: 각 파일 첫 줄에 한 줄 설명을 둡니다 (`// Road to Legend — …`).

---

## 10. 릴리스 체크리스트

1. `npm run check` 통과
2. `npm run verify` 통과 (`이상 없음`)
3. 새 세계 생성 → 한 시즌 진행해 콘솔 오류 없음
4. 기존 저장 불러오기 정상 (저장 형식 변경 시 변환 확인)
5. 모바일 폭(390px)에서 가로 스크롤 없음
6. 아래 [변경 이력](#13-변경-이력)에 버전 추가, `package.json` 버전 올림
7. 커밋 → 푸시 → Vercel 배포 확인 (강력 새로고침)

---

## 11. 알려진 한계

- (v79) 지난 시즌 보관 기록(w.arch)은 여러 화면이 바로 읽어서, 이번에도 불러올 때 모두 메모리에 올린다 (계획했던 지연 로딩은 하지 않음).
- (v79) 평점 척도를 바꾸기 전 경기의 평점은 그대로다 (예전 경기 기준의 이주의 팀 카드 문턱도 그대로 8.7).
- (v79) 일회성 지출 효과는 확률·보정으로만 작용한다.
- (v78) 활약 평가의 '팀 평균 평점'은 경기 결과(골 득실)로 추정한 값이다. 경기 상세의 선수별 평점 평균과 조금 다를 수 있다.
- (v78) 매달 OVR 조정은 내 선수만 한다. 다른 선수 OVR은 시즌 단위로 바뀐다.
- (v78) 교체로 짧게 뛰는 선수는 표본이 적어 월간 OVR 조정이 거의 없다 (시즌 끝 성장은 그대로).
- (v78) 골 시간 분포를 바꿔 지난 경기 상세(선수·골 시간)가 전 버전에서 보던 것과 다르게 다시 만들어질 수 있다. 점수는 그대로다.
- (v77) 선수 얼굴 사진·실제 등번호 자료가 없어 경기 화면의 선수는 이니셜 원으로 보인다 (내 선수는 올린 사진).
- (v77) 라인업의 부상·출장 정지 칸은 '지금' 상태라 최근 2주 안의 경기에서만 보인다. 감독 칸은 그 경기 날짜에 맞는 재임 기록으로 찾고, 없으면 현재 감독.
- (v77) 티커의 기자 코멘트는 경기 기록(상대 전적·xG·점유율·최우수 선수)으로 만든 가상의 글이다.
- (v77) 구단 과거 순위는 게임 시작(2026/27) 이후 보관된 시즌만 그린다.
- (v76) 2D 하이라이트는 결과를 기록에 맞춰야 해서 수비가 태클을 시도해도 공을 빼앗지 못한다(빗나간 태클로 보인다). 공격 팀 패스의 가로채기도 대부분 통과한다.
- (v76) 유스 인원을 채우면서 구단 명단이 평균 5~6명 늘어 저장 파일이 커진다.
- (v76) 화면 구조(줄 구분·테두리만·면)는 상자·제목·목록 줄 위주로 바뀐다. 일부 특수 화면(카드·경기 장면·달력 칸)은 그대로다.
- (v76) 예전 모드 전용 도전과제(상점·결정적 순간·분기점)는 월드 커리어 목록에서 빠지며, 이미 달성한 기록은 남는다.
- (v74) 앨범 사진은 이 기기 브라우저 저장소에만 있다. 저장 파일 내보내기·클라우드 동기화에는 목록만 들어가고 사진은 빠진다.
- (v74) PNG 내보내기는 카드 한 면을 브라우저가 그린 그대로 옮긴다. 웹 글꼴(Pretendard 등)이 들어간 뒷면 한글은 기기 기본 글꼴로 나올 수 있다. Safari 등 일부 브라우저는 내보내기가 안 될 수 있다.
- (v74) 이미 저장된 예전 원본 사진은 JPEG로 바뀌어 투명 배경이 검게 채워져 있다. 투명 배경을 쓰려면 사진을 다시 올려야 한다.
- (v73) 계층에 쓰는 '구단에서 보낸 시간'은 게임 시작 때 실제 입단 연도가 없어 나이로 추정한다. 게임이 진행되며 새로 들어온 선수부터 정확해진다.
- (v73) 에이전트 명단은 이적시장(여름·겨울)마다 새로 만든다. 지난 명단의 에이전트는 계약하지 않았으면 다시 나오지 않는다.
- (v72) 테마 영문 글꼴은 각 디자인 문서의 유료·전용 글꼴 대신 Google Fonts 무료 대체 글꼴이다 (예: Lamborghini → Roboto · Roboto Condensed, SpaceX → Inter, Apple → 애플 기기에선 SF Pro · 그 밖에는 Inter). 글꼴을 못 받으면 한글 글꼴로 나온다.
- (v72) 테마는 색·모서리·제목·버튼 모양을 바꾼다. 화면 배치(어느 상자가 어디 있는지)는 모든 테마가 같다.
- (v71) 이적·임대 제의의 지리 가중치는 리그 나라·대륙 연맹·리그 단계 기준입니다. 구단별 스카우트망·선수 국적 쿼터(비EU 등)는 제의 단계에서는 따지지 않습니다.
- (v71) 특별 카드는 시즌 기록(우승·수상·발롱도르 10위 안)에서 만들어 보여 주는 카드입니다. 3D 카드 보기·사진 편집은 선수 카드만 됩니다.
- (v70) AI 선수의 포지션 변경은 시즌 동안 실제로 선 자리(라인업 슬롯) 기준입니다. 감독의 장기 구상(특정 선수를 새 자리로 키우기)은 따로 없습니다. 명단 포지션 코드에 윙백(LWB·RWB)이 없어, 윙백 자리로 바뀌는 선수는 풀백(LB·RB)으로 기록됩니다.
- (v70) 시즌 자동 유니폼·스폰서는 구단·시즌으로 정해지는 가상 값입니다(스폰서 이름은 가상, 용품사는 실제 브랜드 이름). '그 시즌 실제 스폰서'를 고르면 이미지 모델이 아는 범위에서 그립니다.
- (v70) 대표팀 등번호를 가진 선수는 같은 국적 선수 중 포지션이 맞는 최고 OVR 선수로 정합니다(대표팀 실제 등번호 데이터 없음).
- (v69) '남은 일정 n경기'는 컵·대륙 대회를 계속 이긴다고 가정한 예정 경기 수입니다. 탈락하면 줄어듭니다. 국내 컵의 예선 라운드는 대회 데이터의 이름 그대로 '3라운드'처럼 나오고, 본선부터 'n강'으로 나옵니다.
- (v67) 글꼴은 CDN에서 받습니다(Pretendard: cdnjs, SUIT·Wanted Sans: jsDelivr). 인터넷이 막히거나 CDN이 차단된 환경에서는 기기 기본 글꼴로 보입니다. 코드 곳곳의 고정 px 글자(인라인 스타일)는 글자 크기 설정의 영향을 받지 않습니다.
- (v66) 선수 여권 정보가 데이터에 없어, 스페인 비EU 쿼터는 각 구단 비EU 국적 선수의 약 3분의 1만 비EU로 셉니다(남미 선수 다수의 EU 여권을 대신). 워크퍼밋 점수는 실제 GBE 표를 단순화했습니다.
- (v66) 이달의 선수는 AI 선수의 월간 기록을 따로 쌓지 않아, 내 그 달 리그 기록과 리그 수준 기준치로 정하고, 내가 못 받으면 상위 구단 선수 중 수상자를 고릅니다.
- (v66) 구단 재정 규정은 승점 삭감까지는 적용하지 않습니다(매각 압박·영입 자금 제한·라리가 등록 불가까지).
- (v65) AI 프로필 사진은 가짜 응답으로만 시험했습니다(이 작업 환경에서 Google API에 접속할 수 없음). 실제 키로 처음 쓸 때 결과를 확인해야 합니다. 구단 엠블럼·스폰서·미래 시즌 유니폼은 모델이 아는 만큼 그려서 실제와 다를 수 있습니다.
- (v65) 새로고침 뒤 되살리는 것은 화면·탭·선택 상태·스크롤입니다. 열려 있던 팝업(선수 정보 등)은 닫힌 상태로 돌아옵니다.
- (v64) 저장 파일·클라우드 저장에는 지난 시즌들의 AI 경기 상세 기록(`mx:` 시즌별: 명단·득점자·카드, 내 지난 시즌 경기 상세 포함)과 이적시장 상세 기록(`tx:`)이 들어가지 않습니다. 다른 기기로 옮기면 그 시즌들은 경기 상세 없이 결과·순위만 남습니다.
- (v64) 저장 용량의 대부분은 선수 기록(`w.ps`, 3시즌 기준 90MB 중 약 50MB: 시즌 줄·대회 줄·부상·이동 기록)입니다. 표현 방식을 바꾸는 무손실 축소는 압축 전 약 10%, 압축 후 약 2~3%라 적용하지 않았습니다.
- (v63) 불러오기 중 실패하면 새로고침해 기기에 있던 저장으로 돌아갑니다. 기기 저장을 지우기 시작한 뒤(‘기기에 정리하는 중’ 이후) 멈추면 기기 저장은 열지 않고 다시 불러오기를 안내합니다.
- (v62) 큰 저장을 흘려 읽어도, 불러온 뒤 게임 상태 전체는 메모리에 올라갑니다. 기기 메모리가 매우 작으면 아주 긴 커리어는 여전히 버거울 수 있습니다.
- (v62) 클라우드 저장·불러오기는 가짜 Supabase 저장소(같은 주소 형식)로 시험했습니다. 실제 Supabase에서의 조각 업로드는 사용자 환경에서 확인이 필요합니다.
- (v61) 화이트 모드는 공용 색 변수와 주요 강조색만 바꿉니다. 일부 그래픽(카드·경기 연출·차트)은 어두운 바탕 기준 색을 그대로 씁니다.
- (v61) 클라우드 분할 저장은 Supabase 무료 요금제의 파일당 50MB 제한을 피하는 방식입니다. 프로젝트 전체 저장 용량(무료 1GB) 제한은 그대로입니다.
- (v61) 사람 실루엣 가이드는 사진 위치를 맞추는 보조선입니다. 사진을 자동으로 맞추지는 않습니다.
- (v60) 월별 가계부는 v60 이후 들어온 돈·나간 돈부터 쌓입니다. 이전 시즌들은 시즌 단위 정산 기록만 있습니다.
- (v60) 파일·클라우드로 불러온 세이브는 예전 이적시장 상세 기록(OVR·나이·주급)이 없어, 구단 이적 기록을 선수 이동 기록으로 다시 만듭니다(이적료·날짜만).
- (v60) 발롱도르 페어플레이 감점은 내 선수의 퇴장만 반영합니다(AI 선수는 퇴장 기록을 보관하지 않음).
- (v60) 다른 포지션 정보가 없는 AI 선수의 소화 포지션은 선수 ID로 고정된 값으로 정해집니다(경기에서 실제로 쓰지는 않고 표시용).
- (v59) 리저브 경기는 같은 나라 비슷한 수준 구단 B팀과의 가상 리그입니다. 실제 2군 리그 일정·순위와는 다릅니다.
- (v59) 임대 선수의 원소속 구단 조기 복귀는 다른 구단 이적이 성사될 때만 일어납니다(임대 중 활약 부족으로 인한 조기 복귀는 아직 없음).
- (v59) 구단 협상의 트레이드오프는 주급·보너스·조항의 '구단 부담 총액' 기준입니다. 항목 사이 선호(예: 이 구단은 보너스보다 기본급을 선호)는 아직 구단별로 다르지 않습니다.
- (v59) FIFA 등록 규칙(시즌당 3개 구단 등록, 공식 경기는 2개 구단까지)은 내 선수에게만 적용합니다.
- (v58) 배경 지우기는 흰색·단색 배경용입니다. 배경이 복잡한 사진은 거의 지워지지 않습니다.
- (v58) 예전 커리어 모드 저장은 이어서 할 수 있지만 새로 시작할 수는 없습니다. 엔진 코드는 월드 커리어와 같이 쓰여 남아 있습니다.
- (v58) 스킨은 배경·상자·강조 색만 바꿉니다. 일부 그래프·경기장 색은 그대로입니다.

- (v57) 셀온·최고 주급자 대우·선수단 보강·선호 포지션 약속은 계약에 기록되고 구단 판단에 반영되지만, 약속 위반 시 불만 같은 후속 반응은 아직 없습니다.
- (v57) 카드 글꼴(Anton)은 영문·숫자만 담았습니다. 한글 이름은 기본 글꼴로 표시됩니다.
- (v57) v56 이전 저장 파일의 카드는 입단 기록으로 만든 근사값입니다(입단 당시 6개 대분류 없음).

- (v56) 다른 AI 선수 이적은 기존 방식(이적료 협상 없이 성사)을 그대로 씁니다. 협상 단계는 내 선수 거래에만 있습니다.
- (v56) 선수 카드의 지난 시즌 6개 대분류는 v55 이전 시즌이면 시즌 끝 OVR로 추정한 값입니다. 사진은 사진 기록 중 그 나이에 쓰던 사진입니다.
- (v56) 용어 정리는 기록·통계 화면 중심입니다. 사건·대화 문장 속 표현은 일부 그대로입니다.

- (v55) 연장전은 골·출전 시간만 120분으로 늘립니다. 연장전 동안의 슈팅·패스 같은 세부 통계는 90분 기준 비율 그대로입니다. 연장 골은 내 선수가 넣지 않습니다(내 경기 기록과 맞추기 위해).
- (v55) 포지션 숙련도는 내 선수만 경기마다 변합니다. 다른 선수는 FC27 기본 포지션(능숙)·소화 가능 포지션(익숙) 두 단계로만 보입니다.

- (v54) xG는 위치·각도·부위·압박·상황으로 계산한 추정치입니다. 골키퍼 위치·수비수 배치(프리즈 프레임)는 반영하지 않습니다. 지난 시즌 경기는 내 기록에 슈팅 목록이 없어 슈팅 수·xG 합만 맞춥니다.
- (v54) 사진 원본 클라우드 보관은 클라우드에 로그인한 상태에서 올린 사진부터입니다. 로그인 전 사진은 작은 사본만 남습니다.

- 스페인·네덜란드·벨기에 등 **2군 실제 명단**은 공개 데이터가 부족해 일부가 생성 선수입니다.
- **실제 임대 데이터**는 잉글랜드 관련 이동 위주입니다 (적용 269건, 구단명 매칭 실패 등으로 미적용 약 56건).
- 4부 이하 리그에 속한 2군(예: 바이에른 II, 도르트문트 II)은 아직 팀으로 만들지 않았습니다.
- 유스·2군·실제 임대는 **새 세계**를 만들어야 반영됩니다.
- AI 구단은 감독·전술 개념이 없습니다. 경기 결과는 전력으로 먼저 정하고 명단·이벤트를 붙이므로, 징계·로테이션은 결과에 전력 보정으로만 반영됩니다.
- 2025/26 실제 기록(v44)은 유럽 5대 리그 리그 경기만 있습니다(FBref). 국내 컵·대륙 대회와 그 밖의 리그는 소속 구단만 보입니다. 게임 데이터에 없는 선수(약 260명)는 빠졌습니다.
- 클라우드 저장(v44)은 Supabase 설정(버킷·정책·로그인 주소)이 끝나야 동작합니다. 저장 파일에는 경기 상세 기록(`mx:`)이 들어가지 않습니다(파일 내보내기와 같음).
- 선수 흐름(v43)은 골·도움 배분과 평점·선발에만 작용합니다. 경기 결과는 구단 전력(구단 흐름 포함)으로 먼저 정하므로, 한 AI 선수의 흐름이 결과를 직접 바꾸지는 않습니다.
- 엔진 나이는 시즌 단위로 오르고, 화면에 보이는 나이만 생일 기준입니다.
- 구단 레전드의 게임 이전 기록은 주요 구단 현역 장기 근속 선수만 근사치로 넣었습니다. 나머지는 게임 시작(2026/27) 이후 기록으로만 판정합니다.
- 세계 구단 랭킹의 역사·팬 시작값은 약 230개 구단만 근사 자료가 있고, 나머지는 리그 수준·구단 규모로 추정합니다. 리그 밖(배경) 구단은 경기 수가 적어 경기력이 거의 고정입니다.
- 히트맵은 터치 좌표를 기록하지 않는 경기 엔진 위에서 통계와 위치 모델로 재구성한 것입니다 (같은 경기 = 같은 히트맵).
- 감독 경질은 리그 경기 압박 기준이며 컵·대륙 대회 탈락은 직접 반영하지 않습니다. 대표팀 감독은 국제 대회가 끝날 때(기대 성적 대비)와 빅클럽 영입으로만 바뀝니다. 대표팀 실제 감독은 2026-09 기준 43개국이고 나머지는 처음 필요할 때 뽑습니다.
- 라이벌 관계는 `data_rivals.js`에 넣은 254쌍만 압니다 (목록 밖 지역 더비는 일반 구단으로 취급).
- 경기 탐색의 선수 조건은 출전 명단이 보관된 경기(1·2부 리그·컵·대륙·국제 대회)에서 정확하고, 명단이 없는 하부 리그는 득점·도움 경기만 잡힙니다. 예전 버전에서 지워진 시즌은 찾을 수 없습니다.
- **FC27+TFMKT**: 게임 이전 시즌은 대회 구분 없는 공식전 합계이고 평점·출전시간이 없습니다. 2025/26은 소속 구단만 있고 기록은 '-'입니다. Transfermarkt에 없는 선수(주로 유럽 밖 하부 리그, 약 5,500명)는 FC27 자료 그대로입니다.
- **FC27+TFMKT**: 2025/26~2026 여름 이동 날짜는 추정입니다 (겨울 이적 명단 114명 중 이동이 확인된 56명만 1월). 게임 이전 우승은 리그(구단 시즌 1위)와 2025/26 국내 컵·대륙 대회만이며, 그 이전 컵·대륙 대회 우승은 없습니다. 옛 시즌의 리그 이름은 Transfermarkt 표기(예: First Division)를 그대로 씁니다.
- **FC27+TFMKT**: 구단 대응 686개 중 낮음·없음 21개(주로 2군)는 게임 이전 기록이 이어지지 않습니다. 경기 기록은 1990년대 이전이 드물어, 오래된 레전드는 기록이 일부만 있습니다.
- **월드 커리어**: 라이브 중계는 1군 구단 경기(리그·컵·대륙)만 되고 국가대표·유스 경기는 결과만 나옵니다. 중계는 경기 결과가 이미 정해진 뒤 그 기록(골·카드·교체·슈팅·반별 통계)을 시간 순서로 풀어 보여 주는 방식입니다.
- **월드 커리어**: 시작 구단 목록은 FC27 34개 리그 구단입니다 (생성 하부 리그 구단은 고를 수 없음). 시즌 도중 은퇴하면 그 시점까지 기록으로 시즌을 마감합니다.
- **2D 장면(v45·v46)**은 기록된 결과(골·도움·슈팅 위치·상황·종류·퇴장)만 실제이고, 패스 경로·주변 선수 움직임은 능력치를 쓰지 않는 움직임 모형으로 재구성합니다. 출전 명단이 보관된 경기에서만 됩니다. 중계의 평소 흐름은 분위기용이라 점유율·슈팅 수와 정확히 맞지 않습니다.
- **월드 커리어 관심 구단(v45)**은 1·2부 리그 구단만 보고, 라이벌 선수는 FC27·생성 스쿼드가 있는 구단 선수 중에서 고릅니다. 라이벌 비교는 리그 경기 기록 기준입니다.
- **링크(v52)**: 글 속 이름 링크(`U.linkify`)는 구단·감독·라이벌·동료 이름만 찾습니다 (일반 선수 이름은 각 목록의 링크로). 유스·연령별 대표 경기는 상세 기록이 없어 팝업이 열리지 않습니다.
- **프로필 사진(v51)**은 저장 파일 안에만 있어, 파일 내보내기·클라우드 저장에는 같이 가지만 다른 기기의 같은 저장에는 그 저장을 불러와야 보입니다. 경기 전 브리핑의 '경계 대상'은 상대 리그 기록 기준이라 리그 밖 구단(대표팀·하부 리그)은 비어 있을 수 있습니다.
- 유스 명단은 UEFA 유스리그 참가 구단(맨유·아스널·첼시·맨시티·리버풀·레알·바르사·바이에른) 위주입니다. 다른 구단은 FC27에 있는 선수만 있습니다.

---

## 12. 로드맵 — 현실감을 위한 추가 예정 기능

현재 상태에서 **현실감 대비 효과가 큰 순서**로 정리했습니다. 난이도는 ★(작음)~★★★(큼).

### 완료 (v79)
내 평점을 세계 경기 평점과 같은 척도로 맞춤(평균 +0.3~0.6·흔들림 1.5배 → 같게), MOM은 경기 기록과 같은 규칙, 평점 이유 '무실점'을 뛰던 시간의 팀 실점으로, 현재 베스트 11에 내 선수 포함, 시장가치·요구 이적료 상한과 판매 불가, 협상력·상황별 기본 조항, 팀 내 계층 안정화, 수상 묶음 표시, 카드 뒷면 시즌 경계(다음 시즌 발롱도르·수상이 앞 시즌에 붙던 문제), 레전드 시즌 직접 지정·특별 카드 보관함·같은 종류 묶음, 특별 카드 모양·효과·장식 7×7×4, 추천 세팅·일회성 지출, 의료팀 월 투자 폐지(에이전트 부상 예방), AI 프로필 알림 기본 끔, 사진 붙여넣기·안쪽 빈틈 배경 지우기·누른 곳 지우기, 분할 저장·자동 저장 빈도, 뉴스 3시즌 보관, 홈 위젯 v2(열 개수·크기·아이콘·끌어서 순서), 화이트 모드 정리, 화면 가장자리 8px 여백 제거, 상자 흐림 제거, 새 테마 4종.

### 완료 (v78)
활약 평가(팀 평균 평점 대비·리그·팀 수준·선발 비중)로 몸값·이적 제의·주급·팀 내 역할·재계약을 경기마다 다시 계산, 매달 1일 활약 OVR 조정(시즌 최대 +15, 하락은 작게)·시즌 끝 성장 중복 제거·카드에 '이번 시즌 OVR ±N' 표시, 시즌 중 역할 승격과 재계약 제의, 23세 이하 유망주·잘하는 선수는 쉽게 팔지 않음, 90분 퇴장 선수의 추가 시간 골 기록 수정, 연속 골 몰림 완화(4분 안 연속 골 14% → 2%), 경기 화면 선수 원 포지션 표기·작게, 카드 뒷면 흐름 배치(겹침)·빈 특수 카드 기록 숨김, 리그 개막 즈음 지난 시즌 경기 상세를 못 찾던 문제(지난 시즌 보관소까지 검색), 큰 행사 배너가 다른 팝업 위에 뜨지 않게

### 완료 (v77)
평점 이유 칩을 경기 상세의 선수 화면(모든 선수)으로 옮기고 홈 칩 제거, 경기 상세 FotMob식 재구성(헤더 득점자, 티커 카드·선수 줄·슈팅 그림·골문·지표 표·가상 기자 코멘트, 라인업 한 경기장 두 팀·이니셜 원·국기·이벤트·평점 배지·표시 항목 칩·감독/벤치/부상·출장 정지 2열·아이콘 범례, 통계 카드·공격 구역 화살표·플레이어 통계 상위 3명, 상대 전적 승무패 알약·막대·필터·이번 시즌 비교), 구단 개요 시즌 베스트 11·과거 순위 그래프·감독 승률, FotMob 앱 테마, 경기 중계 팝업 크기 고정·버튼 한 번에 반응, 2D 장면 나눠서 계산(휴대폰에서 예전 형식으로 바뀌던 문제)·세트피스 걸어서 준비 후 멈췄다 시작·자책골 장면·대형 흔들림 줄임

### 완료 (v76)
경기 기록 평점을 누르면 오른 이유·깎인 이유 칩(초록·빨강), 홈 안의 시즌 사건 선택지를 팝업으로 통일, 글자 크기·화면 배율 −/+ 5% 단위, 커리어 홈 위젯 설정(⚙: 켜고 끄기·순서·칸·세부 옵션, 새 위젯 다음 경기·최근 폼·시즌 기록 요약), 화면 구조 설정과 구조가 다른 테마 3종(지면·와이어·타일), 휴대폰 두 번 탭·핀치·입력창 확대 막기, 퇴장 뒤 교체가 퇴장 선수 자리로 들어가던 문제·추가 시간 교체 짝 수정, 월드 커리어 도전과제 재정리(14개 추가, 예전 모드 9개 숨김)와 경기 결과 전 알림 미루기, 2D 장면(부드러운 움직임·태클 시도와 제치기·22m 밖 단독 돌파 줄임·헤더 12.5m 안·세트피스 준비 동작), 경고 장면 다시보기 제거, 유스 인원 늘림, 클라우드 8칸, 경기 중계(티커) 탭, 탭 밑줄식·넘침 흐림·상자 제목 크기 통일·탭 튀어나감 수정

### 완료 (v75)
크게 보는 카드 능력치 3×2 복원(작은 카드만 한 줄), 카드팩 빛줄기 → 은은한 조명, 카드·카드팩 엠블럼 흰 배경 제거, 방사형 무늬 교체, 국가대표 시즌 카드·국가대표 특별 카드, 경기·기록 특별 카드 추가, PNG 글자 넘침 수정

### 완료 (v74)
출전 시간 조건부 답을 실제 조건(5주·평점 기준 2번)으로, 포지션 1~3개 능숙·가능·미숙 선택, 안 뛰는 자리 감소·삭제, 감독 포지션 구상 사건, 투명 배경 사진 보존(네모 테두리 원인 수정), 카드 시즌 표기·능력치 한 줄·뒷면 나이·PNG 내보내기, 특별 카드 15종 디자인·3D 보기·사진, 카드팩 뜯기 연출, 카드·사진 기록을 카드 컬렉션으로, 선수 앨범

### 완료 (v73)
직접 제의가 자유 이적으로 처리되던 버그 수정(지난여름 계약 만료 상태가 남던 것), 보스만 사전 계약 자금 검사 제외, 에이전트 개편(무작위 명단·별 1~5·영역 7개 단계·추가비·위약금), 재무/에이전트/부상 탭 분리, 관계·성장·스토리·일지 분리, 생활 지출 7단계, 선수단 계층(모든 구단·커리어·관전), 적응 끝난 선수의 향수병·언어 사건 차단, 사용 가능 언어 표시, 카드 배경 지우기 테두리·투명 사진 저장 수정, 카드 편집 드래그 가이드

### 완료 (v72)
테마 7종 추가(FotMob·Figma·Framer·Lamborghini·SpaceX·Nike·Apple, 각 라이트·다크), 강조색·배경색 직접 지정(테마·모드마다 기억, 기본값 되돌리기), 글꼴 3칸(한글·영문 본문·영문 제목), 설정 탭(화면·게임·저장·기타), 모바일 겹침 정리(홈 선수 카드 이름·사진, 긴 이름 크기, 카드 컬렉션 칸 글자)

### 완료 (v71)
유망주 이적·임대 제의 현실화(행선지 지리·리그 단계, 잠재력 기반 투자형 영입, 이적시장 중 임대 제의), 카드 컬렉션 화면, 커리어 홈 일정 위계 정리, 가로 스크롤 영역 세로 흔들림 수정.

### 완료 (v70)
포지션 숙련도가 모든 선수의 실제 기용에 반영(뛴 자리 성장·안 쓴 자리 감소·시즌 포변), 내 선수 서브 포지션(생성 시 최대 2개)과 감독 기용에 따른 자리 이동·주 포지션 변경, 실제로 바뀌는 주장·등번호·포지션·동료 부상 사건, 효과 없던 사건 정리와 결과 효과 표시, 에이전트 수수료 대납 반영, 국적별 이름 추천, 유니폼 소매 수정, AI 사진 흰 배경·구도 유지·시즌 디자인·스폰서.

### 완료 (v69)
경기마다 대회 단계 표시(리그 n라운드/전체·최종 라운드, 컵·리그컵 n강, 대륙 대회 리그 페이즈 n차전·토너먼트 1·2차전), 커리어 홈 '시즌 진행'(리그 라운드·컵 단계·시즌 남은 날), 관전 모드 '시즌 진행'(팔로우 리그·대회), 타이틀 화면 정비, 새 엠블럼 로고·파비콘.

### 완료 (v68)
관전 모드를 커리어 모드와 같은 세계 축구 기능으로: 메뉴·데이터·랭킹 통합, 데이터센터 이동 오류, 경기 중계, 큰 행사 배너·결승 하이라이트, 명장면, 큰 소식 알림, 단축키

### 완료 (v67)
관전 모드 시작 후 무반응 수정 · 글꼴 Pretendard(SUIT·Wanted Sans 선택) · 글자 크기·긴 설명 줄이기 설정 · 글자·굵기·간격 단위 정리

### 완료 (v66)
이적료 세부 조항(분할·옵션·바이백·셀온, 임대 조건부 의무) · 워크퍼밋·비EU 쿼터 · 유럽대회 명단 등록·국내 컵 출전 제한 · 이중국적·대표팀 변경 · 해외 적응·언어 수업·향수병 · 이달의 선수·골, 선수협회상, 팬 투표 · 구단 재정 규정 · AI 사진 앱 경로

### 완료 (v65)
새로고침해도 보던 화면 유지 · AI 프로필 사진(Gemini: 기준 얼굴 + 나이·구단·시즌·포지션·등번호, 옷·배경·표정·엠블럼 옵션, 이적·새 시즌 알림 제안)

### 완료 (v64)
저장 파일 줄 나눔(항목마다 한 줄) · 압축 파일(.json.gz) 내보내기 · 사진 기록 원형 사진 보관 · 모바일 설정 로고 상자 넘침

### 완료 (v63)
큰 세이브 휴대폰 불러오기: 받기 전에 지금 게임을 메모리에서 내림 · 선수 기록 조각 저장 · 불러오는 중 화면·단계 표시 · 중단된 불러오기 감지

### 완료 (v62)
이적센터 탭(내 선수 옆): 이적 제의·협상·재계약 제안·나를 지켜보는 구단·이적·임대·재계약 요청·시장 가치·이적 기록 · 내 구단 '이적' 하위 탭·에이전트 탭 관심 구단 이동 · 큰 저장 조각 쓰기·흘려 읽기(클라우드·파일, .json.gz 불러오기) · 불러오기 진행 표시

### 완료 (v61)
교체 출전 평점 보정·출전 시간 가중 평가 · 나이 반영 성장·재계약·제의 · 확률 부상(경기·훈련)·치료 선택·의료팀 등급 · 지원 스태프·생활 지출 등급제 · 클라우드 분할 저장 · 카드 경사 두께·사람 실루엣 가이드·카드용 고해상도 사진 · 예전 저장 무소속 선수 보충 · 스킨 6종·화이트 모드 · 모바일 협상 창 · 내 선수 탭 4개·데이터·랭킹 통합·화면 안내 · 은퇴 후 진로 반영

### 완료 (v60)
재계약 이적 센터 협상·반복 제한·재계약 직후 제의 거절·전 구단 요청 정리 · 원한 살 행동 4배 악화 · 겨울 제의 요약 화면 제거 · 구단 자금 반영 입찰 · 제의 주급 현재 주급 기준 · 활약 반영 관심 구단 · 거절 구단 냉각 · 여름/겨울 차이 · FIFA 출전 제한(이적은 허용) · 메디컬 일정 시즌 전환 유지 · 활약 반영 역할·성장 · 올해의 팀=베스트 XI · AI 선수 소화 포지션 · 발롱도르·골든보이 무대 가중치·선정 이유 · 명성 등급 · 구단 레전드 전체 표시 · 금액 단위 선택 · 내 계약 상세 · 월별 가계부·경기마다 수당·매달 급여/지출 · 에이전트 광고 성공/실패·스폰서 탭 · 이적 기록 복원 · 대회 선수 기록에 나 · 시즌 마지막 경기 표시 · 개막 전 지난 시즌 표시 · 겹치는 선택지 제거 · 시즌·복귀 카드 · 사진 나이·구단 수정

### 완료 (v59)
에이전트 상시 업무(재계약·처우 개선, 광고·초상권, 계약서 검토, 세무, 언론, 생활·정착, 부상 관리, 은퇴 후 진로) · AI 감독 선발(부진한 주전 교체, 감독 성향)·교체(체력·폼·경기 상황) · 임대 협상(원소속 동의, 주급 분담, 보너스, 완전 이적 옵션·의무) · 직접 제의 임대/이적 선택 · 개인 협상 트레이드오프·경쟁 구단 효과·기본 주급 거절 버그 · 메디컬 비구속·최종 확정 연기 · 레전드 카드 기준 · 나이 상대 평가 · 유스·리저브 구분 · 시즌 끝까지=마지막 경기까지 · 알림 삭제 · PC 프로필 순서·히트맵/슛맵 배치

### 완료 (v58)
데이터센터 슈팅 유형 필터 · 여름 결정 화면 대신 이적 센터 도착 · 봄 재계약 통보 · 에이전트 요청 제거·효과 강화 · 고비까지 진행 · 경기 연출 선택 제거 · 예전 커리어 모드 시작 제거 · LWB/RWB · 숙련도 생성·표시 개편 · 사진 원형 자르기 수정·고해상도·배경 지우기 · 스킨·화면 크기·단축키

### 완료 (v57)
시즌 중 이적 구단별 기록·수상 기준 · 이적 후 재이적 차단 · FM식 개인 협상(약속·기본 조건·보너스·조항, 직접 입력, 수정안 빨간 표시, 인내심 막대, 합의 후 잠금) · 메디컬·공식 발표 일정 · 받은 소식 확인·이동 · 이적마다 선수 카드·카드별 사진 편집·입체감 · 모바일 홈 정리

### 완료 (v56)
이적 협상(구단 간·개인·메디컬, 이적시장 중 수시 제의·직접 제의·가로채기·요청서·언론 플레이·방어적 재계약·바이아웃 직행·사전 계약) · 구단 신뢰와 감독 신뢰 분리 · 3D 선수 카드(시즌 카드·카드팩) · 시작 역할 · 프로필 순서(PC) · 용어 정리

### 완료 (v55)
다시보기 위치·오프사이드·움직임 · 직접 프리킥 골 · 크로스 득점 측정 · 연장전·승부차기 P 표시 · 대표팀 폼 반영·대회별 명단 규정 · 포지션 숙련도 · 큰 행사 팔로우·설정·결승 하이라이트 · 에이전트 계약 기간 협상 · 지원 스태프 재계약 버그 · AI 이적 선수층 · 영입 첫 시즌 최소 백업·스쿼드 외 임대 추진

### 완료 (v54)
슈팅 맵 상세(골문 위치·경로 애니메이션·앞뒤) · xG 모델 재작성·xGOT · 내 경기 기록과 경기 상세·선수 프로필 기록 일치 · 데이터센터 팀 검색·대회·국가대항전 범위 · 에이전트 선택 · 프로필 사진 기록·클라우드 원본 · 관심 구단 알림 수정 · 챔스 배너 앰비언트 조명

### 완료 (v53)
데이터센터 · 내 구단(요청·선수층·팀 데이터) · 큰 행사 자동 멈춤 배너 · 대회 테마 조명 · 팝업↔프로필 뒤로 가기 복원 · 다시보기 도움 일치·가독성 · 선발 포지션 상식화 · 이적 가치 그래프 정리

### 완료 (v52)
팝업 뒤로가기 기록 정리(선택지 팝업이 사라지거나 게임 창이 닫히던 문제) · 달력 기록 줄 → 경기 팝업 · 경기·선수·팀·감독·국가 링크 전수 점검

### 완료 (v51)
프로필 사진 · 알림 모아보기 · 경기 전 브리핑 · 내 하이라이트 모음 · 명장면 저장 · 홈 배치 프리셋 · PC 단축키 · 경고 장면 다시보기

### 완료 (v50)
홈 화면 레이아웃 정비(겹침·손잡이 위치·접기 범위) · 중계 장면 다시보기를 팝업으로

### 완료 (v49)
하이라이트를 터치라인 엔진·렌더러로 교체 (중계·골 다시보기·푸스카스상)

### 완료 (v48)
중계 하이라이트 상자 겹침 수정 · 홈 상자 칸 넘어 옮기기 · 상자 제목 줄 정렬

### 완료 (v47)
포메이션 자리 반영 · 빌드업 현실화 · 중계 하이라이트(핵심/주요) · 경기장 점수판 · 푸스카스상 2D 재현

### 완료 (v46)
2D 움직임 엔진(속도·가속 기반) · 중계 2D 경기장(평소 배속 · 주요 장면 정속) · A매치 중계

### 완료 (v45)
일정 겹침 정리(컵·리그·대륙 대회) · 경기 하이라이트 구단 색 · 내 선수 프로필 통일 · 모바일 메뉴 고정 · 상자 접기·순서 바꾸기 · 에이전트·생활 탭(관심 구단·스폰서·생활 지출·투자) · 라커룸 사건 확장 · 라이벌 선수 · 미디어·팬 반응 피드 · 국가대표 서사 · 2D 골 장면 다시보기

### 완료 (v44)
구단 상황별 대회 우선순위 · 퇴장의 경기 영향 · 유스·2군 경력 분리 · 2025/26 5대 리그 기록 · 클라우드 저장 · 모바일 화면 정리 · 내 선수 가치 월별 기록

### 완료 (v43)
시즌 주전 명단·대회별 로테이션 · 선수·구단 숨은 흐름 · 서열 기반 출전(콜업 기간·약속 이행) · 교체 평점 보정 · 유망주 계약·성장 보너스 · 중계 '출전 경기'

### 완료 (v40)
월드 커리어(관전 세계 + 내 선수, 나이·단계 선택, 시작 구단 자유, 성격, 6개 대분류 능력치, AI식 성장, 감독·동료·팬·대표팀 관계, 이적 수락 여부·거절·강행·라이벌 반발, 진행 중 대화, 라이브 중계, 은퇴 뒤 관전) · 커리어 새 게임의 세계 준비 누락 수정

### 다음 후보 (월드 커리어)
- 국가대표 경기 라이브 중계 · 계약 협상 대화(연봉·역할 약속) · 동료 이적·은퇴 소식에 따른 사건 · 은퇴 뒤 지도자 커리어

### 완료 (v39)
시즌 중 감독 경질(기대치·인내심·압박, 모든 리그) · 국가대표 감독(실제 43개국, 대회 뒤 평가, 구단↔대표팀 이동) · 대표팀 명단 표시(명단 밖 선수는 OVR만, 북한 등 자국 이름) · 레전드 검색·구단으로 좁히기 · 라이벌 직거래 자제 · 경기 탐색 탭

### 완료 (v38)
데이터셋 선택(FC27 / FC27+TFMKT) · 게임 이전 실제 경력·이적·임대·부상·시장가치·A매치·트로피 · 2025/26 시즌 결과와 사이 이동 · 구단 게임 이전 연혁·우승 · 실제 기록 기반 구단 레전드(은퇴 선수 포함) · 시장가치 보정 · 국적별 이름 풀(북한 등)

### 완료 (v37)
히트맵(터치 이벤트 좌표 + 커널 밀도 추정) · 세계 구단 랭킹(경기력·대륙 성적·역사·팬·재정) · 성향 기반 이적(위상·이름값·출전 시간·돈, 빅클럽·월드클래스 문턱) · 베테랑 임대(주급 분담) · 구단 레전드 · 은퇴 선수 감독 데뷔

### 완료 (v36)
감독 명성(단계)·실력(별)·선수 시절·라이선스, 명성·실력 변동, 빅클럽 감독 선임 기준·연쇄 선임·무직 명장 재취업·은퇴 · 감독 검색 · 벤치 콜업 · 교체 인원 분포 실측 반영 · 차트(구단·리그·감독·국가대표·선수)·요약 타일

### 완료 (v35)
실제 감독(5대 리그)·감독 시장·감독 프로필 · 구단 역사·연혁(트로피·시즌 연혁·역대 감독) · 골키퍼 교체·로테이션 현실화 · 2군 로고 · 대회별 기록 탭 · 국가대표 랭킹(FIFA 방식) · 교체 명단(규정 인원)·교체 짝 표시

### 완료 (v34)
실제 포메이션·자리 배치(다른 자리 기용 시 능력치 감소) · 경기 중요도별 베스트 11/로테이션 · AI 감독 전술 성향(결과에 약하게 반영) · 구단 베스트 11 · 구단 기록 클릭(경기 상세·기간 경기 목록) · 푸스카스상·2D 재현 · 이적 조항·분할 지급·에이전트 수수료 · 루머→Here we go→오피셜·마감일 정리 · 선수 성격 · EPL 25인 명단·홈그로운, 세리에 A 비EU 한도, 영국 취업 허가

### 완료 (v31)
AI 카드 누적·퇴장 징계 · 연전 피로·로테이션 · 후반 추가시간 표기 · 승부차기 상세 · 생일 기준 나이(화면) · 승격·승강 플레이오프(잉글랜드·스페인·이탈리아·네덜란드 4팀 방식, 독일·프랑스 승강전) · 더비(25개)·관중(추정) · 명예의 전당

### 1순위 — 다음 작업 후보
| 기능 | 내용 | 난이도 | 손댈 곳 |
|---|---|---|---|
| 1군 첫 경기 일정과 징계 연동 | 커리어 모드 본인 징계와 관전 모드 징계를 한 체계로 | ★ | `season`, `matchdb` |
| 전반 추가시간 | 45+X' 표기 (이벤트 시간 형식 확장 필요) | ★ | `matchdb`, 화면 전반 |
| 컵 지역 추첨 | EFL컵 1·2라운드 남·북 지역 추첨, 쿠프 드 프랑스 지역 라운드 | ★★ | `cups` |
| 국제 대회 조추첨 연출 | 월드컵·유로 포트 추첨 화면 (엔진은 포트·대륙 제한 반영 완료) | ★ | `ui_draw`, `calendar.intlCreate` |

### 2순위 — 이적시장 다음 단계
| 기능 | 내용 | 난이도 |
|---|---|---|
| 대륙 대회 명단 규정 | UCL A·B 명단(25인, 자국 육성 8명) | ★★ |
| 계약 협상 화면 | 커리어 모드 본인 이적에 조항(바이아웃·셀온) 협상 | ★★ |
| 선수 성격 확장 | 성격이 성장·경기력(큰 경기 강함 등)에 반영 | ★★ |

### 3순위 — 구단·재정
| 기능 | 내용 | 난이도 |
|---|---|---|
| 중계권·상금 분배 | 리그 순위별 상금, UEFA 계수·상금 | ★★ |
| 재정 규정 | PSR/FFP 위반 시 승점 삭감·대회 출전 제한 | ★★ |
| 감독 선임 시장 | 경질 후 실존 감독·다른 구단 감독 영입, 성향에 맞춘 선수 영입 | ★★ |
| 홈 이점 차등 | 리그·경기장 규모별 홈 이점 (관중 수 표시는 완료) | ★ |

### 4순위 — 유스·국가대표
| 기능 | 내용 | 난이도 |
|---|---|---|
| 유스 대회 | UEFA 유스리그, FA 유스컵 — 유망주 성장 이벤트와 연결 | ★★ |
| 유스 입단일 | 시즌 중 특정 날짜에 연령별 유스 일괄 생성 + 뉴스 | ★ |
| 연령별 대표팀 | U17·U19·U21 소집과 대회, 원더키드 발굴 뉴스 | ★★ |
| 대표팀 명단 발표 | A매치 전 명단 발표·부상 대체 발탁 | ★ |

### 5순위 — 데이터·장기 플레이
| 기능 | 내용 | 난이도 |
|---|---|---|
| 2군 확장 | 4부 리그 2군(바이에른 II 등), 스페인·독일·프랑스 실제 2군 명단 | ★★ |
| 임대 데이터 확장 | 스페인·독일·프랑스·이탈리아 리그 기준 임대 목록 | ★ |
| 부상 세분화 | 부위·종류(햄스트링·십자인대 등)와 재발 위험 | ★★ |
| 은퇴 후 지도자 커리어 | 커리어 모드 은퇴 → 코치·감독으로 이어가기 | ★★★ |
| 구단 기록 | 구단 최다 출전·득점 (선수 단위 명예의 전당은 완료) | ★ |
| 날씨·경기장 상태 | 경기 결과에 작은 영향, 경기 화면 표시 | ★ |

---

## 13. 변경 이력

| 버전 | 주요 내용 |
|---|---|
| v83 | 저장: 저장을 한 번의 묶음(IndexedDB 트랜잭션)으로 써서 도중에 튕겨도 앞뒤가 섞이지 않게 · 긴 진행 중에는 30초에 한 번만 저장 · 불러올 때 리그 경기 중복 기록 정리 · 은퇴 뒤 저장(명예의 전당 보관본이 구단 명단을 지우던 것) 수정 · 전체 저장 파일·클라우드 저장에 경기 상세·이적 기록 포함. 리그 승격 플레이오프는 리그 개인 기록에서 뺌. 포지션: 내가 설 자리를 구단 포메이션(감독 주·보조) 안에서 고르고, 기록·라인업·숙련도·시즌 자리별 출전이 같은 자리 · 감독이 정한 자리는 실제로 기용 · 내 경기에 자리 표시, 경기 기록 탐색에 포지션 필터·묶기. 선택: 선택으로 생긴 부상은 부상 이력·결장·복귀 단계에 반영 · 선택은 팝업으로만(고르기 전에는 닫히지 않음). 흐름: 월드 커리어의 겨울 휴식기 화면 없이 날짜 진행이 이어지고, 시즌 결산은 팝업으로 보여 주며 다음 시즌으로 바로 넘어감. 새 시즌 서열: 지난 시즌 같은 구단에서 리그 선발로 자리 잡은 선수는 한 번에 한 칸까지만 내려감. 팬: '우상'은 구단에서의 근속·출전·공격포인트·우승이 쌓여야. 위젯: 태블릿·PC 기본 4×4(한 줄에 두 개, 태블릿 8칸) · 위젯이 날짜마다 좌우로 옮겨 다니던 것(빈칸 메우기 배치) 수정 · 작은 타일 끌기 수정 · PC에서 가로로 넘치는 줄을 마우스로 끌어 넘김. 관전 모드 홈도 위젯 격자 + 은퇴한 내 선수·내 경기·카드 메뉴. 이적하면 예전 구단·리그 팔로우 자동 해제. 포지션 미니 피치 칩 중간 크기. |
| v82 | 협상: 제시할 수 없는 조건(출전 시간·주급 한도 등)은 협상 화면 맨 위에 이유를 고정해 보여 줌(예전엔 화면 맨 아래라 무반응처럼 보임) · 결렬되면 화면 전체를 회색으로 덮고 '협상이 결렬되었습니다' · 결렬·거절 뒤에도 구단이 아쉬우면 8~26일 뒤 내 요구 쪽으로 조건을 올려 다시 제의(재계약 포함, 재정 한도 안, 한 번) · 급여 구조: 빅리그 / 중상위 리그 / 변방 1부 / 하부 리그마다 기본급 비율과 수당(출전·승리·득점·우승·대륙 대회 진출·승격·계약금)을 리그 평균 주급 × 구단 주급 수준으로 정함 · 구단 주급 한도(팀 최고 주급 기준, 재정 반영) — 지금 받는 주급이 높아도 작은 구단은 맞춰 주지 못함 · 승리 수당 항목 · 에이전트 수수료(이적료 5% / 자유계약은 연봉 8%) · 나라별 소득세(매달 1일 정산, 재무 탭에 세후 표시) · 하부 리그 짧은 계약 · 외국인 선수 등록 한도(튀르키예·사우디·K리그·중국·MLS·브라질 등) · 경기: 승격 플레이오프를 실제 일정으로(잉글랜드 2~4부·스페인 2부·이탈리아 2부·네덜란드 2부, 준결승 1·2차전·결승, 라운드 표시) · 스플릿 승점 절반(오스트리아·벨기에·루마니아) · 일정 과밀 피로(나와 다른 선수 같은 식) · 프로필 '내 자리 경쟁' · 부상 복귀 단계(2~3경기 교체·60~75분) · 감독 선호는 감독마다 새로(확고한 주전은 유지, 주변 선수가 더 갈림) · 언론·팬 사건 4종(이적설 보도·재계약 질문·해설가 평가·친정팀 상대) · 카드: 새 특별 카드도 배경 지운 사진으로, 사진 편집의 배경 지우기는 직접 끄지 않는 한 켜짐(기본 가장 약한 단계) |
| v81.6 | 선발·역할: 시즌 중 사건 선택·후반기 시작 때 역할을 능력치 서열로 통째로 다시 정하던 것을 한 번에 한 칸씩으로(최근 8경기 절반 이상 선발에 활약이 팀 평균 이상이면 내리지 않음, 입단 합의 역할 보장 유지), 이적·새 시즌만 새로 정함 · 직전 구단 경기 활약을 다음 경기 선발 경쟁에 반영 — 나와 경쟁자 같은 식((평점 − 7.05) × 1.2, 교체 0.6배) · 1군 선수의 리저브 경기 활약도 1군 경쟁에 반영 · 남아 있던 정수 평점 기준(7 → 7.3) 정리 · 스플릿 리그(오스트리아·덴마크·스코틀랜드·스위스·K리그 등): 정규 라운드 끝은 '정규 라운드 최종 (22R)', 그 뒤는 '챔피언십 라운드 nR / 10'·'하위 스플릿 nR / 10'으로 표시 · 포지션 미니 피치 칩 축소 |
| v81.5 | 평점: 전체 기준 +0.3 (선발 평균 약 6.75 → 7.08, 교체 약 6.4 → 6.7~6.8 — FotMob 분포에 맞춤) · 내 선수와 세계의 모든 선수가 같은 식(`C.rateCore`: 기준점 + 포지션 + 실력(양 팀 선발 평균 OVR 대비) + 결과 + 골·도움 + 무실점·실점 + 카드 + PK 실축 + 교체 출전 압축)을 쓰고, 다른 점은 '경기력' 한 항목뿐(세계 선수 = 흔들림 ±0.3, 내 선수 = 실제 경기 기록을 같은 실력 선수 평균 대비 같은 크기로 환산) — 시뮬레이션에서 역할별 선발 평균이 0.1 안쪽으로 일치 · 평점에 기대는 기준값(성장·신뢰·이적 제의·재계약·사건·뉴스·수상·스카우트 등 약 100곳)을 모두 +0.3 · 예전 저장은 불러올 때 이번 시즌 세계 누적·선수별 지난 시즌 평점·내 경기 기록을 새 기준으로 옮김 · 평점 이유 칩도 같은 무게 · `tools/ratecal.js`(경기력 환산 보정값 측정) |
| v81.4 | 아이폰 등에서 오른쪽 여백이 넓게 나오던 원인 수정 — 설정의 '화면 배율'(html zoom)이 100%가 아닐 때, v81.2에서 넣은 본문 최대 폭 `100vw`가 사파리에서 배율만큼 줄어 본문이 왼쪽으로 쏠렸음 → `100%`로 바꾸고 알림 창·진행 막대·업적 알림의 `vw` 폭도 정리(배율 110%에서 알림 창이 넘치던 것 포함) · 설정 > 화면에 '화면 폭 점검'(기기에서 화면·문서 폭과 넘치는 요소 표시) · 점검 도구에 화면 배율(ZOOM)과 좌우 여백 어긋남(ASYM) 검사 추가 |
| v81.3 | 이적 직후 '약속과 다른 현실' 오류: 약속 확인을 전 소속팀 경기까지 세던 문제 — 입단한 날 이후 새 구단 리그 경기만 셈, 이적하면 대기 중이던 약속·벤치 사건은 비움 · 입단 역할: 협상에서 약속받은 역할과 제의 역할 중 높은 쪽으로 6개월 보장, 활약 평가에 다른 구단(지난 시즌 전 소속팀) 경기를 채워 넣지 않음, 예전 세이브에서 이미 내려간 역할은 입단 6개월 안이면 합의한 역할로 되돌림 · 위젯: 같은 위젯 안 내용이 바뀌면(시즌 결산·탭 전환·사건) 바로 높이를 다시 맞추고, 맞춘 뒤에도 넘치면 블록 단위로 더 늘림 · 휴대폰 화면 폭 지킴이: 화면이 바뀔 때마다 화면 밖으로 나간 박스를 찾아 화면 안에 두고 안쪽에서만 가로로 넘김, 페이지 전체가 넓어져 좌우 여백이 어긋나지 않게 · 점검 도구가 박스 안 글자 넘침·페이지 폭도 검사 |
| v81.2 | 휴대폰 화면 폭: 재무 탭 추천 세팅 버튼 줄 때문에 오른쪽 열(추천 세팅·스폰서·생활 지출 등) 전체가 화면 밖으로 밀리던 문제 수정 — 추천 세팅 9단계 버튼은 휴대폰에서 3줄로 · 모든 격자 열을 `minmax(0,1fr)`로 바꾸고 박스에 `min-width:0`을 기본으로 넣어 안쪽 내용 때문에 박스가 늘어나지 않게(전 화면 공통) · 커리어 분기점 줄 칩이 넘치던 문제 · 휴대폰에서 버튼 글자가 두 줄로 깨지지 않게 · 생활 지출 설명을 10단계 기준으로 · `tools/mobile_audit.py`(모든 탭·하위 탭·구단·설정을 돌며 넘침 점검)와 README '화면 폭 규칙' 추가 |
| v81.1 | 위젯: 모든 위젯이 내용 높이에 맞춰 블록(정사각 한 칸) 단위로 늘거나 줄어 잘리지 않음(작은 타일 제외) · 기본 구성 프로필 → 경기 진행 → 최근 폼(휴대폰 포함, 기존 저장 순서도 한 번 옮김, 위젯 편집으로 계속 바꿀 수 있음) · 재무: 에이전트 단계 10단계(프리미엄·월드클래스·레전드급 추가), 추천 세팅 9단계(12%~150%, 100% 넘으면 모은 재산을 헐어 씀), 상점 품목 추가(영양사·전력 분석관·수면 관리·고압 산소 치료·언어 과외·개인 팀·레전드 멘토·SNS 매니저·유소년 아카데미·자선 행사), 재산이 곧 바닥나거나 1년 치 이상 쌓이면 알림, 월별 내역은 금액 큰 순(+ → −) · 계약 수당 알림: 리그 N경기 출장 주급 인상·경기 골 보너스·시즌 골 보너스·우승 수당을 받는 즉시 알림 · 소식: 10분 미만 출전·평점 없는 경기는 '최악의 하루' 같은 부정 헤드라인을 만들지 않음 · 징계: 대회별로 따로 적용(리그·국내 컵·대륙 대회·유스, 유스 퇴장은 유스 1경기), 대표팀 징계는 클럽에 영향 없음 · 카드: 새로 발급되는 카드는 배경 지우기(가장 약한 단계)가 켜진 사진으로 등록 |
| v81 | 성장(`devel.js`): 모든 선수 OVR이 시즌 중 매달 움직이고 시즌이 바뀌는 날 한꺼번에 오르내리지 않음 — 포지션별 전성기(풀백 24~27·윙어/10번 22~26·중앙 미드 24~30·수비형 미드 25~30·스트라이커 25~30·센터백 26~31·골키퍼 27~33, 선수마다 조금씩 다름), 전성기 전엔 잘하면 크게 오르고 못해도 조금만, 전성기 뒤엔 반대, 돌파·슬럼프·노쇠도 몇 달에 걸쳐 · 내 선수의 시즌 성장도 다음 10달에 나눠 반영, 지난 시즌 마지막 경기들을 이어 써서 몸값·제의 금액이 시즌 경계에서 튀지 않음(AI 몸값도 이번 시즌 기록과 섞음) · 나이 대비 상한(그 나이 역대 5위 수준을 넘으면 압도적 활약만, 역대 최고는 못 넘음) · 이적: 빅클럽 스카우트(리그 수준을 넘는 선수·돌풍 팀 핵심 선수 우선, 셀링 리그는 시세면 판매, PL 프리미엄), 나라별 성향(튀르키예·사우디·중국·미국·한국·일본·브라질·아르헨티나·멕시코·셀링 리그), 구단 체급별 이적 정원, 브라질 리그 전력 보정(상위권 77 안팎) · 부상: 복귀 직후 OVR 일시 하락 후 매달 회복, 큰 부상 이력이 쌓이면 재발 위험, 유리몸 성향(약 8%) · 은퇴: 소속팀 은퇴로 표시, 자동으로 관전 모드로 이어지고 '은퇴식' 화면(구단별 발자취·트로피·남긴 기록·사람들·여담), 저장 계속 · 경력 탭: 유스는 단계별(U-15·U-18·리저브) 줄, 눌러야 펼침, 연령별 대표팀(U-15·U-18·U-21) · 협상: 구단 수정안 요약을 화면 위에 고정 · 입단 때 합의한 역할 6개월 보장 |
| v80.1 | 계약 만료 결정 화면: 이적센터에서 진행 중이던 거래(구단 협상·개인 협상·메디컬)를 자유 계약 제의로 옮기고(합의한 거래는 바로 이적), 제의가 적으면 수준에 맞는 구단의 자유 계약 제의, '에이전트에게 다른 구단 알아보기'(2회), '1년 쉬기'는 확인 후 진행하고 옛 거래·메디컬 일정 정리 · 실존 선수 시작: 최신 이적시장 구단(예: 발레바 → 맨유)·임대 신분 반영, 등번호 입력, 세계 안의 같은 선수는 내 선수가 대체, 구단 명단에서 고르기 · 리그·컵·대륙 대회 탭과 커리어 홈 순위: 새 시즌 첫 경기 전에는 막 끝난 시즌 · 팀 탭: 개요·일정·결과·스쿼드·시즌 기록 위에서 시즌을 한 번에 고르고(시즌마다 소속 리그 이름), 지난 시즌 개요(순위·성적·그 시즌 감독·구단 랭킹·통계·평점 베스트 11·득점 순위)와 지난 시즌 스쿼드, 과거 순위·감독 승률은 PC에서 작게·옆으로 밀어 이전 기록 · 우승을 확정하는 순간(리그 산술적 확정·컵·대륙 대회 결승) 바로 트로피 · 시즌 결과 칩에 대회 로고·트로피 · 달력: 팔로우하지 않은 대회(예: 골드컵)는 표시 안 함 · 평점: 골·도움 무게를 보정에서 줄이지 않고 AI 선수와 같은 기준(진 경기 2도움 ≈ 7.6) · 내 선수도 구단 기록(최연소·최고령·연속 득점 등)·리그 평점 순위에 포함, 내 선수 탭 '보유 기록'(구단·대표팀, 추월당하면 사라짐) · 부상 결장은 선발·출전 비율 계산에서 제외 · 매각 면담에 '주급을 낮춰 재계약' 선택지 · 약속받은 선발 기회 중 두 경기 연속 부진하면 약속 종료 · 감독대행 빈도 낮춤 · FIFA 랭킹: 국제 대회 결승 3일 뒤 바로 발표 · 위젯: 세로 '맞춤'도 블록 단위·내용이 바뀌면 다시 맞춤, '자동 정렬' 단추 |
| v80 | 로스터 패치: 2025/26 겨울·2026 여름 실제 이적시장 목록(`data_mv26.js`)을 새 게임에 반영 — 여름 기록이 있으면 그것이 최신, 겨울 기록만 있으면 지금 구단과 비교해 다르면 이동, 목록에 있지만 게임에 없는 선수는 구단이 게임에 있을 때만 새로 추가(이동 1381건 · 새 선수 4212명, 기존 저장에는 적용 안 됨) · 실시간 중계 중 선수·구단·감독을 누르면 중계를 접고(일시정지 + '중계로 돌아가기') 이동, 다른 탭(통계·라인업)에서 접었을 때 돌아가기가 안 되던 문제 수정 · 진행 중 새로고침하면 진행 화면이 '[object Object]'로 남고 진행 단추가 사라지던 문제 수정(진행 중 상태를 화면 기억에서 제외) · 스쿼드·시즌 선수 기록 정렬: 이름·포지션·나이 열 추가, 같은 열을 다시 누르면 반대로, 나이는 화면에 보이는 지금 나이 기준 · 시즌 도중 은퇴한 선수의 시즌 기록이 0세·OVR 0으로 남던 문제(직전 기록에서 이어 적음) · 모바일 하단 내비게이션(홈·내 선수·이적센터·내 경기·더보기) |
| v79.9 | 이적: 재제의 기준을 '제의 구단의 기용 계획'으로, 비주전(로테이션·백업·명단 외)은 무리하게 붙잡지 않음, 매각 명단(감독 통보 — 수락: 이번 창 직접 제의 무제한·문의 증가 / 증명 요청 / 거절: 감독 신뢰 하락), 이적 요청 시 감독 면담(설득·이해·갈등), 주급 낮춘 재계약 제안 · 진행 중 시즌에 이미 끝난 리그컵도 표시(컵 탭) · 승부차기 승리 노란 P는 이긴 팀 이름 오른쪽, '연장'은 점수 아래 · 승부차기 티커 양 팀 원(성공 파랑·실축 빨강) · 티커 ×0.5 · 토너먼트 경기 요약에 승점 문구 제거 · 포지션·감독 전술별 패스 성공률과 경기 최고 속도 현실화 |
| v79.8 | 경기 중계를 경기 기록 화면과 통일(점수·득점자·티커·라인업·통계·상대 전적 탭, 끝나면 그대로 경기 기록) · 티커 한 장면씩, 골→도움 붙여서, PK는 반칙자 장면 먼저 · 연장 전·후반·승부차기 키커별 중계 · 경기 중 부상 이벤트(같은 역할 교체, 실제 부상 반영) · PK 허용 반칙 기록·평점(실점 빌미 제공) · 취소된 골 점수 아래 표시 · 선발이면 킥오프 전 '선발 출전 중' · 주의할 선수 포지션 · 골 카드 축소 · 라인업 다크 회색/라이트 초록, 선수 원 OVR, 내 선수 나이·국적·가치, 기회 창출 등 지표 · 역대 상대 전적(최근 경기부터·최근 5경기) · 여름 국가대표 대회 우승이 트로피·특수 카드에서 빠지던 문제(예전 저장 복구) · 카드 꺾쇠 장식이 OVR과 겹치던 문제 · 대회 탭 로고 · 어두운 로고 외곽선 균일 · 이적: 관심 큰 구단 재제의(유망주·주전·핵심), 출전 시간 약속 ±1단계·선수층 상한, 조건별 자물쇠(열림·노랑·빨강) 양방향 |
| v79.7 | 진행·대회 배너·대회 현황·오늘의 경기 위젯도 격자 안으로(다른 위젯처럼 끌어서 옮기기·크기 고르기, PC 진행 기본 5칸), 기본 순서 프로필 → 진행(기존 배치도 한 번 바꿈), 위젯 편집 단추 홈 맨 위 · 모든 화면 '← 뒤로' 단추(탭을 옮길 때마다 직전 화면 기록, 휴대폰 뒤로 버튼과 같음, 새 게임을 열면 기록 초기화) |
| v79.6 | 홈 위젯 v4: 화면 가로 폭 기준 휴대폰 4칸·태블릿 6칸·PC 8칸 모듈 격자(한 칸 정사각, 세로는 반 칸 단위), 자유 늘리기 대신 정해진 크기(가로×세로) 또는 '세로 맞춤'(내용 길이에 맞춰 모듈 단위로)만 고르기, 기기별 크기·기본 배치 따로 저장, 편집 모드에서 위젯 전체를 잡아 끌기(PC 마우스·터치 길게 누르기), 격자 안 상자 접기 해제 · 대회 로고 추가(UCL·UEL·UECL·ACL·리베르타도레스·수다메리카나·CONCACAF 챔피언스컵·월드컵 2026/2030·유로 2028·아시안컵·네이션스리그 등, 각국 1~4부·컵 다수, 총 131개) · 어두운 클럽·대회 로고는 배경 타일 대신 다크 모드에서 흰색 외곽선 |
| v79.5 | 중계 티커 기본 일시정지(다음 버튼·배속 누르면 자동)·내 선수 칸 접기·주의할 선수 평점 기준·경기 종료 요약 · 다른 선수 프로필 순서를 내 프로필과 통일 · 팝업 바운스 제거·애니메이션 통일 · 위젯 v3(자유 격자, 홈에서 끌어서 이동·테두리로 크기, 위젯 추가 목록) · 실존 선수 시작 시 게임 이전 경력 이어 붙임 · 시즌 중 이적 시즌을 한 줄 안에서 위아래로 · 리그 기록 없는 시즌의 구단 빈칸 수정 · 승부차기 P 표시에 카드팩 반짝임이 붙어 화면을 덮던 문제 수정 · 여백 정리 · 대회·리그 로고(58개) 추가, 특별 카드 아래 가운데 대회 로고 |
| v79.4 | 기록 일치: 내 슈팅이 슈팅 맵·시즌 기록에서 빠지던 문제(골 포함) 수정 · 골 표시를 유효 슈팅과 구분 · 새로고침 뒤 그 해 끝난 리그·컵·대륙 대회 경기 기록이 지워지던 문제 수정 · 진행 중 시즌 보기에 이미 끝난 대회 포함 · 내 경기에 상세 기록을 함께 남겨 보관 기록이 없어도 경기 상세·시즌 기록 조회 · 출전·주요 경기 중계를 실시간 티커로(다음 버튼, 팀 색, 해설 확대, 경기 전 소개) · 2D 장면 재현 비활성화(백로그) · 특별 카드 시즌·종류별 1장(뒷면에 횟수·월·경기) · 발급 때 프로필 사진 복사 · 끌어서 스택 넣고 빼기 · 이미지 저장(공유 시트·미리보기) · 재계약 주급 상한이 적용되지 않던 문제 수정 |
| v79.3 | 카드 사진 복사·붙여넣기(위치·확대·배경 지우기 그대로) · 카드 컬렉션 편집 모드(여러 장 선택 → 보관함·스택·사진 올리기/붙여넣기/기본 사진) · 카드 넘기기를 보고 있는 묶음 안에서만 · 특별 카드 시즌별 보기 · 특별 카드 포지션을 시즌 최다/해당 경기/해당 월 기준으로 · 선수 사진을 효과보다 위 레이어로 · 리본을 TOTW·TOTY·FAN 같은 짧은 코드로 · 효과 12종·장식 6종으로 확대 · 내비게이션 바 위쪽 빈 공간 채움 · 라인업 좌우 반전·골키퍼 이름 침범 수정 · 개막 반짝임 효과 삭제 |
| v79.2 | 카드 모양 하나로 고정(위 모서리가 안으로 파인 카드) · 종류는 색·테두리·효과·장식으로만 · 팀 관련 수상 카드에 희미한 팀 엠블럼 · 리본·OVR 겹침 · 작은 카드 사진 가장자리 |
| v79.1 | 홈 위젯 겹침(벽돌 배치 제거 → 고른 간격) · 아이콘 타일 가운데 정렬 · 위젯 끌어서 순서(휴대폰 터치) · 접기 버튼 여백·상자 제목 높이 통일 · 테마 위쪽 막대 규칙이 경기 상세 1위 배지에 번지던 문제 |
| v79 | 평점 척도·MOM · 무실점 이유 · 베스트 11 · 이적료 상한·협상력·조항 · 계층 안정화 · 수상 묶음 · 카드(시즌 경계·레전드 지정·보관함·묶음·디자인) · 재무 추천·일회성 · 부상 예방 · 사진 붙여넣기·배경 · 분할 저장 · 위젯 v2 · 화이트 모드 · 테마 4종 |
| v78 | 활약 평가 기준 몸값·제의·역할·재계약·월간 OVR · 퇴장 뒤 골·연속 골 몰림 · 선수 원 포지션 · 카드 뒷면 · 지난 시즌 경기 상세 검색 · 배너 겹침 |
| v77 | 평점 이유 선수 화면 · 경기 상세 FotMob식(티커·라인업·통계·상대 전적) · 구단 개요 베스트 11·과거 순위·감독 승률 · FotMob 앱 테마 · 중계 팝업 고정·버튼 · 2D 장면 계산·세트피스·자책골 |
| v76 | 평점 이유 칩 · 선택지 팝업 통일 · 글자/배율 −/+ · 홈 위젯 설정 · 화면 구조·새 테마 3종 · 확대 막기 · 퇴장 뒤 교체 수정 · 도전과제 재정리·알림 미루기 · 2D 장면 개선 · 경고 다시보기 제거 · 유스 인원 · 클라우드 8칸 · 경기 중계 탭 · 탭·제목 정리 |
| v75 | 카드: 크게 볼 때 능력치는 3 × 2로 되돌림(컬렉션 작은 카드만 한 줄) · 카드팩 공개 연출의 방사형 빛줄기를 가운데서 은은하게 퍼지는 조명으로 · 3D 카드·카드팩의 구단 엠블럼 흰 배경 제거 · 방사형 줄무늬(리그 우승·발롱도르·이달의 골) 다른 무늬로 교체 · 국가대표 시즌 카드(A매치를 뛴 시즌마다) · 국가대표 특별 카드(A매치 데뷔·첫 골·50/100/150경기·영광의 길) · 경기·기록 카드(이주의 팀·컵 경기 최우수·해트트릭·데뷔골·센추리온·퓨처 스타·셰이프시프터·한 시대의 끝·글로브트로터) · 특별 카드 종류별 보기 · PNG: 글자가 줄바꿈되거나 띠 밖으로 나가던 것 수정 |
| v74 | 출전 시간 요청: 조건부 답이 아무 효과가 없던 것을 실제 조건으로(5주 안에 평점 기준 2번 → 2경기 선발, 진행은 요청 화면·알림) · 이미 주전이면 그 뜻을 명시 · 포지션: 만들 때 주/서브 구분 없이 1~3개를 능숙·가능·미숙으로 · 안 뛰는 자리는 줄고(한 자리에 자리 잡으면 더 빨리) 3시즌(자연스러운 자리 4시즌) 연속 안 뛰면 지움 · 감독의 포지션 구상 사건: 능력치·자리별 OVR·선수층·리그 득점·실점 순위를 보고 다른 자리를 제안(어릴수록·여러 자리를 고를수록·실험형 감독일수록 잦음, 8주/3주/거절) · 사진: 투명 배경 PNG·WebP를 JPEG로 바꿔 검게 채우던 것 수정 · 카드: 시즌 표기, OVR·포지션 간격, 능력치 한 줄, 뒷면 나이, 입단·떠날 때 OVR 줄 삭제, PNG 내보내기(앞·뒷면) · 특별 카드 15종 디자인·눌러서 3D 보기·사진 따로 · 카드팩: 포장지를 밀어 뜯는 연출 + 빛 → 국기 → 포지션 → 엠블럼 → 카드 · 카드·사진 기록은 카드 컬렉션 탭으로 · 선수 앨범(저장 파일 밖 기기 저장소) |
| v73 | 이적: 지난여름 계약 만료·방출 조항 상태가 시즌 내내 남아 재계약 뒤에도 겨울·다음 창의 제의가 자유 이적으로 처리되던 버그 수정 · 보스만 사전 계약은 이적료가 없어 자금 검사를 하지 않음 · 에이전트: 이적시장마다 바뀌는 무작위 명단(이름·국적·별 1~5) · 영역 7개(계약·이적·재무·명성·스폰서·부상·생활)마다 기본 단계와 상한, 상한까지 매달 추가비로 올림 · 해지 위약금 = 남은 기간 수수료의 50% · 업무는 영역 단계가 있어야 켜짐 · 탭: 재무 / 에이전트 / 부상 / 관계 / 성장 / 스토리 / 일지 · 생활 지출·지원 스태프 7단계 (아래 4단계는 하부 리그 주급으로도 쓸 수 있는 값) · 선수단 계층 4단계(팀 리더·영향력 큰·있는·기타) — 모든 구단(커리어·관전), 피라미드 화면, 요청 수락·팬 여론·경기 뒤 분위기·라커룸 사건·재계약 주급·주장 선임에 반영 · 적응도 60 이상이면 향수병, 지금 리그 말을 하면 언어 장벽 사건이 안 나옴 · 선수 현황에 사용 가능 언어 · 카드: 배경 지우기 때 가장자리 테두리까지 지움, 투명 사진은 PNG/WebP로 저장, 눈금자에서 끌어 만드는 가이드 선 |
| v72 | 디자인: 설정을 탭 4개(화면·게임·저장·기타)로 나눔 · 스킨 선택 대신 테마 8종(기본 + 디자인 문서 7종) · 테마마다 라이트·다크 · 강조색·배경색을 직접 고르고 테마·모드마다 따로 기억(기본값 버튼) · 글꼴을 한글 / 영문 본문 / 영문 제목 3칸으로 · 모바일 홈 선수 카드에서 이름이 사진과 겹치던 것 수정, 긴 이름은 글자 크기를 줄임 · 카드 컬렉션 작은 카드 글자 겹침 수정 · 라이트 모드 출전 기록 점 대비 |
| v71 | 이적·임대: 행선지를 지리·리그 단계로 — 지금 리그 나라가 가장 많고, 같은 대륙의 큰 리그(잉글랜드·스페인·독일·이탈리아·프랑스)와 준척급 리그(포르투갈·네덜란드·벨기에·스코틀랜드 등), 국적 나라 순. 해외 하부 리그와 다른 대륙 리그는 거의 오지 않음(다른 대륙은 30세 이상·돈 많은 리그만). 임대는 같은 나라 하부 리그 위주(잉글랜드 2부 유망주면 3·4·5부), 가서 뛸 수 있는 수준의 구단. 이적시장 기간 중에도 임대 제의가 날짜를 두고 도착(23세 이하 · 구단이 임대를 허락하는 역할). 투자형 영입: 21세 이하이고 잠재력이 높으면 지금 OVR보다 위 수준 구단(1부)도 키우려고 제의, 잠재력 차이만큼 제의·관심 빈도 증가. 거래 가로채기·하위 구단 제의도 같은 지리 기준. 카드 컬렉션 화면(메뉴 '카드 컬렉션'): 티어 도감(6티어, 없는 티어는 잠김), 최고 카드, 구단 세트(누르면 그 구단 카드만), 정렬(최신·오래된·OVR·티어), 카드 그리드(누르면 3D 카드), 특별 카드(리그·컵·대륙 우승, 득점왕·올해의 팀·올해의 선수·이달의 선수, 발롱도르 순위). 커리어 홈: 다음 경기 카드(대회·라운드·상대·날짜 + 진행 버튼)를 맨 위에, '고비까지 진행'은 접기, 남은 일정·직전 경기·시즌 진행은 전환 버튼으로 하나씩. 대륙 대회 리그 페이즈 일정에 상대 표시. 가로 스크롤 영역(탭·표·카드 줄 등)은 세로로 끌어도 안 흔들리고 페이지가 스크롤, 페이지 전체가 옆으로 밀리지 않게 |
| v70 | 포지션: 표시용이던 소화 포지션을 경기에 반영 — 모든 선수의 자리 적합도가 포지션 숙련도(0~100) 기준이 되고, 라인업에서 실제로 선 자리는 늘고(아주 가까운 자리도 조금) 안 쓴 자리는 시즌마다 줄며, 한 시즌 대부분을 다른 자리에서 뛰면 주 포지션이 바뀜(뉴스). 내 선수: 생성 화면에서 서브 포지션 최대 2개(능숙·익숙), 감독은 주 포지션·서브 포지션 중 서열이 가장 나은 자리에 세움(기록·평점·라인업·숙련도 모두 그 자리 기준), 다른 자리 4경기 연속이면 '계속 뛸까/돌려 달라고 할까' 선택, 시즌 대부분을 다른 자리에서 뛰면 주 포지션 변경 선택, 출전이 적을 때 새 자리 제안, 능숙한 다른 자리는 많아야 2개(덜 쓴 쪽이 빨리 줄어듦). 주장: 감독 선임·선수단 선거·임시 주장(3~6주)이 실제 완장 — 감독이 웬만해선 빼지 않고 경기마다 동료·팬 관계·명성이 오름, 이적·출전 감소 시 반납, 프로필·라인업 Ⓒ 표시, 계약 '주장단' 조항도 실제 반영(부주장은 임시 주장 우선). 사건 정리: 상대 없는 동료 불화·즉시 주 포지션 변경·효과 없던 주장/10번·가짜 주전 부상·중복 사건 제거, 대신 포지션에 맞는 등번호 제안(실제 번호 변경), 같은 자리 동료의 실제 장기 부상 사건, 대표팀 번호를 포지션 번호로(이미 단 선수는 대회 동안 같은 사람, 지난 대회 번호 유지). 모든 사건 결과에 실제로 바뀐 것(관계·기회·완장·번호·성향 등) 표시. 에이전트 수수료: 구단이 대신 낸 금액이 내 에이전트 남은 수수료를 갚고 남으면 다음 수수료에서 빠짐(협상 화면에 설명). 생성: 국적별 이름 추천, 유니폼 오른쪽 소매 깨짐·긴 이름 수정. AI 사진: 완전 흰 배경(기본), 지난 사진 구도 유지(두 번째 이미지로 첨부), 시즌마다 바뀌는 용품사·디자인·가상 스폰서(직접 입력·실제·없음 선택, ↻ 다른 디자인), 주장이면 완장 |
| v69 | 경기마다 대회 단계 표시: 리그 '8R / 38'·'최종 라운드 (38R)', 컵·리그컵 '16강'·'결승', 대륙 대회 '리그 페이즈 2/8차전'·'16강 1차전'. 지난 경기 목록·다가오는 경기·다음 경기 버튼·관전 모드 날짜별 목록·경기 상세 제목·구단/선수 일정에 모두 적용. 각 대회 마지막 경기는 '최종전'·'마지막 경기'로 표시. 커리어 홈에 '시즌 진행'(리그 진행 라운드·남은 경기·다음 라운드, 컵·리그컵·대륙 대회의 다음 단계 또는 탈락·우승, 시즌 진행률·종료일·남은 날). 관전 모드 홈 사이드 맨 위에 '시즌 진행'(팔로우 리그·대륙 대회·해당 나라 컵). 관전 모드 주간 칸에 'ENG:lcup' 같은 키가 보이던 것 수정. 타이틀 화면: 큰 글자 로고를 엠블럼 + 한 줄 'ROAD TO LEGEND'로 바꾸고 버튼을 주 버튼(전폭)·보조 버튼(2열)으로 정리. 로고: 'R' 사각형 대신 방패 안에 별로 뻗은 길 엠블럼(SVG), 파비콘도 같은 엠블럼 |
| v68 | 관전 모드를 커리어 모드와 같은 세계 축구 기능으로 맞춤(내 선수 메뉴만 없음). 메뉴: 관전(홈·뉴스·일정) + 세계 축구(대회·이적시장·시상·역사·데이터·랭킹·선수·팀)로 커리어와 같은 구성, 데이터센터·파워랭킹·경기 탐색은 '데이터·랭킹' 한 화면. 데이터센터를 누르면 관전 모드 홈으로 돌아가던 오류 수정(허용 화면 목록에서 빠져 있었음). 경기 중계: 내 경기에만 있던 중계(시계·이벤트·실시간 통계·2D 장면)를 모든 경기에서 — 경기 상세 '경기 이벤트'의 '▶ 중계로 보기'(커리어 모드의 남의 경기도). '다음 경기일' 진행 시 커리어 모드처럼 개막·결승·이적시장 개장·마감 전날 멈춤·배너, 결승이 끝나면 경기 상세와 골 장면 모아보기 자동 재생, 큰 소식 알림. 명장면 저장(관전 모드 홈에 목록). 단축키 Space = 다음 경기일, B = 데이터센터. 큰 행사 배너에 'null' 글자가 찍히던 것 수정 |
| v67 | 관전 모드에서 리그 개막일·'바로 시작'을 눌러도 진행되지 않던 문제: 관전 모드 홈의 이적시장 패널과 이적센터 패널의 함수 이름이 같아 내 커리어용 패널이 불려 오류로 멈춤 → 커리어가 아니면 관전 모드 패널을 씀. 글꼴을 Pretendard로(설정에서 SUIT·Wanted Sans·예전 글꼴 선택), 숫자도 같은 글꼴(고정폭 숫자), 로고·첫 화면 제목만 기존 글꼴. 설정 '글꼴·글자': 글꼴, 글자 크기(90~120%, 상자 크기는 그대로), 긴 설명 줄이기(64자 넘는 안내 문구를 한 줄로, 누르면 펼침). 글자 7단계·굵기 4단계(본문 400·라벨 500·강조/버튼 600·제목 700)·간격 4px 단위로 페이지 제목·상자 제목·본문·버튼·칩·표·탭·입력란을 맞춤. 모바일 상자 제목의 금색 막대·배경 띠를 빼고 제목 아래 설명은 다음 줄로. 기존 '화면 크기'는 '화면 배율'로 이름 변경 |
| v66 | 실제 규정·제도 (`rules.js`, `ui_rules.js`). 이적료 세부 조항: 구단 간 합의 이적료에 옵션(공식전 출전 수·리그 우승·챔스 출전, 기본의 10~30%)·분할 지급(1,500만 이상 2~4년)·바이백(23세 이하가 강팀에서 약팀으로, 1.5~2.2배, 2~3년 여름)·셀온(10~20%)이 붙고 거래 카드·이적 기록·이적센터에 표시, 옵션 달성·분할금·셀온 수익은 실제 구단 자금 이동, 바이백은 여름 이적시장에 원소속팀이 발동(구단은 거절 불가, 개인 합의는 선택). 임대 조건부 의무 영입(임대 시즌 공식전 N경기). 워크퍼밋: 잉글랜드 구단 이적에 GBE 점수(최근 2시즌 공식 A매치 비율×FIFA 랭킹 자동 통과, 대표팀·소속 리그 등급×출전 시간·대륙 대회·연령별 대표) 15점 통과·10~14점 예외 심사·미달 시 구단 대부분 철회·서명 불가. 스페인 비EU 3명(코토누 협정 국가 제외, EU 여권 있으면 해당 없음), 라리가 샐러리캡 초과 구단은 등록 불가. 유럽대회 명단: 9월·2월 등록에서 역할에 따라 A명단(25인) 제외 가능, 21세 이하 구단 2년 이상은 B명단, 겨울 신규 등록 3명. 국내 컵: 같은 시즌 다른 구단으로 출전했으면 같은 나라 컵 출전 불가. 이중국적: 혈통 자격 국가(나라별 확률), 18세까지 가족 국적 한 번 등록, 여권 받기(EU 자격), FIFA 2020 규정으로 대표팀 한 번 변경, 협회의 제안 사건. 해외 적응: 다른 나라 이적 시 적응도(언어 유사도·같은 국적·같은 언어 동료·나이), 70 미만이면 경기 평점 최대 -0.35, 매달 상승, 언어 수업 3단계(월 비용·언어 진도), 언어 유창해지면 이후 같은 언어권 쉽게 적응, 향수병 사건. 시상: 리그 이달의 선수(한 시즌 1~2회 수준)·이달의 골, 선수협회 올해의 선수·영플레이어(PFA·AFE·AIC·VDV·UNFP), 리그 팬 선정 올해의 선수. 구단 재정 규정(PSR·UEFA 스쿼드 비용·라리가 한도): 적자·급여 비율로 단계, 위반 위험 구단은 영입 자금 제한, 내 구단이 위반 위험이면 5·6월에 매각 검토(요구 이적료↓·관심↑)와 단장 면담 사건. 관계·성장 탭에 '국적·대표팀'·'해외 적응', 이적센터에 '규정·조항'. AI 사진: API 키 없이 '프롬프트 복사'로 Gemini 앱에서 만들어 올리는 경로 |
| v65 | 새로고침하면 처음 화면으로 가던 것: 보던 화면·탭(내 선수 하위 탭, 구단·데이터 화면 선택 등)·스크롤 위치를 이 기기에 적어 두고 다시 열 때 되살림(같은 커리어일 때만, 설정 화면 포함). AI 프로필 사진(Google Gemini Nano Banana): 설정에 API 키(이 기기에만 저장)·모델(Nano Banana 2.1 / Pro)·제안 켜기, 사진 메뉴·사진 기록에 'AI로 만들기'. 직접 올린 사진을 기준 얼굴로(1024px 보관, AI 사진은 기준이 되지 않음) 지금 나이·구단(시즌 유니폼, 엠블럼·스폰서 넣기/빼기)·포지션·등번호를 반영, 옷(홈·원정·대표팀·훈련복·정장)·배경(스튜디오·경기장·훈련장)·표정·화질·추가 요청 선택. 결과는 미리 보고 '이 사진 쓰기'(원형 자르기 → 사진 기록에 그때 나이·구단으로 남음)·다시 만들기·내려받기. 이적·새 시즌 뒤 아직 안 만들었으면 알림 할 일에 'AI 프로필 사진(새 구단/새 시즌)'(이번 시즌 넘기기 가능) |
| v64 | 저장 파일(.json)을 항목마다 줄을 바꾸고 들여써서 편집기에서 구분되게 함(맨 위 항목, 세계 데이터 항목, 구단·선수 기록·경기 기록·시즌 보관은 한 줄에 하나, 크기 약 2% 증가). '압축 파일로 내보내기 (.json.gz)' 추가(같은 내용, 약 3분의 1 크기, 불러오기에서 그대로 열림). 사진 기록에 프로필용 원형 사진(512px)을 최근 12장까지 보관해, 클라우드 없이 저장 파일로 옮겨도 예전 사진으로 되돌릴 때 선명함(그 전에는 112px 썸네일). 모바일 설정 화면에서 로고 넣기 상자의 버튼이 화면 밖으로 나가던 것 수정(다른 곳의 같은 이름 스타일이 덮어씀) |
| v63 | 휴대폰에서 큰 클라우드 세이브(압축 50MB 이상)를 받은 뒤 적용 단계에서 탭이 다시 열리던 문제 수정. 원인: 받기·적용하는 동안 지금 하던 게임이 메모리에 그대로 남아 두 커리어가 동시에 올라갔고, 적용 단계에서 선수 기록 전체(수백 MB 세이브면 100MB 이상)를 한 문자열로 만들어 기기에 썼음. 수정: 불러오기를 시작하면 지금 게임을 메모리에서 내리고 '불러오는 중' 화면(받는 중 %·기기에 정리하는 중·경기 기록 저장 중·선수 기록 저장 중·마무리 중)으로 바꿈, 선수 기록은 약 4MB 조각으로 기기에 저장(평소 저장도 같은 방식, 새 조각을 다 쓴 뒤 바꿔 중간에 멈춰도 이전 기록 유지), 이전 기기 기록은 키 목록으로 정리, 받기·읽기 실패 시 새로고침해 기기 저장으로 돌아감, 적용 중 멈추면 다음 실행에서 안내. 저장 파일 불러오기도 같은 흐름(파일 이름·크기 확인 후 읽기) |
| v62 | 이적센터 탭: 내 선수 옆 메뉴로 독립. 맨 위 요약(이적시장 상태·다음 개장, 시장 가치, 계약 만료·남은 기간, 주급, 바이아웃, 구단 신뢰, 진행 중인 거래 수, 관심 구단 수), 재계약 직후·임대 중 안내, 이적 제의·협상(구단 간 협상·개인 협상·메디컬·직접 제의·지난 거래), 도착한 재계약 제안, 나를 지켜보는 구단·문의, 구단에 요청(재계약·처우 개선·이적 요청·임대 요청)과 요청 기록, 시장 가치 추이·이적 기록. 내 구단의 '이적' 하위 탭과 이적 관련 요청, 에이전트 탭의 관심 구단을 이적센터로 옮김. 알림·할 일·단축키 T·'어디서 보나요?'도 이적센터로 연결. 저장: 클라우드·파일 저장을 한 문자열로 만들지 않고 항목별 JSON 조각으로 바로 압축, 불러올 때 받는 대로 압축을 풀며 항목 하나씩 읽음(예전에는 압축을 푼 전체를 한 문자열로 만든 뒤 읽어 큰 저장에서 메모리 부족으로 탭이 다시 열림). 예전 형식 클라우드 저장도 같은 방식으로 읽음. 불러오기 버튼에 받는 중 %·적용하는 중 표시, 슬롯에 압축 전 크기·조각 수 표시. 저장 파일 불러오기에서 .json.gz도 받음. 내보내기·클라우드에서 피로 기록 제외. 시장 가치 그래프 축 글자 잘림 수정 |
| v61 | 평점: 교체로 짧게 뛰어도 기준점이 거의 같고(6.25~6.30), 쌓은 기록(플러스)은 √(90/출전 분)배·최대 1.5배(15분 미만 1.25배)로 늘려 90분 환산 쪽으로 보정, 실수는 그대로, 10분 미만은 평점 없음(골·도움이면 예외), 35분 이하 교체로 골·도움+지지 않으면 +0.1. 평가(성장·구단 신뢰·시장 평가·역할·대표팀 선발)는 출전 시간 가중 평균 평점(분/90, 최소 0.35)으로, 경기별 신뢰 변화도 60분 미만이면 비례 축소. 나이: 29세부터 활약은 하락을 막는 정도(순증가 최대 +0.3), 재능 한계 상승은 28세까지, 재계약은 31세부터 계약 1년 남았을 때만·주급 동결~삭감·연장 기간 30세 2년·33세 1년, 다른 구단 제의 주급도 31세 이상은 지금보다 낮을 수 있음. 부상: 경기 부상 확률 상향(90분당 1.05%)과 훈련 중 부상(하루 단위, 피로·체질·나이) 추가, 10일 이상 부상이면 치료 선택(전문 재활 센터 −15% · 해외 최고 병원 −30%·재발 위험 감소), 의료팀 등급이 부상 확률·결장 기간·재발 누적을 줄임, 부상 관리 칸(이력·후유증). 지출: 지원 스태프·생활 지출을 기본·고급·최고급 등급으로 골라 계약(비용 1·2.6·6.5배, 효과 1·1.6·2.3배). 저장: 클라우드 압축본이 40MB를 넘으면 조각으로 나눠 올리고 이어 붙여 불러옴(50MB 제한 오류 해결). 카드: 모서리가 둥글게 깎인 두께(가운데가 가장 넓고 앞뒤로 갈수록 안쪽, 조각별 밝기), 사진 편집에 사람 실루엣 가이드(상반신·어깨·얼굴), 사진 기록에 카드용 900px 사진 보관. 무소속 선수(포그바·산초 등)·린가드가 없는 예전 저장에 보충. 스킨 6종(엠버·틸·로즈·슬레이트·레전드 골드·민트) 추가, 다크·화이트·기기 설정. 모바일 협상 창: 본문만 스크롤하고 버튼 줄은 화면 아래 고정. 화면 정리: 내 선수 탭 6→4(프로필·계약·재정·관계·성장·스토리·일지), 데이터센터·파워랭킹·경기 탐색을 '데이터·랭킹' 한 메뉴로, '어디서 보나요?' 안내 화면. 은퇴 후 진로: 에이전트와 준비한 단계·코칭스태프 조항·명성 등급으로 진로가 정해지고 은퇴 화면에 표시 |
| v60 | 재계약: 다른 구단 제의처럼 이적 센터에 '재계약' 거래로 오고 개인 협상(현재 계약 조항에서 출발, 바이아웃은 올리는 쪽)으로 서명 — 내 요청·에이전트·구단 방어용·계약 만료 전 모두 같은 흐름, 재계약할 이유(계약 2년 이하·위상 상승·몸값 60% 이상 상승·방어용)가 없으면 거절, 서명 후 4개월은 다시 불가, 제시 주급은 지금 주급 +4~12% 또는 시장 수준(최대 +45%), 서명 후 330일 동안 다른 구단 제의는 요구액 2.1배(압도적 금액·바이아웃만), 진행 중 협상은 내 구단이 거절, 메디컬까지 간 구단은 관계 악화, 이적하면 예전 구단의 재계약 요청·제안은 무효(수락해도 적용 안 됨). 재계약 직후 이적 요청서·언론 플레이·직접 제의는 구단 신뢰·감독·팬 악화 4배 + 명성 하락. 이적 제의: 구단 자금(보유 자금×0.65 + 연 수입×0.32) 안에서만 — 돈 없는 구단은 제의·관심 없음, 주급은 지금 주급 기준(+2~30%, 구단 급여 수준 상한), 관심·제의 구단은 활약·수상·명성을 반영한 평가로(OVR만이 아니라), 거절·결렬된 구단은 5~11개월 다시 오지 않고 관심이 식음, 겨울은 주축 판매 요구액 1.3배·즉시 전력 웃돈, 이적 센터에 여름/겨울 성격 표시, 겨울 제의 요약 선택 화면 제거(1월 동안 하나씩 도착). FIFA: 이미 두 구단에서 뛰었어도 이적·등록은 되고 다음 7월 1일까지 새 구단 공식 경기만 출전 불가. 시즌이 바뀌어도 진행 중인 메디컬·발표 일정 유지. 역할: 직전·이번 시즌 평점·출전·수상을 OVR 가산으로 서열에 반영(리그 베스트가 갑자기 백업이 되지 않게), 출전 시간 요청도 같은 기준. 성장: 23세 이후에도 리그 수준을 반영한 활약만큼 OVR·재능 한계 상승, 꾸준히 잘하면 노쇠도 늦게. 올해의 팀은 리그 베스트 XI에 든 경우만(내 선수도 XI 후보). AI 선수: 다른 포지션 정보가 없으면 2~3개 소화 포지션 표시. 발롱도르: (클럽 활약 × 무대 가중치 빅5 1.5~2.0·유럽 1부 1.0~1.2·비유럽 0.45~0.7·2부 이하 0.35~0.55) + 우승 트로피 + 월드컵·유로 보너스(가중치 없음) − 퇴장, 시상·역사에서 행을 누르면 시즌 기록·무대·팀 성과·개인 수상·점수 내역. 골든보이: 실제로 뛴 무대 수준을 곱하고 구단은 원소속으로 표시. 명성 등급: 유망주 트랙(유소년~골든보이급 유망주)·성인 트랙(무명 선수~레전드), 33세(GK 36세) 이상 '베테랑'·'노련한'. 구단 레전드 20명 제한 해제·검색 표시와 같은 계산. 재정: 주급·스폰서·에이전트·지원 스태프·생활 지출 매달 1일, 출전·승리·득점·도움·무실점 수당은 경기마다, 월별 가계부(누르면 내역), 내 계약 세부 조항, 에이전트 광고는 능력·명성에 따라 성공/실패하고 스폰서 탭에 계약으로 남음. 금액 입력 단위 선택(만원/억원 등)과 실제 금액 표시. 이적 기록: 불러온 세이브는 선수 이동 기록으로 복원. 대회 > 선수 기록에 지난 시즌 내 기록 포함. 새 시즌 첫 경기 전에는 대회·프로필이 막 끝난 시즌을 기본으로. 다음 경기 목록에 대회별 시즌 마지막 경기 표시. 사건에서 에이전트·연봉 재협상·고정급 인상·스폰서 선택지 제거. 카드: 새 시즌·임대 복귀에도 발급, 카드 사진은 그 구단·나이의 사진. 사진 기록의 나이·구단 직접 수정 |
| v59 | 에이전트: 이적할 때만이 아니라 상시 업무 — 재계약·처우 개선 대리 협상(120일마다), 광고·용품·초상권 계약(90일마다), 부상 관리(재활 단축), 은퇴 후 진로 설계(29세부터), 자동 업무로 계약서 검토(개인 협상 허용 폭↑)·세무(시즌 순수입↑)·언론 대응(명성 하락 40% 감소)·생활 정착(해외 이적 사기 +6), 에이전트 탭 '에이전트 업무' 칸. AI 감독: 부진한 주전은 폼 좋은 백업·로테이션으로 교체(감독마다 반응 속도 0.6~1.4배, 출전이 적고 폼이 좋은 선수 가산), 교체는 능력·폼·경기 상황(지고 있으면 공격수, 이기고 있으면 수비·미드)·휴식으로 고르고, 나가는 선수는 폼·경고·누적 출전·나이로. 임대: 직접 제의·역제의에서 완전 이적/임대 선택, 임대 개인 협상은 이적과 다른 항목(역할·출전 비전, 임대 구단 주급 부담 %, 자진 주급 삭감, 출전·승리·골·도움 보너스, 완전 이적 옵션·의무와 미리 정한 이적료·주급·계약 기간), 원소속 구단 동의(원소속 부담 상한: 21세 이하 70%·백업 50%·그 외 30%), 내가 삭감하지 않는 한 받는 주급 총액은 그대로, 시즌 끝 완전 이적 조항 발동(의무는 자동, 옵션은 활약 보고), 임대 중 다른 구단 제의는 원소속 구단과 협상·성사 시 조기 복귀 보상, 경력·시즌별 기록에 '임대' 표시(복귀 뒤에도), FIFA 등록(시즌당 3개 구단·공식 경기 2개 구단). 개인 협상: 구단이 한쪽을 받는 대신 다른 쪽을 깎는 트레이드오프, 같은 요구를 버티면 양보 폭 증가, 기본 제안과 같은 조건이 '주급 차이'로 거절되던 문제(기본 제안 대비 비용으로 판단), 아주 작은 차이는 수락, 경쟁 구단이 많을수록 허용 폭 증가, 구단마다 주급·보너스·충성 보너스가 다르게, 21세 이하는 해마다 인상 조항 기본 포함·비용 낮게, 골 보너스 0 + 클린시트 보너스 같은 조합 수락. 메디컬은 구속력 없음 — 최종 서명 전 다른 구단 선택 가능(메디컬까지 간 구단과 관계 악화·1년 반 제의 없음), 최종 확정 연기(최대 2번, 5~7일). 카드: 레전드 시즌은 발롱도르 3위 안·올해의 팀·MVP·득점왕 또는 우승+20경기·평점 7.0 이상일 때만. 나이 상대 평가: 성장·경기 흐름·구단 신뢰의 기대 평점을 나이로 낮춤(18세 −0.4 ~ 23세 −0.04), 21세 이하 1군 리그 500분 이상이면 신뢰 가산. 유스·리저브: U-12·U-15·U-18(유스 계약 나이별)·리저브(2군, 18세 이상 유스와 1군 선수) 구분, 1군 선수는 스쿼드 외 또는 출전이 적은 로테이션, 1군 명단 제외가 이어진 백업·주전만 리저브 경기에 나가고(나이 무관), 안 뛰는 유스·리저브 경기는 일정·결과에서 뺌. 진행: '시즌 끝까지'는 이번 시즌 내 마지막 경기까지(휴식기·여름 이적시장은 '1주 진행'·고비 버튼, 한 번에 넘기려면 '시즌 끝까지 (7. 31.)'). 알림: 받은 소식을 맨 위에 고정하지 않고 날짜순, 항목마다 ×로 삭제·'모두 삭제'. 화면: '같은 자리 경쟁' 문구 제거, PC 프로필 순서(요약 프로필·능력치·이적 가치·시즌별 기록·경기 통계·히트맵/슛맵·시즌 성적), 히트맵 아래에 슈팅 요약·필터(빈 공간 제거) |
| v58 | 데이터센터 슈팅 지도·허용 슈팅 지도에 유형 필터(결과·상황·부위·위치·xG/1대1, 묶음끼리 함께 적용, 공용 `U.shotFilt` — 선수 프로필 슈팅 맵도 같은 필터), 오픈 플레이 필터가 엔진 값('일반 플레이')과 어긋나던 문제. 여름 '커리어 결정' 화면 없이: 계약이 남아 있으면 시즌이 바뀌는 날 자동 잔류(임대 복귀·프로 계약 자동, 사전 계약·합의한 이적은 그대로 진행), 그때 있던 제의는 이적시장이 닫힐 때까지 날짜를 두고 이적 센터로 하나씩 도착(25%는 마감 직전), 구단의 계약 연장 제안은 내 구단 > 요청·현황의 제안으로. 결정 화면은 계약 만료·방출·무소속일 때만. 계약 마지막 해 2~5월에 구단이 재계약 여부를 먼저 알림(제안 또는 자유 이적 예고). 마감 4일 전부터 제의 2.4배, 막판 제의는 조금 더 큰 구단에서. 에이전트 이적 추진 요청(상위·비슷·출전 우선) 제거 — 에이전트가 있으면 제의 약 35%+인맥×12% 증가, 개인 협상에서 구단 인내심·양보 폭 증가(에이전트 탭에 표시). 진행: 경기 연출(단계별·자동·빠르게·즉시) 선택 제거, '고비까지 진행'(이적시장 개막·마감 전날, A매치 기간 전, 큰 대회 개막 전, 대륙 대회 결승 전) 버튼. 예전 커리어 모드 시작 버튼 제거(새 커리어 = 월드 커리어, 예전 저장은 이어하기만), 예전 모드 전용 설정은 그 저장일 때만. 포지션: 왼쪽·오른쪽 윙백(LWB·RWB) 추가(능력치 가중·선수층·성향), 숙련도 새로 생성(주 포지션 포함 보통 2~3개, 많아야 4개, 주로 뛰는 사이드, 약발 4성 이상·양발은 반대편, 3%만 멀티 플레이어, 능력치가 안 맞으면 한 단계 낮춤), 단계 자연스러움·능숙·가능·미숙(불투명도 100·80·60·40%, 불가는 표시 안 함), 주 포지션은 금색, 글자 목록은 빼고 그림에만. 사진: 프로필 사진 자르기 원이 쐐기 모양으로 깨지던 문제, 프로필 사진 512px로·원본(긴 변 1400px) 보관, 카드 사진 3배 해상도 저장, 흰색·단색 배경 지우기(가장자리에서 채우기·경계 부드럽게, 세기 조절, 투명 WebP/PNG). 편의: 스킨 7종(차콜·미드나이트·피치 그린·로열 퍼플·레드·아이스 블루·OLED 블랙), 화면 크기(90~120%), 단축키 T 이적 센터·C 선수 카드·M 알림·P 내 프로필·B 데이터센터, 이적 센터 '마감 직전' 표시, 무소속 선수 표가 휴대폰에서 화면 밖으로 넘치던 문제 |
| v57 | 시즌 중 이적 기록: 경기마다 뛴 구단을 남겨 시즌 기록·경력 표를 구단별로 나눔(브리스톨 시티 → 셀틱 → 울버햄튼이면 세 줄), 팀 우승은 그 구단에서 뛴 경기로만 판정, 시즌 수상·리그 순위는 시즌을 치른 리그 기준(승격한 팀이 다음 시즌 리그 '올해의 팀'·0위로 나오던 문제), 구단별 순위 표시. 이적한 이적시장에는 구단이 추진하는 임대 말고 새 제의·직접 제의·수락 불가. 개인 협상 FM식 개편(`neg.js`·`ui_neg.js`): 약속(출전 시간·선호 포지션·주장단·보강)·기본 조건(주급·기간·합류 시점·등번호)·보너스(충성 보너스·에이전트 수수료·출전/미출전 수당·득점/도움/무실점·시즌 득점 달성·올해의 팀·승격/잔류·우승·대륙 대회 진출)·부대 조항(바이아웃과 적용 대상·강등/승격 실패 방출 조항·셀온·연간 인상·최고 주급자 대우·출전/A매치 후 인상·승격 인상/강등 삭감·구단 선택 연장·출전 자동 연장·승격 자동 연장·은퇴 후 코치·1년 내 이적 불가) 전부 직접 입력·선택, 구단 기본안부터 시작, 현재 계약·구단 안·내 요구 비교, 수정안은 바뀐 항목을 빨간색과 이전 요구(취소선)로 표시, 인내심은 초록→빨강 막대(횟수 비공개), 합의 후 수정 불가, 구단 판단은 재정·같은 포지션 선수층·나를 원하는 정도·인내심. 계약 조항은 실제로 작동(시즌 끝 수당·보너스 지급, 주급 인상·삭감, 자동 연장, 강등·승격 실패 방출, 셀온 수령, 1년 내 판매 불가). 이적 일정: 합의 → 메디컬(2~4일 뒤) → 공식 발표(1~3일 뒤), 진행 중에는 다른 거래 보류. 받은 소식: 이적·재계약·카드 소식은 진행을 멈추고 확인 창을 띄움(누르면 해당 화면으로), 알림 센터 '받은 소식'에서 다시 이동, 부상·징계·검토 중 같은 상태 안내는 ! 표시에서 제외, 관심 구단 소식은 누르거나 에이전트 탭을 열면 확인 처리. 선수 카드: 입단·이적할 때마다 발급(떠날 때 능력치 보관, 뒷면은 그 구단에서의 기록·우승·수상), 카드마다 사진 편집(지금 사진·사진 기록·새 사진, 위치·확대·밝기·흑백), 두께·베벨 외곽선·각도에 따른 반사·홀로그램, 국기·엠블럼 확대, 카드 전용 글꼴(Anton, 파일 포함). 모바일: 홈 화면 보조 상자를 처음에 접어 두고(펼치면 기억) 상자 머리에 구분 띠, 홈 상단 구단·나이 줄바꿈, 진행 설정 버튼 줄 |
| v56 | 이적 협상 개편(`tx.js`·`ui_tx.js`): 이적시장 기간 중에도 제의가 수시로 도착(마감일 근처 증가, 다른 구단 가로채기)하고 내가 먼저 구단에 제의 가능(이적시장마다 3곳, 구단 신뢰 −2). 단계는 구단 간 협상(요구액·상한·제의 기록, 1~3일마다 한 차례, 에이전트가 있으면 요구액 표시) → 개인 협상(역할·주급·기간·계약금·성과 보너스·바이아웃·등번호·전담 키커·초상권·강등 조항, 인내심·잠긴 조건·수정안) → 메디컬 → 이적. 내 구단이 거절하면 이적 요청서(구단 신뢰 −15, 요구액 10~20% 인하)·언론 플레이(구단 신뢰 −25, 60% 요구액 18~30% 인하·40% 역효과) 각 1회. 큰 제의에는 구단이 조건을 올린 재계약을 먼저 제안(방어적 재계약), 요구액 이상이면 핵심 선수도 판매. 바이아웃 금액 이상 제의는 내 구단을 거치지 않고 바로 개인 협상, 계약 만료 6개월 전부터 사전 계약(자유 이적). 이적 강행(48%) 제거 — 구단 동의 없는 제의는 '구단 거절'. 구단 신뢰(구단별)와 감독 신뢰 분리(KPI 둘 다 표시, 재계약·요청·시즌 평가·이적 요청에 각각 반영, 새 감독은 구단 신뢰를 일부 이어받음). 계약 조건 반영: 계약금·성과 보너스·초상권 수입(시즌 끝), 바이아웃(스페인은 필수), 강등 조항(강등 시 자유 이적), 전담 키커(PK·프리킥). 선수 카드(`ui_card.js`): 지금 카드와 지난 시즌 카드, 끌기·터치로 3D 회전(관성·앞뒤 면 정렬)·기울기·빛 반사, 등급 6종(브론즈·실버·골드·레어 골드·엘리트·시즌 베스트), 앞면 OVR·포지션·국기·엠블럼·사진(그 시즌 사진 기록)·6개 대분류, 뒷면 시즌 기록·우승·수상·이적 가치, 시즌 결산의 카드팩 열기 연출, 내 선수 > 경력의 카드 모음·프로필 '선수 카드' 버튼. 새 선수 시작 역할(자동·뛰어난 유망주·평범한 유망주·백업·주전·핵심): 고른 구단의 같은 포지션 순번에 맞춰 시작 OVR·잠재력을 정함. 선수 프로필(PC): 시즌별 기록을 이적 가치 그래프 위로. 용어 정리: 기대 득점(xG)·기대 어시스트(xA)·유효 슈팅 기대 득점(xGOT)·결정적 기회·패스 성공·롱패스 성공·그라운드 경합·공중볼 경합·수비 활동·파울 유도·볼 소유권 상실·상대 박스 안 터치·슈팅 블록·실점 방지·미출전·90분당 활동량·최고 속도 등 |
| v55 | 다시보기: 득점자가 슈팅 지점으로 곧장 달려가 오프사이드 위치에 서 있던 문제(오프사이드 라인 안쪽에서 기다렸다가 패스가 나오면 침투, 장면 속 오프사이드 위치 비율 29% → 2~6%), 공과 먼 선수도 제자리에 멈춰 있지 않게 짧게 움직임, 시작 직후 정지 1초 생략, 연출 중 공격 팀 패스가 가로채이는 일 줄이고 시도 횟수를 늘려 재현 성공률 상승. 직접 프리킥 골(프리킥 전담일수록, 전체 골의 2~3%) — 경기 상세·슈팅 맵 표시, 프로필 슈팅 필터(직접 프리킥·크로스에서), 데이터센터 득점 루트, 벽을 넘기는 다시보기. 키 패스 종류(크로스·컷백·스루패스·짧은 패스·코너킥/프리킥 크로스) → 데이터센터 크로스 득점 비중·오픈 플레이 크로스 득점·직접 프리킥 득점·크로스 슈팅 득점률, 선수 크로스 도움. 연장전: 녹아웃 경기가 비기면(2차전은 합계) 연장 30분 → 승부차기 (리그컵은 결승 전까지, 남미 대회 2차전은 바로 승부차기), 연장 골 91~120분 표시, 중계 120분, 결과 목록에 '연장'·승부차기 승자 팀 옆 P. 대표팀: A매치 기간·대회 시작마다 최근 소속팀 평점·출전 비중으로 다시 선발(발탁·제외 소식), 대표팀 명단도 선수 흐름 반영, 매치데이 명단 규정(월드컵·유로 26명 전원, 아시안컵·코파·네이션스컵·예선·네이션스리그·친선전 23명 — 밖이면 '명단 제외'), 메이저 대회에서도 교체 출전. 포지션 숙련도: 능숙·익숙·미숙을 진하기로 구분, 실제로 선 자리에서 뛴 시간·평점만큼 익숙해짐(단계가 오르면 소식), 기본 포지션을 익숙하지 않은 자리로 바꾸면 적응할 때까지 OVR 최대 −6. 큰 행사: 내 리그·팔로우한 리그, 내 대회·팔로우한 대회만, 설정에서 끄고 켜기, 결승이 끝나면 경기 상세와 골 장면 모아보기 자동 재생(설정). 에이전트: 계약 기간(6개월·1~3시즌)을 골라 비용을 선납(길수록 최대 10% 할인), 수수료 깎기 협상(명성·기간에 따라 수락, 두 번 거절하면 30일 협상 불가), 연장, 해지는 두 번 눌러 확인(낸 비용은 돌려받지 못하고 기간 안에 다시 맺으면 추가 비용 없음), 만료 알림. 지원 스태프·생활 항목은 이번 시즌 비용을 이미 냈으면 껐다 켜도 다시 내지 않음(켰다 끌 때마다 돈만 빠지던 문제). AI 이적: 포지션 인원과 주전 수준을 보고 사고(주전보다 나은 선수 우선, 이미 넘치는 자리는 덜), 팔거나 임대 보낼 때 골키퍼 2·수비 6·미드 5·공격 4명은 남김. 내 선수: 데려온 첫 시즌은 최소 백업, 스쿼드 외로 거의 못 뛰면 이적시장에서 구단이 임대 추진(임대 제안) |
| v54 | 슈팅 맵: 원을 누르면(가장 가까운 슈팅을 골라 작은 원도 누르기 쉬움) 선택 원이 그 자리로 옮겨 간 뒤 골문 도착 지점까지 선이 뻗어 나감, 슛 유형·상황·결과(골·선방됨·막힘·빗나감·골대)·수비 압박·거리·키 패스·1대1/빅 찬스, 골문 그림에 도착 위치, xG·xGOT, ‹ ›·방향키 앞뒤, 장면 다시보기 — 경기 상세·선수 프로필·데이터센터 공용. 원 크기 축소. xG 모델 재작성: 거리·두 골대가 이루는 각도·발/헤더·약발·수비 압박·1대1·역습·직접 프리킥을 로지스틱 함수로(같은 위치·조건 = 같은 값), 골은 xG에 비례해 위치를 고름, 페널티킥 0.79. xGOT = xG + 골문 도착 위치(구석일수록 높음). 내 경기 기록(커리어 기록)과 경기 상세·선수 프로필 기록 일치: 내가 뛴 경기는 기록의 슈팅·패스·드리블·경합·태클·키 패스 등을 그대로 쓰고 차이는 동료가 흡수(팀 합계 유지), 지난 시즌은 기록에 남은 값(슈팅·xG·드리블·키 패스 등)만 맞춤. 커리어 기록의 '볼 경합 성공' → '지상 볼 경합 성공'(공중볼은 따로). 데이터센터: 팀 검색(구단·국가대표), 대륙 클럽 대회·국내 컵·국가대항전 범위, 수비 탭 허용 슈팅 지도. 에이전트 6명 중 선택(협상·인맥·미디어·구단 관계 능력과 수수료가 다름: 제안 수·관심 구단 공개 범위·협상 여지·재계약 주급·문의 성공률·소문 새는 확률·스폰서 제안·명성에 반영). 프로필 사진 기록(바꿀 때마다 나이·소속과 함께, 내 선수 > 경력 · 사진 메뉴), 클라우드 로그인 시 원본을 계정에 보관해 다른 기기에서 되돌리기. 수정: 관심 구단 알림이 보이지 않는 구단까지 세어 느낌표가 계속 뜨던 문제(새로 생기거나 단계가 오른 구단만, 에이전트 탭을 열면 확인), 챔스 개막·결승 배너의 떠다니는 별 → 뒤쪽 큰 앰비언트 빛 |
| v53 | 새 탭 '데이터센터'(세계 축구): 리그·팀을 골라 FM 데이터센터처럼 — 개요(리그 백분위 레이더, 리그 평균과 비교한 자동 코멘트, 공수 사분면), 공격(득점 루트 도넛·리그 평균 대비, 슈팅 지도·xG 크기, 시간대별 득점·실점, 팀 내 득점·xG 순위, 슈팅 대비 결정력 사분면), 수비(실점 경로, 압박 PPDA×허용 xG 사분면, 태클·가로채기·경합 성공률 순위), 빌드업(점유×패스 정확도, 키 패스·xA·라인 브레이킹·드리블), 체력(누가 가장 많이 뛰나·누가 가장 빠른가·스프린트, 활동량×질주 사분면), 선수(가로·세로 지표를 고르는 산점도, 정렬 표, 팀/리그 전체), 리그 비교(팀 사분면·백분위 열지도 표). 모든 점·막대·꼭짓점에 마우스를 올리면(터치) 값. 새 탭 '내 구단'(내 커리어): 역할·계약·주급·구단 신뢰·감독 평가·구단 자금, 감독·구단 요청 — 출전 시간 요구·포지션 변경 상담·불만 표출(그 자리에서 답), 재계약·처우 개선·포지션 보강·이적·임대 요청(3~9일 검토 뒤 알림), 등번호 변경. 보강을 받아들이면 이적시장이 열려 있을 때(닫혀 있으면 다음 이적시장 첫날) 실제로 그 포지션 선수를 영입하고, 거절당한 뒤 120일 안의 불만 표출은 불이익 없음. 포지션별 선수층(보강 필요 표시), 팀 데이터. 큰 행사 자동 멈춤 — '다음 경기' 진행 중 이적시장 개장·마감일, 리그 개막·최종 라운드, 챔스·유로파 개막·결승, 월드컵·유로·코파(우리 나라가 나가는 다른 대륙 대회 포함) 개막·결승 전날에 멈추고 대회 테마 연출 배너(날짜를 골라 넘어갈 때는 멈추지 않음). 경기 상세·중계·대회 경기 목록 팝업에 대회 테마 조명(챔스 파랑·유로파 주황·월드컵 금색 등). 뒤로 가기: 팝업에서 선수·팀 이름을 누르면 팝업을 닫고 그 화면으로, 뒤로 가기(앱 버튼·브라우저·휴대폰)로 보던 탭까지 팝업을 되살림, 중계에서 이름을 누르면 중계가 접혔다가 뒤로 가기로 다시 펼쳐짐, 첫 화면에서는 한 번 더 눌러야 나감. 수정: 다시보기에서 기록된 도움 선수가 아닌 선수가 패스하던 장면(득점자는 기록된 도움 선수에게서 받은 뒤에만 슈팅, 맞지 않으면 단순 재현), 다시보기 원 크기를 실제 비율로 줄이고 공에 빛·공 가진 선수 흰 테·받을 선수 점선·이름표 맨 위, 선발에서 골키퍼가 아닌 선수가 골문에 서거나 센터백이 최전방에 서던 문제(골키퍼 자리 고정·같은 계열 우선·대표팀 명단 포지션 균형), 이적 가치 그래프의 급등락(남은 일정까지 넣어 계산하던 출전 비중·첫 몇 경기 평점 과대 반영, 시즌 끝 가치를 그 시즌 8월에 찍던 것) |
| v52 | 수정: 선택지(대화·사건) 팝업을 고르면 팝업이 저절로 사라지거나 게임 창이 닫히던 문제 — 팝업이 닫힐 때마다 브라우저 '뒤로'(history.back)를 불렀는데, 다음 팝업이 같은 순간 열리면 방문 기록 수가 어긋나 다음 '뒤로'가 고른 팝업을 닫거나 게임 밖으로 나갔다. 이제 팝업이 몇 개든 기록에는 보초 한 칸만 두고 닫을 때 '뒤로'를 부르지 않는다(꼭 골라야 하는 팝업에서 '뒤로'는 안내만). 선택 처리 중 오류가 나도 멈추지 않고 넘어간다. 달력에서 날짜를 눌러 나오는 기록 줄을 누르면 경기 팝업, 상대 이름은 구단·대표팀으로. 링크 전수 점검(화면마다 이름 글자를 찾아 누를 수 없는 곳을 골라냄): 일정 카드·경기 줄의 팀, 구단 일정의 상대, 경기 팝업 순위표, 리그 일정표·결과 줄, 득점왕·도움왕, 막대 그래프·승점 레이스 범례, 파워랭킹 1위 기록, 팔로우 칩, 선수·감독·구단 머리 줄의 국가·리그·임대 구단, 감독 경력의 떠난 이유, 트로피 묶음, 수상 칩, 부상 이력 구단, 이적 소문·거래 줄의 구단, 이적 제안 카드 구단, 시즌 결산 구단, 홈 카드 이름·구단, 다음 경기 상대, 라이벌·관심 구단, 스토리(맞대결 줄 → 경기, 대표팀 데뷔·데뷔골 → 경기), 피드 기사(그날 경기, 글 속 구단·감독·라이벌), 관계·일지 글 속 이름, 팀 내 순위·후보 명단의 '나'. 중계 화면의 선수·팀 이름도 링크 — 누르면 중계를 잠시 접고(일시정지) 그 화면으로, 아래 '◀ 중계로 돌아가기'나 뒤로 가기로 다시 펼친다 |
| v51 | 편의 기능: 프로필 사진(홈 카드·프로필 머리의 원을 눌러 올리고 끌어서·확대해 정사각으로 자름, 홈 카드·프로필·옆 메뉴·중계 내 선수 줄·2D 장면의 내 선수 원 안·스토리 라이벌 비교·큰 기사·시즌 결산에 표시), 위쪽 종 아이콘 알림 모아보기(관계 변화·언론·팬 반응 최근 40개, 새 알림 수, 스폰서 제안·관심 구단·이적 제안·부상·출장 정지 바로가기), 홈 '경기 전 브리핑'(10일 안 다음 경기: 상대 최근 5경기·리그 순위·경계 대상·라이벌 소속 여부·이번 시즌 맞대결·내 예상 역할), 내 하이라이트 모음(이번 시즌 내 골·도움, 결정적 기회 포함 선택 — 스토리 탭·내 경기·시즌 결산에서, 팝업에서 이전/다음·연속 재생), 명장면 저장(장면 팝업의 ☆, 스토리 탭에서 다시 보기·이어 보기·빼기), 홈 배치 프리셋(설정 › 화면 상자: 기본·경기 위주·이적 위주), PC 단축키(Space 다음 경기·중계 재생/정지, ←/→ 달력 달·장면 이전/다음, Esc 닫기, ? 도움말). 다시보기 ▶를 경고 장면에도(중계 이벤트 줄·경기 기록 타임라인의 경고·퇴장). 수정: 진행 표시줄의 멈춤 단추 칸에 v50 ▶ 단추 모양이 덮어씌워지던 것 |
| v50 | 레이아웃 정비: 칸 안의 상자가 칸 너비를 넘어 옆 칸과 겹치던 문제(넘치는 내용은 상자 안 가로 스크롤, 리그 순위·뉴스 2칸 묶음은 좁으면 1칸으로), 끄는 도중 화면이 다시 그려지거나 창 밖에서 손을 떼면 상자가 화면 위에 떠서 다른 상자를 덮던 문제(포인터 고정, 남은 상자 정리, 놓은 자리는 열쇠로 다시 맞춤), 상자마다 고정 열쇠(`data-box`)를 붙여 제목 없는 상자·날마다 바뀌는 상자도 배치 유지(예전 배치는 한 번 초기화), 제목 없는 상자의 손잡이가 내용 위에 겹치던 것을 맨 위 얇은 손잡이 띠로, 접기 버튼은 바깥 상자에만(상자 안 작은 칸이 접혀 비어 보이던 문제), 제목 줄은 좁으면 단추가 다음 줄로·접기 버튼은 오른쪽 위 고정. 중계: 하이라이트 자동 재생을 없애고 이벤트 줄(골·자책골·퇴장·결정적 기회·내 슈팅)의 ▶로 팝업 다시보기(점수판·결과 한 줄·다시 보기·속도), 여는 동안 중계는 멈춤 |
| v49 | 하이라이트 움직임을 터치라인 경기 엔진으로 교체 — 0.1초 단위로 22명이 각자 판단하고(패스·드리블·침투·압박·마크), 선수별 속도·가속과 공 물리(굴러가며 느려지는 패스, 크로스 포물선, 공중볼 경합, 회전 슈팅)를 그대로 씀. 결과는 기록대로: 득점자·도움 선수 쪽으로 판단 가중치, 슈팅 결과(골·선방·빗나감·골대) 고정, 맞지 않는 시도는 버리고 다시. 화면도 터치라인 2D 렌더러(등번호 원·방향 점·공 그림자, 원 크기 키움), 공 가진 선수와 패스 받는 선수 이름 표시, 결과 한 줄('23' 골 · 이름 (도움 이름)' / 선방 / 빗나감 / 골대 / 퇴장)은 그 순간에만 경기장 아래에. 중계·경기 상세 골 다시보기·푸스카스상 모두 적용, 엔진이 못 만들면 이전 움직임으로 |
| v48 | 수정: 하이라이트가 없을 때 중계 화면에 경기장(초록 상자)이 접히지 않고 아래 내용과 겹치던 문제(높이 0으로 접고 빈자리 제거), 중계 이벤트 칸이 비어 있을 때 안내 문구. 홈 화면 상자를 왼쪽·오른쪽 칸 사이로도 끌어 옮길 수 있게(놓을 칸이 점선으로 표시, 빈 칸에도 놓기 가능, 배치 기억), 날짜가 바뀌면 배치가 풀리던 상자(오늘 경기 등) 고정. 제목 줄에 손잡이·접기 버튼이 붙으며 제목이 가운데·오른쪽으로 밀리던 정렬 수정(버튼을 제목 줄 양끝에 고정) |
| v47 | 2D 움직임: 출전 명단의 실제 포메이션 자리로 대형을 잡고, 빌드업을 미리 정한 사슬 대신 그 순간 위치로 고름(7~28m 패스, 전진·빈 동료 우선, 받고 0.6~1.4초 뒤 다음 판단, 앞이 비면 몰고 감, 마무리 선수는 패스를 2~4번 돌린 뒤에만, 마지막 패스는 25m 안쪽·멀면 크로스, 받은 뒤 한 번 잡고 슈팅·크로스와 헤더는 바로), 장면 중 기록에 없는 가로채기 없음. 중계: 평소에는 원래대로 흐르고 하이라이트 순간에만 경기장이 나타나 실제 속도로 재생 — 하이라이트 끔·핵심(골·자책골·퇴장)·주요(핵심 + 결정적 기회·선방·빗나감·골대·막힌 슈팅·내 슈팅) 선택. 경기장 위 글자는 점수판(팀·점수·시간)만, 이름은 내 선수만. 푸스카스상 재현도 같은 엔진(그 경기 출전 명단·포메이션, 단독 돌파·감아차기·중거리·로빙·초장거리·발리·프리킥) |
| v46 | 2D 움직임을 새 엔진으로 교체 — 선수마다 최고 속도·가속 한계가 있는 조향 이동(순간이동·급가속 없음), 팀 대형이 공 위치에 따라 밀고 당기며, 가까운 수비가 압박·커버하고 위험 지역 공격수에 대인 마크, 득점자는 마지막 패스 타이밍에 맞춰 침투, 공은 패스 거리에 따라 속도가 정해지고 점점 느려짐(크로스·로빙은 포물선). 결과별 장면(골·선방·빗나감·골대·막힘·퇴장 반칙), 코너킥·프리킥·PK 배치와 수비벽, 골 세리머니. 월드 커리어 중계에 2D 경기장: 평소에는 각본 없는 흐름을 빠르게 보여 주다가 골·결정적 기회·내 슈팅·골대·퇴장 직전에 시계를 멈추고 실제 속도로 재생(장면 건너뛰기, '주요 장면 정속' 켜기/끄기, 교체·퇴장 반영, 하프타임 진영 교체, 골 뒤 킥오프 자리로 복귀, 내 선수 금색 테두리). A매치·국제 대회도 중계(출전 경기·주요 경기 설정에 따라)되고 국기 표시, 내 경기 목록의 대표팀 골·도움 시간 표시 |
| v45 | 공통: 일정 겹침 정리 — 국내 컵 라운드를 화·수·목 중 리그(1~4부)·대륙 대회와 겹치지 않는 날로 잡고(같은 날 금지·하루 차이 감점), 대륙 대회는 대회별 요일에 맞춤(UCL 화·수, UEL·UECL 목), 그래도 이틀 연속이면 내 선수는 벤치·짧은 교체로 체력 보호. 경기 상세·중계 타임라인에 구단 색·엠블럼(어느 팀의 골·교체·퇴장인지). 2D 골 장면 다시보기(경기 상세 타임라인의 ▶, '골 장면 모아보기', 중계 골 줄의 ▶ — 기록된 슈팅 위치·상황·종류·도움으로 재구성). 모바일 햄버거 메뉴를 화면에 고정(스크롤 위치와 상관없이 열림). 모든 상자 접기·펴기, 홈 화면 상자 끌어서 순서 바꾸기(설정에서 되돌리기), 상자 머리 버튼 정렬. 시즌별 기록에서 유스 시절 평점·출전·골·도움 제외. 월드 커리어: 내 선수 프로필을 다른 선수 프로필과 같은 2단 구성으로(모바일은 개요·시즌·경력·부상 탭) + 스토리·에이전트·생활·관계·성장·일지 탭. 에이전트·생활 탭(재산·수입, 나를 지켜보는 구단 — 매달 주시·관심·영입 검토, 에이전트가 없으면 일부만 보임, 이적시장마다 한 곳 문의 → 다음 이적시장 제안, 스폰서 제안·계약, 생활 지출 4종, 투자, 지원 스태프). 라커룸 사건 7종·라이벌 사건 2종·대표팀 사건 3종, 라이벌 선수(같은 포지션 그룹·비슷한 나이·기량, 리그 기록 비교·맞대결·시즌 결산), 미디어·팬 반응 피드(경기 활약·결과·라이벌·대표팀·이적), 국가대표 서사(데뷔·데뷔골·메이저 대회 명단·등번호·명단 탈락), 홈에 미디어·에이전트 요약 상자. 수정: 시즌 초 팬 사건이 기록 없이 뜰 때 멈추던 문제 |
| v44 | 공통: 구단마다 시즌 상황(우승 경쟁·대륙권 경쟁·대륙권 안정·중위권·강등 싸움, 남은 경기와 승점 차)으로 대회별 중요도를 정해 선발·로테이션에 반영(우승이 멀면 대륙권 지키기 + 컵·대륙 대회 집중, 강등 싸움이면 리그 올인·컵 로테이션, 결승은 언제나 정예), 퇴장이 결과에 영향(퇴장을 먼저 정하고 시간대별 득점 — 10명 팀 득점 ×0.62·상대 ×1.42, 퇴장 선수는 교체 없이 빠지고 이후 골·도움·통계에서 제외, 점유율도 기운다, 내 선수 퇴장은 그 순간까지만 출전), 선수 프로필 경력에 게임 이전 유스(U19 등)·2군 경력을 1군과 따로, 2025/26 유럽 5대 리그 선수 리그 기록(FBref, 2,427명), 클라우드 저장(Supabase 이메일 링크·구글·GitHub 로그인, 켠 방식만 버튼 표시, 슬롯 3개 + 시즌 끝 자동 저장, Vercel 환경 변수 자동 연결), 모든 팝업에 닫기(X 버튼 · Esc · 휴대폰 뒤로 버튼, 긴 팝업에서도 X가 위에 고정, 꼭 골라야 하는 대화·결정적 순간은 고른 뒤에 닫힘, 중계는 X = 나가기), 모바일 화면 정리(내 경기 행 2~3줄 배치, 구단 일정 점수 줄바꿈, 표 가로 스크롤, 경기 기록 탐색 가로 넘침, 진행 설정 버튼 줄바꿈). 월드 커리어: 내 선수 이적 가치를 매달 기록(시즌 중 평점·출전 비중 반영) |
| v43 | 공통: 구단 시즌 주전 명단(직전 선발 관성·감독 선호·선수 흐름, 리그 고정 위주·대륙 대회 정예·국내 컵 로테이션), 모든 선수·구단의 숨은 흐름(기대 대비, 비선형·점진적, 구단은 기대 승점 기준이라 약팀의 연속 무패가 더 크게 작용, 감독 교체 시 끊김, 시즌마다 초기화), 교체 선수 평점(뛰는 동안 실점만, 짧은 출전은 6점대 초반), 유망주 프로 계약·재계약에 잠재력 반영, 1군에서 기대 이상 활약한 유망주 성장 보너스. 커리어: 출전을 서열로 판단(선발·교체 명단·명단 제외, 콜업 기간, 활약 뒤 명단 유지, 교체 명단 미출전 경기 기록), 이적 때 약속한 역할을 그 시즌 보장(부진하면 해제), 감독이 약속한 기회를 실제 선발로, 감독 면담 성공 시 다음 3경기 선발. 월드 커리어: 중계 '출전 경기' 옵션(벤치 포함), 중계 중 내 활약 수치 실시간 표시, '투입 예정' 표시 제거, 홈 내 경기에 벤치·명단 제외 구분 |
| v42 | 공통: 포지션 그림 격자 정렬, 리그 우승 경력 최소 출전(경기 수 15%·최소 3경기, 컵·대륙·국가대표 대회 1경기, 일반 선수 트로피에도 적용, 못 채우면 시즌 결산에 표시), 뉴스의 감독 이름 클릭 → 감독 프로필, 경기 탐색 팀·대회·선수 검색 팝업 목록, 커리어(기존 포함) 내 경기 기록 행을 눌러 경기 상세, 커리어 홈에 팔로우 관리·이적/승강 시 내 구단·리그를 팔로우 맨 앞으로, 커리어 뉴스는 내 팀·리그·국가 소식이 먼저, 리그 순위 미니 표가 넘쳐 겹치던 CSS 충돌 수정. 월드 커리어: 진행 버튼 바로 위에 직전 경기·바로 아래에 진행 중 내가 뛴 경기(골·도움·카드 시간 포함), 내 선수 이적 가치 그래프, 관계 탭·홈의 감독 이름 링크, 유스 리그 순위·내 유스 기록·시즌표 U18/U21 표기·경력 1군/유스 분리, 이적 협상·직접 제안·주급에 따른 기대/약속·지원 스태프 |
| v41 | 감독대행: 시즌 중 경질 뒤 코치 대행 체제(남은 경기가 적을수록·빅클럽이 아닐수록 잦음), 4~9경기 뒤 대행 성적과 구단이 원하는 명성의 차이로 정식 승격 또는 새 감독 선임(성적이 좋아도 이름값으로 교체 가능), 뉴스·감독 카드·역대 감독 표에 대행 표시. 월드 커리어: 내 선수 화면을 일반 선수 프로필과 같은 형식으로 통일(경기 통계·히트맵·슈팅 맵·시즌 성적·경력 카드 재사용)하고 관계·성장·커리어 일지를 탭으로, 메뉴는 홈·내 선수·내 경기로 정리. 홈에 이번 시즌 내 경기 패널(출전·선발/교체 시간·골·도움·평점, 누르면 경기 상세), 진행 중 내가 뛴 경기를 따로 표시. 선택지에서 결과·확률·색을 빼고 갈림길만 표시. 출전하지 않은 경기 뒤 인터뷰 요청이 뜨던 문제 수정 |
| v40 | 월드 커리어 모드 추가(기존 커리어 모드 유지): 관전 모드 세계에 내 선수를 넣고 훈련·상점·시즌 목표·결정적 순간을 뺐다. 새 선수는 14~34세에서 시작 나이를 골라 아카데미·U18·U21·프로 단계로 시작(17세 이상은 16세부터 그 나이까지 AI식 성장을 미리 거침), 실존 선수도 가능, 시작 구단 자유, 성격 두 가지(선택·성장에 따라 생기거나 옅어짐). 능력치는 6개 대분류만 움직이고 성장은 AI 선수와 같은 방식(돌파·정체·슬럼프·늦게 피는 꽃·노쇠 갈림길). 감독·동료·팬·대표팀 관계는 숫자 없이 말로 보여 주고 출전 역할·대표팀 선발에 작은 확률 보정으로만 작용. 이적 제안마다 현 구단 수락 여부, 수락된 제안 거절 시 입지 하락, 거절된 제안 강행(막히면 관계 손상), 라이벌 이적 팬 반발. 진행 중 대화·사건(자동 정지 빈도 4단계)과 FotMob식 라이브 중계(모든 경기·주요 경기·끔, ×1~×8). 은퇴는 언제든·찾는 구단이 없으면 강제, 은퇴 뒤 같은 세계 관전. 수정: 커리어 새 게임에서 감독·대표팀 감독·랭킹·레전드가 불러오기 전까지 비어 있어 첫 진행 때 멈추던 문제 |
| v39 | 감독 경질 재작성: 이전에는 뉴스 대상 1부 리그의 전력 상위 6팀만 크게 처질 때 드물게 잘렸다. 이제 모든 리그에서 구단 전력으로 본 기대 승점과 실제의 차이·강등권·우승 후보 추락·연패로 압박이 쌓이고, 구단마다 다른 인내심(빅클럽은 짧게)과 감독 입지(명성·우승·재임·레전드)를 넘으면 경질 (부임 10경기 전·시즌 첫 7라운드·마지막 2라운드 제외, 한 시즌 두 번째 경질은 더 참음, 리그당 시즌 6~9명 수준). 국가대표 감독: 2026년 9월 실제 감독 43개국(월드컵 뒤 교체 반영), 대회 성적이 랭킹 기대보다 낮으면 경질, 월드컵·대륙 대회 뒤 계약 만료, 빅클럽이 대표팀 감독을 데려가고 대표팀이 자국 구단 감독을 데려옴(빈자리는 연쇄 선임), 대표팀 화면에 감독·이전 감독, 감독 경력에 대표팀 재임. 대표팀 명단: 경기에 나서는 명단 그대로 보이고, 게임 리그 밖 선수는 소속 없이 OVR만, 실력은 FIFA 랭킹 기준, 이름은 그 나라 이름 풀(북한 선수 북한식 이름). 검색: 게임 이전 은퇴 레전드 포함, 레전드 등급 표시, 뛰었던 구단으로 좁히기(현재·시즌 기록·이동·게임 이전 경력·레전드 구단), 단어 시작 일치 우선. 라이벌 254쌍(독일 데어 클라시커·레비어 더비 등 포함, 하부 리그 지역 더비): 핵심·유망주·주전은 라이벌에 거의 팔지 않음, 못 뛰는 선수는 보내 줌, 계약 만료 선수도 꺼림. 강도 2 이상은 더비(관중·분위기). 경기 탐색 탭(세계 축구 메뉴, 커리어의 기존 '경기 탐색'은 '내 경기'). TFMKT: 연령별 유스 경기는 시즌 줄에만 보이고 통산에서 제외 |
| v38 | 데이터셋 선택(새 게임마다 FC27 ver. / FC27+TFMKT ver.). TFMKT: 생년월일 Transfermarkt 기준(152명 보정), 선수 프로필에 게임 이전 시즌(공식전 합계, 평점 '-')·경력(이적·임대·임대 복귀)·부상·실제 시장가치 그래프·A매치·우승·수상, 2025/26은 구단만, 2025/26~2026 여름 이동 추정(유명 겨울 이적은 1월), 시장가치 보정(해마다 옅어짐, 슈퍼스타는 이적이 드묾), 구단 역사 탭에 게임 이전 연혁(순위·전적·감독)·우승, 리그 화면에 2025/26 최종 순위·게임 이전 역대 우승, 구단 레전드를 실제 기록으로(은퇴 선수 프로필 포함), 실존 선수 커리어에 게임 이전 경력. 자료는 늦게 불러온다(핵심 → 상세 조각 8개 바탕 미리 받기, 화면이 필요한 조각 먼저). 가상 선수 이름: 국적별 실제 이름 풀 135개국(북한 선수 북한식 이름). 구단 대응 오류 14건 수정 |
| v37 | 히트맵 재작성: 선수의 실제 경기 통계(터치·박스 터치·크로스·수비 행동·클리어·슈팅)를 이벤트 수로 쓰고, 이벤트마다 그 순간 공 위치(팀 점유 분포)와 포메이션 슬롯·블록 이동·공 쪽 쏠림으로 정한 선수 위치를 맞춰 좌표를 만든 뒤 KDE(1m 격자, 가우시안 대역폭 3~4.6m)로 그림, 슈팅은 실제 좌표, 녹→황→적 색, 어두운 배경. 세계 구단 랭킹(파워랭킹 '구단 랭킹' 탭): 경기력 Elo 40%·대륙 성적 12%·역사 20%·팬·브랜드 16%·재정 12%, 2026년 11월 현실 지표로 시작, 매달 1일 발표, 구단 개요 타일·연혁 탭 추이 차트, 1위 교체 뉴스. 이적 성향: 선수 성격에 출전 시간·돈·명문 선호 추가, 행선지 매력 = 구단 위상(랭킹 지수) + 이름값(역사·팬 — 부진한 명문도 끌림) + 가서 맡을 역할 + 부자 리그, 빅클럽은 로테이션 이상 수준만 영입, 전성기 월드클래스(82+, 31세 이하)는 위상이 한참 낮은 구단으로 가지 않음, 벤치 선수는 한두 단계 아래·하부 리그로 출전 시간 찾아 이적. 베테랑 임대: 선발에서 밀린 30세+ 고주급 선수·팔리지 않은 29세+ 선수를 임대(받는 구단 형편만큼 주급 40~100% 분담). 구단 레전드: 구단 위상별 문턱(작은 구단 ≈ 6~7점, 빅클럽 ≈ 14점), 시즌·출전·골·기량·주역으로 이끈 우승·승격(작은 구단일수록, 우승이 드문 구단일수록 무게 큼)·원클럽맨, 컬트 히어로·레전드·아이콘 등급, 역사 속 레전드 목록, 선수 프로필 레전드 칩, 새 레전드 뉴스. 은퇴 선수 → 감독: 은퇴 선수 일부가 1~4년 뒤 지도자 데뷔(아이콘·대표팀 출신일수록 확률·명성 높음, 일찍 은퇴한 하부 리그 선수도 지역 구단으로), 친정(레전드 구단) 우선, 감독 프로필 ↔ 선수 기록 연결 |
| v36 | 감독 명성(무명~세계적)·실력(별 5개)·선수 시절·라이선스와 성적에 따른 변동, 빅클럽은 명성에 맞는 감독만 선임(없으면 같은 대륙 다른 구단 감독 영입, 연쇄 선임 뉴스), 무직 명장 재취업·은퇴, 감독 검색, 벤치 부족 시 2군·유스 콜업, 교체 인원 분포를 실측(5명 54.9%…)에 맞춤, 공용 차트(호버 툴팁): 구단 개요 요약 타일·리그 순위 흐름, 시즌 기록 라운드별 순위·경기별 득실, 연혁 해마다 최종 순위, 리그 '순위 흐름' 탭(전 구단 순위·승점 레이스), 감독 명성 추이, FIFA 랭킹 추이, 선수 시즌별 골·도움·평점 |
| v35 | 실제 감독(유럽 5대 리그 96개 구단, 시즌 중 실제 교체 반영)·무직 감독 시장·감독 프로필(선호 포메이션·전술·경력·우승)·뉴스 감독 이름 일치(선임 발표 날짜 수정, 여름 교체 뉴스), 구단 역사·연혁 탭(트로피 진열장·시즌별 리그·컵·대륙 성적·감독·팀 득점 1위·역대 감독), 골키퍼 교체는 부상 때만·세컨드 키퍼는 컵 로테이션, 2군·U23 로고는 1군 로고, 리그·컵·대륙·국가대표 대회 기록 탭(최다 우승·시즌 기록·역대 통산 순위·개인 통산·단일 시즌·경기 기록), 국가대표 랭킹(FIFA SUM 방식, 2026-10-07 점수로 시작, 월별 발표), 교체 명단(나라·대회 규정 인원)과 미출전 벤치 표시, 동시 교체 짝 표시 수정 |
| v34 | 실제 포메이션 11종과 자리 배치(라인업에 포메이션 자리 표시, 다른 자리 기용 시 능력치 감소), 경기 중요도에 따른 선발(결승·더비·순위 경쟁은 베스트 11, 약체전·초반 컵은 로테이션), AI 감독 전술 성향·포지션별 선호 유형·구단 화면 베스트 11, 구단 기록 클릭(경기 상세·연속 기록 기간 경기 목록), 푸스카스상(후보·시상·2D 재현), 이적 조항(바이아웃·셀온·바이백·임대 옵션/의무)·분할 지급·에이전트 수수료, 루머→Here we go→오피셜·이적 요청·마감일 뉴스, 선수 성격(충성심·야망·고향·다혈질), EPL 25인 명단·홈그로운, 세리에 A 비EU 한도, 영국 취업 허가(GBE·ESC) |
| v33 | 선수 프로필 부상 이력·모바일 탭(개요·시즌·경력·부상), 경력 시즌 탭 골·도움·평점, 임대 복귀는 뛴 경우만, 구단 기록 탭(개인·팀·이적·감독, 게임 시작 이후), 감독(구단별·경질·교체 기록), 부상 종류 |
| v32 | 이적 로직(막 이적한 선수 반 시즌 재판매·직전 구단 역이적 방지, 임대 후 완전 이적은 가끔·한 줄 표시), 선수별 이동 기록(P.mv)으로 경력 표시(시즌별 구단 분리, 겨울 배지 제거, 임대 복귀), 이적 가치 그래프 꼬임 수정, 월드 베스트 XI 누락 수정, 박스 밖 득점 실제 수준·슛 필터 조합, 서술형 선수 소개, 저장 분리(진행 중 기록 대회별·시즌 보관 기록 시즌별)·시즌 기록 색인으로 속도 개선 |
| v31 | 잠재력 비공개·비보장, 유스 명단 2026/27 실명만(174명)·스쿼드 유스 분리, 대회 탭 개편(바로 가기·국제 대회 개별 화면), 월 단위 이적 가치 그래프(구단 색·호버), 나이 하락 완만화·활약 반영, 생성 이름 중복 제거, 명예의 전당, 조추첨 연출·UEFA 녹아웃 시드 방식·코파 이탈리아 대진표·월드컵 대륙 제한, 정렬 시 스크롤 유지, AI 징계(퇴장·경고 누적), 연전 로테이션, 후반 추가시간, 승부차기 상세, 생일 기준 나이, 승격·승강 플레이오프, 더비·관중 |
| v30 | 구단별 유스 상한(1군 18, 2군 26), 아카데미 확대, 실제 2군 16개, 실제 임대 269건, U18 임대 금지 |
| v29 | 검색 결과에 구단 로고, 유스 약 430명, 경기 타임라인 정리(골·VAR·카드), 모바일 레이아웃, FotMob식 선수 프로필, 경기 통계 정규 키 |
| v28 | 교체 규칙(5명·교체 시점·부상 교체), 경기 통계 엔진, 경기 팝업 탭, 조추첨 연출, 자기 구단 임대 버그 수정 |

---

## 14. 출처와 라이선스

- 선수 데이터: FC27 데이터베이스 스냅샷(2026-09-12)을 가공
- 유스·임대·무소속: 2025/26~2026/27 보도 자료 (Wikipedia 이적 목록 등, 각 파일 머리 주석 참고)
- 구단 로고: football-logos.cc 로고팩
- 국기: [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- FC27+TFMKT 게임 이전 자료: [salimt/football-datasets](https://github.com/salimt/football-datasets) (Transfermarkt), 2025/26 결과: RSSSF·Wikipedia 등
- 2025/26 유럽 5대 리그 선수 기록: FBref 기반 'Football Players Stats (2025-2026)' (Hubert Sidorowicz, Kaggle) — GitHub [krutz01/Football-player-analytics-hub](https://github.com/krutz01/Football-player-analytics-hub) 사본, 필요한 열만 `tools/tm/src/fbref_2526.csv`

> 선수 이름·구단 로고 등 실제 데이터는 각 권리자에게 있습니다. 공개 저장소로 올릴 때는 저장소를 비공개로 두거나, 로고 팩(`logos_pack.js`) 없이 배포하는 방식을 검토하세요. 로고 팩이 없으면 게임은 구단 색 기반 기본 엠블럼으로 표시합니다.
