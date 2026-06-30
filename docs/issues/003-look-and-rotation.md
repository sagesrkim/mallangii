# 003 — 룩 & 인터랙션 심화 (M2)

상태: **done**

## 목표
한 면만 보이던 슬라임을 돌려볼 수 있게 하고, 누르면 속살이 비치는 등
"말랑한 손맛"의 시각 완성도를 높인다.

## 태스크
- [x] 회전: `OrbitControls`(드래그 회전, 줌·패닝 off). 누르는 동안 회전 잠금
- [x] 속살 비침: 안쪽 흰 속살 구 + 껍질, 누르면 껍질 투명도↓ → 속 비침
- [x] **국소 정점 변형 (셰이더)**: 눌린 "그 지점"만 물컹 들어가게
      - `Slime.tsx` `injectDent`: `meshPhysicalMaterial` + `onBeforeCompile`로 vertex 주입
        (PBR 재구현 없이 three 라이팅 파이프라인 유지)
      - 함몰 모델 = 가우시안 `core = exp(-x²·4)` − 링 `ring = x·exp(-x²·2.5)`
        → 누른 곳 함몰 + 둘레 융기
      - 클릭 지점·압력은 `uClickLocal`/`uPress`/`uRadius` uniform으로 전달
- [x] (선택) 환경맵(Environment)으로 반사·투과 룩 개선
      - `Scene.tsx`: `Environment` + Lightformer 6면 + `ambientLight` 약화로 굴곡 음영 대비 강조

### 계획에 없던 추가 구현 (코드 기준)
- 비대칭 팽창: 누른 쪽 반구만 `side²`로 더 부풂 (`Slime.tsx`) → 풍선 같은 비선형 탄성
- 전체 비선형 팽창: `expand = 1 - exp(-3·press)` (포화 곡선)
- 속살 비침 = 단순 투명도↓가 아니라 **fragment에서 클릭 지점만 알파 국소 감소**(`ALPHA_CUT`)
- 쌀알 질감: 폴리곤 추가 없이 fragment의 화면공간 미분(`dFdx`/`dFdy`) bump로 노멀 교란

## 제스처 설계 메모
- 누르기(pointerdown/up) = squash. 드래그(빈 공간) = 회전.
- Slime `press()` 시 `controls.enabled = false`로 회전 잠금, `release()`에서 복원.

## 버전 영향
- 앱 내부 기능 추가(외부 노출 API 아님), 0.x develop → **patch~minor 수준**.
- 현재 0.1.0 → 회전·속살·셰이더 변형 추가 반영 시 0.2.0 제안(기능 추가).
