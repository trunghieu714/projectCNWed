"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { MESSAGES, PASSWORD_FORMAT, phoneError, passwordError, usernameError } from "../../lib/validation";

import { ApiError, call } from "../../services/api";

const roles = [
  { value: "student", label: "Học viên", description: "Luyện tập và nộp video để nhận điểm." },
  { value: "coach", label: "Huấn luyện viên", description: "Giao bài và góp ý cho học viên." },
];

const labelClass = "mb-1.5 block text-sm font-semibold text-ui-text";
const inputClass = "input min-h-12 text-base aria-[invalid=true]:border-ui-red";
type Field = "username" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

export function AuthForm({ onSuccess, message, heading: Heading = "h1" }: {
  onSuccess?: () => void;
  message?: string;
  heading?: "h1" | "h2";
}) {
  const id = useId();
  const { login, register, verifyPhone } = useAuth();
  const [byPhone, setByPhone] = useState(false);
  const [pending, setPending] = useState<{ phone: string; demo: string } | null>(null);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function requestCode(phone: string, signup?: { password: string; role: string }) {
    setIsSubmitting(true);
    setErrorMessage(undefined);
    try {
      const data = await call<{ verify_code: string }>(signup ? "signup" : "get_verify_code",
        { phonenumber: phone, ...signup }, { auth: false });
      setPending({ phone, demo: data.verify_code });
      setSeconds(30);
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : "Không thể lấy mã xác thực.");
    } finally {
      setIsSubmitting(false);
    }
  }
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(message);
  const [errors, setErrors] = useState<FieldErrors>({});

  function changeMode(registerMode: boolean) {
    if (registerMode === isRegister) return;
    setPending(null);
    setIsRegister(registerMode);
    setShowPassword(false);
    setErrorMessage(undefined);
    setErrors({});
  }

  function fieldProps(field: Field) {
    return {
      id: `${id}-${field}`,
      name: field,
      required: true,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] || (isRegister && field === "password") ? `${id}-${field}-hint` : undefined,
      onChange: () => {
        if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
        if (errorMessage) setErrorMessage(undefined);
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (field: string) => String(fields.get(field) ?? "");
    const username = read("username").trim();
    if (pending) {
      const code = read("code").trim();
      if (!/^[0-9]{6}$/.test(code)) return setErrorMessage("Nhập đủ 6 chữ số.");
      setIsSubmitting(true);
      try {
        await verifyPhone(pending.phone, code);
        onSuccess?.();
      } catch (error) {
        setErrorMessage(error instanceof ApiError ? error.message : "Chưa xác thực được tài khoản.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    const email = read("email").trim();
    const password = read("password");
    const nextErrors: FieldErrors = {};

    if (isRegister && byPhone) {
      nextErrors.username = phoneError(username) ?? undefined;
      nextErrors.password = passwordError(password, username) ?? undefined;
    } else if (isRegister) {
      nextErrors.username = usernameError(username) ?? undefined;
      const emailInput = form.elements.namedItem("email") as HTMLInputElement;
      if (!email || emailInput.validity.typeMismatch) nextErrors.email = "Nhập email hợp lệ, ví dụ ban@example.com.";
      nextErrors.password = passwordError(password) ?? undefined;
    } else if (!username.trim()) {
      nextErrors.username = "Nhập số điện thoại, tên tài khoản hoặc email.";
    }
    if (!password) nextErrors.password = "Nhập mật khẩu.";

    setErrorMessage(undefined);
    setErrors(nextErrors);
    const invalidField = (Object.keys(nextErrors) as Field[]).find((field) => nextErrors[field]);
    if (invalidField) {
      (form.elements.namedItem(invalidField) as HTMLInputElement).focus();
      return;
    }

    if (isRegister && byPhone) return requestCode(username, { password, role: read("role") });
    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register({
          username,
          password,
          email,
          full_name: read("full_name").trim() || undefined,
          role: read("role"),
        });
      } else {
        await login({ username_or_email: username, password });
      }
      onSuccess?.();
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      const text = typeof detail === "string" ? detail : detail?.message;
      if (isRegister && Array.isArray(detail) && detail.some((issue) => issue?.loc?.includes("email"))) {
        setErrors({ email: "Nhập email hợp lệ, ví dụ ban@example.com." });
        (form.elements.namedItem("email") as HTMLInputElement).focus();
      } else if (isAxiosError(error) && !error.response) {
        setErrorMessage(MESSAGES.server);
      } else {
        setErrorMessage(typeof text === "string" ? text : "Chưa thể xác thực tài khoản. Vui lòng thử lại.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <div role="group" aria-label="Chọn cách truy cập" className="mb-6 grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-ui-hover p-1 text-sm font-semibold">
        {["Đăng nhập", "Đăng ký"].map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={isRegister === Boolean(index)}
            disabled={isSubmitting}
            onClick={() => changeMode(Boolean(index))}
            className="min-h-11 rounded-lg px-2 text-ui-textSecondary hover:text-ui-accent aria-pressed:bg-ui-card aria-pressed:text-ui-accent aria-pressed:shadow-card disabled:opacity-60"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center">
      {pending ? (
        <form onSubmit={submit} className="space-y-4">
          <Heading className="text-2xl font-bold">Xác thực số điện thoại</Heading>
          <p>Nhập mã cho số <strong>{pending.phone}</strong>.</p>
          <p role="status" className="rounded-xl bg-ui-accentSoft p-3 text-ui-accent">
            Mã dùng thử <strong>{pending.demo}</strong> · Hệ thống chưa gửi SMS.
          </p>
          <label className={labelClass}>Mã xác thực
            <input key={pending.demo} name="code" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input mt-2 tracking-widest" />
          </label>
          {errorMessage && <p role="alert" className="field-error">{errorMessage}</p>}
          <button className="btn-primary w-full" disabled={isSubmitting}>Xác nhận</button>
          <div className="flex justify-between text-sm text-ui-accent">
            <button type="button" disabled={isSubmitting} onClick={() => { setPending(null); setErrorMessage(undefined); }}>Đổi số</button>
            <button type="button" disabled={isSubmitting || seconds > 0} onClick={() => requestCode(pending.phone)}>
              {seconds ? `Lấy mã mới sau ${seconds}s` : "Lấy mã mới"}
            </button>
          </div>
        </form>
      ) : <>
      <Heading className="text-3xl font-bold tracking-tight">{isRegister ? "Tạo tài khoản" : "Đăng nhập"}</Heading>
      <p className="mt-2 text-sm leading-relaxed text-ui-textMuted">
        {isRegister ? "Chọn vai trò phù hợp với cách bạn tham gia." : "Dùng số điện thoại, tên tài khoản hoặc email để tiếp tục."}
      </p>

      <form key={isRegister ? "register" : "login"} onSubmit={submit} noValidate className="mt-6 space-y-5">
        {isRegister && (
          <>
          <div className="flex gap-2">
            {["Email", "Số điện thoại"].map((label, index) => (
              <button type="button" key={label} disabled={isSubmitting} aria-pressed={byPhone === Boolean(index)}
                className="flex-1 rounded-xl border border-ui-border p-2 text-sm font-semibold aria-pressed:border-ui-accent aria-pressed:bg-ui-accentSoft aria-pressed:text-ui-accent"
                onClick={() => { setByPhone(Boolean(index)); setErrors({}); setErrorMessage(undefined); }}>{label}</button>
            ))}
          </div>
          <fieldset>
            <legend className={labelClass}>Bạn tham gia với vai trò nào?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.map(({ value, label, description }) => (
                <label key={value} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ui-border p-3 has-[:checked]:border-ui-accentHover has-[:checked]:bg-ui-accentSoft">
                  <input type="radio" name="role" value={value} defaultChecked={value === "student"} className="mt-0.5 h-4 w-4 shrink-0 accent-ui-accent" />
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ui-textMuted">{description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset></>
        )}

        <div className={isRegister ? "grid min-h-[24rem] content-start gap-4 sm:min-h-[17.25rem] sm:grid-cols-2" : "space-y-4"}>
          {isRegister && !byPhone && (
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-name`} className={labelClass}>Họ và tên <span className="font-normal text-ui-textMuted">(không bắt buộc)</span></label>
              <input id={`${id}-name`} name="full_name" autoComplete="name" maxLength={100} className={inputClass} />
            </div>
          )}
          <div key={String(byPhone)} className={isRegister && byPhone ? "sm:col-span-2" : undefined}>
            <label htmlFor={`${id}-username`} className={labelClass}>{isRegister ? (byPhone ? "Số điện thoại" : "Tên tài khoản") : "Số điện thoại, tên tài khoản hoặc email"}</label>
            <input {...fieldProps("username")} type={isRegister && byPhone ? "tel" : "text"} autoComplete={isRegister && byPhone ? "tel" : "username"} autoCapitalize="none" spellCheck={false} placeholder={isRegister ? (byPhone ? "Ví dụ 0912345678" : "Ví dụ nguyenminh") : "Nhập số điện thoại, tên tài khoản hoặc email"} className={inputClass} />
            {errors.username && <p id={`${id}-username-hint`} role="alert" className="field-error">{errors.username}</p>}
          </div>
          {isRegister && !byPhone && (
            <div>
              <label htmlFor={`${id}-email`} className={labelClass}>Email</label>
              <input {...fieldProps("email")} type="email" autoComplete="email" maxLength={100} placeholder="ban@example.com" className={inputClass} />
              {errors.email && <p id={`${id}-email-hint`} role="alert" className="field-error">{errors.email}</p>}
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-password`} className={labelClass}>Mật khẩu</label>
            <div className="relative">
              <input
                {...fieldProps("password")}
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? undefined : "Nhập mật khẩu"}
                onBlur={(event) => {
                  if (!isRegister || !event.currentTarget.value) return;
                  const error = passwordError(event.currentTarget.value);
                  setErrors((current) => ({ ...current, password: error ?? undefined }));
                }}
                className={`${inputClass} pr-14`}
              />
              <button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-xl text-ui-textMuted hover:text-ui-accent">
                {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
              </button>
            </div>
            {errors.password ? (
              <p id={`${id}-password-hint`} role="alert" className="field-error">{errors.password}</p>
            ) : isRegister ? (
              <p id={`${id}-password-hint`} className="mt-1 text-xs text-ui-textMuted">{PASSWORD_FORMAT}</p>
            ) : null}
          </div>
        </div>

        {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-ui-red">{errorMessage}</p>}
        <button type="submit" disabled={isSubmitting} className="btn-primary min-h-12 w-full">
          {isSubmitting ? "Đang xử lý…" : isRegister ? (byPhone ? "Lấy mã xác thực" : "Tạo tài khoản") : "Đăng nhập"}
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </form>
      </>}
      </div>
    </div>
  );
}
