import { BACKEND_BASE } from "../services/api";

/**
 * Helper chuẩn hóa URL video từ Backend FastAPI để thẻ <video> của trình duyệt phát được 100%.
 * Hỗ trợ cả đường dẫn tương đối ("storage/...") và đường dẫn tuyệt đối ("http://...").
 */
export function getVideoUrl(path?: string | null): string {
  if (!path) return "";

  // Nếu đã là URL tuyệt đối có giao thức http/https/blob
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:")) {
    return path;
  }

  // Chuẩn hóa dấu gạch chéo ngược trên Windows thành gạch chéo xuôi
  const normalized = path.replace(/\\/g, "/");
  const cleanPath = normalized.startsWith("/") ? normalized.slice(1) : normalized;

  return `${BACKEND_BASE}/${cleanPath}`;
}
