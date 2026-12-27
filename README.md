# Mechanomancer AI Studio — 구독형 AI 단체톡방 & 유튜브 쇼츠 제작소

추가 API 종량제 요금(**0원**)으로 내가 이미 구독 중인 **ChatGPT (Plus/Pro)**, **Gemini (Google AI Pro / 무료 계정)**, **Meta Muse**를 하나의 로컬 단체톡방에 모아 **유튜브 쇼츠(Mechanomancer RM/HM) 기획을 끝장 토론**시키고, **대본(`.md`) · MuJoCo 물리 실험(`.xml`) · Blender 3D 컷어웨이(`.py`) 파일 생성 업무를 각 AI에게 분담**시키는 Windows 최적화 로컬 웹 스튜디오입니다.

---

## 핵심 특징

- **API Key 불필요 (추가 과금 0원)**: 각 AI의 공식 구독 연동 CLI(`codex`, `agy`, `muse`) 브라우저 로그인 세션을 그대로 사용합니다.
- **외부 npm 패키지 의존성 0개**: `npm install` 오류 걱정 없이 순수 Node.js 내장 모듈만으로 즉시 실행됩니다.
- **진짜 단체톡방 교차 토론 (2-Round Debate)**:
  - **1라운드**: `@gemini`, `@gpt`, `@muse`가 각자의 역할(기획/세이프존 · 기구/MuJoCo · Blender 3D/폴리 사운드)에서 아이디어를 제안합니다.
  - **2라운드**: 앞선 다른 AI의 발언을 실제로 읽고 허점(2D 슬라이드 함정, `1080×1920` UI 데드존 침범, 영어 내레이션 단어 수 초과 등)을 비평·보완해 단일 합의안을 도출합니다.
- **실제 파일 생성 업무 위임**: 합의된 내용을 클릭 한 번으로 각 AI에게 배정하면 내 Windows PC의 지정 작업 폴더(`workspace/` 또는 원하는 로컬 프로젝트 폴더)에 파일을 직접 생성·저장합니다.
- **Mechanomancer Shorts 표준 내장**: `Orange / Teal / Gold` 기능별 컬러 코딩, `Mode A(28–38s) / Mode B(48–58s)`, `1080×1920` 유튜브 쇼츠 금지구역 다이어그램 및 5대 사전 렌더링 체크리스트가 기본 탑재되어 있습니다.

---

## Windows PC 3분 설치 및 실행 방법

### 사전 준비
- Windows 10/11 + [Node.js](https://nodejs.org/) (v18 이상, v22 LTS 권장) 및 Git

### 1단계: 저장소 클론
PowerShell을 열고 원하는 폴더에서 아래 명령어를 실행합니다.

```powershell
git clone https://github.com/hsh3167/mechanomancer-ai-studio.git
cd mechanomancer-ai-studio
```

### 2단계: 공식 구독 CLI 3종 설치 및 최초 1회 웹 로그인
PowerShell에서 자동 점검/설치 스크립트를 실행합니다:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
```

또는 개별 명령어로 직접 설치·로그인할 수도 있습니다:

| 단톡방 멤버 | 공식 CLI 설치 (PowerShell) | 최초 1회 구독 로그인 |
| :--- | :--- | :--- |
| **ChatGPT** (`@gpt`) | `npm install -g @openai/codex` | `codex login` → *Sign in with ChatGPT* |
| **Gemini** (`@gemini`) | `irm https://antigravity.google/cli/install.ps1 \| iex` | `agy` → *Continue with Google* 후 `/exit` |
| **Meta Muse** (`@muse`) | `irm https://dev.meta.ai/install.ps1 \| iex` | `muse` → 브라우저 로그인 후 종료 |

### 3단계: 더블클릭으로 단톡방 실행!
폴더 안의 **`start-windows.bat`** 파일을 더블클릭하면 서버가 켜지고 브라우저에서 자동으로 `http://localhost:3456` 단톡방이 열립니다.

> 아직 CLI 일부를 설치하기 전이라도 **자동 미리보기(시뮬레이션) 모드**가 동작하여 UI와 워크플로우를 즉시 테스트할 수 있으며, 설치가 완료된 AI부터 자동으로 `● 구독 CLI 연결됨` 상태로 전환됩니다.
