import type { ManagedKeyView } from "../types";

export const renderConsoleScript = (
  keys: ManagedKeyView[],
  canDeploy: boolean,
  deployMode: "github" | "webhook" | "none",
): string => {
  const serializedKeys = JSON.stringify(keys).replaceAll("<", "\\u003c");

  return `
    const initialKeys = ${serializedKeys};
    const canDeploy = ${canDeploy ? "true" : "false"};
    const deployMode = ${JSON.stringify(deployMode)};
    const state = {
      keys: initialKeys,
      search: "",
      filter: "all"
    };

    const notice = document.getElementById("notice");
    const list = document.getElementById("key-list");
    const resultCount = document.getElementById("result-count");
    const summaryList = document.getElementById("summary-list");
    const searchInput = document.getElementById("search-input");
    const filterRail = document.getElementById("filter-rail");
    const deployButton = document.getElementById("deploy-button");
    const modal = document.getElementById("create-key-modal");
    const openCreateKeyButton = document.getElementById("open-create-key-button");
    const closeCreateKeyButton = document.getElementById("close-create-key-button");
    const cancelCreateKeyButton = document.getElementById("cancel-create-key-button");
    const form = document.getElementById("create-key-form");
    const nameInput = document.getElementById("create-key-name");
    const valueInput = document.getElementById("create-key-value");

    const escapeHtml = (value) => String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

    const setNotice = (message) => {
      if (notice) {
        notice.textContent = message;
      }
    };

    const readJson = async (response) => {
      try {
        return await response.json();
      } catch {
        return null;
      }
    };

    const summarize = (keys) => {
      const now = Date.now();
      const managed = keys.filter((key) => key.source === "managed").length;
      const env = keys.length - managed;
      const cooling = keys.filter((key) => key.cooldownUntil > now).length;
      const currentMonthSessionCount = keys.reduce((total, key) => total + key.currentMonthSessionCount, 0);
      const currentMonthSessionDurationMs = keys.reduce((total, key) => total + key.currentMonthSessionDurationMs, 0);
      const overMonthlyLimit = keys.filter((key) => key.isOverMonthlyLimit).length;

      return {
        total: keys.length,
        managed,
        env,
        cooling,
        ready: Math.max(keys.length - cooling, 0),
        currentMonthSessionCount,
        currentMonthSessionDurationMs,
        overMonthlyLimit
      };
    };

    const getStatusMeta = (key) => {
      const cooling = key.cooldownUntil > Date.now();
      const monthlyNote = key.isOverMonthlyLimit ? "Over 300m this month" : "Under 300m this month";
      return {
        className: cooling ? "cooling" : "ready",
        label: cooling ? "Cooling" : "Ready",
        note: cooling
          ? "Until " + new Date(key.cooldownUntil).toLocaleString() + " · " + monthlyNote
          : (key.isOverMonthlyLimit ? "Fallback only after below-cap keys" : monthlyNote)
      };
    };

    const getSourceMeta = (key) => {
      if (key.source === "managed") {
        return {
          className: "managed",
          label: "Managed"
        };
      }

      return {
        className: "env",
        label: "Worker secret"
      };
    };

    const formatSessionCount = (count) => {
      return count + " session" + (count === 1 ? "" : "s");
    };

    const formatUsageDuration = (durationMs) => {
      const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
      if (totalSeconds >= 3600) {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor(totalSeconds % 3600 / 60);
        return hours + "h " + minutes + "m";
      }

      if (totalSeconds >= 60) {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return minutes + "m " + seconds + "s";
      }

      return totalSeconds + "s";
    };

    const formatCurrentMonthUsage = (key) => {
      return formatUsageDuration(key.currentMonthSessionDurationMs) + " of 300m";
    };

    const formatLastUsedAt = (lastUsedAt) => {
      if (typeof lastUsedAt !== "number") {
        return "Never used";
      }

      return new Date(lastUsedAt).toLocaleString();
    };

    const renderSummaryRow = (label, value) => {
      return '<div class="summary-row"><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(String(value)) + '</dd></div>';
    };

    const renderSummary = () => {
      if (!summaryList) {
        return;
      }

      const summary = summarize(state.keys);
      summaryList.innerHTML = [
        renderSummaryRow("Total keys", summary.total),
        renderSummaryRow("Managed", summary.managed),
        renderSummaryRow("Worker secrets", summary.env),
        renderSummaryRow("Ready", summary.ready),
        renderSummaryRow("Cooling", summary.cooling),
        renderSummaryRow("UTC month sessions", summary.currentMonthSessionCount),
        renderSummaryRow("UTC month usage", formatUsageDuration(summary.currentMonthSessionDurationMs)),
        renderSummaryRow("Over 300m", summary.overMonthlyLimit),
        renderSummaryRow("Deploy", deployMode === "github" ? "GitHub Actions" : (deployMode === "webhook" ? "Webhook" : "Manual"))
      ].join("");
    };

    const getVisibleKeys = () => {
      const query = state.search.trim().toLowerCase();
      const now = Date.now();

      return state.keys.filter((key) => {
        if (state.filter === "managed" && key.source !== "managed") {
          return false;
        }

        if (state.filter === "env" && key.source !== "env") {
          return false;
        }

        if (state.filter === "cooling" && key.cooldownUntil <= now) {
          return false;
        }

        if (!query) {
          return true;
        }

        return key.name.toLowerCase().includes(query);
      });
    };

    const renderEmptyState = (message, detail) => {
      return '<li class="empty-state"><strong>' + escapeHtml(message) + '</strong><span>' + escapeHtml(detail) + '</span></li>';
    };

    const renderKeyRow = (key) => {
      const source = getSourceMeta(key);
      const status = getStatusMeta(key);
      const currentMonthUsage = formatCurrentMonthUsage(key);
      const currentMonthNote = formatSessionCount(key.currentMonthSessionCount) + " this month";
      const lastUsedAt = formatLastUsedAt(key.lastUsedAt);
      const lastResult = typeof key.lastStatus === "number" ? "HTTP " + key.lastStatus : "No result yet";
      const actionMarkup = key.source === "managed"
        ? '<button type="button" class="quiet-button danger-button" data-action="delete" data-name="' + escapeHtml(key.name) + '">Delete</button>'
        : '<span class="readonly-chip">Read only</span>';

      return [
        '<li class="list-row">',
        '<div class="row-name">',
        '<strong class="key-name">' + escapeHtml(key.name) + '</strong>',
        '<div class="key-meta">',
        '<span class="source-badge ' + source.className + '">' + source.label + '</span>',
        '<span>' + key.success + ' token success</span>',
        '<span aria-hidden="true">/</span>',
        '<span>' + key.failures + ' token failures</span>',
        '<span aria-hidden="true">/</span>',
        '<span>' + escapeHtml(formatSessionCount(key.sessionCount) + ' lifetime') + '</span>',
        '<span aria-hidden="true">/</span>',
        '<span>' + escapeHtml(formatUsageDuration(key.sessionDurationMs) + ' lifetime') + '</span>',
        '<span aria-hidden="true">/</span>',
        '<span>' + escapeHtml(lastResult) + '</span>',
        '</div>',
        '</div>',
        '<div class="row-stat">',
        '<span class="status-badge ' + status.className + '">' + status.label + '</span>',
        '<span class="row-note">' + escapeHtml(status.note) + '</span>',
        '</div>',
        '<div class="row-stat">',
        '<span class="list-column-label">Requests</span>',
        '<strong>' + key.used + '</strong>',
        '</div>',
        '<div class="row-stat">',
        '<span class="list-column-label">This month</span>',
        '<strong>' + escapeHtml(currentMonthUsage) + '</strong>',
        '<span class="row-note">' + escapeHtml(currentMonthNote) + '</span>',
        '</div>',
        '<div class="row-stat">',
        '<span class="list-column-label">Last used</span>',
        '<strong>' + escapeHtml(lastUsedAt) + '</strong>',
        '</div>',
        '<div class="row-actions">',
        '<button type="button" class="quiet-button" data-action="reset" data-name="' + escapeHtml(key.name) + '">Reset</button>',
        actionMarkup,
        '</div>',
        '</li>'
      ].join("");
    };

    const renderKeys = () => {
      if (!list || !resultCount) {
        return;
      }

      const visibleKeys = getVisibleKeys();
      resultCount.textContent = visibleKeys.length + ' key' + (visibleKeys.length === 1 ? '' : 's') + ' shown';

      if (visibleKeys.length === 0) {
        list.innerHTML = state.keys.length === 0
          ? renderEmptyState('No keys configured yet.', 'Use Add key or provide SPEECHMATICS_KEY_* in the worker environment.')
          : renderEmptyState('No keys match the current view.', 'Try another search or switch filters.');
        return;
      }

      list.innerHTML = visibleKeys.map(renderKeyRow).join("");
    };

    const renderFilterState = () => {
      if (!filterRail) {
        return;
      }

      for (const button of filterRail.querySelectorAll("button")) {
        if (!(button instanceof HTMLButtonElement)) {
          continue;
        }

        const active = button.dataset.filter === state.filter;
        button.dataset.active = active ? "true" : "false";
        button.setAttribute("aria-pressed", active ? "true" : "false");
      }
    };

    const renderAll = () => {
      renderSummary();
      renderFilterState();
      renderKeys();
    };

    const openModal = () => {
      if (!modal) {
        return;
      }

      modal.hidden = false;
      document.body.classList.add("modal-open");
      if (nameInput instanceof HTMLInputElement) {
        nameInput.focus();
      }
    };

    const closeModal = () => {
      if (!modal) {
        return;
      }

      modal.hidden = true;
      document.body.classList.remove("modal-open");
      if (openCreateKeyButton instanceof HTMLButtonElement) {
        openCreateKeyButton.focus();
      }
    };

    if (openCreateKeyButton) {
      openCreateKeyButton.addEventListener("click", openModal);
    }

    if (closeCreateKeyButton) {
      closeCreateKeyButton.addEventListener("click", closeModal);
    }

    if (cancelCreateKeyButton) {
      cancelCreateKeyButton.addEventListener("click", closeModal);
    }

    if (modal) {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal();
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal && !modal.hidden) {
        closeModal();
      }
    });

    if (form instanceof HTMLFormElement) {
      form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = nameInput instanceof HTMLInputElement ? nameInput.value : "";
        const value = valueInput instanceof HTMLInputElement ? valueInput.value : "";
        setNotice("Saving managed key...");

        try {
          const response = await fetch("/admin/api/keys", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, value })
          });

          const payload = await readJson(response);
          if (!response.ok || !payload || !Array.isArray(payload.keys)) {
            setNotice("Could not save key.");
            return;
          }

          state.keys = payload.keys;
          form.reset();
          closeModal();
          renderAll();
          setNotice("Managed key saved.");
        } catch {
          setNotice("Network error while saving key.");
        }
      });
    }

    if (list) {
      list.addEventListener("click", async (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
          return;
        }

        const button = target.closest("button[data-action]");
        if (!(button instanceof HTMLButtonElement)) {
          return;
        }

        const action = button.dataset.action;
        const name = button.dataset.name;
        if (!action || !name) {
          return;
        }

        if (action === "delete" && !window.confirm("Delete " + name + "?")) {
          return;
        }

        setNotice(action === "delete" ? "Deleting managed key..." : "Resetting key stats...");

        try {
          const response = await fetch("/admin/api/keys/" + encodeURIComponent(name) + "/" + action, {
            method: "POST"
          });

          const payload = await readJson(response);
          if (!response.ok || !payload || !Array.isArray(payload.keys)) {
            setNotice("Request failed.");
            return;
          }

          state.keys = payload.keys;
          renderAll();
          setNotice(action === "delete" ? "Managed key deleted." : "Key stats reset.");
        } catch {
          setNotice("Network error while updating the key.");
        }
      });
    }

    if (searchInput instanceof HTMLInputElement) {
      searchInput.addEventListener("input", () => {
        state.search = searchInput.value;
        renderKeys();
      });
    }

    if (filterRail) {
      filterRail.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
          return;
        }

        const button = target.closest("button[data-filter]");
        if (!(button instanceof HTMLButtonElement)) {
          return;
        }

        const filter = button.dataset.filter;
        if (!filter) {
          return;
        }

        state.filter = filter;
        renderFilterState();
        renderKeys();
      });
    }

    if (deployButton instanceof HTMLButtonElement) {
      deployButton.addEventListener("click", async () => {
        setNotice("Triggering deploy...");

        try {
          const response = await fetch("/admin/api/deploy", { method: "POST" });
          const payload = await readJson(response);

          if (!response.ok) {
            const errorMessage = payload && payload.error ? String(payload.error) : "Deploy failed.";
            setNotice(errorMessage);
            return;
          }

          const message = payload && payload.message ? String(payload.message) : "Deploy triggered.";
          setNotice(message);
        } catch {
          setNotice("Network error while triggering deploy.");
        }
      });
    }

    renderAll();
  `;
};
