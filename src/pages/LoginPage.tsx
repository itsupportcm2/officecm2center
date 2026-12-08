import {
  Boxes,
  Eye,
  EyeOff,
  FileCheck2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../store/AuthContext";

export function LoginPage() {
  const nav = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState(isSupabaseConfigured ? "" : "admin@example.co.th");
  const [password, setPassword] = useState(isSupabaseConfigured ? "" : "demo1234");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = "กรุณากรอกอีเมลผู้ใช้งาน";
    if (!password) nextErrors.password = "กรุณากรอกรหัสผ่าน";
    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      setError("");
      if (nextErrors.email) emailRef.current?.focus();
      else passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    setError("");
    try {
      await signIn(email.trim(), password);
      nav("/");
    } catch {
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="login-brand-header">
          <img className="login-logo" src="/cm_logo.png" alt="โลโก้เชียงใหม่โฟรเซ่นฟูดส์" />
          <div>
            <span className="login-company-tag">
              บริษัท เชียงใหม่โฟรเซ่นฟูดส์ จำกัด (มหาชน) • CHIANGMAI FROZEN FOODS PCL.
            </span>
            <h1>ระบบจัดการสำนักงาน &amp; เอกสารองค์กร</h1>
            <p>จัดการวัสดุสำนักงาน คำขอเบิก และทะเบียนแรงงานต่างด้าวครบจบในระบบเดียว</p>
          </div>
        </div>

        <ul className="login-features-list">
          <li>
            <Boxes size={18} aria-hidden="true" />
            <span>ระบบคลังพัสดุและเบิก-จ่ายอัจฉริยะ</span>
          </li>
          <li>
            <FileCheck2 size={18} aria-hidden="true" />
            <span>ระบบติดตามต่อภาษีและเอกสารแรงงานต่างด้าว</span>
          </li>
          <li>
            <ShieldCheck size={18} aria-hidden="true" />
            <span>แจ้งเตือนวันครบกำหนดและตรวจสอบย้อนหลังได้ 100%</span>
          </li>
        </ul>
      </div>

      <form className="login-card" onSubmit={login} noValidate>
        <h2>เข้าสู่ระบบ</h2>
        <p>ใช้บัญชีพนักงานของคุณเพื่อดำเนินการต่อ</p>

        <label>
          อีเมล
          <div className={`input-icon${fieldErrors.email ? " is-invalid" : ""}`}>
            <Mail size={18} aria-hidden="true" />
            <input
              ref={emailRef}
              type="email"
              autoComplete="username"
              value={email}
              aria-invalid={Boolean(fieldErrors.email) || undefined}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              onChange={(event) => {
                const next = event.target.value;
                setEmail(next);
                if (fieldErrors.email && next.trim()) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="name@cmfrozen.com"
              autoFocus
            />
          </div>
          {fieldErrors.email && (
            <span id="login-email-error" className="field-inline-error" role="alert">
              {fieldErrors.email}
            </span>
          )}
        </label>

        <label>
          รหัสผ่าน
          <div className={`input-icon${fieldErrors.password ? " is-invalid" : ""}`}>
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              ref={passwordRef}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              aria-invalid={Boolean(fieldErrors.password) || undefined}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              onChange={(event) => {
                const next = event.target.value;
                setPassword(next);
                if (fieldErrors.password && next) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              placeholder="ระบุรหัสผ่านของคุณ"
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            >
              {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.password && (
            <span id="login-password-error" className="field-inline-error" role="alert">
              {fieldErrors.password}
            </span>
          )}
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn primary"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
        </button>

        {!isSupabaseConfigured && (
          <small className="demo-note">
            โหมดทดลอง: admin@example.co.th, staff@example.co.th หรือ issuer@example.co.th
          </small>
        )}
      </form>
    </div>
  );
}
