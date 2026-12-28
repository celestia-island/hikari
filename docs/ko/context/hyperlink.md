# 하이퍼링크: 패밀리 유일의 코디네이터

hikari 안에서의 링크 활성화는 `window.open`을 호출하거나 `location.href`를 할당하지 않는다:
href를 분류하고, 호스트가 그것을 해석하게 한 다음, 환경을 아는 하나의 오프너 — 이 모듈 스코프
코디네이터 — 에게 넘긴다. 브라우저 면은 외부 URL을 새 탭에서 열고 `mailto:`/`tel:`/기타
스킴을 OS에 넘긴다; 네이티브 셸은 외부 URL을 시스템 브라우저로 라우팅하고, webview가 자기 앱
오리진으로 내비게이션하는 것을 거부한다. 패밀리의 모든 앵커 표면이 이 하나의 입구를 지난다.

## 컨텍스트

`openHyperlink(href, opts?)`가 유일한 입구다: `classifyHyperlink(href)`는 `external`, `mailto`,
`tel`, `internal`, `other` 중 하나를 반환하고; `useHyperlinkCoordinator()`는 호스트 재정의 또는
내장 기본값이 채워진 활성 `{ resolve, open }` 쌍을 반환하며; 그러고 나서 오프너가 돈다. 이
함수는 실제로 열린 URL로 해소된다(또는 활성화가 삼켜졌을 때 `null`로 — 호스트 리졸버가 null을
반환했거나, 셸에서 같은 오리진 내부 링크가 거부되었거나, 위험한 스킴이거나, 오프너가
실패했을 때). 기본 리졸버는 href를 그대로 반환한다;
`provideHyperlinkCoordinator(coordinator | null)`은 부팅 시 호스트 쪽 절반을 한 번 등록하고,
`null`은 기본값으로 되돌린다.

분류는 엄격하게 유지된다: 명시적 스킴이 없는 모든 것(`#section`, 상대 또는 루트 경로)은
`internal`이고; `http`/`https`는 `external`이며; `mailto`와 `tel`은 각자의 종류이고; 다른 모든
스킴은 `other`라서, 사용자 지정 프로토콜(`vscode:`, `zoommtg:`, …)이 OS 핸들러에 도달한다.
오프너는 어떤 내비게이션보다도 이 유일한 입구에서 위험한 스킴 블록리스트를 강제한다 — 스크립트를
실행할 수 있는 스킴은, 난독화된 철자까지 포함해, 호스트가 공급한 `open`에 결코 도달하지 않는다 —
그리고 그 검사를 답하는 술어는 모듈 내부다(`isDangerousHref`는 배럴 export가 아니다).
`openExternalHyperlink(url)`은 네이티브 셸 오프너다: 문서화된 `__TAURI__` 오프너, 레거시 셸
브리지, `plugin:opener|open_url` IPC를 시도하고, 마지막으로 `window.open`으로 폴백한다.

활성화는 선택적 `source`(`markdown`, `about`, 또는 기본값 `host`)와 선택적 불투명 `linkContext`
태그를 지닌다. 호스트 리졸버는 그 태그로 해석 범위를 좁힌다: chest는 vendored 프로토콜 문서에
`protocol`을 태그하고 그 상대 링크를 문서 사이트로 해석하며, 나머지 링크는 건드리지 않는다.
호스트 쪽 절반은 라이브 카드가 아니라 부트스트랩 등록이므로, 라이브 카드가 아니라 평범한 `ts`
블록에 산다:

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

리졸버는 열 URL을 반환하거나 `null`로 활성화를 삼킨다; 선택적 `open(url, info)` 절반은 오프너
자체를 대체하며, false 판정이나 던져진 오류는 거부된 링크로 보고된다. 아래 데모 카드들은 이
등록을 결코 호출하지 않는다: 그것은 페이지 전역이며 호스트 부팅의 몫이다.

## 동작하는 예제: href 분류하기

카드는 순수 함수 `classifyHyperlink`로 다섯 개의 샘플 href를 분류하고, 살아 있는 열기 버튼
하나를 제공한다. 버튼은 `openHyperlink("https://example.com")`을 호출하는데, 이것은
코디네이터의 내장 웹 오프너로 새 탭을 열고 전달한 URL을 상태 줄에 보고한다; 카드 자체는 결코
페이지를 떠나지 않는다.

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink`는 순수하므로 표는 렌더링할 때마다 부수 효과 없이 계산된다; 버튼이 유일한
살아 있는 오프너이고, 새 브라우저 탭에서 `https://example.com`을 연다. `opened`는 코디네이터가
오프너에게 넘겼다고 보고하는 URL을 보여 주거나, 브라우저가 팝업을 거부하면 플레이스홀더에
머문다.

## 누가 소비하는가

- **`HkAboutModal`** — 그 앵커들은 `openHyperlink(href, { source: "about" })`를 호출해 webview가
  내비게이션하는 대신 환경이 목적지를 고르게 한다.
- **`HkMarkdownRenderer`** — 위임된 클릭 핸들러가
  `openHyperlink(href, { source: "markdown", linkContext })`를 호출한다; `linkContext` prop은
  렌더링된 앵커에 태그를 달고, chest의 약관 모달은 `protocol`을 넘긴다.
- **chest의 호스트 서비스** — `services/hyperlinkCoordinator.ts`는
  `provideHyperlinkCoordinator({ resolve })`를 통해 `protocol` 태그가 붙은 링크의 리졸버를
  등록하고, 명령형 외부 링크를 `openHyperlink`로 라우팅한다.
- **네이티브 셸** — 기본 오프너는 외부 URL을 `openExternalHyperlink`로 라우팅하며, 그것은
  `window.open` 전에 Tauri 오프너 브리지를 시도한다.

## 여기에 속하지 않는 것

`window.open`을 호출하거나 `location.href`를 직접 할당하는 컴포넌트나 호스트는 코디네이터의
분기다: 분류, 위험 스킴 검사, 네이티브 셸의 같은 오리진 거부를 우회하고, 로그인 창 404 결함을
다시 연다. 다른 목적지가 필요한 호스트는 부팅 시 `resolve`/`open`을 한 번 등록하며, 컴포넌트에서
`provideHyperlinkCoordinator`를 호출하지 않는다 — 코디네이터는 페이지 수준 싱글턴이고, 두 번째
등록은 첫 번째를 조용히 대체한다.

이 페이지는 런타임 코디네이터를 소유한다; 앵커 표면의 props와 slots는 각 컴포넌트 페이지에
있다. `isDangerousHref`는 모듈 내부이며 공개 배럴 export가 아니므로, import할 API가 아니라
동작으로서 여기에 기록된다. 하이퍼링크 코디네이터의 Rust 미러는 없으므로, 여기에는 Rust 펜스가
없다.

## 관련 페이지

- [정보 모달](../components/about-modal.md) — `source: "about"`으로 코디네이터를 호출하는 앵커
  표면.
- [마크다운 렌더러](../components/markdown-renderer.md) — `linkContext` prop을 가진 위임 클릭 표면.
- [약관 모달](../components/protocol-modal.md) — 호스트가 링크에 `protocol`을 태그하는 프로토콜
  문서 모달.
- [토스트와 오버레이: 피드백 컨텍스트](./toast-and-overlays.md) — 자매 피드백 컨텍스트.
- [개요](./overview.md) — 섹션 색인과 부팅 순서 체크리스트.
