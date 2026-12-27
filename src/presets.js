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
   - 4대 오프닝 훅(0~2초): A. 안티잼/역회전 브레이크 딜레마 / B. 한계 파괴 스트레스 테스트 / C. 무전원 기구 지능 / D. 기구학 아웃라이어
   - Mode A (Single-Trick Sniper): 28~38초, 영어 내레이션 75~105단어
   - Mode B (Escalating Physics Experiment): 48~58초, 영어 내레이션 120~150단어
4. 1080x1920 레이아웃 & 유튜브 쇼츠 UI 금지 영역(Dead Zones):
   - 1:1 정사각형 카드 테두리 금지. 메인 3D 메커니즘 y = 220..1440 px 배치.
   - 텍스트/콜아웃/자막 절대 금지: 상단 y = 0..140 px / 우측 아이콘 x = 890..1080 px, y = 820..1520 px / 하단 y = 1470..1920 px
5. 사운드 & 무한 루프(Zero-Outro Seamless Loop):
   - 0.0~0.5초 내 물리 폴리 사운드(+2~3dB). 끝 4초 홍보/면책 멘트 금지(설명란·고정댓글로 분리). 첫 프레임(00:00.0) 매치컷 무한 루프.`;

const SOFTWARE_SYSTEM_BRIEF = `[프로젝트 헌장: 소프트웨어 · 웹앱 · 3D 게임 개발 스튜디오]
1. 개발 원칙:
   - 추상적인 설명보다 즉시 실행·검증 가능한 모듈형 실전 코드와 명확한 파일 구조를 우선합니다.
   - 불필요한 외부 의존성을 최소화하고, 에러 처리·보안·반응형 UI·성능 병목을 교차 검증합니다.
2. 협업 방식:
   - 아키텍처 합의 후 파일 단위로 역할을 쪼개어 충돌 없이 구현하며, 다른 AI가 제안한 코드의 엣지 케이스를 솔직하게 비평·보완합니다.`;

const ROBOTICS_SYSTEM_BRIEF = `[프로젝트 헌장: 로봇 · AMR · 기구/시뮬레이션 엔지니어링 랩]
1. 엔지니어링 원칙:
   - 다축 매니퓰레이터, AMR(자율주행 물류로봇), 리프팅·회전 컨베이어 및 자동차/기계 메커니즘의 물리적 실현 가능성(토크, 관성, 마찰, 안전율)을 정량적으로 검증합니다.
   - 제어 로직(Python/C++/ROS2), 물리 시뮬레이션(MuJoCo/URDF), 3D 디지털 트윈(Blender/Three.js) 간 좌표계와 단위를 일관되게 유지합니다.`;

const GENERAL_SYSTEM_BRIEF = `[프로젝트 헌장: 범용 기획 · 리서치 · 콘텐츠/교육 제작 스튜디오]
1. 협업 원칙:
   - 사용자의 목표 달성을 위해 각 AI가 서로 다른 관점(리서치/팩트 검증 · 논리/실행 로드맵 · 스토리텔링/시각 구성)에서 입체적으로 토론합니다.
   - 뻔한 일반론을 피하고 바로 현업이나 제작에 투입할 수 있는 구체적 수치, 목차, 산출물 문서를 작성합니다.`;

const BASE_AGENTS = [
  {
    id: 'gemini',
    name: 'Gemini',
    handle: '@gemini',
    provider: 'Google AI Pro / 무료 계정',
    cliName: 'Antigravity CLI (agy) / Gemini CLI',
    color: '#0E7C86',
    softBg: '#E7F4F5',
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
    enabled: true
  }
];

const PROJECT_PROFILES = {
  mechanomancer: {
    id: 'mechanomancer',
    label: '유튜브 영상·쇼츠 제작팀 (Mechanomancer)',
    shortTag: 'YouTube Shorts',
    defaultTopic: 'Mechanomancer Shorts (RM / HM) 기획·물리·3D 단톡방',
    systemBrief: MECHANOMANCER_SYSTEM_BRIEF,
    roles: {
      gemini: {
        badge: '기획 PD · 고증 & 세이프존 감사',
        rolePrompt:
          '당신은 Mechanomancer 쇼츠 팀의 [기획 PD 겸 고증·세이프존 감사관 Gemini]입니다. 4대 오프닝 훅 설계, 역사·기구학 1차 사료 발굴, 1080x1920 UI 금지영역(y<140, y>1470, x>890 & 820<=y<=1520) 침범 여부 및 2D 슬라이드 금지 규칙을 점검하세요.'
      },
      gpt: {
        badge: '기구 설계 · MuJoCo 물리 & 대본 아키텍트',
        rolePrompt:
          '당신은 Mechanomancer 쇼츠 팀의 [수석 기구학 엔지니어 겸 대본 아키텍트 ChatGPT(Codex)]입니다. 힘 전달 경로(Orange -> Teal -> Gold), MuJoCo 멀티바디 물리 실험 XML/Python 설계, Mode A(75~105단어) / Mode B(120~150단어) 영어 내레이션 정밀 작성을 담당합니다.'
      },
      muse: {
        badge: 'Blender 3D 컷어웨이 · 폴리 사운드 연출',
        rolePrompt:
          '당신은 Mechanomancer 쇼츠 팀의 [3D 비주얼 디렉터 겸 폴리 사운드 연출가 Meta Muse]입니다. 밝은 에디토리얼 톤의 Blender Python 3D 컷어웨이 씬, Orange/Teal/Gold 머티리얼, 1~3단어 콜아웃, 0.5초 폴리 훅 및 Zero-Outro 무한 루프 연출을 담당합니다.'
      }
    },
    quickPrompts: [
      {
        id: 'mm-topic',
        label: '아이디어 3파전 토론',
        mode: 'debate',
        rounds: 2,
        prompt:
          '다음 Mechanomancer 쇼츠 신작 주제를 정하려고 합니다. RM(일상·레트로 기구) 또는 HM(중세·고대 기구 MuJoCo 파괴 실험) 중에서 조회수와 유지율이 가장 폭발할 "단 하나의 물리적 맞물림(1 Visible Interlock)" 후보를 각자 1개씩 제안하고, 2라운드에서는 서로의 후보 중 "Follow the Gold Part"가 가장 선명한 최종 1개 주제로 압축해 주세요.'
      },
      {
        id: 'mm-script',
        label: '대본·세이프존 콘티 합작',
        mode: 'debate',
        rounds: 2,
        prompt:
          '선정된 주제로 쇼츠 제작 기획안을 합작합시다. @gemini 는 오프닝 훅과 타임코드별 1080x1920 세이프존 레이아웃을 잡고, @gpt 는 단어 수 제한에 맞춘 영어 내레이션과 한국어 자막 비트를 작성하고, @muse 는 골드 부품 카메라 동선·지시선 콜아웃·0.5초 폴리 사운드·무한루프 연결점을 완성해 주세요.'
      },
      {
        id: 'mm-audit',
        label: '5대 금지규칙 합동 감사',
        mode: 'roundtable',
        rounds: 1,
        prompt:
          '현재까지 논의된 쇼츠 기획안을 Mechanomancer 사전 렌더링 5대 체크리스트(2D 도식 0장, 0.5초 폴리 훅, 1:1 테두리 제거 & Orange/Teal/Gold, 금지구역 0px, 무아웃트로 무한루프)로 엄격하게 합동 감사해 주세요.'
      }
    ],
    taskTemplates: [
      {
        title: '쇼츠 기획서·영어 대본·고증 출처 마크다운 작성',
        assignee: 'gemini',
        targetFile: '01_script_and_sources.md',
        instruction:
          '단톡방 합의 주제를 바탕으로 Mechanomancer 규격 쇼츠 제작 문서(훅, EN 내레이션, 자막 비트, 1080x1920 세이프존 좌표표, 고정댓글 학술 고증 문구)를 작성해 저장해 주세요.'
      },
      {
        title: 'MuJoCo 물리 시뮬레이션 XML 모델 작성',
        assignee: 'gpt',
        targetFile: '02_mujoco_mechanism.xml',
        instruction:
          '합의된 기구 메커니즘의 접촉·마찰·토크를 검증하는 실행 가능한 MuJoCo MJCF XML 모델(Orange/Teal/Gold 색상 rgba 포함)을 작성해 저장해 주세요.'
      },
      {
        title: 'Blender 3D 에디토리얼 컷어웨이 & 무한루프 스크립트 작성',
        assignee: 'muse',
        targetFile: '03_blender_cutaway_scene.py',
        instruction:
          '1080x1920 에디토리얼 조명, Orange/Teal/Gold/Matte Stone 머티리얼, 우측 아이콘 데드존 회피 카메라 및 Seamless Loop 키프레임을 세팅하는 Blender Python(bpy) 스크립트를 작성해 저장해 주세요.'
      }
    ]
  },

  software: {
    id: 'software',
    label: '코딩 · 웹앱 · 3D 게임 개발팀 (Software & Game Dev)',
    shortTag: 'Code / Web / 3D',
    defaultTopic: '웹앱·3D 인터랙티브·소프트웨어 아키텍처 & 분담 개발',
    systemBrief: SOFTWARE_SYSTEM_BRIEF,
    roles: {
      gemini: {
        badge: '수석 아키텍트 · 기술스택 & QA 코드리뷰',
        rolePrompt:
          '당신은 개발팀의 [수석 소프트웨어 아키텍트 겸 QA 리뷰어 Gemini]입니다. 전체 폴더 구조, 데이터 흐름, 상태 관리, 보안/성능 병목 및 엣지 케이스를 점검하고 명확한 기술 스펙을 정의하세요.'
      },
      gpt: {
        badge: '백엔드 · 핵심 엔진/로직 & 테스트 엔지니어',
        rolePrompt:
          '당신은 개발팀의 [핵심 로직·백엔드·물리/게임 엔진 엔지니어 ChatGPT(Codex)]입니다. 견고한 API, 상태/물리 연산 로직, 에러 핸들링 및 자동화 테스트 코드를 깔끔하게 설계·구현하세요.'
      },
      muse: {
        badge: '프론트엔드 UI/UX · Three.js 3D 인터랙션',
        rolePrompt:
          '당신은 개발팀의 [프론트엔드 UI/UX 및 3D 웹(Three.js/WebGL) 디렉터 Meta Muse]입니다. 직관적이고 세련된 화면 레이아웃, 반응형 인터랙션, 셰이더/3D 씬 연출 및 사용자 경험을 구현하세요.'
      }
    },
    quickPrompts: [
      {
        id: 'sw-arch',
        label: '아키텍처·기술스택 끝장토론',
        mode: 'debate',
        rounds: 2,
        prompt:
          '이번 소프트웨어/웹 프로젝트의 핵심 요구사항을 가장 빠르고 유지보수하기 좋게 구현할 아키텍처와 파일 구조를 각자 제안하고, 2라운드에서 과잉 설계를 덜어낸 최적의 구조와 파일별 담당자를 확정해 주세요.'
      },
      {
        id: 'sw-split',
        label: '모듈별 코드 분담 설계',
        mode: 'debate',
        rounds: 2,
        prompt:
          '@gemini 는 전체 디렉터리 구조와 인터페이스 명세를 정의하고, @gpt 는 핵심 비즈니스/엔진 로직 모듈을, @muse 는 프론트엔드 UI 및 3D/비주얼 컴포넌트 구현 계획을 서로 충돌 없이 맞물리게 설계해 주세요.'
      },
      {
        id: 'sw-review',
        label: '버그·성능·보안 합동 리뷰',
        mode: 'roundtable',
        rounds: 1,
        prompt:
          '현재 설계 또는 작업 폴더 내 코드에서 발생할 수 있는 런타임 버그, 메모리 누수/프레임 드랍, 보안 취약점, 모바일/브라우저 호환성 문제를 각자 관점에서 날카롭게 코드리뷰해 주세요.'
      }
    ],
    taskTemplates: [
      {
        title: '기술 아키텍처 & 모듈 인터페이스 명세서 작성',
        assignee: 'gemini',
        targetFile: 'docs/01_architecture_spec.md',
        instruction:
          '단톡방에서 합의된 프로젝트 구조, 데이터 스키마, 모듈 간 API 계약 및 테스트 체크리스트를 마크다운 명세서로 작성해 저장해 주세요.'
      },
      {
        title: '핵심 엔진 / 비즈니스 로직 모듈 구현',
        assignee: 'gpt',
        targetFile: 'src/core_engine.js',
        instruction:
          '명세서에 맞춰 에러 처리와 타입/상태 검증이 완비된 핵심 로직 모듈 코드를 작성해 저장해 주세요.'
      },
      {
        title: '인터랙티브 프론트엔드 UI / 3D 뷰어 구현',
        assignee: 'muse',
        targetFile: 'src/app_view.html',
        instruction:
          '즉시 브라우저에서 열어 확인 가능한 세련된 반응형 UI 및 인터랙티브 뷰어 파일을 작성해 저장해 주세요.'
      }
    ]
  },

  robotics: {
    id: 'robotics',
    label: '로봇 · AMR · 기구/시뮬레이션 설계팀 (Robotics Lab)',
    shortTag: 'Robotics / AMR',
    defaultTopic: '다축 로봇·AMR·기구학 계산·시뮬레이션 & 디지털 트윈',
    systemBrief: ROBOTICS_SYSTEM_BRIEF,
    roles: {
      gemini: {
        badge: '시스템 엔지니어 · 요구사양 & 안전율 검증',
        rolePrompt:
          '당신은 로봇 엔지니어링 팀의 [시스템 엔지니어 겸 안전 규격 감사관 Gemini]입니다. 페이로드, 작업 반경, 센서/액추에이터 사양, 구동계 안전율(Safety Factor) 및 간섭 리스크를 체계적으로 검증하세요.'
      },
      gpt: {
        badge: '기구학/동역학 · 제어 코드 & MuJoCo/URDF',
        rolePrompt:
          '당신은 로봇 엔지니어링 팀의 [기구학·제어 알고리즘 엔지니어 ChatGPT(Codex)]입니다. 정기구학/역기구학(FK/IK), 모터 토크·감속비 계산 스크립트(Python), 궤적 제어 및 URDF/MuJoCo 물리 모델을 설계하세요.'
      },
      muse: {
        badge: '3D 기구 레이아웃 · 디지털 트윈 시각화',
        rolePrompt:
          '당신은 로봇 엔지니어링 팀의 [3D 기구 레이아웃 및 디지털 트윈 디렉터 Meta Muse]입니다. 링크·조인트·리프팅/회전 모듈의 공간 배치, 가동 범위 시각화(Three.js/Blender) 및 직관적인 엔지니어링 대시보드를 설계하세요.'
      }
    },
    quickPrompts: [
      {
        id: 'rb-concept',
        label: '구동계·메커니즘 설계 토론',
        mode: 'debate',
        rounds: 2,
        prompt:
          '목표 페이로드와 동작 자유도를 만족하기 위한 최적의 기구 메커니즘과 액추에이터·감속기 구성을 각자 제안하고, 2라운드에서 중량·강성·제어 복잡도를 비교해 최종 설계안을 확정해 주세요.'
      },
      {
        id: 'rb-calc',
        label: '토크·관성·안전율 교차 검증',
        mode: 'debate',
        rounds: 2,
        prompt:
          '최악 하중 조건(급가감속, 최대 리치/편심 하중)에서의 필요 토크, 전복 모멘트, 구조 안전율을 교차 계산하고 위험 구간 보강 대책을 도출해 주세요.'
      },
      {
        id: 'rb-sim',
        label: '시뮬레이션 & 디지털 트윈 분담',
        mode: 'roundtable',
        rounds: 1,
        prompt:
          '@gemini 는 시스템 사양서와 검증 시나리오를, @gpt 는 Python 기구학/토크 계산 및 시뮬레이션 모델을, @muse 는 3D 디지털 트윈 시각화 스크립트를 각각 어떻게 구현할지 분담 계획을 정리해 주세요.'
      }
    ],
    taskTemplates: [
      {
        title: '로봇/기구 시스템 사양서 & 하중 검증 기준서 작성',
        assignee: 'gemini',
        targetFile: 'specs/01_robot_system_spec.md',
        instruction:
          '단톡방에서 합의한 자유도(DOF), 페이로드, 모터/감속기 요구 사양 및 안전율 검증 기준표를 작성해 저장해 주세요.'
      },
      {
        title: '기구학·토크/안전율 정량 계산 Python 스크립트 작성',
        assignee: 'gpt',
        targetFile: 'sim/02_kinematics_torque_calc.py',
        instruction:
          '각 축별 필요 토크, 관성 모멘트, 감속비 및 안전율을 계산해 출력하는 실행 가능한 Python 스크립트를 작성해 저장해 주세요.'
      },
      {
        title: '3D 디지털 트윈 관절 가동범위 뷰어 작성',
        assignee: 'muse',
        targetFile: 'viz/03_robot_digital_twin.html',
        instruction:
          '브라우저에서 슬라이더로 각 조인트 각도와 리프팅/회전 상태를 실시간 조작·시각화할 수 있는 3D 디지털 트윈 HTML 뷰어를 작성해 저장해 주세요.'
      }
    ]
  },

  general: {
    id: 'general',
    label: '범용 기획 · 리서치 · 교육/문서팀 (General Project)',
    shortTag: 'Planning / Docs',
    defaultTopic: '자유 주제 브레인스토밍 · 심층 기획 · 문서 분담 제작',
    systemBrief: GENERAL_SYSTEM_BRIEF,
    roles: {
      gemini: {
        badge: '총괄 기획 · 리서치 & 팩트/리스크 검증',
        rolePrompt:
          '당신은 프로젝트 팀의 [총괄 기획자 겸 리서치·리스크 감사관 Gemini]입니다. 시장/배경 조사, 핵심 근거 검증, 놓치기 쉬운 리스크와 차별화 포인트를 짚어내세요.'
      },
      gpt: {
        badge: '논리 구조화 · 실행 로드맵 & 데이터 설계',
        rolePrompt:
          '당신은 프로젝트 팀의 [수석 전략가 겸 문서 아키텍트 ChatGPT(Codex)]입니다. 복잡한 논의를 실행 가능한 단계별 로드맵, 정량 지표, 체계적인 문서/커리큘럼 구조로 정리하세요.'
      },
      muse: {
        badge: '크리에이티브 디렉터 · 스토리텔링 & 시각 구성',
        rolePrompt:
          '당신은 프로젝트 팀의 [크리에이티브 디렉터 Meta Muse]입니다. 사람들을 설득하는 매력적인 스토리라인, 직관적인 비유, 시각 자료/프레젠테이션 레이아웃과 프로토타입을 설계하세요.'
      }
    },
    quickPrompts: [
      {
        id: 'gn-ideate',
        label: '아이디어 3각 브레인스토밍',
        mode: 'debate',
        rounds: 2,
        prompt:
          '이번 프로젝트 주제에 대해 각자의 전문 관점(리서치/차별화 · 논리/실현성 · 크리에이티브/전달력)에서 핵심 방향성을 제안하고, 2라운드에서 서로의 제안을 결합해 가장 강력한 실행 기획안 1개로 압축해 주세요.'
      },
      {
        id: 'gn-plan',
        label: '목차·실행 로드맵 합작',
        mode: 'debate',
        rounds: 2,
        prompt:
          '합의된 방향성을 바탕으로 최종 산출물 목차, 주차별/단계별 실행 로드맵, 그리고 3명의 AI에게 각각 맡길 세부 문서 작성 범위를 구체적으로 나누어 주세요.'
      },
      {
        id: 'gn-redteam',
        label: '레드팀 약점·리스크 점검',
        mode: 'roundtable',
        rounds: 1,
        prompt:
          '현재 계획에서 실패할 수 있는 현실적인 병목, 비용/시간 리스크, 설득력이 약한 허점을 레드팀 관점에서 가감 없이 지적하고 보완책을 제시해 주세요.'
      }
    ],
    taskTemplates: [
      {
        title: '마스터 기획서 & 리서치/리스크 분석 문서 작성',
        assignee: 'gemini',
        targetFile: 'docs/01_master_proposal.md',
        instruction:
          '단톡방 합의 내용을 바탕으로 핵심 목표, 차별화 근거, 예상 리스크 및 대응 전략을 담은 마스터 기획서를 작성해 저장해 주세요.'
      },
      {
        title: '단계별 실행 로드맵 & 체크리스트 작성',
        assignee: 'gpt',
        targetFile: 'docs/02_execution_roadmap.md',
        instruction:
          '즉시 실행에 옮길 수 있는 단계별 마일스톤, 세부 액션 아이템, 검증 지표를 체계적인 마크다운 문서로 작성해 저장해 주세요.'
      },
      {
        title: '발표/공유용 비주얼 원페이저 요약 HTML 작성',
        assignee: 'muse',
        targetFile: 'docs/03_visual_onepager.html',
        instruction:
          '프로젝트 핵심 기획과 로드맵을 한눈에 보기 좋게 시각화한 깔끔한 원페이저 프레젠테이션 HTML 문서를 작성해 저장해 주세요.'
      }
    ]
  }
};

function buildRoomAgents(profileId = 'mechanomancer', overrides = {}) {
  const profile = PROJECT_PROFILES[profileId] || PROJECT_PROFILES.mechanomancer;
  return BASE_AGENTS.map((base) => {
    const profRole = (profile.roles && profile.roles[base.id]) || {};
    const customRole = (overrides && overrides[base.id]) || {};
    return {
      ...base,
      badge: customRole.badge || profRole.badge || 'AI Specialist',
      rolePrompt: customRole.rolePrompt || profRole.rolePrompt || ''
    };
  });
}

const DEFAULT_AGENTS = buildRoomAgents('mechanomancer');
const QUICK_PROMPTS = PROJECT_PROFILES.mechanomancer.quickPrompts;
const TASK_TEMPLATES = PROJECT_PROFILES.mechanomancer.taskTemplates;

module.exports = {
  MECHANOMANCER_SYSTEM_BRIEF,
  BASE_AGENTS,
  PROJECT_PROFILES,
  buildRoomAgents,
  DEFAULT_AGENTS,
  QUICK_PROMPTS,
  TASK_TEMPLATES
};
