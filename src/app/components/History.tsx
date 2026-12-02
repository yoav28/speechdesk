import {useDeferredValue, useEffect, useMemo, useState} from "react";
import {Calendar, ChevronDown, Clock, Copy, Download, ExternalLink, FileText, Pin, Search, Trash2} from "lucide-react";
import {format, formatDistanceToNowStrict} from "date-fns";
import {useHistoryState} from "../context/TranscriptionContext";
import {ExportFormat} from "../../types";

export function History() {
	const {copyText, deleteHistoryItem, exportText, history, setHistoryItemPinned} = useHistoryState();
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
	const [openMenu, setOpenMenu] = useState<"export" | null>(null);
	const deferredSearchQuery = useDeferredValue(searchQuery);

	const visibleHistory = useMemo(() => {
		return history.filter((entry) => entry.text.trim().length > 0);
	}, [history]);

	const filteredHistory = useMemo(() => {
		return visibleHistory.filter((entry) => {
			const searchLower = deferredSearchQuery.trim().toLowerCase();
			return entry.text.toLowerCase().includes(searchLower) || entry.appName?.toLowerCase().includes(searchLower);
		});
	}, [deferredSearchQuery, visibleHistory]);

	const selectedEntry = filteredHistory.find((entry) => entry.id === selectedEntryId) || filteredHistory[0];
	const selectedEntryWordCount = selectedEntry ? getWordCount(selectedEntry.text) : 0;

	useEffect(() => {
		if (!openMenu) {
			return;
		}

		const handlePointerDown = (event: MouseEvent) => {
			if (!(event.target instanceof Element)) {
				return;
			}

			if (!event.target.closest("[data-menu-root]")) {
				setOpenMenu(null);
			}
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setOpenMenu(null);
			}
		};

		document.addEventListener("mousedown", handlePointerDown);
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [openMenu]);

	const copySelected = async () => {
		if (!selectedEntry) {
			return;
		}

		await copyText(selectedEntry.text, "Transcript copied to clipboard.");
	};

	return (<div className="flex h-full bg-app-shell">
      <div className="flex w-96 flex-col border-r border-app-border-strong bg-app-sidebar">
        <div className="border-b border-app-border-strong p-4">
          <h2 className="mb-3 text-lg font-semibold text-app-text-primary">Transcript History</h2>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-app-text-dim"/>
            <input
	            type="text"
	            placeholder="Search transcripts..."
	            value={searchQuery}
	            onChange={(event) => setSearchQuery(event.target.value)}
	            className="w-full rounded-lg border border-app-border-strong bg-app-panel px-3 py-2 pl-9 text-sm text-app-text-secondary focus:ring-2 focus:ring-indigo-500/40 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {filteredHistory.length === 0 ? (<div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-app-panel-muted">
                <Clock className="size-6 text-app-text-dim"/>
              </div>
              <p className="mb-1 text-sm font-medium text-app-text-primary">No transcripts found</p>
              <p className="text-xs text-app-text-muted">{searchQuery ? "Try a different search term" : "Your saved transcripts will appear here"}</p>
            </div>) : (<div className="p-2">
              {filteredHistory.map((entry) => (<button
		              key={entry.id}
		              onClick={() => setSelectedEntryId(entry.id)}
		              className={`mb-2 w-full rounded-xl border p-3 text-left transition-colors ${selectedEntry?.id === entry.id ? "border-indigo-500/25 bg-indigo-500/12" : "border-app-border-strong bg-app-panel hover:bg-app-panel-alt"}`}
	              >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {entry.pinned && <Pin className="size-3 fill-indigo-500 text-indigo-500"/>}
	                    <span className="text-xs font-medium text-app-text-secondary">{formatDistanceToNowStrict(new Date(entry.timestamp), {addSuffix: true})}</span>
                      <span className="text-[11px] text-app-text-dim">{format(new Date(entry.timestamp), "MMM d, h:mm a")}</span>
                    </div>
	                  {entry.appName && (<div className="flex items-center gap-1 rounded-full bg-app-panel-muted px-1.5 py-0.5 text-xs text-app-text-secondary">
                        <ExternalLink className="size-2.5"/>
                        <span>{entry.appName}</span>
                      </div>)}
                  </div>

                  <p className="line-clamp-3 text-sm font-medium leading-6 text-app-text-primary">{entry.text}</p>

                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-xs text-app-text-muted">{getWordCount(entry.text)} words</span>
                  </div>
                </button>))}
            </div>)}
        </div>
      </div>

      <div className="flex-1 bg-app-shell">
        {selectedEntry ? (<div className="flex h-full flex-col">
            <div className="border-b border-app-border-strong bg-app-panel-alt px-6 py-4">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-app-text-primary">{selectedEntry.appName || "Transcript Details"}</h3>
	                  {selectedEntry.pinned && (<span className="rounded-full bg-indigo-500/12 px-2 py-1 text-xs font-medium text-indigo-500">Pinned</span>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-app-text-muted">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <Calendar className="size-4"/>
                      <span>{format(new Date(selectedEntry.timestamp), "MMMM d, yyyy")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <Clock className="size-4"/>
                      <span>{format(new Date(selectedEntry.timestamp), "h:mm a")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <FileText className="size-4"/>
                      <span>{selectedEntryWordCount} words</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
	                  onClick={() => setHistoryItemPinned(selectedEntry.id, !selectedEntry.pinned)}
	                  className="rounded-lg p-2 transition-colors hover:bg-app-panel-muted"
                  >
                    <Pin className={`size-4 ${selectedEntry.pinned ? "fill-indigo-500 text-indigo-500" : "text-app-text-muted"}`}/>
                  </button>
                  <button onClick={() => void copySelected()} className="rounded-lg p-2 transition-colors hover:bg-app-panel-muted">
                    <Copy className="size-4 text-app-text-muted"/>
                  </button>
                  <button
	                  onClick={() => {
		                  deleteHistoryItem(selectedEntry.id);
		                  setSelectedEntryId(null);
	                  }}
	                  className="rounded-lg p-2 transition-colors hover:bg-app-panel-muted"
                  >
                    <Trash2 className="size-4 text-red-600"/>
                  </button>
                </div>
              </div>

            </div>

            <div className="flex-1 overflow-auto p-4">
              <div className="mx-auto max-w-3xl rounded-2xl border border-app-border-strong bg-app-panel-alt p-4">
                <p className="whitespace-pre-wrap leading-relaxed text-app-text-primary">{selectedEntry.text}</p>
              </div>
            </div>

            <div className="border-t border-app-border-strong bg-app-panel-alt p-4">
              <div className="mx-auto flex max-w-3xl flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <button onClick={() => void copySelected()} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">
                    <Copy className="size-4"/>
                    <span className="text-sm font-medium">Copy to Clipboard</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <div data-menu-root className="relative">
                      <button
                        onClick={() => setOpenMenu((current) => current === "export" ? null : "export")}
                        className="flex items-center gap-2 rounded-lg border border-app-border-strong bg-app-panel px-4 py-2 text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted"
                      >
                        <Download className="size-4"/>
                        <span>Export</span>
                        <ChevronDown className="size-3.5"/>
                      </button>
                      {openMenu === "export" && <div className="absolute bottom-full right-0 z-10 mb-2 w-40 rounded-xl border border-app-border-strong bg-app-panel-alt py-1 shadow-[0_18px_48px_rgba(0,0,0,0.28)]">
                        <button onClick={() => void onHistoryExport("txt", selectedEntry.text, exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
                          Plain Text
                        </button>
                        <button onClick={() => void onHistoryExport("md", selectedEntry.text, exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
                          Markdown
                        </button>
                        <button onClick={() => void onHistoryExport("json", selectedEntry.text, exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
                          JSON
                        </button>
                        <button onClick={() => void onHistoryExport("srt", selectedEntry.text, exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
                          Subtitle (SRT)
                        </button>
                      </div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>) : (<div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-app-panel-muted">
                <Clock className="size-8 text-app-text-dim"/>
              </div>
              <h3 className="mb-2 text-lg font-medium text-app-text-primary">No Transcript Selected</h3>
              <p className="text-sm text-app-text-muted">Select a transcript from the list to view details</p>
            </div>
          </div>)}
      </div>
    </div>);
}

const getWordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const onHistoryExport = async (
	format: ExportFormat,
	text: string,
	exportText: (format: ExportFormat, text?: string) => Promise<void>,
	setOpenMenu: (menu: "export" | null) => void,
) => {
	setOpenMenu(null);
	await exportText(format, text);
};
