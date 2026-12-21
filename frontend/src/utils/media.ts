import { mediaUrl } from "../services/api";

export function getVideoUrl(path?: string | null): string {
  return mediaUrl(path);
}
