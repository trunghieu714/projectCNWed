"use client";

import { useEffect, useState } from "react";
import { apiClient } from "../../services/apiClient";

export function PosePreviewPlayer({ submissionId, angle, showAngle, autoLoad = false }: {
  submissionId: number;
  angle: number;
  showAngle: boolean;
  autoLoad?: boolean;
}) {
  const [requested, setRequested] = useState(autoLoad);
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!requested) return;
    const abort = new AbortController();
    let objectUrl: string | undefined;
    apiClient.get<Blob>(`/submissions/${submissionId}/pose-preview/${angle}`, {
      responseType: "blob",
      signal: abort.signal,
    }).then(({ data }) => {
      if (abort.signal.aborted) return;
      objectUrl = URL.createObjectURL(data);
      setUrl(objectUrl);
    }).catch(() => {
      if (abort.signal.aborted) return;
      setFailed(true);
      setRequested(false);
    });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [angle, requested, submissionId]);

  return (
    <div className="space-y-2">
      {showAngle && <p className="text-sm font-medium text-slate-300">Video {angle}</p>}
      {url ? (
        <video src={url} controls playsInline className="w-full max-h-[75vh] rounded-xl bg-black" />
      ) : (
        <button
          type="button"
          disabled={requested}
          onClick={() => { setFailed(false); setRequested(true); }}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
        >
          {requested ? "Đang tải video…" : failed ? "Thử tải lại" : "Xem video phân tích"}
        </button>
      )}
      {failed && <p role="alert" className="text-sm text-rose-300">Chưa tải được video phân tích.</p>}
    </div>
  );
}
