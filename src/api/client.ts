/** Why a request did not work. The words for each are in src/labels.ts. */
export type ApiErrorKind =
  /** No address is set for this kind of build in app.json. */
  | "address"
  /** The address is plain http, and this is not a development build. */
  | "insecure"
  /** No connection, or nothing answers at the address. */
  | "offline"
  /** No answer in time. The server may still have done what was asked. */
  | "timeout"
  /** The server refused what was sent; `fields` says which part and why. */
  | "invalid"
  | "notFound"
  /** Any other refusal. */
  | "refused"
  /** The server failed (status 500 and up). */
  | "server"
  /** The answer was not JSON. */
  | "unreadable";

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
    /** The server's own words per field, from an answer like `{ "errors": { "room": "..." } }`. */
    readonly fields: Record<string, string> = {},
  ) {
    super(status ? `${kind} (${status})` : kind);
    this.name = "ApiError";
  }
}

export interface Address {
  /** `extra.apiUrl` in app.json. */
  development?: string;
  release?: string;
  /** `__DEV__`: false in every build that people install. */
  dev: boolean;
  /** Address of the computer the app is being developed on, "192.168.0.10:8081". */
  devComputer?: string;
}

/**
 * The address to call. A release build takes https only; plain http is for development.
 * "localhost" on a phone is the phone, so in development it becomes your computer.
 */
export function baseUrl({ development, release, dev, devComputer }: Address): string {
  const url = (dev ? development : release)?.trim().replace(/[/]+$/, "");
  if (!url || !/^https?:[/][/][^/]/i.test(url)) throw new ApiError("address");
  if (!/^https:/i.test(url)) {
    if (!dev) throw new ApiError("insecure");
    const computer = devComputer?.match(/^\d+[.]\d+[.]\d+[.]\d+/)?.[0];
    if (computer) return url.replace(/^(http:[/][/])localhost(?=[:/]|$)/i, `$1${computer}`);
  }
  return url;
}

export interface ClientOptions {
  address: Address;
  /** How long to wait for an answer, in milliseconds. */
  timeout?: number;
  /** Headers for every request, for example a sign-in token. Never an AI or payment key. */
  headers?: () => Record<string, string> | Promise<Record<string, string>>;
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** `{ room: "text" }`, or `{ room: ["text", ...] }` as some frameworks send it. */
function fieldErrors(body: unknown): Record<string, string> {
  const errors = (body as { errors?: unknown } | null)?.errors;
  if (typeof errors !== "object" || errors === null) return {};
  return Object.fromEntries(
    Object.entries(errors)
      .map(([field, words]) => [field, Array.isArray(words) ? words[0] : words])
      .filter((pair): pair is [string, string] => typeof pair[1] === "string"),
  );
}

export function createClient({ address, timeout = 10_000, headers }: ClientOptions) {
  /** Gives the JSON of the answer. Everything that goes wrong is an `ApiError`. */
  async function request<T>(method: Method, path: string, body?: unknown, extra?: Record<string, string>): Promise<T> {
    const url = baseUrl(address) + path;
    const own = await headers?.();
    const abort = new AbortController();
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      abort.abort();
    }, timeout);

    let status: number;
    let text: string;
    try {
      const answer = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          ...(body === undefined ? null : { "Content-Type": "application/json" }),
          ...own,
          ...extra,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: abort.signal,
      });
      status = answer.status;
      text = await answer.text();
    } catch {
      throw new ApiError(late ? "timeout" : "offline");
    } finally {
      clearTimeout(timer);
    }

    let json: unknown;
    let readable = true;
    try {
      json = text === "" ? undefined : JSON.parse(text);
    } catch {
      readable = false;
    }

    if (status >= 500) throw new ApiError("server", status);
    if (status === 404) throw new ApiError("notFound", status);
    if (status === 400 || status === 422) throw new ApiError("invalid", status, fieldErrors(json));
    if (status < 200 || status >= 300) throw new ApiError("refused", status);
    if (!readable) throw new ApiError("unreadable", status);
    return json as T;
  }

  return {
    get: <T>(path: string) => request<T>("GET", path),
    post: <T>(path: string, body: unknown, extra?: Record<string, string>) => request<T>("POST", path, body, extra),
    patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
    delete: (path: string) => request<void>("DELETE", path),
  };
}
