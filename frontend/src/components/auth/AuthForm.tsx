"use client";

import { useId, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { PASSWORD_FORMAT, passwordError, usernameError } from "../../lib/validation";

const roles = [
  { value: "student", label: "Học viên", description: "Luyện tập và nộp video để nhận điểm." },
  { value: "coach", label: "Huấn luyện viên", description: "Giao bài và góp ý cho học viên." },
];

const labelClass = "mb-1.5 block text-sm font-semibold text-ui-text";
const inputClass = "input min-h-12 text-base aria-[invalid=true]:border-ui-red";
type Field = "username" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

export function AuthForm({ onSuccess, message, heading: Heading = "h1" }: {
  onSuccess: () => void;
  message?: string;
  heading?: "h1" | "h2";
}) {
  const id = useId();
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(message);
  const [errors, setErrors] = useState<FieldErrors>({});

  function changeMode(registerMode: boolean) {
    if (registerMode === isRegister) return;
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
    const username = isRegister ? read("username").trim() : read("username");
    const email = read("email").trim();
    const password = read("password");
    const nextErrors: FieldErrors = {};

    if (isRegister) {
      nextErrors.username = usernameError(username) ?? undefined;
      const emailInput = form.elements.namedItem("email") as HTMLInputElement;
      if (!email || emailInput.validity.typeMismatch) nextErrors.email = "Nhập email hợp lệ, ví dụ ban@example.com.";
      nextErrors.password = passwordError(password) ?? undefined;
    } else if (!username.trim()) {
      nextErrors.username = "Nhập tên tài khoản hoặc email.";
    }
    if (!password) nextErrors.password = "Nhập mật khẩu.";

    setErrorMessage(undefined);
    setErrors(nextErrors);
    const invalidField = (Object.keys(nextErrors) as Field[]).find((field) => nextErrors[field]);
    if (invalidField) {
      (form.elements.namedItem(invalidField) as HTMLInputElement).focus();
      return;
    }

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
      onSuccess();
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      const text = typeof detail === "string" ? detail : detail?.message;
      if (isRegister && Array.isArray(detail) && detail.some((issue) => issue?.loc?.includes("email"))) {
        setErrors({ email: "Nhập email hợp lệ, ví dụ ban@example.com." });
        (form.elements.namedItem("email") as HTMLInputElement).focus();
      } else {
        setErrorMessage(typeof text === "string" ? text : "Chưa thể xác thực tài khoản. Vui lòng thử lại.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div role="group" aria-label="Chọn cách truy cập" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-ui-hover p-1 text-sm font-semibold">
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

      <Heading className="text-3xl font-bold tracking-tight">{isRegister ? "Tạo tài khoản" : "Đăng nhập"}</Heading>
      <p className="mt-2 text-sm leading-relaxed text-ui-textMuted">
        {isRegister ? "Chọn vai trò phù hợp với cách bạn tham gia." : "Dùng tên tài khoản hoặc email để tiếp tục."}
      </p>

      <form key={isRegister ? "register" : "login"} onSubmit={submit} noValidate className="mt-6 space-y-5">
        {isRegister && (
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
          </fieldset>
        )}

        <div className={isRegister ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
          {isRegister && (
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-name`} className={labelClass}>Họ và tên <span className="font-normal text-ui-textMuted">(không bắt buộc)</span></label>
              <input id={`${id}-name`} name="full_name" autoComplete="name" maxLength={100} className={inputClass} />
            </div>
          )}
          <div>
            <label htmlFor={`${id}-username`} className={labelClass}>{isRegister ? "Tên tài khoản" : "Tên tài khoản hoặc email"}</label>
            <input {...fieldProps("username")} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={isRegister ? "Ví dụ nguyenminh" : undefined} className={inputClass} />
            {errors.username && <p id={`${id}-username-hint`} role="alert" className="field-error">{errors.username}</p>}
          </div>
          {isRegister && (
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
          {isSubmitting ? "Đang xử lý…" : isRegister ? "Tạo tài khoản" : "Đăng nhập"}
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </form>
    </>
  );
}
