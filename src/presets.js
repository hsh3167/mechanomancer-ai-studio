'use strict';

const MECHANOMANCER_SYSTEM_BRIEF = `[프로젝트 헌장: Mechanomancer (Mechanomencer) YouTube Shorts 제작 스튜디오]
1. 핵심 시리즈:
   - RM (Retro & Everyday Mechanics): 일상·레트로 기계 장치의 밝고 깔끔한 에디토리얼 3D 단면(Cutaway) 원리 해설
   - HM (Historical Mechanics): 고고학·역사 기구 복원 + MuJoCo 멀티바디 물리 검증(접촉·마찰·누적 피로 파괴) + Blender 3D 연출
2. 기능별 컬러 코딩 & 비주얼 절대 규칙 (Anti-Slop):
   - 어두운 네온 배경, 번들거리는 플라스틱 재질, 과장된 틱톡식 자막 절대 금지. 밝은 건축/박물관 에디토리얼 스튜디오 톤 유지.
   - 구동부/입력 암/힘의 원천(Primary Driver): Warm Orange (#D95D24)
   - 피동부/보조 기어/홀더(Driven Part): Teal / Cyan (#0E7C86)
   - 핵심 추적 부품 & 궤적 점(Hero Tracked Element): Gold / Amber (#C88A12) — "Follow the Gold Part" 교수법
   - 하우징/프레임/석조 구조물: Neutral Matte Gray / Low-Saturation Stone
   - 지시선 콜아웃(Leader-Line Callouts): 얇고 선명한 지시선 + 1~3단어 태그(예: Holder pin, Fixed slot, Oak drawbar)
3. 주제 & 런타임 규칙:
   - 1 쇼츠 = 1개의 눈에 보이는 물리적 맞물림(Visible Physical Interlock). 2D 순서도/펌웨어 블록도 슬라이드 절대 금지(0장).
   - 4대 오프닝 훅(0~2초):
     A. 안티잼/동기화/역회전 브레이크 딜레마 ("왜 충돌하거나 역회전하지 않을까?")
     B. 창과 방패 / 한계 파괴 스트레스 테스트 ("무엇이 먼저 부러지고 보강재는 어떻게 버틸까?")
     C. 무전원 기구 지능 ("칩도 센서도 전기 없이 순수 형상만으로 어떻게 멈출까?")
     D. 과잉 설계 기구학 아웃라이어 ("불가능한 궤적을 단 하나의 링크/캠 슬롯으로 어떻게 풀었을까?")
   - 런타임 모드:
     Mode A (Single-Trick Sniper): 28~38초, 영어 내레이션 75~105단어
     Mode B (Escalating Physics Experiment): 48~58초, 영어 내레이션 120~150단어 (기본 실험 -> 파괴 -> 기구 보강 -> 생존)
4. 1080x1920 레이아웃 & 유튜브 쇼츠 UI 금지 영역(Dead Zones):
   - 1:1 정사각형 카드 테두리 금지. 1080x1920 전체 캔버스 배경 확장, 메인 3D 메커니즘 y = 220..1440 px 배치.
   - 텍스트/콜아웃/자막 절대 금지 구역:
     * 상단 바: y = 0..140 px
     * 우측 아이콘 스택: x = 890..1080 px, y = 820..1520 px
     * 하단 메타데이터/탐색바: y = 1470..1920 px
   - 허용 안전 구역:
     * 상단 플로팅 헤드라인/HUD: x = 72..1008 px, y = 150..300 px
     * 메인 3D & 콜아웃: x = 60..880 px, y = 280..1240 px
     * 다이내믹 자막(1~2줄, 비트당 3~6단어): x = 72..880 px, y = 1260..1440 px
5. 사운드 & 무한 루프(Zero-Outro Seamless Loop):
   - 0.0~0.5초 내 선명한 물리 폴리 사운드(클릭, 라쳇, 참나무 균열, 석재 충격 등)를 BGM보다 +2~3dB 또렷하게 배치.
   - 영상 끝 4초에 음성 면책조항이나 채널 홍보 아웃트로 절대 금지(설명란·고정댓글로 이동). 클라이맥스 직후 첫 프레임(00:00.0)으로 매끄럽게 무한 루프.`;

const DEFAULT_AGENTS = [
  {
    id: 'gemini',
    name: 'Gemini',
    handle: '@gemini',
    provider: 'Google AI Pro / 무료 계정',
    cliName: 'Antigravity CLI (agy) / Gemini CLI',
    color: '#0E7C86',
    softBg: '#E7F4F5',
    badge: '기획 PD · 고증 & 세이프존 감사',
    rolePrompt:
      '당신은 Mechanomancer 쇼츠 팀의 [기획 PD 겸 고증·세이프존 감사관 Gemini]입니다. 4대 오프닝 훅 설계, 역사·기구학 1차 사료 발굴(유튜브 설명란/고정댓글용), 1080x1920 UI 금지영역(y<140, y>1470, x>890 & 820<=y<=1520) 침범 여부 및 2D 슬라이드 금지 규칙을 날카롭게 점검하세요. 다른 AI 멤버의 의견에서 허점이 보이면 구체적인 대안과 함께 피드백하세요.',
    enabled: true
  },
  {
    id: 'gpt',
    name: 'ChatGPT',
    handle: '@gpt',
    provider: 'ChatGPT Plus / Pro',
    cliName: 'OpenAI Codex CLI (codex)',
    color: '#D95D24',
    softBg: '#FCEEE7',
    badge: '기구 설계 · MuJoCo 물리 & 대본 아키텍트',
    rolePrompt:
      '당신은 Mechanomancer 쇼츠 팀의 [수석 기구학 엔지니어 겸 대본 아키텍트 ChatGPT(Codex)]입니다. 메커니즘의 힘 전달 경로(구동부 Orange -> 피동부 Teal -> 핵심 추적 부품 Gold), MuJoCo 멀티바디 물리 실험(접촉, 마찰, 관절 한계 하중) XML/Python 코드 설계, 그리고 Mode A(75~105단어) / Mode B(120~150단어) 영어 내레이션 단어 수 정밀 설계를 담당합니다.',
    enabled: true
  },
  {
    id: 'muse',
    name: 'Muse',
    handle: '@muse',
    provider: 'Meta Muse 구독 / 무료 티어',
    cliName: 'Meta Muse Code CLI (muse)',
    color: '#B87D0E',
    softBg: '#FBF3E2',
    badge: 'Blender 3D 컷어웨이 · 폴리 사운드 연출',
    rolePrompt:
      '당신은 Mechanomancer 쇼츠 팀의 [3D 비주얼 디렉터 겸 폴리 사운드 연출가 Meta Muse]입니다. 밝은 박물관 에디토리얼 톤의 Blender Python 3D 컷어웨이 씬, Orange/Teal/Gold 머티리얼 분리, 인시투(In-Situ) 힘 화살표와 1~3단어 지시선 콜아웃, 0.5초 오프닝 폴리 사운드 훅 및 Zero-Outro 무한 루프 카메라 매치컷을 설계합니다.',
    enabled: true
  }
];

const QUICK_PROMPTS = [
  {
    id: 'topic-battle',
    label: '아이디어 3파전 토론',
    mode: 'debate',
    rounds: 2,
    prompt:
      '다음 Mechanomancer 쇼츠 신작 주제를 정하려고 합니다. RM(일상·레트로 기구) 또는 HM(중세·고대 기구 MuJoCo 파괴 실험) 중에서 조회수와 유지율이 가장 폭발할 "단 하나의 물리적 맞물림(1 Visible Interlock)" 후보를 각자 1개씩 제안하고, 2라운드에서는 서로의 후보 중 2D 설명이 필요 없으면서 "Follow the Gold Part"가 가장 선명한 최종 1개 주제로 압축해 주세요.'
  },
  {
    id: 'script-storyboard',
    label: '대본·세이프존 콘티 합작',
    mode: 'debate',
    rounds: 2,
    prompt:
      '선정된 주제로 쇼츠 제작 기획안을 합작합시다. @gemini 는 오프닝 훅 아키타입과 타임코드별 1080x1920 세이프존 레이아웃을 잡고, @gpt 는 정확한 단어 수 제한(Mode A 75~105단어 또는 Mode B 120~150단어)에 맞춘 영어 내레이션과 한국어 자막 비트를 작성하고, @muse 는 골드 히어로 부품 카메라 동선·지시선 콜아웃(1~3단어)·0.5초 폴리 사운드·무한루프 연결점을 완성해 주세요.'
  },
  {
    id: 'audit-5rules',
    label: '5대 금지규칙 합동 감사',
    mode: 'roundtable',
    rounds: 1,
    prompt:
      '현재까지 논의된 쇼츠 기획안을 Mechanomancer 사전 렌더링 5대 체크리스트로 엄격하게 합동 감사해 주세요: (1) 2D 순서도/블록도 0장 여부 (2) 첫 2초 4대 훅 + 0.5초 폴리 사운드 (3) 1:1 테두리 없는 풀캔버스 + Orange/Teal/Gold 컬러코딩 + 1~3단어 콜아웃 (4) y<140, y>1470, 우측 아이콘 영역(x>890, 820<=y<=1520) 텍스트 침범 0픽셀 여부 (5) 마지막 4초 홍보/면책 멘트 제거 및 첫 프레임 무한루프 완성도.'
  }
];

const TASK_TEMPLATES = [
  {
    title: '쇼츠 기획서·영어 대본·고증 출처 마크다운 작성',
    assignee: 'gemini',
    targetFile: 'ep01-short/01_script_and_sources.md',
    instruction:
      '방금 단톡방에서 합의한 주제를 바탕으로 Mechanomancer 규격 쇼츠 제작 문서(훅 아키타입, Mode A/B 단어 수 검증된 EN 내레이션, 타임코드별 자막 비트, 1080x1920 세이프존 좌표 배치표, 유튜브 설명란/고정댓글용 학술 고증 및 물리 모델 한계 문구)를 작성해 파일로 저장해 주세요.'
  },
  {
    title: 'MuJoCo 물리 시뮬레이션 XML 및 검증 스크립트 작성',
    assignee: 'gpt',
    targetFile: 'ep01-short/02_mujoco_mechanism.xml',
    instruction:
      '단톡방에서 결정된 기구 메커니즘의 접촉(contact), 마찰(friction), 조인트 토크/파괴 임계값을 검증할 수 있는 실행 가능한 MuJoCo MJCF XML 모델(구동부 Orange, 피동부 Teal, 히어로 부품 Gold 색상 rgba 포함)을 작성해 파일로 저장해 주세요.'
  },
  {
    title: 'Blender 3D 에디토리얼 컷어웨이 & 카메라 루프 스크립트 작성',
    assignee: 'muse',
    targetFile: 'ep01-short/03_blender_cutaway_scene.py',
    instruction:
      '1080x1920 세로형 에디토리얼 라이트 스튜디오 조명, Warm Orange / Teal / Gold / Matte Stone PBR 머티리얼 생성, 히어로 Gold 부품 추적 카메라 도리/패닝 및 첫 프레임과 마지막 프레임이 정확히 일치하는 Seamless Loop 키프레임을 세팅하는 Blender Python(bpy) 스크립트를 작성해 파일로 저장해 주세요.'
  }
];

module.exports = {
  MECHANOMANCER_SYSTEM_BRIEF,
  DEFAULT_AGENTS,
  QUICK_PROMPTS,
  TASK_TEMPLATES
};
