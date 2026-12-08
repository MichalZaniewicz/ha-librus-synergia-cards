import { html, css, nothing, type TemplateResult } from "lit";
import { t } from "./localize";
import type { LibrusHass } from "./types";
import { downloadHomeworkAttachment, downloadErrorKey, type DownloadState } from "./services";

/** A file a teacher attached to a homework assignment (newer integration). */
export interface HomeworkFile {
  id: string;
  filename: string | null;
}

export type FileState = Record<string, DownloadState>;

/**
 * Download one homework file. `update` applies a change to the card's
 * CURRENT per-file state map (read at the time of the change, not when the
 * click happened) - with a snapshot, two downloads running at once each
 * wrote back their own stale copy and one file stayed "loading" for good.
 * Stops the click so a surrounding row (e.g. a checklist tick) isn't toggled.
 */
export async function downloadHomeworkFile(
  ev: Event,
  hass: LibrusHass,
  deviceId: string,
  file: HomeworkFile,
  update: (change: (current: FileState) => FileState) => void
): Promise<void> {
  ev.stopPropagation();
  update((current) => ({ ...current, [file.id]: "loading" }));
  try {
    await downloadHomeworkAttachment(hass, deviceId, file.id, file.filename ?? file.id);
    update((current) => ({ ...current, [file.id]: "done" }));
  } catch (err) {
    const key = downloadErrorKey(err);
    update((current) => ({ ...current, [file.id]: key }));
  }
}

/** The list of a homework's files, each a download button. */
export function renderHomeworkFiles(
  hass: LibrusHass,
  files: HomeworkFile[] | undefined,
  state: FileState,
  onDownload: (ev: Event, file: HomeworkFile) => void
): TemplateResult | typeof nothing {
  if (!files?.length) return nothing;
  return html`
    <div class="files">
      ${files.map((file) => {
        const fileState = state[file.id];
        return html`<button
          class="file"
          type="button"
          ?disabled=${fileState === "loading"}
          @click=${(ev: Event) => onDownload(ev, file)}
          @keydown=${(ev: KeyboardEvent) => ev.stopPropagation()}
        >
          <ha-icon icon=${fileState === "loading" ? "mdi:progress-download" : "mdi:paperclip"}></ha-icon>
          <span class="file-name">${file.filename ?? file.id}</span>
          ${fileState === "loading"
            ? html`<span class="file-loading">${t(hass, "download.loading")}</span>`
            : fileState === "done"
              ? html`<span class="file-done"><ha-icon icon="mdi:check"></ha-icon>${t(hass, "download.done")}</span>`
              : fileState
                ? html`<span class="file-error">${t(hass, fileState)}</span>`
                : nothing}
        </button>`;
      })}
    </div>
  `;
}

export const homeworkFileStyles = css`
  .files {
    margin-top: 4px;
  }
  .file {
    display: flex;
    align-items: center;
    gap: 4px;
    font: inherit;
    font-size: 0.75rem;
    color: var(--lc-brand);
    background: none;
    border: 0;
    padding: 2px 0;
    cursor: pointer;
    text-align: left;
  }
  .file:disabled {
    cursor: progress;
    opacity: 0.7;
  }
  .file ha-icon {
    --mdc-icon-size: 14px;
    flex: none;
  }
  .file-name {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .file-error {
    color: var(--lc-bad);
    margin-left: 6px;
  }
  .file-loading {
    color: var(--secondary-text-color);
    margin-left: 6px;
  }
  .file-done {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--lc-good);
    margin-left: 6px;
  }
`;
