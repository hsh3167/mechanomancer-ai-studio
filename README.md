# AI Collab Studio (Mechanomancer & Multi-Project Edition)

추가 API 종량제 요금(**0원**)으로 내가 이미 구독 중인 **ChatGPT (Plus/Pro)**, **Gemini (Google AI Pro / 무료 계정)**, **Meta Muse**를 하나의 로컬 단체톡방에 모아 **여러 프로젝트(유튜브 영상·쇼츠 / 코딩·웹·3D 게임 / 로봇·AMR·기구 설계 / 범용 기획·문서)를 동시에 운영**하고, 각 AI에게 실제 파일 생성·코딩 업무를 분담시키는 Windows 최적화 로컬 웹 스튜디오입니다.

---

## 핵심 특징

- **단톡방(채널)별 독립 프로젝트 운영**:
  - 방마다 **서로 다른 내 PC 로컬 작업 폴더(`workspaceDir`)**와 **팀 역할 프리셋**을 따로 연결할 수 있습니다.
  - 좌측 채널을 클릭해 방을 옮기면 3명 AI(`@gemini`, `@gpt`, `@muse`)의 전문 역할, 회의 프리셋 버튼, 업무 분담 보드, 산출물 파일 목록이 해당 프로젝트에 맞게 **즉시 전환**됩니다.
- **4대 내장 프로젝트 팀 프리셋 (+ 자유 커스터마이징)**:
  1. **유튜브 영상·쇼츠 제작팀 (`Mechanomancer`)**: 기획·세이프존 감사(`@gemini`) + MuJoCo 물리·대본(`@gpt`) + Blender 3D 컷어웨이·폴리 사운드(`@muse`) + `1080×1920` 세이프존 체커
  2. **코딩 · 웹앱 · 3D 게임 개발팀 (`Software & Game Dev`)**: 수석 아키텍트·QA 리뷰(`@gemini`) + 백엔드·코어 엔진(`@gpt`) + 프론트엔드 UI/Three.js 3D(`@muse`)
  3. **로봇 · AMR · 기구 설계팀 (`Robotics Lab`)**: 시스템 사양·안전율 검증(`@gemini`) + 기구학·토크 계산·URDF/MuJoCo(`@gpt`) + 3D 디지털 트윈 뷰어(`@muse`)
  4. **범용 기획 · 리서치 · 문서팀 (`General Project`)**: 리서치·리스크 검증(`@gemini`) + 실행 로드맵·구조화(`@gpt`) + 스토리텔링·원페이저 시각화(`@muse`)
- **API Key 불필요 (추가 과금 0원) & 외부 npm 의존성 0개**: 공식 구독 CLI(`codex`, `agy`, `muse`) 웹 로그인을 그대로 사용하며 `npm install` 없이 즉시 실행됩니다.

---

## Windows PC 3분 설치 및 실행 방법

### 1단계: 저장소 클론 (이미 받은 경우 `git pull`)

```powershell
git clone https://github.com/hsh3167/mechanomancer-ai-studio.git
cd mechanomancer-ai-studio
```
*(이미 클론하셨다면 해당 폴더에서 `git pull` 한 번만 실행하면 최신 멀티 프로젝트 버전으로 업데이트됩니다!)*

### 2단계: 공식 구독 CLI 3종 설치 및 최초 1회 웹 로그인

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
```

| 단톡방 멤버 | 공식 CLI 설치 (PowerShell) | 최초 1회 구독 로그인 |
| :--- | :--- | :--- |
| **ChatGPT** (`@gpt`) | `npm install -g @openai/codex` | `codex login` → *Sign in with ChatGPT* |
| **Gemini** (`@gemini`) | `irm https://antigravity.google/cli/install.ps1 \| iex` | `agy` → *Continue with Google* 후 `/exit` |
| **Meta Muse** (`@muse`) | `irm https://dev.meta.ai/install.ps1 \| iex` | `muse` → 브라우저 로그인 후 종료 |

### 3단계: 실행
폴더 안의 **`start-windows.bat`**을 더블클릭하면 브라우저에서 단톡방이 열립니다. 좌측 **`[+ 새 프로젝트 방]`**을 눌러 원하는 프로젝트 종류와 작업 폴더를 지정해 바로 회의를 시작하세요!
