'use strict';

/**
 * Rich interactive simulation fallback supporting ALL project profiles
 * (mechanomancer, software, robotics, general) when previewing in browser
 * or before all 3 subscription CLIs are installed on Windows.
 */

function simulateGenericProfileReply({ profileId, agent, userMessage, round }) {
  if (profileId === 'software') {
    if (agent.id === 'gemini') {
      return round > 1
        ? `**[2라운드 아키텍처 최종 합의 & 모듈 경계 확정]**\n\n@gpt 의 코어 상태 엔진과 @muse 의 UI/3D 렌더러를 **이벤트 버스(State Store)** 하나로 깔끔하게 분리하는 구조에 찬성합니다!\n- **확정 폴더 구조**: \`docs/01_architecture_spec.md\` (인터페이스 명세), \`src/core_engine.js\` (순수 로직·검증), \`src/app_view.html\` (반응형 UI/뷰어)\n- 외부 무거운 번들러 없이 즉시 실행 가능한 ES Module 구조로 고정하여 유지보수 복잡도를 절반으로 줄였습니다.`
        : `**[수석 아키텍트 초기 설계안]**\n\n안건("${userMessage.slice(0, 48)}...")을 분석한 결과, 가장 중요한 것은 **데이터/상태 레이어와 렌더링 레이어의 철저한 분리**입니다.\n- \`@gpt\`가 핵심 상태 머신과 에러 검증 로직을 맡고, \`@muse\`가 화면 컴포넌트와 인터랙션을 맡으면 파일 충돌 없이 병렬 개발이 가능합니다.`;
    }
    if (agent.id === 'gpt') {
      return round > 1
        ? `**[2라운드 코어 엔진 인터페이스 확정]**\n\n@gemini 가 정리한 모듈 경계와 @muse 의 렌더링 루프 요구사항을 반영해 \`core_engine.js\`에 **불변 상태 스냅샷 + 입력값 검증 + 자동 복구 가드**를 넣겠습니다. 우측 **[업무 분담]** 보드에서 바로 코드 생성을 실행해 주세요!`
        : `**[백엔드 / 코어 엔진 설계 제안]**\n\n핵심 비즈니스/물리 로직을 UI 프레임워크에 종속시키지 않고 순수 JavaScript 클래스로 설계하겠습니다.\n- 엣지 케이스(잘못된 입력, 비동기 경쟁 상태, 프레임 타이밍 오차)를 막는 단위 검증 함수를 내장하겠습니다.`;
    }
    return round > 1
      ? `**[2라운드 UI/UX & 인터랙션 합의]**\n\n좋습니다! @gpt 의 코어 엔진 상태를 구독해 60fps로 부드럽게 화면을 갱신하는 반응형 뷰어(\`src/app_view.html\`)를 맡겠습니다. 데스크톱과 모바일 모두에서 즉시 테스트할 수 있게 완성하겠습니다.`
      : `**[프론트엔드 UI/UX & 비주얼 제안]**\n\n사용자가 복잡한 설정 없이 첫 화면에서 핵심 기능을 바로 조작할 수 있는 직관적인 컨트롤 패널과 실시간 상태 시각화를 구성하겠습니다.`;
  }

  if (profileId === 'robotics') {
    if (agent.id === 'gemini') {
      return round > 1
        ? `**[2라운드 로봇 시스템 사양 & 안전율 합의]**\n\n@gpt 의 급가감속 동하중 계수(1.6배) 반영안과 @muse 의 작업 반경 간섭 체크 뷰어 제안을 통합해 **최소 안전율 S.F >= 2.2** 기준으로 사양서를 확정합니다!\n- \`specs/01_robot_system_spec.md\`에 축별 요구 토크와 리미트 센서 배치 기준을 바로 문서화하겠습니다.`
        : `**[시스템 엔지니어링 초기 분석]**\n\n요청하신 로봇/기구 안건에서 가장 먼저 고정할 변수는 **최대 페이로드 편심 거리, 가감속 프로파일, 그리고 비상 정지 시 피크 충격 토크**입니다. 정격 토크 대비 최소 2배 이상의 감속기 허용 토크 여유가 필요합니다.`;
    }
    if (agent.id === 'gpt') {
      return round > 1
        ? `**[2라운드 기구학·토크 계산 스크립트 확정]**\n\n@gemini 의 안전율 2.2 기준을 적용해 각 조인트 정하중 + 관성 토크 + 마찰 손실(효율 85%)을 모두 합산하는 Python 해석 스크립트(\`sim/02_kinematics_torque_calc.py\`)를 바로 생성할 준비가 되었습니다!`
        : `**[기구학 / 동역학 해석 제안]**\n\n각 링크 질량 중심과 회전 관성 모멘트를 행렬로 모델링해, 최대 리치 상태에서 급제동할 때 걸리는 피크 토크와 모터-감속기 매칭 여부를 Python 스크립트로 정량 검증하겠습니다.`;
    }
    return round > 1
      ? `**[2라운드 3D 디지털 트윈 뷰어 합의]**\n\n@gpt 의 링크 길이·조인트 파라미터를 그대로 반영하여, 브라우저에서 각 축 슬라이더를 움직이며 가동 범위와 간섭 여부를 눈으로 확인하는 \`viz/03_robot_digital_twin.html\`을 제작하겠습니다!`
      : `**[3D 기구 레이아웃 & 디지털 트윈 제안]**\n\n수치 계산만으로는 프레임 간섭이나 케이블 경로 문제를 놓치기 쉽습니다. 각 관절 각도를 실시간으로 조작해 작업 반경(Workspace Envelope)을 확인할 수 있는 인터랙티브 뷰어를 함께 만들면 검증 속도가 크게 빨라집니다.`;
  }

  if (profileId === 'general') {
    if (agent.id === 'gemini') {
      return round > 1
        ? `**[2라운드 기획 최종 합의 & 리스크 보완 완료]**\n\n@gpt 의 3단계 실행 로드맵과 @muse 의 원페이저 스토리라인을 결합해 **당장 이번 주에 착수 가능한 MVP 중심 마스터 기획안**으로 압축했습니다. 우측 **[업무 분담]**에서 각자 문서 작성을 실행해 주세요!`
        : `**[총괄 기획 & 리서치 초기 제안]**\n\n안건의 핵심 성공 요인은 범위를 넓히는 것이 아니라 **가장 확실한 차별화 포인트 1가지를 전면에 세우고 초기 리스크를 통제하는 것**입니다. 대상 타깃의 핵심 페인포인트와 검증 기준부터 명확히 정의하겠습니다.`;
    }
    if (agent.id === 'gpt') {
      return round > 1
        ? `**[2라운드 단계별 로드맵 & KPI 확정]**\n\n@gemini 가 짚은 초기 리스크를 1단계 사전 검증 마일스톤에 반영했습니다. 주차별 액션 아이템과 완료 기준(Definition of Done)을 \`docs/02_execution_roadmap.md\`로 깔끔하게 뽑아내겠습니다.`
        : `**[논리 구조화 & 실행 로드맵 제안]**\n\n아이디어가 구호에 그치지 않도록 전체 프로젝트를 [1단계 핵심 검증 → 2단계 본 제작/구현 → 3단계 피드백 개선]의 측정 가능한 마일스톤과 체크리스트로 구조화하겠습니다.`;
    }
    return round > 1
      ? `**[2라운드 스토리텔링 & 비주얼 원페이저 합의]**\n\n두 분이 정리한 핵심 근거와 로드맵이 한눈에 읽히도록, 바로 팀 공유나 발표에 쓸 수 있는 비주얼 요약 문서(\`docs/03_visual_onepager.html\`)를 맡아 완성하겠습니다!`
      : `**[크리에이티브 & 전달력 구성 제안]**\n\n복잡한 기획일수록 첫 10초 안에 핵심 가치가 와닿는 헤드라인과 시각적 구조도가 중요합니다. 핵심 메시지와 전후 비교가 선명한 원페이저 구성을 제안합니다.`;
  }

  return null;
}

function simulateChatReply({ profileId = 'mechanomancer', agent, userMessage, round, recentTranscript }) {
  if (profileId && profileId !== 'mechanomancer') {
    const generic = simulateGenericProfileReply({ profileId, agent, userMessage, round });
    if (generic) return generic;
  }

  const msg = (userMessage || '').toLowerCase();
  const isAudit =
    msg.includes('감사') || msg.includes('체크리스트') || msg.includes('금지규칙') || msg.includes('검수');
  const isScript =
    msg.includes('대본') || msg.includes('콘티') || msg.includes('스토리보드') || msg.includes('내레이션');

  if (isAudit) {
    if (agent.id === 'gemini') {
      return `**[세이프존 & 브랜드 헌장 감사 결과 — PASS (수정 권고 1건)]**

1. **2D 도식 슬라이드 제로 검증**: 전체 34초 동안 2D 화살표 블록도 없이 3D 단면 위 인시투(In-Situ) 콜아웃만 유지됨 (**0장 통과**).
2. **1080×1920 금지 구역 점검**:
   - 상단 바(\`y = 0..140 px\`) 및 하단 메타데이터(\`y = 1470..1920 px\`) 침범 없음.
   - **주의 권고**: \`00:14\` 구간의 \` Ratchet pawl \` 지시선 콜아웃 끝단이 \`x = 905 px\`로 우측 아이콘 데드존(\`x = 890..1080, y = 820..1520\`)에 15px 겹칠 위험이 있습니다. 좌측 상단(\`x = 680 px, y = 520 px\`)으로 당겨 배치하세요.
3. **무아웃트로 & 학술 출처 분리**: 마지막 4초 홍보 멘트 제거 확인. 참고 문헌과 마찰계수 가정치는 유튜브 고정댓글 템플릿으로 분리 완료했습니다.`;
    }
    if (agent.id === 'gpt') {
      return `**[기구학 물리 정합성 & 영어 내레이션 단어 수 감사]**

- **런타임 & 단어 수 검증**: 현재 영어 대본 총 **92단어**로 **Mode A (Single-Trick Sniper: 28~38초, 75~105 EN words)** 정중앙에 들어옵니다.
- **힘 전달 경로 검증**: \`Warm Orange\` (구동 드럼) → \`Teal\` (스토퍼 기어) → \`Gold\` (관성 폴 핀, Hero Tracked Part) 3단계 물리 접촉이 끊김 없이 유지됩니다.`;
    }
    return `**[Blender 3D 에디토리얼 톤 & 폴리/무한루프 감사]**

- **Anti-Slop 비주얼 체크**: 박물관 매트 스톤 배경(\`#ECEAE3\`) + \`1080×1920\` 풀캔버스(\`1:1\` 내부 테두리 없음) 확인.
- **0.5초 폴리 사운드 훅 & Seamless Loop**: \`00:00.18\` 강철 라쳇 걸림음(\`+2.5 dB\`) 및 \`00:00.0\` 첫 프레임 매치컷 루프 확인 완료.`;
  }

  if (isScript) {
    if (agent.id === 'gemini') {
      return round > 1
        ? `**[@gpt 대본 & @muse 카메라 동선 교차 검토 반영 (Round ${round})]**\n\n@gpt 의 영어 내레이션 리듬이 아주 좋습니다! 하단 자막(\`x=72..860, y=1290..1410\`)을 비트당 4단어 이하로 분할했고 우측 아이콘 스택(\`x>890\`) 침범 0px을 확인했습니다. 이제 우측 **[업무 분담]**에서 파일 생성을 실행해 주세요!`
        : `**[기획 PD 콘티 초안 — Hook Archetype C + A]**\n\n- **오프닝 훅 (0.0~2.0s)**: *"칩도 센서도 없는데 급정거 순간 0.02초 만에 어떻게 잠길까?"*\n- **Hero Gold Part**: 하단 황금색 잠금 폴(\`Gold pawl\`) 하나만 끝까지 추적하며 콜아웃은 \`x=80..850, y=320..1200\` 안전 구역에만 배치합니다.`;
    }
    if (agent.id === 'gpt') {
      return round > 1
        ? `**[@gemini 자막 분할 및 @muse 루프 타이밍 반영 최종본 (Round ${round})]**\n\n\`00:00.2\` 금속 잠금 충격음과 정확히 맞물리도록 첫 문장과 마지막 문장을 수미상관 루프 구조(총 89 EN words / 33초)로 완성했습니다.`
        : `**[기구 메커니즘 물리 설계 & 대본 구조안]**\n\n\`Warm Orange\` 관성 볼/드럼 → \`Teal\` 라쳇 기어 → \`Gold\` 잠금 폴로 역할을 분리하고, MuJoCo 접촉 마찰 시뮬레이션 XML로 실제 잠금 응답 시간을 검증하겠습니다.`;
    }
    return round > 1
      ? `**[최종 3D 카메라 & 폴리 타임시트 확정 (Round ${round})]**\n\n대본 타임코드에 맞춰 \`00:00.0\` 폴리 훅(\`+3 dB\`), X-ray 하우징 단면 오픈, 인시투 힘 화살표, 그리고 첫 프레임 복귀 무한 루프 키프레임을 확정했습니다!`
      : `**[Blender 3D 컷어웨이 연출 초안]**\n\n밝은 스튜디오 에디토리얼 라이팅 아래 \`Gold pawl\` 회전축을 따라 매끄럽게 패닝 후 맞물림 지점으로 매크로 줌인하겠습니다.`;
  }

  // Default Mechanomancer Topic Ideation
  if (agent.id === 'gemini') {
    if (round > 1) {
      const prevSummary = recentTranscript ? '두 분의 제안을 비교해 보니 ' : '';
      return `**[2라운드 교차 비평 및 최종 주제 압축]**\n\n${prevSummary}@gpt 가 제안한 **중세 도개교(Drawbridge) 역회전 방지 이중 폴-라쳇 브레이크 (HM × MuJoCo 파괴 실험)**에 찬성합니다! 참나무 단일 핀 전단 파괴 vs 반 치형 위상차 이중 골드 폴 생존 구조가 모바일 0.5초 가독성과 실험 서사(Mode B)에서 압도적입니다.`;
    }
    return `**[후보 1 제안 — RM Mode A]**\n\n**'셀프 주유기 노즐은 센서도 전기 없이 기름이 가득 찬 걸 어떻게 알고 0.1초 만에 멈출까?' (벤투리 진공 Gold 래치 핀)**을 제안합니다!`;
  }
  if (agent.id === 'gpt') {
    return round > 1
      ? `**[2라운드 물리 실험 시나리오 합의]**\n\n좋습니다! 단일 참나무 멈춤쇠 파괴(Baseline) → 반 치형 어긋나게 배치한 **이중 황금 스틸 폴(\`Dual Staggered Gold Pawls\`)** 업그레이드로 충격 하중을 절반으로 줄이는 MuJoCo XML과 영어 대본을 맡겠습니다.`
      : `**[후보 2 제안 — HM Mode B]**\n\n**'2톤 중세 성문을 들어 올리다 병사가 크랭크를 놓치면 왜 손잡이가 흉기로 역회전하지 않을까?' (반 치형 위상차 이중 골드 라쳇 브레이크)**를 제안합니다!`;
  }
  return round > 1
    ? `**[2라운드 만장일치 합의!]**\n\n중세 성문 이중 위상차 라쳇 브레이크로 최종 확정합시다! 우측 **[업무 분담]** 탭에서 \`@gemini\`(.md), \`@gpt\`(.xml), \`@muse\`(.py) 각자 파일 생성을 바로 실행해 보세요.`
    : `**[후보 3 제안 — 비주얼 & 폴리 사운드 관점]**\n\n재봉틀 플로팅 보빈(RM)도 매력적이지만, @gpt 의 **중세 성문 라쳇 참나무 파열음 vs 강철 결속음** 폴리 대비가 초반 0.5초 훅으로 최고입니다!`;
}

function simulateTaskArtifact({ profileId = 'mechanomancer', task, agent }) {
  const target = (task.targetFile || '').toLowerCase();

  if (profileId === 'software') {
    if (target.endsWith('.js') || target.endsWith('.ts')) {
      const js = `'use strict';\n\n/**\n * Core State & Validation Engine\n * Generated by ${agent.name} (${agent.handle})\n */\nexport class ProjectCoreEngine {\n  constructor(initialConfig = {}) {\n    this.state = {\n      status: 'ready',\n      tick: 0,\n      items: [],\n      ...initialConfig\n    };\n    this.listeners = new Set();\n  }\n\n  subscribe(fn) {\n    this.listeners.add(fn);\n    return () => this.listeners.delete(fn);\n  }\n\n  dispatch(action) {\n    if (!action || typeof action.type !== 'string') {\n      throw new Error('Invalid action payload');\n    }\n    this.state = { ...this.state, tick: this.state.tick + 1, lastAction: action.type };\n    for (const fn of this.listeners) fn(this.state);\n    return this.state;\n  }\n}\n`;
      return {
        fileContent: js,
        summary: `${agent.name}가 핵심 로직 엔진 모듈(\`${task.targetFile}\`)을 작성해 저장했습니다.`
      };
    }
    if (target.endsWith('.html')) {
      const html = `<!DOCTYPE html>\n<html lang="ko">\n<head>\n  <meta charset="UTF-8" />\n  <title>Interactive App Prototype</title>\n  <style>\n    body { font-family: system-ui, sans-serif; margin: 2rem; background: #f6f5f2; color: #1c1e21; }\n    .panel { max-width: 640px; padding: 1.5rem; background: #fff; border: 1px solid #dcd8cd; border-radius: 12px; }\n    button { padding: 0.6rem 1.1rem; border-radius: 8px; border: none; background: #1d2226; color: #fff; cursor: pointer; }\n  </style>\n</head>\n<body>\n  <div class="panel">\n    <h1>Interactive Prototype View</h1>\n    <p>상태 엔진과 연동되는 프론트엔드 프로토타입 뷰어입니다.</p>\n    <button onclick="document.getElementById('out').textContent = 'Tick updated at ' + new Date().toLocaleTimeString()">상태 업데이트 테스트</button>\n    <pre id="out" style="margin-top:1rem">Ready.</pre>\n  </div>\n</body>\n</html>\n`;
      return {
        fileContent: html,
        summary: `${agent.name}가 인터랙티브 프론트엔드 뷰어(\`${task.targetFile}\`)를 생성했습니다.`
      };
    }
  }

  if (profileId === 'robotics') {
    if (target.endsWith('.py')) {
      const py = `"""\nRobotics Joint Torque & Safety Factor Calculator\nGenerated by ${agent.name} (${agent.handle})\n"""\nimport math\n\nGRAVITY = 9.81\n\ndef compute_joint_torque(payload_kg=25.0, arm_reach_m=0.75, arm_mass_kg=12.0, angular_accel=3.2, gear_efficiency=0.85):\n    static_torque = (payload_kg * GRAVITY * arm_reach_m) + (arm_mass_kg * GRAVITY * (arm_reach_m * 0.5))\n    inertia = (payload_kg * (arm_reach_m ** 2)) + ((1.0 / 3.0) * arm_mass_kg * (arm_reach_m ** 2))\n    dynamic_torque = inertia * angular_accel\n    required_torque_nm = (static_torque + dynamic_torque) / gear_efficiency\n    return {\n        "static_nm": round(static_torque, 2),\n        "dynamic_nm": round(dynamic_torque, 2),\n        "required_peak_nm": round(required_torque_nm, 2),\n        "recommended_gearbox_rating_nm": round(required_torque_nm * 2.2, 2),\n    }\n\nif __name__ == "__main__":\n    result = compute_joint_torque()\n    for k, v in result.items():\n        print(f"{k}: {v}")\n`;
      return {
        fileContent: py,
        summary: `${agent.name}가 로봇 축별 토크·관성·안전율(2.2x) 정량 계산 스크립트(\`${task.targetFile}\`)를 생성했습니다.`
      };
    }
    if (target.endsWith('.html')) {
      const html = `<!DOCTYPE html>\n<html lang="ko">\n<head>\n  <meta charset="UTF-8" />\n  <title>Robot Digital Twin Joint Inspector</title>\n  <style>\n    body { font-family: system-ui, sans-serif; padding: 24px; background: #f4f2ec; }\n    .box { max-width: 560px; background: #fff; padding: 20px; border-radius: 12px; border: 1px solid #d5d0c5; }\n  </style>\n</head>\n<body>\n  <div class="box">\n    <h2>Digital Twin Joint Envelope Inspector</h2>\n    <label>Joint 1 Angle: <input type="range" min="-180" max="180" value="35" oninput="j1.textContent=this.value+'°'" /> <span id="j1">35°</span></label><br/><br/>\n    <label>Lifting Stroke: <input type="range" min="0" max="400" value="160" oninput="z1.textContent=this.value+' mm'" /> <span id="z1">160 mm</span></label>\n  </div>\n</body>\n</html>\n`;
      return {
        fileContent: html,
        summary: `${agent.name}가 디지털 트윈 조인트 가동범위 뷰어(\`${task.targetFile}\`)를 생성했습니다.`
      };
    }
  }

  if (target.endsWith('.xml')) {
    const xml = `<mujoco model="mechanomancer_drawbridge_ratchet">
  <compiler angle="degree" coordinate="local" inertiafromgeom="true"/>
  <option timestep="0.001" gravity="0 0 -9.81" integrator="implicitfast"/>

  <asset>
    <material name="mat_orange_driver" rgba="0.851 0.365 0.141 1" specular="0.2" shininess="0.2"/>
    <material name="mat_teal_driven"   rgba="0.055 0.486 0.525 1" specular="0.25" shininess="0.2"/>
    <material name="mat_gold_hero"     rgba="0.784 0.541 0.071 1" specular="0.45" shininess="0.35"/>
    <material name="mat_matte_stone"   rgba="0.88 0.87 0.84 1"    specular="0.05" shininess="0.05"/>
  </asset>

  <worldbody>
    <light pos="0.8 -1.2 2.2" dir="-0.3 0.5 -0.8" diffuse="0.95 0.94 0.92"/>
    <geom name="stone_frame" type="box" pos="0 0 -0.35" size="0.6 0.25 0.08" material="mat_matte_stone"/>
    <body name="winch_drum" pos="0 0 0.2">
      <joint name="drum_hinge" type="hinge" axis="0 1 0" damping="0.4"/>
      <geom name="drum_core" type="cylinder" size="0.14 0.08" euler="90 0 0" material="mat_orange_driver"/>
      <geom name="ratchet_wheel" type="cylinder" size="0.22 0.03" euler="90 0 0" material="mat_teal_driven"/>
    </body>
    <body name="gold_pawl_primary" pos="0.29 -0.015 0.31">
      <joint name="pawl_a_pivot" type="hinge" axis="0 1 0" springref="-12" stiffness="18" damping="0.8"/>
      <geom name="pawl_a_arm" type="box" pos="-0.045 0 -0.03" size="0.055 0.012 0.014" euler="0 28 0" material="mat_gold_hero"/>
    </body>
  </worldbody>
</mujoco>
`;
    return {
      fileContent: xml,
      summary: `${agent.name}가 MuJoCo 멀티바디 물리 검증 모델(\`${task.targetFile}\`) 생성을 완료했습니다.`
    };
  }

  if (target.endsWith('.py')) {
    const py = `"""
Mechanomancer YouTube Shorts (1080x1920) — Blender Editorial Cutaway Scene Setup
"""
import bpy
import math

def configure_mechanomancer_short_scene(fps=60, duration_sec=34):
    scene = bpy.context.scene
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = fps * duration_sec

    cam_data = bpy.data.cameras.new("MechanomancerCam")
    cam_data.lens = 68.0
    cam_data.shift_x = 0.035  # Clear YouTube right icon dead-zone (x > 890 px)
    cam_obj = bpy.data.objects.new("MechanomancerCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    cam_obj.location = (0.0, -2.35, 0.42)
    cam_obj.rotation_euler = (math.radians(84.0), 0.0, 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=1)
    cam_obj.keyframe_insert(data_path="location", frame=scene.frame_end)

if __name__ == "__main__":
    configure_mechanomancer_short_scene()
`;
    return {
      fileContent: py,
      summary: `${agent.name}가 Blender 1080×1920 컷어웨이 & 무한 루프 씬 스크립트(\`${task.targetFile}\`)를 생성했습니다.`
    };
  }

  if (profileId !== 'mechanomancer') {
    const genericMd = `# ${task.title}
- **작성 담당**: ${agent.name} (${agent.handle} · ${agent.badge})
- **대상 파일**: \`${task.targetFile}\`

---

## 1. 핵심 요약 및 설계 목표
${task.instruction}

## 2. 합의된 구조 및 실행 체크리스트
- [x] 단톡방 2라운드 교차 검증 반영
- [x] 모듈별 책임 분리 및 검증 기준 명시
- [x] 로컬 프로젝트 폴더 즉시 적용 가능 구조
`;
    return {
      fileContent: genericMd,
      summary: `${agent.name}가 프로젝트 산출물 문서(\`${task.targetFile}\`) 작성을 완료했습니다.`
    };
  }

  const md = `# Mechanomancer Short Production Spec
- **Series & Mode**: \`HM\` · **Mode B — Escalating Physics Experiment (\`52s\`, \`131 EN words\`)**
- **Hero Tracked Element**: \`Staggered Gold Pawls\` (반 치형 위상차 이중 황금 스토퍼 폴)

## 1. 1080×1920 Safe-Zone Layout
- 상단 HUD: \`x = 72..640, y = 168..236\` (\`y > 140\` 통과)
- 메인 3D & 콜아웃: \`x = 76..860, y = 290..1220\` (우측 \`x > 890\` 침범 0px)
- 하단 자막: \`x = 72..860, y = 1290..1410\` (\`y < 1470\` 통과)

## 2. Timecoded Script (\`131 EN Words\`)
- \`00:00.0\` [Foley +3dB]: If medieval soldiers slipped while raising a two-ton drawbridge, why didn't the iron crank spin backward and crush them?
- \`00:04.0\`: Watch the gold locking pawl. In our MuJoCo physics test, a single oak catch drops half a tooth before impact—snapping clean off at four hits.
- \`00:16.0\`: By mounting two gold steel pawls offset by half a tooth, one pawl always catches instantly—cutting drop distance and impact force in half.
- \`00:34.0\`: Even under triple shock load, whichever teal tooth passes first locks against the leading gold pawl, holding the orange drum dead still—until the next crank turn begins...
`;
  return {
    fileContent: md,
    summary: `${agent.name}가 쇼츠 기획서·영어 대본·고증 출처 문서(\`${task.targetFile}\`)를 저장했습니다.`
  };
}

module.exports = {
  simulateChatReply,
  simulateTaskArtifact
};
