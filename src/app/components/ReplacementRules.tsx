import {type ReactNode, useState} from "react";
import {type LucideIcon, ArrowRight, Edit2, Plus, Trash2, X} from "lucide-react";
import {ReplacementRule} from "../../types";
import {useTranscription} from "../context/TranscriptionContext";
import {AppCheckbox} from "./AppCheckbox";
import {encodeReplacementRuleTarget} from "../../text/replacements";


export function ReplacementRules() {
	const {
		replacementRules, replacementRulesEnabled, setReplacementRulesEnabled, addReplacementRule, updateReplacementRule, deleteReplacementRule
	} = useTranscription();
	const [showCreateModal, setShowCreateModal] = useState(false);
	const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const editingRule = replacementRules.find((rule) => rule.id === editingRuleId) || null;

	const closeCreateModal = () => {
		setShowCreateModal(false);
		setErrorMessage(null);
	};

	const closeEditModal = () => {
		setEditingRuleId(null);
		setErrorMessage(null);
	};

	return (<div className="flex h-full flex-col">
      <div className="border-b border-app-border-strong bg-app-panel-alt px-6 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-app-text-primary">Replacement rules</h2>
          <p className="text-sm text-app-text-muted">{replacementRules.length} rules • {replacementRulesEnabled ? "enabled" : "paused"}</p>
          <label className="ml-auto flex items-center gap-2 text-sm text-app-text-muted">
            <AppCheckbox checked={replacementRulesEnabled} onChange={setReplacementRulesEnabled} ariaLabel="Apply replacement rules"/>
            <span>{replacementRulesEnabled ? "Enabled" : "Paused"}</span>
          </label>
          <button
	          onClick={() => setShowCreateModal(true)}
	          className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="size-4"/>
            New rule
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-app-shell px-6 py-5">
        <div className="mx-auto max-w-5xl">
          {replacementRules.length === 0 ? (<RulesEmptyState onCreateRule={() => setShowCreateModal(true)}/>) : (<ul className="divide-y divide-app-border-strong">
				{replacementRules.map((rule) => {
					const metaLabels = [
						rule.matchCase ? "Case sensitive" : null,
						rule.target === "\n" ? "Line break output" : null,
					].filter((label): label is string => label !== null);

					return (<li key={rule.id}>
                    <div className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <code className="rounded-xl bg-app-panel-muted px-2.5 py-1.5 text-sm text-app-text-primary">{rule.source}</code>
                          <ArrowRight className="size-4 text-app-text-dim"/>
                          <code className="rounded-xl bg-indigo-500/10 px-2.5 py-1.5 text-sm font-medium text-indigo-500">{getRuleTargetLabel(rule.target)}</code>
                        </div>

                        {metaLabels.length > 0 && (<div className="mt-2 flex flex-wrap gap-2">
                            {metaLabels.map((label) => <RuleMetaPill key={label}>{label}</RuleMetaPill>)}
                          </div>)}
                      </div>

                      <div className="flex items-center gap-1.5 lg:justify-end">
                        <RuleActionButton icon={Edit2} label="Edit" onClick={() => setEditingRuleId(rule.id)}/>
                        <RuleActionButton icon={Trash2} label="Delete" tone="danger" onClick={() => deleteReplacementRule(rule.id)}/>
                      </div>
                    </div>
                  </li>);
				})}
              </ul>)}
        </div>
      </div>

			{showCreateModal && (<RuleModal
				title="Create replacement rule"
				description="Add the spoken phrase SpeechDesk should listen for and the exact text it should output."
				submitLabel="Create rule"
				errorMessage={errorMessage}
				onClose={closeCreateModal}
				onSubmit={(draft) => {
					const message = addReplacementRule(draft.source, draft.target, draft.matchCase);
					if (message) {
						setErrorMessage(message);
						return;
					}

					closeCreateModal();
				}}
			/>)}

			{editingRule && (<RuleModal
				title="Edit replacement rule"
				description="Refine the phrase or output text without rebuilding the rule from scratch."
				submitLabel="Save changes"
				initialRule={editingRule}
				errorMessage={errorMessage}
				onClose={closeEditModal}
				onSubmit={(draft) => {
					const message = updateReplacementRule(draft);
					if (message) {
						setErrorMessage(message);
						return;
					}

					closeEditModal();
				}}
			/>)}
    </div>);
}

function RuleModal({
	title, description, submitLabel, initialRule, errorMessage, onClose, onSubmit,
}: {
	title: string;
	description?: string;
	submitLabel: string;
	initialRule?: ReplacementRule;
	errorMessage: string | null;
	onClose: () => void;
	onSubmit: (rule: ReplacementRule) => void;
}) {
	const [source, setSource] = useState(initialRule?.source || "");
	const [target, setTarget] = useState(() => encodeReplacementRuleTarget(initialRule?.target || ""));
	const [matchCase, setMatchCase] = useState(initialRule?.matchCase || false);
	const showExamples = !initialRule;

	return (<div
		className="fixed inset-0 z-50 flex items-center justify-center bg-app-overlay px-4 py-4 sm:px-6"
		onClick={(event) => {
			if (event.currentTarget === event.target) {
				onClose();
			}
		}}
	>
      <div className="relative flex max-h-[min(84vh,720px)] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border border-zinc-200/80 bg-white shadow-[0_28px_100px_rgba(15,23,42,0.22)] dark:border-app-border-strong dark:bg-app-panel-alt dark:shadow-[0_24px_84px_rgba(0,0,0,0.42)]">
        <button
	        type="button"
	        onClick={onClose}
	        className="absolute right-3 top-3 z-10 rounded-full bg-transparent p-2 text-zinc-600 transition-colors hover:bg-transparent dark:bg-transparent dark:text-app-text-muted dark:hover:bg-transparent"
	        aria-label="Close replacement rule modal"
        >
          <X className="size-5"/>
        </button>

        <div className="flex-1 overflow-auto px-5 pb-5 pt-7 sm:px-6 sm:pb-6 sm:pt-8">
          <div>
            <h3 className="text-lg font-semibold text-zinc-950 dark:text-app-text-primary">{title}</h3>
            {description && <p className="mt-1.5 max-w-lg text-sm leading-6 text-zinc-600 dark:text-app-text-muted">{description}</p>}
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-app-text-secondary">Spoken phrase</label>
              <input
	              type="text"
	              value={source}
	              onChange={(event) => setSource(event.target.value)}
	              placeholder="e.g. comma, new line, btw"
	              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary"
              />
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-app-text-muted">The exact phrase you say out loud.</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-app-text-secondary">Output text</label>
              <input
	              type="text"
	              value={target}
	              onChange={(event) => setTarget(event.target.value)}
	              placeholder="e.g. ,  .  by the way"
	              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary"
              />
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-app-text-muted">Use <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-900 dark:bg-app-panel-muted dark:text-app-text-primary">\n</code> for a line break.</p>
            </div>

            <div className="border-t border-zinc-200/80 pt-4 dark:border-app-border-strong">
              <label htmlFor="caseSensitive" className="flex items-start gap-3">
                <AppCheckbox id="caseSensitive" checked={matchCase} onChange={setMatchCase} ariaLabel="Case sensitive matching"/>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-zinc-900 dark:text-app-text-secondary">Case-sensitive matching</span>
                  <span className="mt-1 block text-sm leading-6 text-zinc-600 dark:text-app-text-muted">
                    Leave this off unless capitalization changes meaning for the spoken phrase.
                  </span>
                </span>
              </label>
            </div>

            {showExamples && (<div className="border-t border-zinc-200/80 pt-4 dark:border-app-border-strong">
                <p className="text-sm font-medium text-zinc-900 dark:text-app-text-secondary">Examples</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <RuleExampleItem source="comma" target=","/>
                  <RuleExampleItem source="period" target="."/>
                  <RuleExampleItem source="new line" target="\n"/>
                </div>
              </div>)}

	          {errorMessage && <p className="text-sm text-red-600 dark:text-red-200">{errorMessage}</p>}
        </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-zinc-200/80 px-5 py-4 dark:border-app-border-strong sm:px-6">
          <button onClick={onClose} className="rounded-full px-3 py-1.5 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-app-text-muted dark:hover:bg-app-panel-muted dark:hover:text-app-text-secondary">
            Cancel
          </button>
          <button
	          onClick={() => onSubmit({
		          id: initialRule?.id || `rule_${Date.now()}`, source, target, matchCase,
	          })}
	          className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>);
}

function RulesEmptyState({
	onCreateRule,
}: {
	onCreateRule: () => void;
}) {
	return (<div className="py-14 text-center">
      <p className="text-sm font-medium text-app-text-primary">No replacement rules yet</p>
      <p className="mt-2 text-sm text-app-text-muted">
        Create custom rules to automatically replace spoken words with punctuation, formatting, or your preferred text.
      </p>
      <div className="mt-4">
        <button
	        onClick={onCreateRule}
	        className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          <Plus className="size-4"/>
          Create your first rule
        </button>
      </div>
    </div>);
}

function RuleMetaPill({children}: { children: ReactNode }) {
	return <span className="rounded-full bg-app-panel-muted px-2.5 py-1 text-xs text-app-text-secondary">{children}</span>;
}

function RuleActionButton({
	icon: Icon, label, onClick, tone = "default",
}: {
	icon: LucideIcon;
	label: string;
	onClick: () => void;
	tone?: "default" | "danger";
}) {
	return (<button
		type="button"
		onClick={onClick}
		className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${tone === "danger" ? "text-red-600 hover:bg-red-500/8 dark:text-red-300" : "text-app-text-muted hover:bg-app-panel-muted hover:text-app-text-secondary"}`}
	>
      <Icon className="size-3.5"/>
      <span>{label}</span>
    </button>);
}

function RuleExampleItem({
	source, target,
}: {
	source: string;
	target: string;
}) {
	return (<div className="flex items-center gap-2 text-sm">
      <code className="rounded-lg bg-zinc-100 px-2 py-1 text-zinc-900 dark:bg-app-panel-muted dark:text-app-text-primary">{source}</code>
      <ArrowRight className="size-3.5 text-app-text-dim"/>
      <code className="rounded-lg bg-zinc-100 px-2 py-1 text-zinc-900 dark:bg-app-panel-muted dark:text-app-text-primary">{target === "\n" ? "\\n" : target}</code>
    </div>);
}

const getRuleTargetLabel = (target: string) => {
	return encodeReplacementRuleTarget(target);
};
