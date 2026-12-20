import { useId } from "react";

export function SubmissionVisibility({ share, onChange, disabled }: {
  share: boolean;
  onChange: (share: boolean) => void;
  disabled: boolean;
}) {
  const name = useId();

  return (
    <fieldset disabled={disabled} className="rounded-xl border border-ui-divider bg-ui-subtle px-3 pb-3 pt-1">
      <legend className="px-1 text-sm font-semibold">Ai có thể xem bài nộp?</legend>
      <label className="flex cursor-pointer items-start gap-2 p-2 text-sm">
        <input type="radio" name={name} checked={!share} onChange={() => onChange(false)} className="mt-1 accent-ui-accent" />
        <span>
          <span className="block font-semibold">Nộp riêng</span>
          <span className="block text-xs text-ui-textMuted">Bạn và HLV xem bài nộp và kết quả chấm.</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-2 p-2 text-sm">
        <input type="radio" name={name} checked={share} onChange={() => onChange(true)} className="mt-1 accent-ui-accent" />
        <span>
          <span className="block font-semibold">Đăng lên Bảng tin lớp</span>
          <span className="block text-xs text-ui-textMuted">Thành viên lớp có thể xem video và điểm AI trên bài đăng.</span>
        </span>
      </label>
    </fieldset>
  );
}
