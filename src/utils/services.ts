import type { LibrusHass } from "./types";

/** Shape returned by the `librus_synergia.get_message` service - see that
 * integration's `services.py`. `attachments` requires integration 0.7.2+ -
 * absent (not an empty array) on an older backend, so callers must use
 * optional chaining rather than assuming it's always present. */
export interface FullMessage {
  id: string;
  mailbox: string;
  sender: string;
  topic: string;
  content: string;
  send_date: string | null;
  read_date: string | null;
  has_attachment: boolean;
  attachments?: { id: string; filename: string | null }[];
  /** Integration 0.12.12+: Librus doesn't take a reply to this message. */
  no_reply?: boolean;
  /** Integration 0.12.12+: a sent message that can still be withdrawn. */
  can_withdraw?: boolean | null;
}

/** One entry of `librus_synergia.get_message_recipients` (integration 0.12.12+). */
export interface MessageRecipient {
  account_id: string;
  name: string;
  group: string;
  group_name: string;
  subjects: string[];
  available: boolean | null;
  return_at: string | null;
}

/** What `librus_synergia.send_message` returns. */
export interface SentMessage {
  sent: boolean;
  message_id?: number;
  to: string[];
  topic?: string;
}

/** Who a message can go to - read-only. */
export async function fetchRecipients(hass: LibrusHass, deviceId: string): Promise<MessageRecipient[]> {
  const result = await hass.callWS<{ response: { recipients: MessageRecipient[] } }>({
    type: "call_service",
    domain: "librus_synergia",
    service: "get_message_recipients",
    service_data: { device_id: deviceId },
    return_response: true,
  });
  return result.response.recipients ?? [];
}

/**
 * **Sends a message** through `librus_synergia.send_message` - a new one
 * (`recipient` = an account id, `topic`) or a reply in a received message's
 * thread (`reply_to`). Only ever called from a person's second, confirming
 * click. Rejects with the service's error (its message says whether the
 * message may have gone out).
 */
export async function sendMessage(
  hass: LibrusHass,
  deviceId: string,
  data: { recipient?: string; topic?: string; message: string; reply_to?: string }
): Promise<SentMessage> {
  const result = await hass.callWS<{ response: SentMessage }>({
    type: "call_service",
    domain: "librus_synergia",
    service: "send_message",
    service_data: { device_id: deviceId, ...data },
    return_response: true,
  });
  return result.response;
}

/** Withdraws a message the parent sent, while Librus still allows it. */
export async function withdrawMessage(hass: LibrusHass, deviceId: string, messageId: string): Promise<void> {
  await hass.callWS({
    type: "call_service",
    domain: "librus_synergia",
    service: "withdraw_message",
    service_data: { device_id: deviceId, message_id: messageId },
  });
}

/**
 * Marks school notices read in Librus through
 * `librus_synergia.mark_announcement_read` (integration 0.12.17+) - the given
 * ids, or every unread notice when `ids` is left out. Same as opening them in
 * Librus; only ever called from a person's click.
 */
export async function markAnnouncementsRead(hass: LibrusHass, deviceId: string, ids?: string[]): Promise<void> {
  await hass.callWS({
    type: "call_service",
    domain: "librus_synergia",
    service: "mark_announcement_read",
    service_data: ids ? { device_id: deviceId, announcement_id: ids } : { device_id: deviceId },
  });
}

/**
 * Marks Wiadomości messages read (`mark_message_read`, integration 0.12.22+):
 * the given ids, or every unread one on the mailbox's list. The
 * integration opens each one - Wiadomości has no other way to mark read.
 */
export async function markMessagesRead(
  hass: LibrusHass,
  deviceId: string,
  mailbox: string,
  ids?: string[]
): Promise<void> {
  await hass.callWS({
    type: "call_service",
    domain: "librus_synergia",
    service: "mark_message_read",
    service_data: ids ? { device_id: deviceId, mailbox, message_id: ids } : { device_id: deviceId, mailbox },
  });
}

/** Whether the installed integration offers this `librus_synergia` service. */
export function hasLibrusService(hass: LibrusHass, service: string): boolean {
  return Boolean(hass.services?.librus_synergia?.[service]);
}

/** A service call's error as text for the card. */
export function serviceErrorText(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return String(err);
}

/**
 * Calls `librus_synergia.get_message` for one message's full, untruncated
 * content. CONFIRMED (integration README/changelog): this marks the
 * message read on Librus's own servers - only call it in direct response
 * to a person explicitly opening a specific message, never automatically.
 *
 * `mailbox` defaults to "inbox" - pass "substitutions"/"alerts" for a
 * message from the Unread messages sensor's `substitutions_recent`/
 * `alerts_recent` attributes (requires integration 0.4.13+).
 *
 * Uses the raw `call_service` WebSocket command (via `hass.callWS`, not
 * `hass.callService`) because only the WS command supports
 * `return_response` - `callService` in `custom-card-helpers`'s type
 * doesn't surface a service's response data at all.
 */
export async function fetchFullMessage(
  hass: LibrusHass,
  deviceId: string,
  messageId: string,
  mailbox = "inbox"
): Promise<FullMessage> {
  const result = await hass.callWS<{ response: FullMessage }>({
    type: "call_service",
    domain: "librus_synergia",
    service: "get_message",
    service_data: { device_id: deviceId, message_id: messageId, mailbox },
    return_response: true,
  });
  return result.response;
}

/**
 * Downloads one message attachment straight to this device, through the
 * integration's logged-in endpoint `/api/librus_synergia/attachment/...`
 * (integration 0.12.0+). Nothing is saved in Home Assistant and the message
 * isn't opened in Librus. The browser saves it under the file's own name.
 */
export async function downloadAttachment(
  hass: LibrusHass,
  deviceId: string,
  messageId: string,
  attachmentId: string,
  fallbackName: string
): Promise<void> {
  await downloadFile(
    hass,
    `/api/librus_synergia/attachment/${encodeURIComponent(deviceId)}/${encodeURIComponent(
      messageId
    )}/${encodeURIComponent(attachmentId)}`,
    fallbackName
  );
}

/** A file attached to a homework assignment, through `/api/librus_synergia/homework_attachment/...`. */
export async function downloadHomeworkAttachment(
  hass: LibrusHass,
  deviceId: string,
  attachmentId: string,
  fallbackName: string
): Promise<void> {
  await downloadFile(
    hass,
    `/api/librus_synergia/homework_attachment/${encodeURIComponent(deviceId)}/${encodeURIComponent(
      attachmentId
    )}`,
    fallbackName
  );
}

/** Download one school document through Home Assistant (integration 0.12.5+);
 * its Synergia link needs a logged-in Synergia session the browser lacks. */
export async function downloadSchoolFile(
  hass: LibrusHass,
  deviceId: string,
  fileId: string,
  fallbackName: string
): Promise<void> {
  await downloadFile(
    hass,
    `/api/librus_synergia/school_file/${encodeURIComponent(deviceId)}/${encodeURIComponent(fileId)}`,
    fallbackName
  );
}

/** A download through one of the integration's HTTP views answered with an
 * error status - 404 when the integration is too old to have that view. */
export class DownloadHttpError extends Error {
  constructor(public readonly status: number) {
    super(`HTTP ${status}`);
    this.name = "DownloadHttpError";
  }
}

/** Translation key of the line shown under a failed download. A 404 is a
 * file Librus no longer has (or, before 0.12.0, an integration without the
 * download view); 502/503/504 is the integration saying Librus didn't hand
 * the file over (the cause is in Home Assistant's log). */
export type DownloadErrorKey = "download.failed" | "download.not_found" | "download.librus_failed";

/** A file's download state on a card: running, finished, or why it failed. */
export type DownloadState = "loading" | "done" | DownloadErrorKey;

export function downloadErrorKey(err: unknown): DownloadErrorKey {
  if (err instanceof DownloadHttpError) {
    if (err.status === 404) return "download.not_found";
    if (err.status === 502 || err.status === 503 || err.status === 504) return "download.librus_failed";
  }
  return "download.failed";
}

async function downloadFile(hass: LibrusHass, path: string, fallbackName: string): Promise<void> {
  const withAuth = hass as unknown as {
    fetchWithAuth?: (path: string, init?: RequestInit) => Promise<Response>;
    auth?: { data?: { access_token?: string } };
  };
  const response = withAuth.fetchWithAuth
    ? await withAuth.fetchWithAuth(path)
    : await fetch(path, { headers: { Authorization: `Bearer ${withAuth.auth?.data?.access_token ?? ""}` } });
  if (!response.ok) throw new DownloadHttpError(response.status);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filenameFrom(response.headers.get("Content-Disposition")) ?? fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** The file name from a Content-Disposition header (`filename*` first). */
function filenameFrom(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall through */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : null;
}
