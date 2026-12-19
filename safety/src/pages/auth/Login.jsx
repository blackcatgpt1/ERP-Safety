import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  LayoutDashboard,
  Users,
  Package,
  ChartColumn,
  MessageSquare,
  KeyRound,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import "./Login.css";

const features = [
  {
    icon: LayoutDashboard,
    title: "Enterprise Management",
    description: "บริหารจัดการองค์กรจากระบบเดียว",
  },
  {
    icon: Users,
    title: "Customer Relationship",
    description: "จัดการลูกค้าและโอกาสทางการขาย",
  },
  {
    icon: Package,
    title: "Inventory Management",
    description: "บริหารสินค้าและคลังสินค้า",
  },
  {
    icon: ChartColumn,
    title: "Business Analytics",
    description: "วิเคราะห์ข้อมูลและรายงานธุรกิจ",
  },
  {
    icon: MessageSquare,
    title: "Team Communication",
    description: "เชื่อมต่อการทำงานภายในองค์กร",
  },
];

export default function Login() {
  const navigate = useNavigate();

  const {
    login,
    loginWithSecurityKey,
    isAuthenticated,
    sessionError,
    loading: authLoading,
} = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!identifier.trim() || !password) {
      setError("กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน");
      return;
    }

    setLoading(true);

    try {
      await login(identifier.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      if (err.status === 401) {
        setError("ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง");
      } else if (err.status === 403) {
        setError("ไม่สามารถเข้าสู่ระบบได้ กรุณาติดต่อผู้ดูแลระบบ");
      } else {
        setError("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่");
      }
    } finally {
      setLoading(false);
    }
  }

  const securityKeyEnabled =
    import.meta.env.VITE_WEBAUTHN_ENABLED === "true";

async function handleSecurityKeyLogin() {

    if (loading || !securityKeyEnabled) return;

    setError("");
    setPassword("");
    setLoading(true);

    try {

        await loginWithSecurityKey();

        navigate("/", { replace: true });

    } catch (err) {

        if (err.name === "NotAllowedError") {

            setError(
                "ยกเลิกการยืนยันตัวตน หรือไม่พบ Security Key"
            );

        } else if (err.status === 503) {

            setError(
                "ระบบ Security Key ยังไม่เปิดให้บริการ"
            );

        } else {

            setError(
                "ไม่สามารถเข้าสู่ระบบด้วย Security Key ได้"
            );

        }

    } finally {

        setLoading(false);

    }

}

  if (authLoading) {
    return (
      <div className="erp-auth-loading">
        <LoaderCircle className="erp-login-spinner" size={32} />
        <p>กำลังตรวจสอบการเข้าสู่ระบบ...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="erp-login-page">
      <section className="erp-login-brand-panel">
        <div className="erp-login-brand">
          <div className="erp-login-logo">
            <ShieldCheck size={32} />
          </div>

          <div>
            <h2>Safety ERP</h2>
            <span>Enterprise Resource Planning</span>
          </div>
        </div>

        <div className="erp-login-intro">
          <div className="erp-login-tag">
            Enterprise Management Platform
          </div>

          <h1>
            Manage your business.
            <br />
            <span>Work smarter.</span>
          </h1>

          <p>
            ระบบบริหารจัดการองค์กรแบบครบวงจร
            เชื่อมโยงข้อมูลและการทำงานของทุกแผนก
            ไว้ในแพลตฟอร์มเดียว
          </p>

          <div className="erp-login-features">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  className="erp-login-feature"
                  key={feature.title}
                >
                  <div className="erp-login-feature-icon">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="erp-login-brand-footer">
          <ShieldCheck size={16} />
          <span>Safety ERP · Development Environment</span>
        </div>
      </section>

      <section className="erp-login-form-panel">
        <div className="erp-login-card">
          <div className="erp-login-mobile-brand">
            <ShieldCheck size={30} />
            Safety ERP
          </div>

          <div className="erp-login-welcome">
            <span>WELCOME BACK</span>
            <h1>Sign in to Safety ERP</h1>
            <p>เข้าสู่ระบบเพื่อเริ่มต้นการทำงานของคุณ</p>
          </div>

          {(error || sessionError) && (
            <div className="erp-login-error" role="alert">
              <AlertCircle size={20} />
              <span>{error || sessionError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="erp-login-field">
              <label htmlFor="identifier">
                Email or Username
              </label>

              <div className="erp-login-input">
                <UserRound size={19} />

                <input
                  id="identifier"
                  type="text"
                  placeholder="Enter email or username"
                  value={identifier}
                  onChange={(e) =>
                    setIdentifier(e.target.value)
                  }
                  autoComplete="username"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="erp-login-field">
              <label htmlFor="password">
                Password
              </label>

              <div className="erp-login-input">
                <LockKeyhole size={19} />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="erp-login-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <div className="erp-login-help">
              <span>มีปัญหาในการเข้าสู่ระบบ?</span>

              <button type="button" disabled>
                Forgot password?
              </button>
            </div>

            <button
              className="erp-login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle
                    className="erp-login-spinner"
                    size={20}
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <div className="erp-login-divider">
    <span>or</span>
</div>

<button
    type="button"
    className="erp-login-passkey"
    onClick={handleSecurityKeyLogin}
    disabled={loading || !securityKeyEnabled}
>
    <KeyRound size={20} />

    Sign in with Security Key
</button>

{!securityKeyEnabled && (
    <p className="erp-passkey-notice">
        Security Key authentication is not enabled yet.
    </p>
)}
          

          <div className="erp-login-security">
            <ShieldCheck size={17} />
            Protected by secure authentication
          </div>

          <div className="erp-login-register-link">
            ยังไม่มีบัญชี?
            <Link to="/register">สมัครสมาชิก</Link>
          </div>
          <div className="erp-login-support">
            ต้องการความช่วยเหลือ? กรุณาติดต่อผู้ดูแลระบบ
          </div>
        </div>

        <footer className="erp-login-footer">
          © {new Date().getFullYear()} Safety ERP.
          All rights reserved.
        </footer>
      </section>
    </div>
  );
}
