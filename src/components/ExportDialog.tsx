import type React from "react";


type Props = {
	open: boolean; onClose: () => void; onSelect: (format: "txt" | "md" | "srt" | "json") => void;
};

export default function ExportDialog({open, onClose, onSelect}: Props) {
	if (!open) return null;

	const closeIfOverlay = (event: React.MouseEvent<HTMLDivElement>) => {
		if (event.currentTarget === event.target) {
			onClose();
		}
	};

	return (<div className="export-dialog-overlay" onClick={closeIfOverlay}>
      <div className="export-dialog">
        <h3>Export Transcript</h3>
        <p>Choose a format to continue to the save dialog.</p>
        <div className="export-dialog-actions">
          <button type="button" onClick={() => onSelect("txt")}>TXT</button>
          <button type="button" onClick={() => onSelect("md")}>Markdown</button>
          <button type="button" onClick={() => onSelect("srt")}>SRT</button>
          <button type="button" onClick={() => onSelect("json")}>JSON</button>
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>);
}
