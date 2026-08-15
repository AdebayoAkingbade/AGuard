import type { FilterDecision } from "@aguard/domain";

interface ElementState {
  filter: string;
  display: string;
  position: string;
  placeholder?: HTMLElement;
  overlay?: HTMLElement;
  recordId?: string;
}

interface FilteredRecord {
  id: string;
  node: HTMLElement;
  action: FilterDecision["action"];
  reason: string;
  excerpt: string;
  confidence: number;
  matchedRuleCount: number;
}

const elementStates = new WeakMap<Element, ElementState>();
const filteredRecords: FilteredRecord[] = [];
const MAX_FILTERED_RECORDS = 50;

let consoleHost: HTMLElement | null = null;
let consoleShadow: ShadowRoot | null = null;
let drawerOpen = false;
let nextRecordId = 0;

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
  const state = elementStates.get(node);
  if (state) {
    state.recordId = registerFilteredRecord(node, decision);
  }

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
  unregisterFilteredRecord(state.recordId);
  elementStates.delete(node);
  return Promise.resolve();
}

function applyBlock(node: HTMLElement, decision: FilterDecision): void {
  const state = elementStates.get(node);
  if (!state) {
    return;
  }

  state.placeholder?.remove();
  const placeholder = createNotice(decision, "Blocked post");
  placeholder.shadowRoot?.querySelector("[data-aguard-actions]")?.append(
    createButton("Undo", () => {
      void restoreDomNode(node);
    }),
    createButton("View filtered", () => {
      openFilteredDrawer();
    }),
  );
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
    createButton("View filtered", () => {
      openFilteredDrawer();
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
  const header = document.createElement("div");
  const mark = document.createElement("span");
  const copy = document.createElement("div");
  const badge = document.createElement("span");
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
    [data-aguard-notice] {
      background:
        linear-gradient(135deg, rgba(18, 183, 106, 0.18), rgba(20, 110, 245, 0.1)),
        #101828;
      border: 1px solid rgba(18, 183, 106, 0.35);
      border-radius: 8px;
      box-shadow: 0 16px 42px rgba(15, 23, 42, 0.25);
      box-sizing: border-box;
      color: #ffffff;
      display: grid;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      gap: 0.7rem;
      height: 100%;
      justify-items: start;
      letter-spacing: 0;
      min-height: 3rem;
      overflow: hidden;
      padding: 0.9rem;
      position: relative;
      width: 100%;
    }
    [data-aguard-notice]::before {
      background: #12b76a;
      content: "";
      inset: 0 auto 0 0;
      position: absolute;
      width: 4px;
    }
    [data-aguard-header] {
      align-items: center;
      display: flex;
      gap: 0.65rem;
      min-width: 0;
      width: 100%;
    }
    [data-aguard-mark] {
      align-items: center;
      background: #12b76a;
      border-radius: 8px;
      color: #062c1d;
      display: inline-flex;
      flex: 0 0 auto;
      font-size: 0.84rem;
      font-weight: 900;
      height: 2.15rem;
      justify-content: center;
      width: 2.15rem;
    }
    [data-aguard-copy] {
      display: grid;
      gap: 0.16rem;
      min-width: 0;
    }
    [data-aguard-badge] {
      color: #a6f4c5;
      font-size: 0.7rem;
      font-weight: 850;
      line-height: 1.1;
      text-transform: uppercase;
    }
    strong {
      font-size: 0.9rem;
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    span {
      color: #d0d5dd;
      font-size: 0.78rem;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }
    [data-aguard-actions] {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      min-height: auto;
      padding: 0;
    }
    button {
      background: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.72);
      border-radius: 6px;
      color: #101828;
      cursor: pointer;
      font: inherit;
      font-size: 0.78rem;
      font-weight: 800;
      min-height: 2rem;
      padding: 0.35rem 0.65rem;
    }
    button:last-child {
      background: #12b76a;
      border-color: #12b76a;
      color: #062c1d;
    }
    button:hover {
      background: #e5e7eb;
    }
    button:last-child:hover {
      background: #32d583;
    }
  `;

  mark.dataset.aguardMark = "true";
  mark.textContent = "A";
  badge.dataset.aguardBadge = "true";
  badge.textContent = "Local rule";
  heading.textContent = `AGuard ${title}`;
  reason.textContent = decision.explanationText ?? decision.explanationCode;
  copy.dataset.aguardCopy = "true";
  copy.append(badge, heading, reason);
  header.dataset.aguardHeader = "true";
  header.append(mark, copy);
  actions.dataset.aguardActions = "true";
  wrapper.dataset.aguardNotice = "true";
  wrapper.append(header, actions);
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

function registerFilteredRecord(node: HTMLElement, decision: FilterDecision): string {
  const existing = filteredRecords.find((record) => record.node === node);
  if (existing) {
    existing.action = decision.action;
    existing.reason = reasonForDecision(decision);
    existing.confidence = decision.confidence;
    existing.matchedRuleCount = decision.matchedRuleIds.length;
    existing.excerpt = excerptFromNode(node);
    renderFilterConsole();
    return existing.id;
  }

  const record: FilteredRecord = {
    id: `filtered-${(nextRecordId += 1)}`,
    node,
    action: decision.action,
    reason: reasonForDecision(decision),
    excerpt: excerptFromNode(node),
    confidence: decision.confidence,
    matchedRuleCount: decision.matchedRuleIds.length,
  };

  filteredRecords.unshift(record);
  if (filteredRecords.length > MAX_FILTERED_RECORDS) {
    filteredRecords.pop();
  }

  ensureFilterConsole();
  renderFilterConsole();
  return record.id;
}

function unregisterFilteredRecord(recordId: string | undefined): void {
  if (!recordId) {
    return;
  }

  const index = filteredRecords.findIndex((record) => record.id === recordId);
  if (index >= 0) {
    filteredRecords.splice(index, 1);
  }

  if (filteredRecords.length === 0) {
    drawerOpen = false;
  }
  renderFilterConsole();
}

function openFilteredDrawer(): void {
  drawerOpen = true;
  ensureFilterConsole();
  renderFilterConsole();
}

function closeFilteredDrawer(): void {
  drawerOpen = false;
  renderFilterConsole();
}

function restoreAllFiltered(): void {
  [...filteredRecords].forEach((record) => {
    void restoreDomNode(record.node);
  });
}

function ensureFilterConsole(): void {
  if (consoleHost && consoleShadow) {
    if (!consoleHost.isConnected) {
      (document.body ?? document.documentElement).append(consoleHost);
    }
    return;
  }

  consoleHost = document.createElement("aside");
  consoleHost.dataset.aguardRoot = "true";
  consoleHost.dataset.aguardConsole = "true";
  consoleShadow = consoleHost.attachShadow({ mode: "open" });
  const mount = document.body ?? document.documentElement;
  mount.append(consoleHost);
}

function renderFilterConsole(): void {
  if (!consoleHost || !consoleShadow) {
    return;
  }

  const connectedRecords = filteredRecords.filter((record) => document.contains(record.node));
  if (connectedRecords.length !== filteredRecords.length) {
    filteredRecords.splice(0, filteredRecords.length, ...connectedRecords);
  }

  consoleHost.hidden = filteredRecords.length === 0;
  consoleShadow.replaceChildren(
    createConsoleStyle(),
    drawerOpen ? createDrawerConsole() : createCompactConsole(),
  );
}

function createCompactConsole(): HTMLElement {
  const shell = createElement("section", "panel compact");
  const top = createElement("div", "row");
  const mark = createElement("div", "mark", "A");
  const copy = createElement("div", "copy");
  const title = createElement("strong", undefined, "AGuard Shield");
  const meta = createElement("span", undefined, filteredSummary());
  const viewButton = createConsoleButton("View", openFilteredDrawer, "primary");

  copy.append(title, meta);
  top.append(mark, copy, viewButton);
  shell.append(top);
  return shell;
}

function createDrawerConsole(): HTMLElement {
  const shell = createElement("section", "panel drawer");
  const header = createElement("div", "drawer-header");
  const mark = createElement("div", "mark", "A");
  const copy = createElement("div", "copy");
  const title = createElement("strong", undefined, "Filtered posts");
  const meta = createElement("span", undefined, filteredSummary());
  const restoreButton = createConsoleButton("Restore all", restoreAllFiltered);
  const closeButton = createConsoleButton("Close", closeFilteredDrawer);
  const list = createElement("div", "records");

  copy.append(title, meta);
  header.append(mark, copy, restoreButton, closeButton);

  for (const record of filteredRecords) {
    list.append(createFilteredRecordCard(record));
  }

  shell.append(header, list);
  return shell;
}

function createFilteredRecordCard(record: FilteredRecord): HTMLElement {
  const card = createElement("article", "record");
  const top = createElement("div", "record-top");
  const badge = createElement("span", "badge", labelForAction(record.action));
  const confidence = createElement("span", "muted", `${Math.round(record.confidence * 100)}%`);
  const reason = createElement("p", "reason", record.reason);
  const excerpt = createElement("p", "excerpt", record.excerpt);
  const footer = createElement("div", "record-footer");
  const ruleCount = createElement(
    "span",
    "muted",
    record.matchedRuleCount === 1 ? "1 rule matched" : `${record.matchedRuleCount} rules matched`,
  );
  const restoreButton = createConsoleButton("Restore", () => {
    void restoreDomNode(record.node);
  });

  top.append(badge, confidence);
  footer.append(ruleCount, restoreButton);
  card.append(top, reason, excerpt, footer);
  return card;
}

function createConsoleButton(
  label: string,
  onClick: () => void,
  tone: "default" | "primary" = "default",
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.tone = tone;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function createConsoleStyle(): HTMLStyleElement {
  const style = document.createElement("style");
  style.textContent = `
    :host {
      all: initial;
      bottom: 18px;
      box-sizing: border-box;
      color: #111827;
      display: block;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      letter-spacing: 0;
      position: fixed;
      right: 18px;
      width: min(380px, calc(100vw - 24px));
      z-index: 2147483647;
    }
    :host([hidden]) {
      display: none;
    }
    * {
      box-sizing: border-box;
      letter-spacing: 0;
    }
    .panel {
      background:
        linear-gradient(180deg, rgba(18, 183, 106, 0.08), transparent 38%),
        #ffffff;
      border: 1px solid rgba(16, 24, 40, 0.14);
      border-radius: 8px;
      box-shadow: 0 22px 60px rgba(15, 23, 42, 0.24);
      color: #111827;
      overflow: hidden;
      width: 100%;
    }
    .compact {
      padding: 0.7rem;
    }
    .drawer {
      max-height: min(620px, calc(100vh - 36px));
      padding: 0;
    }
    .row,
    .drawer-header,
    .record-top,
    .record-footer {
      align-items: center;
      display: flex;
      gap: 0.55rem;
    }
    .row {
      justify-content: space-between;
    }
    .drawer-header {
      background: #ffffff;
      border-bottom: 1px solid #e5e7eb;
      padding: 0.85rem;
    }
    .copy {
      display: grid;
      flex: 1;
      gap: 0.1rem;
      min-width: 0;
    }
    .mark {
      align-items: center;
      background: #12b76a;
      border-radius: 8px;
      color: #062c1d;
      display: grid;
      flex: 0 0 auto;
      font-size: 0.82rem;
      font-weight: 800;
      height: 2rem;
      justify-items: center;
      width: 2rem;
    }
    strong {
      color: #111827;
      display: block;
      font-size: 0.92rem;
      font-weight: 800;
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    span,
    p {
      font-size: 0.78rem;
      line-height: 1.35;
      margin: 0;
      overflow-wrap: anywhere;
    }
    .muted {
      color: #667085;
    }
    .records {
      display: grid;
      gap: 0.55rem;
      max-height: min(520px, calc(100vh - 128px));
      overflow-y: auto;
      padding: 0.7rem;
    }
    .record {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      display: grid;
      gap: 0.45rem;
      padding: 0.7rem;
      position: relative;
    }
    .record::before {
      background: #12b76a;
      border-radius: 999px;
      content: "";
      inset: 0 auto 0 0;
      position: absolute;
      width: 3px;
    }
    .record-top,
    .record-footer {
      justify-content: space-between;
    }
    .badge {
      background: #102a43;
      border-radius: 999px;
      color: #ffffff;
      font-weight: 800;
      padding: 0.2rem 0.5rem;
    }
    .reason {
      color: #1f2937;
      font-weight: 700;
    }
    .excerpt {
      color: #667085;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      overflow: hidden;
    }
    button {
      background: #ffffff;
      border: 1px solid #d0d5dd;
      border-radius: 6px;
      color: #111827;
      cursor: pointer;
      flex: 0 0 auto;
      font: inherit;
      font-size: 0.78rem;
      font-weight: 750;
      line-height: 1.2;
      min-height: 2rem;
      padding: 0.4rem 0.65rem;
      white-space: nowrap;
    }
    button[data-tone="primary"] {
      background: #12b76a;
      border-color: #12b76a;
      color: #062c1d;
    }
    button:hover {
      border-color: #9ca3af;
    }
    @media (max-width: 520px) {
      :host {
        bottom: 12px;
        left: 12px;
        right: 12px;
        width: auto;
      }
      .drawer-header {
        align-items: stretch;
        display: grid;
        grid-template-columns: auto 1fr;
      }
      .drawer-header .copy {
        grid-column: 2;
      }
      .drawer-header button {
        grid-column: span 1;
      }
    }
  `;
  return style;
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function filteredSummary(): string {
  const count = filteredRecords.length;
  return count === 1 ? "1 post filtered locally" : `${count} posts filtered locally`;
}

function labelForAction(action: FilterDecision["action"]): string {
  switch (action) {
    case "BLOCK":
      return "Blocked";
    case "BLUR":
      return "Blurred";
    case "WARN":
      return "Warned";
    case "SHOW_LESS":
      return "Shown less";
    case "ALLOW":
      return "Allowed";
    default:
      return action;
  }
}

function reasonForDecision(decision: FilterDecision): string {
  if (decision.explanationText?.trim()) {
    return decision.explanationText.trim();
  }

  switch (decision.explanationCode) {
    case "MATCHED_KEYWORD_RULE":
      return "Matched one of your keyword rules.";
    case "MATCHED_ACCOUNT_RULE":
      return "Matched one of your account rules.";
    case "MATCHED_DOMAIN_RULE":
      return "Matched one of your domain rules.";
    default:
      return decision.explanationCode.replace(/_/g, " ").toLowerCase();
  }
}

function excerptFromNode(node: HTMLElement): string {
  const text = node.textContent?.replace(/\s+/g, " ").trim() ?? "";
  if (text.length === 0) {
    return "Filtered content is hidden until restored.";
  }

  return text.length > 180 ? `${text.slice(0, 177)}...` : text;
}
