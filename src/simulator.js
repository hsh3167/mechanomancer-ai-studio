'use strict';

/**
 * Rich interactive simulation fallback used when previewing in browser or
 * before all 3 subscription CLIs are installed on Windows.
 */

function simulateChatReply({ agent, userMessage, round, totalRounds, recentTranscript }) {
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

- **런타임 & 단어 수 검증**: 현재 영어 대본 총 **92단어**로 **Mode A (Single-Trick Sniper: 28~38초, 75~105 EN words)** 정중앙에 들어옵니다 (평균 발화 속도 기준 \`33.5초\`, 문장 간 무음 \`0.12s\` 이하).
- **힘 전달 경로 검증**:
  - \`Warm Orange\` (구동 드럼/웨이트 토크) → \`Teal\` (역회전 스토퍼 기어) → \`Gold\` (관성 폴 핀, Hero Tracked Part) 3단계 물리 접촉이 한 프레임도 끊기지 않습니다.
- **MuJoCo 검증 포인트**: 폴 핀 접촉 마찰계수 \`mu = 0.45\`, 충격 감쇠 파라미터를 명시해 가짜 애니메이션이 아닌 실제 리지드바디 충돌 반동이 나오도록 고정했습니다.`;
    }
    return `**[Blender 3D 에디토리얼 톤 & 폴리/무한루프 감사]**

- **Anti-Slop 비주얼 체크**: 어두운 네온 배경 배제, 박물관 매트 스톤 배경(\`#ECEAE3\`) + \`1080×1920\` 풀캔버스(\`1:1\` 내부 테두리 없음) 확인.
- **0.5초 폴리 사운드 훅**: \`00:00.18\`에 무거운 강철 라쳇 걸림음(\`+2.5 dB\` over BGM) 배치.
- **Zero-Outro Seamless Loop**: \`00:33.5\` 마지막 프레임에서 골드 핀이 원점 슬롯에 정확히 안착하는 순간 컷하여 \`00:00.0\` 첫 프레임 장력 상태와 매치컷으로 완벽히 루프됩니다.`;
  }

  if (isScript) {
    if (agent.id === 'gemini') {
      if (round > 1) {
        return `**[@gpt 대본 & @muse 카메라 동선 교차 검토 반영 (Round ${round})]**

@gpt 가 작성한 **91단어 영어 내레이션** 리듬이 아주 좋습니다! 다만 \`00:18\` 구간의 자막 비트가 7단어라 모바일 가독성을 위해 **4단어씩 2비트**로 쪼갰습니다.

- **확정 레이아웃 좌표 (1080×1920 Safe Zone)**:
  - 상단 HUD 타이틀 (\`x=72..920, y=170..250\`): \`NO POWER. PURE GEOMETRY.\`
  - 3D 메커니즘 본체 (\`x=60..870, y=290..1220\`): 우측 아이콘 스택(\`x>890\`) 완전 회피
  - 하단 다이내믹 자막 (\`x=72..860, y=1290..1410\`): 비트당 3~5단어
- 이제 우측 **[업무 분담 보드]**에서 저에게 최종 기획서(\`01_script_and_sources.md\`) 생성을 맡겨 주세요!`;
      }
      return `**[기획 PD 콘티 초안 — Hook Archetype C + A 결합]**

- **선정 포맷**: \`RM\` × \`Mode A (33초)\` — **자동차 안전벨트 이중 관성 잠금장치 (Seatbelt Dual-Inertia Pendulum Lock)**
- **오프닝 훅 (0.0~2.0s)**: *"칩도 센서도 없는데, 천천히 당기면 풀리고 급정거하면 0.02초 만에 어떻게 잠길까?"* (Archetype C: 무전원 기구 지능)
- **Hero Gold Part**: 하단 **황금색 관성 추와 잠금 폴(\`Gold pendulum pawl\`)** 하나만 끝까지 추적합니다.
- **세이프존 배치**: 모든 지시선 태그(\` Spool gear \`, \` Inertia ball \`, \` Gold pawl \`)는 \`x = 80..850 px\`, \`y = 320..1200 px\` 안에만 고정합니다.`;
    }
    if (agent.id === 'gpt') {
      if (round > 1) {
        return `**[@gemini 자막 분할 및 @muse 루프 타이밍 반영 최종본 (Round ${round})]**

@muse 가 제안한 \`00:00.2\` 금속 잠금 충격음과 정확히 맞물리도록 첫 문장과 마지막 문장을 수미상관 루프 구조로 다듬었습니다 (**총 89 EN words / 33초**):

\`\`\`text
[00:00.0 - 00:03.5] Pull a seatbelt slowly, and it glides right out. Yank it in a crash, and it locks solid—with zero electronics.
[00:03.5 - 00:11.0] Watch the gold locking pawl underneath. During normal driving, the orange steel ball rests deep in its bowl, keeping the gold pawl clear of the teal ratchet teeth.
[00:11.0 - 00:21.0] The instant your car slams the brakes, inertia hurls that ball forward up the curved ramp—lifting the gold pawl straight into a single teal tooth.
[00:21.0 - 00:29.0] Even if the car rolls over, the tilted ball still pushes the gold pawl up.
[00:29.0 - 00:33.0] Release tension, the ball drops back, and the belt resets—ready for the next pull...
\`\`\`
*(마지막 \`next pull...\` 직후 \`00:00.0\` 벨트 당김 프레임으로 즉시 루프)*`;
      }
      return `**[기구 메커니즘 물리 설계 & Mode A 대본 구조안]**

@gemini 가 잡은 안전벨트 관성 추 메커니즘은 **1 Short = 1 Visible Physical Interlock** 원칙에 완벽히 부합합니다.
핵심은 많은 분들이 헷갈리는 **'벨트 당김 가속도' vs '차체 감속 관성'** 중 **차체 감속 볼-램프(Ball-in-Cup) 기구** 하나에 집중하는 것입니다.

- **기능별 컬러 매핑**:
  - \`Warm Orange\`: 강철 관성 볼 & 하단 볼 컵 (힘의 트리거 원천)
  - \`Teal / Cyan\`: 벨트 스풀 라쳇 기어 (피동 잠금 휠)
  - \`Gold / Amber\`: 관성 볼에 밀려 올라가는 **잠금 레버 핀 (Gold Pawl)**
- MuJoCo에서 차체 감속 \`-0.7g\` 인가 시 볼이 경사면을 타고 올라가 \`0.018초\` 만에 라쳇 치형에 걸리는 접촉 시뮬레이션 XML을 바로 짤 수 있습니다.`;
    }
    if (round > 1) {
      return `**[최종 3D 카메라 & 폴리 타임시트 확정 (Round ${round})]**

@gpt 의 89단어 대본 타임코드에 맞춰 Blender 카메라와 폴리 사운드를 1:1 매핑했습니다:

1. \`00:00.0\`: **Foley Hook (\`+3 dB\`)** — 벨트 웨빙 당기는 마찰음 직후 묵직한 금속 라쳇 \`철컥!\` 정지음.
2. \`00:03.5\`: 하우징(\`Matte Gray\`) 우측 절반이 X-ray 단면으로 열리며 하단 \`Gold pawl\`에 1.3배 도리 인. 지시선 콜아웃 3개만 노출(\` Inertia ball \`, \` Gold pawl \`, \` Ratchet tooth \`).
3. \`00:11.0\`: 슬로모션(0.2x) 인시투 관성 벡터 화살표가 \`Orange ball\` 중심에서 전방으로 뻗으며 \`Gold pawl\`이 \`Teal tooth\`에 맞물리는 접촉면 클로즈업.
4. \`00:32.8 -> 00:00.0\`: 볼이 컵 중앙으로 복귀하며 스풀이 풀리는 정위치 카메라 각도를 \`00:00.0\` 시작 프레임과 100% 일치시켜 무한 루프 완성!`;
    }
    return `**[Blender 3D 컷어웨이 연출 & 사운드 디자인 초안]**

밝은 스튜디오 에디토리얼 룩(\`Softbox 3-point area light\`, 그림자 노이즈 없는 깔끔한 매트 셰이더)으로 구성하겠습니다.

- **카메라 워크**: 3~4초마다 끊기는 슬라이드 컷 없이, \`Gold pawl\`의 회전축을 따라 부드럽게 패닝 → 급제동 순간 맞물림 지점으로 매크로 줌인합니다.
- **인시투 다이어그램**: 별도 2D 그림 없이 3D 볼 위에 반투명 궤적 점(\`Gold trajectory dots\`)을 직접 렌더링합니다.`;
  }

  // Default: Topic ideation & debate
  if (agent.id === 'gemini') {
    if (round > 1) {
      const prevSummary = recentTranscript ? '두 분의 제안을 비교해 보니 ' : '';
      return `**[2라운드 교차 비평 및 최종 주제 압축]**

${prevSummary}@gpt 가 제안한 **중세 성문 역회전 방지 라쳇 윈치(HM)**와 @muse 의 **기계식 주유기 벤투리 자동 차단 노즐(RM)** 모두 훌륭하지만, 이번 에피소드 1순위로 **중세 도개교(Drawbridge) 역회전 방지 이중 폴-라쳇 브레이크 (HM × MuJoCo 파괴 실험)**에 한 표를 던집니다!

- **선정 이유**:
  1. **시각적 직관성**: 유체 흐름(주유기 공기압)보다 **참나무 윈치 기어와 황금색 스토퍼 핀(Gold Pawl)의 물리적 충돌·파손**이 모바일 0.5초 내 가독성에서 압도적입니다.
  2. **Mode B (48~58초) 실험 서사 완벽 부합**: \`단일 목재 핀 (하중 1.2톤에서 전단 파괴)\` → \`철제 스트랩 보강 + 이중 비대칭 골드 라쳇 (3.8톤 생존)\`으로 이어지는 MuJoCo 실험 쾌감이 확실합니다.
- **세이프존 설계**: 상단 \`y=160..250\`에 실시간 하중 게이지(\`LOAD: 3.8 TON\`) HUD를 띄우고 우측 \`x>890\` 데드존은 완전히 비우겠습니다.`;
    }
    return `**[후보 1 제안 — Hook Archetype C (무전원 기구 지능)]**

저는 **RM 시리즈(Mode A, 34초)** 후보로 **'셀프 주유소 주유기 노즐은 센서도 전기 없이 기름이 가득 찬 걸 어떻게 알고 0.1초 만에 멈출까?' (벤투리 진공 다이어프램 래치)**를 제안합니다!

- **오프닝 훅**: *"배터리도 전자 센서도 없는데, 기름이 끝까지 차오른 순간 무엇이 방아쇠를 튕겨낼까?"*
- **Follow the Gold Part**: 노즐 내부 방아쇠를 지탱하는 **황금색 볼-래치 핀(\`Gold latch pin\`)**이 진공 압력차로 쏙 빠지며 레버가 접히는 단 하나의 맞물림에 집중합니다.`;
  }

  if (agent.id === 'gpt') {
    if (round > 1) {
      return `**[2라운드 반론 및 물리 시뮬레이션 설계 합의]**

@gemini 의견에 동의합니다! 벤투리 노즐은 기압/유체 시각화를 잘못하면 2D 도식처럼 보일 위험이 있지만, **중세 성문(도개교) 윈치 역회전 브레이크(HM)**는 100% 순수 강체 접촉(Rigid-body Contact)이라 **MuJoCo 멀티바디 물리**의 진가를 보여줄 수 있습니다.

@muse 의 3D 카메라 연출과 결합해 이렇게 역할 분담하면 완벽합니다:
- **물리 실험 시나리오 (Mode B, 52초, 132 EN words)**:
  1. **Baseline**: 병사들이 손잡이를 놓친 순간 2톤 성문이 역낙하하며 단일 참나무 멈춤쇠가 산산조각 나는 충격 실험
  2. **Upgrade**: 위상차를 1/2 치형 어긋나게 배치한 **이중 황금 스틸 폴(\`Dual Staggered Gold Pawls\`)** 업그레이드 → 충격 하중을 절반으로 줄여 완벽 제동!
- 제가 바로 MuJoCo XML 모델과 영어 대본을 맡겠습니다.`;
    }
    return `**[후보 2 제안 — Hook Archetype A + B (역회전 브레이크 × MuJoCo 파괴 실험)]**

저는 **HM 시리즈(Mode B, 52초)** 후보로 **'중세 성문(도개교)을 들어 올리다 병사가 크랭크를 놓치면 왜 손잡이가 시속 90km 흉기로 역회전하지 않을까?' (이중 위상차 라쳇 폴 브레이크)**를 제안합니다!

- **MuJoCo 물리 포인트**:
  - \`Warm Orange\`: 2톤 도개교 체인이 당기는 메인 윈치 드럼
  - \`Teal\`: 비대칭 톱니 라쳇 휠
  - \`Gold\`: 반 치형(Half-tooth) 어긋나게 맞물리는 **이중 골드 스토퍼 폴(\`Staggered Gold Pawls\`)**
- 단일 핀일 때 충격 모멘트로 부러지는 장면 vs 반 치형 위상차 이중 핀으로 낙하 가속 거리 자체를 절반으로 줄여 버텨내는 장면을 비교하면 유지율이 폭발합니다!`;
  }

  // Muse
  if (round > 1) {
    return `**[2라운드 최종 비주얼 & 사운드 연출 합의 — 만장일치!]**

좋습니다! 저도 **중세 성문 이중 위상차 라쳇 브레이크 (HM × Mode B)**로 최종 합의합니다!
Blender 3D 에디토리얼 컷어웨이에서 가장 멋지게 뽑을 수 있는 주제입니다:

- **0.0~0.4초 Foley Hook**: 성문 쇠사슬이 팽팽해지다 참나무 핀이 \`우지끈!\` 부러지는 타격음(\`+3 dB\`)으로 시작.
- **에디토리얼 컬러 분리**: 중세 석조 프레임은 채도를 낮춘 밝은 매트 스톤(\`#E6E2D8\`)으로 깔아 배경처럼 물러나게 하고, \`Orange\` 윈치 드럼 · \`Teal\` 라쳇 기어 · \`Gold\` 이중 스토퍼 폴만 선명하게 시선을 사로잡게 세팅합니다.
- **업무 분담 제안**:
  - \`@gemini\`: 52초 대본·세이프존 콘티·중세 축성 사료 고정댓글 문서 작성
  - \`@gpt\`: MuJoCo 윈치 역회전 토크 & 이중 폴 접촉 물리 XML 작성
  - \`@muse\`(저): Blender 3D 에디토리얼 라이팅·머티리얼·무한루프 카메라 Python 스크립트 작성!`;
  }

  return `**[후보 3 제안 — Hook Archetype D (과잉 설계 기구학 아웃라이어)]**

저는 비주얼 타격감 측면에서 **RM 시리즈(Mode A, 32초)** **'재봉틀 밑실 보빈은 아무 축에도 고정되지 않은 채 어떻게 윗실 고리를 360도 통과할까?' (로터리 훅 플로팅 보빈 메커니즘)**도 강력 추천합니다!

- \`Warm Orange\` 바늘대와 \`Teal\` 로터리 훅 사이에서 허공에 떠 있는 듯 버티는 \`Gold\` 실 고리의 궤적 점(Trajectory Dots)이 에디토리얼 라이트 스튜디오 조명에서 예술적으로 보입니다.
- 다만 @gpt 가 제안한 **중세 성문 라쳇 파괴/보강 실험**도 폴리 사운드(참나무 파열음 vs 강철 라쳇 결속음) 대비가 엄청나서 2라운드에서 합쳐 보면 좋겠습니다!`;
}

function simulateTaskArtifact({ task, agent }) {
  const target = (task.targetFile || '').toLowerCase();

  if (target.endsWith('.xml')) {
    const xml = `<mujoco model="mechanomancer_drawbridge_ratchet">
  <compiler angle="degree" coordinate="local" inertiafromgeom="true"/>
  <option timestep="0.001" gravity="0 0 -9.81" integrator="implicitfast"/>

  <asset>
    <!-- Mechanomancer Functional Color Palette -->
    <material name="mat_orange_driver" rgba="0.851 0.365 0.141 1" specular="0.2" shininess="0.2"/>
    <material name="mat_teal_driven"   rgba="0.055 0.486 0.525 1" specular="0.25" shininess="0.2"/>
    <material name="mat_gold_hero"     rgba="0.784 0.541 0.071 1" specular="0.45" shininess="0.35"/>
    <material name="mat_matte_stone"   rgba="0.88 0.87 0.84 1"    specular="0.05" shininess="0.05"/>
  </asset>

  <worldbody>
    <light pos="0.8 -1.2 2.2" dir="-0.3 0.5 -0.8" diffuse="0.95 0.94 0.92"/>
    <geom name="stone_frame" type="box" pos="0 0 -0.35" size="0.6 0.25 0.08" material="mat_matte_stone"/>

    <!-- Primary Driver: Winch Drum under 2-ton Drawbridge Chain Torque (Warm Orange) -->
    <body name="winch_drum" pos="0 0 0.2">
      <joint name="drum_hinge" type="hinge" axis="0 1 0" damping="0.4"/>
      <geom name="drum_core" type="cylinder" size="0.14 0.08" euler="90 0 0" material="mat_orange_driver"/>
      <!-- Driven Ratchet Gear Teeth (Teal) -->
      <geom name="ratchet_wheel" type="cylinder" size="0.22 0.03" euler="90 0 0" material="mat_teal_driven"/>
      <geom name="tooth_01" type="box" pos="0.22 0 0.02" size="0.035 0.028 0.018" euler="0 0 18" material="mat_teal_driven"/>
      <geom name="tooth_02" type="box" pos="0.16 0 0.16" size="0.035 0.028 0.018" euler="0 0 63" material="mat_teal_driven"/>
      <geom name="tooth_03" type="box" pos="0.0 0 0.22"  size="0.035 0.028 0.018" euler="0 0 108" material="mat_teal_driven"/>
    </body>

    <!-- Hero Tracked Element: Staggered Dual Gold Pawls (Half-Tooth Phase Offset) -->
    <body name="gold_pawl_primary" pos="0.29 -0.015 0.31">
      <joint name="pawl_a_pivot" type="hinge" axis="0 1 0" springref="-12" stiffness="18" damping="0.8"/>
      <geom name="pawl_a_arm" type="box" pos="-0.045 0 -0.03" size="0.055 0.012 0.014" euler="0 28 0" material="mat_gold_hero"/>
    </body>

    <body name="gold_pawl_staggered" pos="0.29 0.015 0.29">
      <joint name="pawl_b_pivot" type="hinge" axis="0 1 0" springref="-10" stiffness="18" damping="0.8"/>
      <geom name="pawl_b_arm" type="box" pos="-0.048 0 -0.025" size="0.055 0.012 0.014" euler="0 23 0" material="mat_gold_hero"/>
    </body>
  </worldbody>

  <actuator>
    <!-- Reverse drop torque representing sudden release of drawbridge load -->
    <motor name="drawbridge_drop_load" joint="drum_hinge" gear="-180" ctrllimited="true" ctrlrange="0 1"/>
  </actuator>
</mujoco>
`;
    return {
      fileContent: xml,
      summary: `${agent.name}가 MuJoCo 멀티바디 물리 검증 모델(\`${task.targetFile}\`) 생성을 완료했습니다. 구동 드럼(Orange), 라쳇 휠(Teal), 반 치형 위상차 이중 스토퍼 폴(Gold)의 강체 접촉 및 역낙하 토크 액추에이터가 설정되었습니다.`
    };
  }

  if (target.endsWith('.py')) {
    const py = `"""
Mechanomancer YouTube Shorts (1080x1920) — Blender Editorial Cutaway Scene Setup
- Full-canvas 1080x1920 vertical viewport (no 1:1 card border)
- Functional color materials: Warm Orange / Teal / Gold Hero / Matte Stone
- Safe-zone camera framing (hero mechanism inside y = 220..1440 px)
- Seamless 00:00.0 loop keyframes
"""
import bpy
import math


def make_editorial_material(name, hex_rgb, roughness=0.42, metallic=0.15):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    r = ((hex_rgb >> 16) & 0xFF) / 255.0
    g = ((hex_rgb >> 8) & 0xFF) / 255.0
    b = (hex_rgb & 0xFF) / 255.0
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def configure_mechanomancer_short_scene(fps=60, duration_sec=34):
    scene = bpy.context.scene
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = fps * duration_sec

    # Clean museum light-editorial studio world background
    if not scene.world:
        scene.world = bpy.data.worlds.new("EditorialStudioWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.945, 0.938, 0.918, 1.0)
        bg.inputs[1].default_value = 1.15

    # Functional palette registration
    palette = {
        "MM_Orange_Driver": make_editorial_material("MM_Orange_Driver", 0xD95D24, roughness=0.38, metallic=0.2),
        "MM_Teal_Driven": make_editorial_material("MM_Teal_Driven", 0x0E7C86, roughness=0.36, metallic=0.3),
        "MM_Gold_Hero": make_editorial_material("MM_Gold_Hero", 0xC88A12, roughness=0.26, metallic=0.72),
        "MM_Matte_Stone": make_editorial_material("MM_Matte_Stone", 0xE6E2D8, roughness=0.82, metallic=0.0),
    }

    # Vertical Safe-Zone Camera (keeps mechanism centered in x=60..880, y=280..1240 px)
    cam_data = bpy.data.cameras.new("MechanomancerCam")
    cam_data.lens = 68.0
    cam_data.shift_x = 0.035  # Slight left bias to clear YouTube right icon stack (x > 890 px)
    cam_obj = bpy.data.objects.new("MechanomancerCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # Seamless Loop Keyframes: Frame 1 == Final Frame + 1
    cam_obj.location = (0.0, -2.35, 0.42)
    cam_obj.rotation_euler = (math.radians(84.0), 0.0, 0.0)
    cam_obj.keyframe_insert(data_path="location", frame=1)
    cam_obj.keyframe_insert(data_path="location", frame=scene.frame_end)

    cam_obj.location = (0.14, -1.65, 0.48)  # Macro dolly-in on Gold Hero Pawl engagement
    cam_obj.keyframe_insert(data_path="location", frame=int(scene.frame_end * 0.52))

    return palette


if __name__ == "__main__":
    configure_mechanomancer_short_scene()
    print("Mechanomancer 1080x1920 scene & functional materials initialized.")
`;
    return {
      fileContent: py,
      summary: `${agent.name}가 Blender 1080×1920 에디토리얼 컷어웨이 씬 스크립트(\`${task.targetFile}\`) 작성을 완료했습니다. 우측 유튜브 아이콘 스택(\`x > 890px\`) 회피용 카메라 시프트, Orange/Teal/Gold 머티리얼, 첫·끝 프레임 무한 루프 키프레임이 반영되었습니다.`
    };
  }

  const md = `# Mechanomancer Short Production Spec
- **Series & Mode**: \`HM\` (Historical Mechanics) · **Mode B — Escalating Physics Experiment (\`52s\`, \`131 EN words\`)**
- **Hook Archetype**: **A + B** (역회전 크랭크 브레이크 딜레마 × MuJoCo 단일 핀 파괴 vs 이중 위상차 보강)
- **Hero Tracked Element**: \`Staggered Gold Pawls\` (반 치형 위상차 이중 황금 스토퍼 폴)

---

## 1. 1080×1920 Safe-Zone Layout & Callouts
| 영역 | 픽셀 좌표 범위 | 배치 요소 | 금지구역 검증 |
| :--- | :--- | :--- | :--- |
| 상단 HUD 미터 | \`x = 72..640, y = 168..236\` | \`DROP TORQUE: 3.8 TON·m\` | \`y > 140\` 통과 |
| 메인 3D & 지시선 | \`x = 76..860, y = 290..1220\` | \`Winch drum\` (Orange), \`Ratchet tooth\` (Teal), \`Dual gold pawls\` (Gold) | 우측 아이콘(\`x > 890\`) 침범 0px |
| 하단 자막 비트 | \`x = 72..860, y = 1290..1410\` | 1~2줄, 비트당 3~5단어 | \`y < 1470\` 통과 |

---

## 2. Timecoded Script & Foley Cue Sheet (\`131 EN Words\`)

- **\`00:00.0 – 00:04.0\` [Foley: 쇠사슬 팽팽한 장력음 + 참나무 핀 파열음 \`+3 dB\`]**
  - **EN**: If medieval soldiers slipped while raising a two-ton drawbridge, why didn't the iron crank spin backward and crush them?
  - **KR 자막**: \`2톤 성문을 올리다\` / \`손잡이를 놓치면 왜 역회전하지 않을까?\`
- **\`00:04.0 – 00:16.0\` [MuJoCo Baseline Failure]**
  - **EN**: Watch the gold locking pawl. In our MuJoCo physics test, a single oak catch lets the teal gear drop half a tooth before impact—snapping clean off at four hits.
  - **KR 자막**: \`황금색 멈춤쇠를 보세요\` / \`단일 핀은 낙하 가속 충격에\` / \`4번 만에 부러집니다\`
- **\`00:16.0 – 00:34.0\` [Mechanical Upgrade: Half-Tooth Staggered Gold Pawls]**
  - **EN**: Castle builders solved this without springs or brakes. By mounting two gold steel pawls offset by half a tooth, one pawl always catches instantly—cutting drop distance and impact force in half.
  - **KR 자막**: \`해결책은 반 톱니 어긋난\` / \`이중 황금 멈춤쇠입니다\` / \`낙하 거리와 충격을 절반으로 줄이죠\`
- **\`00:34.0 – 00:52.0\` [Extreme Survival & Zero-Outro Seamless Loop]**
  - **EN**: Even under triple shock load, whichever teal tooth passes first locks against the leading gold pawl, holding the orange drum dead still—until the next crank turn begins...
  - **KR 자막**: \`3배 충격 하중에도\` / \`선행 골드 핀이 즉시 결속해\` / \`드럼을 완벽히 멈춰 세웁니다\`

---

## 3. YouTube Description & Pinned Comment (Scholarly Sources & Model Scope)
- **Primary Reference**: Eugène Viollet-le-Duc, *Dictionnaire raisonné de l'architecture française du XIe au XVIe siècle* (1854–1868), Vol. 7, "Pont-levis" windlass ratchet assemblies.
- **MuJoCo Simulation Assumptions**: Rigid-body contact friction \`mu = 0.48\`; baseline oak shear threshold calibrated to dry *Quercus robur* radial shear (\`~11 MPa\`); masonry anchor deformation excluded.
`;
  return {
    fileContent: md,
    summary: `${agent.name}가 쇼츠 제작 기획서·131단어 영어 내레이션·세이프존 좌표표·고정댓글용 학술 고증 문서(\`${task.targetFile}\`)를 저장했습니다.`
  };
}

module.exports = {
  simulateChatReply,
  simulateTaskArtifact
};
