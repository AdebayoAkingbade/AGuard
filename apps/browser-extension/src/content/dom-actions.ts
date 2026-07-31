import type { FilterDecision } from "@aguard/domain";

interface ElementState {
  filter: string;
  display: string;
  position: string;
  placeholder?: HTMLElement;
  overlay?: HTMLElement;
}

const elementStates = new WeakMap<Element, ElementState>();

export function applyDomDecision(node: Element, decision: FilterDecision): Promise<void> {
  if (!(node instanceof HTMLElement) || decision.action === "ALLOW") {
    return Promise.resolve();
  }

  if (!elementStates.has(node)) {
    elementStates.set(node, {
      display: node.style.display,
      filter: node.style.filter,
      position: node.style.position,
    });
  }

  node.dataset.aguardDecision = decision.action;

  if (decision.action === "BLOCK") {
    applyBlock(node, decision);
    return Promise.resolve();
  }

  applyOverlay(node, decision);
  return Promise.resolve();
}

export function restoreDomNode(node: Element): Promise<void> {
  if (!(node instanceof HTMLElement)) {
    return Promise.resolve();
  }

  const state = elementStates.get(node);
  if (!state) {
    return Promise.resolve();
  }

  node.style.display = state.display;
  node.style.filter = state.filter;
  node.style.position = state.position;
  delete node.dataset.aguardDecision;
  state.placeholder?.remove();
  state.overlay?.remove();
  elementStates.delete(node);
  return Promise.resolve();
}

function applyBlock(node: HTMLElement, decision: FilterDecision): void {
  const state = elementStates.get(node);
  if (!state) {
    return;
  }

  state.placeholder?.remove();
  const placeholder = createNotice(decision, "Blocked");
  const undoButton = createButton("Undo", () => {
    void restoreDomNode(node);
  });
  placeholder.shadowRoot?.querySelector("[data-aguard-actions]")?.append(undoButton);
  node.before(placeholder);
  node.style.display = "none";
  state.placeholder = placeholder;
}

function applyOverlay(node: HTMLElement, decision: FilterDecision): void {
  const state = elementStates.get(node);
  if (!state) {
    return;
  }

  if (node.style.position.length === 0 || node.style.position === "static") {
    node.style.position = "relative";
  }

  if (decision.action === "BLUR") {
    node.style.filter = "blur(8px)";
  }

  state.overlay?.remove();
  const title = decision.action === "WARN" ? "Warning" : "Filtered";
  const overlay = createNotice(decision, title);
  overlay.style.position = "absolute";
  overlay.style.inset = "0";
  overlay.style.zIndex = "2147483646";
  overlay.style.minHeight = "100%";
  overlay.shadowRoot?.querySelector("[data-aguard-actions]")?.append(
    createButton("Reveal", () => {
      void restoreDomNode(node);
    }),
  );
  node.append(overlay);
  state.overlay = overlay;
}

function createNotice(decision: FilterDecision, title: string): HTMLElement {
  const host = document.createElement("div");
  host.dataset.aguardRoot = "true";
  const shadow = host.attachShadow({ mode: "open" });
  const wrapper = document.createElement("div");
  const heading = document.createElement("strong");
  const reason = document.createElement("span");
  const actions = document.createElement("div");
  const style = document.createElement("style");

  style.textContent = `
    :host {
      all: initial;
      box-sizing: border-box;
      display: block;
      min-height: 3rem;
    }
    div {
      align-items: center;
      background: rgba(16, 24, 40, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 8px;
      box-sizing: border-box;
      color: #ffffff;
      display: grid;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      gap: 0.4rem;
      height: 100%;
      justify-items: start;
      letter-spacing: 0;
      min-height: 3rem;
      padding: 0.75rem;
      width: 100%;
    }
    strong {
      font-size: 0.9rem;
      line-height: 1.2;
    }
    span {
      color: #d0d5dd;
      font-size: 0.78rem;
      line-height: 1.35;
    }
    [data-aguard-actions] {
      display: flex;
      gap: 0.4rem;
      min-height: auto;
      padding: 0;
    }
    button {
      background: #ffffff;
      border: 0;
      border-radius: 6px;
      color: #101828;
      cursor: pointer;
      font: inherit;
      min-height: 2rem;
      padding: 0.35rem 0.65rem;
    }
  `;

  heading.textContent = `AGuard ${title}`;
  reason.textContent = decision.explanationText ?? decision.explanationCode;
  actions.dataset.aguardActions = "true";
  wrapper.append(heading, reason, actions);
  shadow.append(style, wrapper);
  return host;
}

function createButton(label: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}
