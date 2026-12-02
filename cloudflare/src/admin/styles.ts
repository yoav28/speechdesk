export const renderFontLinks = (): string => {
  return [
    '<link rel="preconnect" href="https://fonts.googleapis.com" />',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />',
  ].join("");
};

export const baseStyles = (): string => {
  return `
    :root {
      color-scheme: light;
      --canvas: #f5f2eb;
      --canvas-strong: #ece7de;
      --sidebar: #f0ebe3;
      --panel: rgba(255, 252, 247, 0.96);
      --panel-strong: #fffdfa;
      --ink: #171716;
      --muted: #64615b;
      --line: rgba(32, 28, 22, 0.12);
      --line-strong: rgba(32, 28, 22, 0.2);
      --accent: #f48120;
      --accent-strong: #d96300;
      --accent-soft: rgba(244, 129, 32, 0.12);
      --success: #0a7a5d;
      --success-soft: rgba(10, 122, 93, 0.12);
      --warning: #a96518;
      --warning-soft: rgba(169, 101, 24, 0.14);
      --danger: #a33820;
      --danger-soft: rgba(163, 56, 32, 0.1);
      --shadow: 0 24px 56px rgba(18, 18, 18, 0.08);
      --radius: 24px;
      --radius-small: 16px;
      --sans: "Manrope", "Segoe UI", sans-serif;
      --mono: "IBM Plex Mono", "SFMono-Regular", "Menlo", monospace;
    }

    * {
      box-sizing: border-box;
    }

    html {
      background: var(--canvas);
    }

    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      font-family: var(--sans);
      background:
        radial-gradient(circle at top right, rgba(244, 129, 32, 0.12), transparent 22rem),
        linear-gradient(180deg, #f8f5ef 0%, var(--canvas) 48%, var(--canvas-strong) 100%);
    }

    body.modal-open {
      overflow: hidden;
    }

    a {
      color: inherit;
    }

    button,
    input {
      font: inherit;
    }

    p,
    h1,
    h2,
    h3,
    dl,
    dd {
      margin: 0;
    }

    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    h1,
    h2,
    h3,
    strong {
      letter-spacing: -0.03em;
    }

    code,
    .mono {
      font-family: var(--mono);
    }

    .page-kicker,
    .section-label,
    .field-label,
    .list-column-label {
      color: var(--muted);
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .muted {
      color: var(--muted);
    }

    .button-reset {
      appearance: none;
      border: 0;
      background: none;
      padding: 0;
    }

    .primary-button,
    .secondary-button,
    .quiet-button,
    .filter-chip {
      appearance: none;
      min-height: 38px;
      padding: 0.58rem 0.92rem;
      border-radius: 999px;
      border: 1px solid transparent;
      cursor: pointer;
      transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 140ms ease;
      white-space: nowrap;
      font-size: 0.9rem;
    }

    .primary-button {
      background: linear-gradient(135deg, var(--accent), var(--accent-strong));
      color: white;
      box-shadow: 0 16px 28px rgba(217, 99, 0, 0.16);
    }

    .secondary-button,
    .quiet-button,
    .filter-chip {
      background: rgba(255, 255, 255, 0.7);
      border-color: var(--line);
      color: var(--ink);
    }

    .quiet-button {
      min-height: 32px;
      padding: 0.42rem 0.76rem;
      font-size: 0.84rem;
    }

    .secondary-button:hover,
    .quiet-button:hover,
    .filter-chip:hover,
    .primary-button:hover {
      transform: translateY(-1px);
    }

    .secondary-button:hover,
    .quiet-button:hover,
    .filter-chip:hover {
      border-color: var(--line-strong);
      background: rgba(255, 255, 255, 0.92);
    }

    .primary-button:hover {
      background: linear-gradient(135deg, #ff932f, #d75e00);
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.48;
      transform: none;
    }

    .button-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.15rem;
      height: 1.15rem;
      margin-right: 0.3rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      font-size: 0.92rem;
      font-weight: 700;
      line-height: 1;
    }

    input {
      width: 100%;
      min-height: 44px;
      padding: 0.76rem 0.92rem;
      border-radius: var(--radius-small);
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.92);
      color: var(--ink);
      outline: none;
      transition: border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
      font-size: 0.92rem;
    }

    input:hover {
      background: rgba(255, 255, 255, 0.98);
    }

    input:focus {
      border-color: rgba(244, 129, 32, 0.5);
      box-shadow: 0 0 0 4px rgba(244, 129, 32, 0.14);
    }

    input::placeholder {
      color: rgba(100, 97, 91, 0.8);
    }

    .source-badge,
    .status-badge,
    .readonly-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-height: 24px;
      padding: 0 0.62rem;
      border-radius: 999px;
      border: 1px solid var(--line);
      font-size: 0.62rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .source-badge.managed {
      background: rgba(255, 255, 255, 0.72);
    }

    .source-badge.env {
      background: rgba(23, 23, 22, 0.05);
    }

    .status-badge.ready {
      color: var(--success);
      background: var(--success-soft);
      border-color: rgba(10, 122, 93, 0.18);
    }

    .status-badge.cooling {
      color: var(--warning);
      background: var(--warning-soft);
      border-color: rgba(169, 101, 24, 0.24);
    }

    .readonly-chip {
      color: var(--muted);
      background: rgba(23, 23, 22, 0.04);
    }

    .danger-button {
      color: var(--danger);
      background: var(--danger-soft);
      border-color: rgba(163, 56, 32, 0.16);
    }

    .danger-button:hover {
      border-color: rgba(163, 56, 32, 0.26);
      background: rgba(163, 56, 32, 0.14);
    }

    .callout {
      padding: 0.82rem 0.9rem;
      border-radius: var(--radius-small);
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.66);
      line-height: 1.5;
      font-size: 0.9rem;
    }

    .callout.error {
      color: #7f4200;
      background: rgba(244, 129, 32, 0.1);
      border-color: rgba(244, 129, 32, 0.22);
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      width: fit-content;
      min-height: 36px;
      padding: 0 0.88rem;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.62);
      font-weight: 700;
      font-size: 0.9rem;
    }

    .brand-pulse {
      width: 0.65rem;
      height: 0.65rem;
      border-radius: 999px;
      background: var(--accent);
      box-shadow: 0 0 0 6px rgba(244, 129, 32, 0.14);
    }

    .field {
      display: grid;
      gap: 0.38rem;
    }

    @keyframes fade-up {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;
};

export const loginStyles = (): string => {
  return `
    .login-shell {
      width: min(1120px, calc(100vw - 32px));
      min-height: 100vh;
      margin: 0 auto;
      padding: 24px 0;
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(360px, 440px);
      gap: 28px;
      align-items: center;
    }

    .login-overview {
      display: grid;
      gap: 0.95rem;
      align-content: center;
      padding-right: 24px;
      animation: fade-up 240ms ease;
    }

    .login-overview h1 {
      font-size: clamp(2rem, 5vw, 3.7rem);
      line-height: 0.94;
      max-width: 10ch;
    }

    .login-overview p {
      max-width: 42ch;
      color: var(--muted);
      line-height: 1.65;
      font-size: 0.92rem;
    }

    .login-panel {
      padding: 24px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--panel);
      box-shadow: var(--shadow);
      animation: fade-up 320ms ease;
    }

    .login-panel h2 {
      font-size: 1.75rem;
      line-height: 0.98;
    }

    .login-panel-head {
      display: grid;
      gap: 0.35rem;
      margin-bottom: 0.9rem;
    }

    .login-panel-head p {
      color: var(--muted);
      line-height: 1.6;
      font-size: 0.9rem;
    }

    .auth-form {
      display: grid;
      gap: 0.8rem;
    }

    @media (max-width: 960px) {
      .login-shell {
        width: min(100vw - 24px, 640px);
        padding: 24px 0;
        grid-template-columns: 1fr;
        gap: 18px;
      }

      .login-overview {
        padding-right: 0;
      }

      .login-overview h1 {
        max-width: none;
      }
    }

    @media (max-width: 560px) {
      .login-panel {
        padding: 22px;
      }

      .login-panel h2 {
        font-size: 1.7rem;
      }
    }
  `;
};

export const consoleStyles = (): string => {
  return `
    .console-shell {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 264px minmax(0, 1fr);
    }

    .sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
      padding: 24px 20px 22px 24px;
      border-right: 1px solid var(--line);
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.28), transparent 18rem),
        linear-gradient(180deg, var(--sidebar), #ece6de 100%);
      display: flex;
      flex-direction: column;
      gap: 22px;
    }

    .sidebar-block {
      display: grid;
      gap: 0.7rem;
    }

    .sidebar-title {
      font-size: 1.45rem;
      line-height: 1;
    }

    .sidebar-copy {
      color: var(--muted);
      line-height: 1.65;
      font-size: 0.86rem;
    }

    .sidebar-copy code {
      font-size: 0.86em;
    }

    .summary-list {
      display: grid;
      border-top: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
    }

    .summary-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.72rem 0;
      border-top: 1px solid var(--line);
    }

    .summary-row:first-child {
      border-top: 0;
    }

    .summary-row dt {
      color: var(--muted);
      font-size: 0.8rem;
    }

    .summary-row dd {
      font-size: 0.94rem;
      font-weight: 800;
      text-align: right;
    }

    .sidebar-actions {
      margin-top: auto;
      display: grid;
      gap: 8px;
    }

    .sidebar-actions form {
      margin: 0;
    }

    .sidebar-actions .secondary-button,
    .sidebar-actions .primary-button {
      width: 100%;
      justify-content: center;
    }

    .content {
      padding: 28px 32px 32px;
    }

    .page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 1rem;
      animation: fade-up 240ms ease;
    }

    .page-header-copy {
      display: grid;
      gap: 0.35rem;
    }

    .page-header h1 {
      font-size: clamp(1.9rem, 4vw, 3rem);
      line-height: 0.92;
    }

    .page-header p {
      max-width: 48ch;
      color: var(--muted);
      line-height: 1.6;
      font-size: 0.9rem;
    }

    .notice-bar {
      min-height: 42px;
      margin-bottom: 0.85rem;
      padding: 0 0.9rem;
      display: flex;
      align-items: center;
      border-radius: var(--radius-small);
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.62);
      color: var(--muted);
      animation: fade-up 300ms ease;
      font-size: 0.88rem;
    }

    .toolbar {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 0.9rem;
      animation: fade-up 360ms ease;
    }

    .search-field {
      flex: 1 1 320px;
      display: grid;
      gap: 0.38rem;
    }

    .filter-group {
      display: grid;
      gap: 0.38rem;
    }

    .filter-rail {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .filter-chip {
      min-height: 34px;
      padding: 0.42rem 0.76rem;
      font-size: 0.8rem;
    }

    .filter-chip[data-active="true"] {
      border-color: rgba(244, 129, 32, 0.24);
      background: var(--accent-soft);
      color: #7a4000;
    }

    .list-shell {
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--panel);
      box-shadow: 0 18px 46px rgba(18, 18, 18, 0.05);
      overflow: hidden;
      animation: fade-up 420ms ease;
    }

    .list-top {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 18px;
      padding: 18px 20px 16px;
    }

    .list-top-copy {
      display: grid;
      gap: 0.3rem;
    }

    .list-top h2 {
      font-size: 1.3rem;
      line-height: 1;
    }

    .list-top p {
      color: var(--muted);
      line-height: 1.55;
      font-size: 0.86rem;
    }

    .result-count {
      color: var(--muted);
      font-size: 0.84rem;
      white-space: nowrap;
    }

    .list-head {
      display: grid;
      grid-template-columns: minmax(0, 2.25fr) minmax(0, 1.05fr) minmax(0, 0.8fr) minmax(0, 0.9fr) minmax(0, 1.1fr) auto;
      gap: 16px;
      padding: 0 20px 10px;
      border-top: 1px solid var(--line);
      align-items: end;
      min-height: 44px;
    }

    .list-row {
      display: grid;
      grid-template-columns: minmax(0, 2.25fr) minmax(0, 1.05fr) minmax(0, 0.8fr) minmax(0, 0.9fr) minmax(0, 1.1fr) auto;
      gap: 16px;
      align-items: center;
      padding: 14px 20px;
      border-top: 1px solid var(--line);
      transition: background 140ms ease;
    }

    .list-row:hover {
      background: rgba(244, 129, 32, 0.045);
    }

    .row-name {
      display: grid;
      gap: 0.35rem;
      min-width: 0;
    }

    .key-name {
      font-family: var(--mono);
      font-size: 0.86rem;
      overflow-wrap: anywhere;
    }

    .key-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      font-size: 0.78rem;
      color: var(--muted);
    }

    .row-stat {
      display: grid;
      gap: 0.2rem;
      min-width: 0;
    }

    .row-stat strong {
      font-size: 0.92rem;
      line-height: 1.1;
    }

    .row-note {
      color: var(--muted);
      font-size: 0.76rem;
      line-height: 1.45;
      overflow-wrap: anywhere;
    }

    .row-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .empty-state {
      display: grid;
      gap: 0.45rem;
      padding: 28px 20px 32px;
      border-top: 1px solid var(--line);
      color: var(--muted);
    }

    .empty-state strong {
      color: var(--ink);
      font-size: 0.96rem;
    }

    .modal-shell[hidden] {
      display: none;
    }

    .modal-shell {
      position: fixed;
      inset: 0;
      z-index: 40;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(17, 17, 17, 0.44);
      backdrop-filter: blur(8px);
    }

    .modal-panel {
      width: min(540px, 100%);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--panel-strong);
      box-shadow: var(--shadow);
      padding: 20px;
    }

    .modal-head {
      display: flex;
      align-items: start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 0.9rem;
    }

    .modal-head-copy {
      display: grid;
      gap: 0.35rem;
    }

    .modal-head h2 {
      font-size: 1.28rem;
      line-height: 1;
    }

    .modal-head p,
    .helper-text {
      color: var(--muted);
      line-height: 1.6;
      font-size: 0.86rem;
    }

    .modal-close {
      width: 36px;
      min-width: 36px;
      min-height: 36px;
      padding: 0;
      border-radius: 999px;
      font-size: 1rem;
      line-height: 1;
    }

    .modal-form {
      display: grid;
      gap: 0.8rem;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 0.2rem;
    }

    @media (max-width: 1120px) {
      .console-shell {
        grid-template-columns: 1fr;
      }

      .sidebar {
        position: static;
        height: auto;
        padding: 20px 18px;
        border-right: 0;
        border-bottom: 1px solid var(--line);
      }

      .sidebar-actions {
        margin-top: 0;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .content {
        padding: 24px 20px 28px;
      }
    }

    @media (max-width: 860px) {
      .page-header,
      .list-top {
        display: grid;
        align-items: start;
      }

      .toolbar {
        display: grid;
      }

      .filter-rail {
        justify-content: start;
      }

      .list-head {
        display: none;
      }

      .list-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: start;
      }

      .row-name,
      .row-actions {
        grid-column: 1 / -1;
      }

      .row-actions {
        justify-content: start;
      }
    }

    @media (max-width: 620px) {
      .content {
        padding: 18px 14px 24px;
      }

      .sidebar {
        padding: 18px 14px;
      }

      .sidebar-actions,
      .form-actions {
        grid-template-columns: 1fr;
      }

      .sidebar-actions,
      .form-actions,
      .row-actions {
        display: grid;
      }

      .page-header h1 {
        font-size: 2rem;
      }

      .list-shell,
      .modal-panel {
        border-radius: 20px;
      }

      .list-row {
        grid-template-columns: 1fr;
      }

      .list-top,
      .list-row,
      .empty-state {
        padding-left: 16px;
        padding-right: 16px;
      }
    }
  `;
};
