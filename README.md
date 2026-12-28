<p align="center">
  <img src="./icons/icon-192.png" alt="RHY App Icon" width="128" height="128" />
</p>

<h1 align="center">RHY — Neon Rhythm Action</h1>

<p align="center">
  네온 4레인 리듬액션 게임 · 실시간 Web Audio 신스 사운드 · PWA 원클릭 간편 설치 &amp; 오프라인 플레이
</p>

<p align="center">
  <a href="https://fifenall-hash.github.io/rhy/"><strong>▶ 지금 바로 플레이 &amp; 앱 설치하기 (GitHub Pages)</strong></a>
</p>

---

## 주요 기능

- **커스텀 앱 아이콘 &amp; PWA 간편 설치**
  - 전용 3D 네온 프리즘 앱 아이콘 (`icon-512.png`, `icon-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon.ico`)
  - 상단 **[앱 설치]** 버튼 및 설치 배너를 통한 원클릭 PWA 설치 (`beforeinstallprompt`) 및 **몰입형 전체화면 실행 (`display: fullscreen` + Fullscreen API 상태바 숨김)** 지원
  - iOS Safari 홈 화면 추가 가이드 모달 및 Service Worker 기반 **100% 오프라인 플레이** 지원
- **Web Audio API 실시간 신스 사운드 &amp; 21종 오리지널 트랙**
  - 외부 음원 파일 없이 고정밀 오디오 클럭 스케줄러와 멀티 신스 음색(Lead / Pluck / 8-Bit Chip / Bell / Psytrance Acid)으로 연주되는 **총 21곡** (98 BPM 로파이 ~ 192 BPM 보스곡 `SINGULARITY Ω` + 동시타·롱노트 없이 시작부터 끝까지 일정 박자 단타가 비처럼 쏟아지는 스페셜 트랙 `ACID RAIN`) 및 **미리듣기 · 기본/BPM/레벨순 정렬** 지원
  - 각 곡별 **VERY EASY / EASY / NORMAL / HARD / MASTER** 5단계 난이도 채보
- **리듬액션 게임플레이**
  - **탭 노트 &amp; 롱(홀드) 노트**, `PERFECT / GREAT / GOOD / MISS` 정밀 판정 및 `FAST / SLOW` 타이밍 표시
  - 콤보 카운터, **FEVER OVERDRIVE (x2)** 게이지, HP 바, 랭크(`S+` ~ `D`), 최고 기록 로컬 저장
  - 키보드 (`D`, `F`, `J`, `K` 또는 방향키 `←`, `↓`, `↑`, `→`) 및 모바일/태블릿 4패드 멀티터치 지원
  - 스크롤 속도(`0.4x`~`3.0x`), 오디오 싱크 보정(`±150ms`), 키음 토글, 오토플레이 데모 모드

## 간편 설치 방법 (PWA)

1. 웹에서 [RHY 플레이 페이지](https://fifenall-hash.github.io/rhy/)를 엽니다.
2. **Android / Windows / macOS (Chrome · Edge)**: 상단 **`⬇ 앱 설치`** 버튼(또는 주소창 우측 설치 아이콘)을 누르면 즉시 바탕화면/홈 화면에 RHY 앱이 설치됩니다.
3. **iPhone / iPad (Safari)**: 하단 **공유(⎋)** 버튼 → **`홈 화면에 추가`**를 선택합니다.

## 로컬 실행

별도 빌드나 패키지 설치 없이 바로 실행할 수 있습니다.

- **Windows**: `start-rhy.bat` 더블 클릭
- **명령줄**:
  ```bash
  python -m http.server 4173
  ```
  브라우저에서 `http://localhost:4173` 접속
