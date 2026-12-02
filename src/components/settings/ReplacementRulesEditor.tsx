import {useState} from "react";
import {ReplacementRule} from "../../types";


type ReplacementRulesEditorProps = {
	rules: ReplacementRule[]; onAdd: (source: string, target: string, matchCase: boolean) => string | null; onUpdate: (rule: ReplacementRule) => string | null;
	onDelete: (id: string) => void;
};

export default function ReplacementRulesEditor({
	rules, onAdd, onUpdate, onDelete,
}: ReplacementRulesEditorProps) {
	const [source, setSource] = useState("");
	const [target, setTarget] = useState("");
	const [matchCase, setMatchCase] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editingSource, setEditingSource] = useState("");
	const [editingTarget, setEditingTarget] = useState("");
	const [editingMatchCase, setEditingMatchCase] = useState(false);

	const addRule = () => {
		const message = onAdd(source, target, matchCase);
		if (message) {
			setError(message);
			return;
		}

		setError(null);
		setSource("");
		setTarget("");
		setMatchCase(false);
	};

	const beginEdit = (rule: ReplacementRule) => {
		setEditingId(rule.id);
		setEditingSource(rule.source);
		setEditingTarget(rule.target);
		setEditingMatchCase(rule.matchCase);
		setError(null);
	};

	const saveEdit = () => {
		if (!editingId) {
			return;
		}

		const message = onUpdate({
			id: editingId, source: editingSource, target: editingTarget, matchCase: editingMatchCase,
		});
		if (message) {
			setError(message);
			return;
		}

		setError(null);
		setEditingId(null);
		setEditingSource("");
		setEditingTarget("");
		setEditingMatchCase(false);
	};

	return (<div className="replacement-rules">
      <h4>Custom Dictionary</h4>
      <p className="comment">Replace specific spoken words with custom output text.</p>

      <div className="replacement-rule-form">
        <input
	        type="text"
	        value={source}
	        placeholder="Spoken word"
	        onChange={(event) => setSource(event.target.value)}
        />
        <input
	        type="text"
	        value={target}
	        placeholder="Replacement text"
	        onChange={(event) => setTarget(event.target.value)}
        />
        <label>
          <input
	          type="checkbox"
	          checked={matchCase}
	          onChange={(event) => setMatchCase(event.target.checked)}
          />
          Match case
        </label>
        <button type="button" onClick={addRule}>Add Rule</button>
      </div>

			{error ? <p className="replacement-error">{error}</p> : null}

			<div className="replacement-rules-list">
        {rules.length === 0 ? (<div className="replacement-empty">No replacement rules yet.</div>) : (rules.map((rule) => {
		        const isEditing = editingId === rule.id;
		        return (<div className="replacement-rule-item" key={rule.id}>
                {isEditing ? (<>
                    <input
	                    type="text"
	                    value={editingSource}
	                    onChange={(event) => setEditingSource(event.target.value)}
                    />
                    <input
	                    type="text"
	                    value={editingTarget}
	                    onChange={(event) => setEditingTarget(event.target.value)}
                    />
                    <label>
                      <input
	                      type="checkbox"
	                      checked={editingMatchCase}
	                      onChange={(event) => setEditingMatchCase(event.target.checked)}
                      />
                      Match case
                    </label>
                    <div className="replacement-actions">
                      <button type="button" onClick={saveEdit}>Save</button>
                      <button
	                      type="button"
	                      onClick={() => {
		                      setEditingId(null);
		                      setError(null);
	                      }}
                      >
                        Cancel
                      </button>
                    </div>
                  </>) : (<>
                    <div className="replacement-values">
                      <code>{rule.source}</code>
                      <span>→</span>
                      <code>{rule.target}</code>
	                    {rule.matchCase ? <em>Case-sensitive</em> : <em>Case-insensitive</em>}
                    </div>
                    <div className="replacement-actions">
                      <button type="button" onClick={() => beginEdit(rule)}>Edit</button>
                      <button type="button" onClick={() => onDelete(rule.id)}>Delete</button>
                    </div>
                  </>)}
              </div>);
	        }))}
      </div>
    </div>);
}
