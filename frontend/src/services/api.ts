/**
 * Client cho bộ API theo đặc tả: POST {BASE}/api/<tên_api>, tham số gửi dạng multipart form-data,
 * token trong tham số `token`. Response {code, message, data}; code khác "1000" -> ném ApiError.
 */
import axios from "axios";
import { MESSAGES } from "../lib/validation";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const browserHostname = typeof window !== "undefined" ? window.location.hostname : null;
// Dùng cùng hostname loopback với frontend để tránh lỗi IPv6 và cookie video khác site.
export const API_BASE_URL = browserHostname === "127.0.0.1" || browserHostname === "localhost"
  ? configuredApiUrl.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/, (_, protocol) => `${protocol}${browserHostname}`)
  : configuredApiUrl;
export const BACKEND_BASE = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
export const SPEC_BASE = `${BACKEND_BASE}/api`;
export const USE_MEDIA_PROXY = process.env.NEXT_PUBLIC_MEDIA_PROXY === "true";
export const SESSION_EXPIRED_EVENT = "motionai:session-expired";

export class ApiError extends Error {
  code: string;
  data: any;
  constructor(code: string, message: string, data?: any) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

export type Params = Record<string, string | number | boolean | File | null | undefined>;

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem("access_token");
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_data");
  } catch {}
}

export async function call<T = any>(name: string, params: Params = {}, opts: { auth?: boolean } = {}): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new ApiError("NETWORK", MESSAGES.network);
  }
  const form = new FormData();
  const token = opts.auth === false ? null : getToken();
  if (token) form.append("token", token);
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    if (v instanceof File) form.append(k, v, v.name);
    else form.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  });
  try {
    const res = await axios.post(`${SPEC_BASE}/${name}`, form, { timeout: 15 * 60 * 1000 });
    const body = res.data;
    if (!body || typeof body.code !== "string") throw new ApiError("FORMAT", MESSAGES.server);
    if (body.code !== "1000") throw new ApiError(body.code, body.message, body.data);
    return body.data as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    const body = err?.response?.data;
    if (body && typeof body.code === "string") {
      if (token && token === getToken() && (body.code === "9998" || err.response.status === 401)) {
        clearSession();
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: body.message }));
      }
      throw new ApiError(body.code, body.message, body.data);
    }
    if (!err?.response) throw new ApiError("NETWORK", MESSAGES.network);
    throw new ApiError("FORMAT", MESSAGES.server);
  }
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (typeof detail?.message === "string") return detail.message;
  }
  return MESSAGES.server;
}

export function mediaUrl(path?: string | null): string {
  if (!path) return "";
  const normalized = path.replaceAll("\\", "/");
  if (USE_MEDIA_PROXY && normalized.startsWith(BACKEND_BASE + "/storage/")) {
    return normalized.slice(BACKEND_BASE.length);
  }
  if (/^(https?:|blob:|data:)/.test(normalized)) return normalized;
  const relative = "/" + normalized.replace(/^\/+/, "");
  return USE_MEDIA_PROXY && relative.startsWith("/storage/") ? relative : BACKEND_BASE + relative;
}
