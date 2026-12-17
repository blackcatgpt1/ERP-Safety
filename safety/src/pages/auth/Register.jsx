import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import {
  ShieldCheck,
  UserRound,
  Mail,
  Phone,
  Building2,
  BriefcaseBusiness,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import localAuthApi from "../../services/localAuthApi";

import "./Register.css";

const initialForm = {
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  phone: "",
  department: "",
  position: "",
  password: "",
  confirmPassword: "",
};

export default function Register() {
  const {
    isAuthenticated,
    loading: authLoading,
  } = useAuth();

  const [form, setForm] = useState(initialForm);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (form.password.length < 12) {
      setError("รหัสผ่านต้องมีอย่างน้อย 12 ตัวอักษร");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    if (!/^[a-zA-Z0-9_.-]{3,64}$/.test(form.username.trim())) {
      setError("Username ต้องมี 3-64 ตัวอักษร และใช้ a-z, 0-9, จุด หรือขีดกลาง");
      return;
    }

    setSubmitting(true);

    try {
      await localAuthApi.register({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        position: form.position.trim(),
      });

      setForm(initialForm);
      setSuccess(true);

    } catch (err) {
      setError(
        err.message || "ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่"
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="erp-register-loading">
        <LoaderCircle className="erp-register-spinner" size={32} />
        <p>กำลังตรวจสอบระบบ...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="erp-register-page">

      <section className="erp-register-brand-panel">

        <div className="erp-register-brand">
          <div className="erp-register-logo">
            <ShieldCheck size={32} />
          </div>

          <div>
            <h2>Safety ERP</h2>
            <span>Enterprise Resource Planning</span>
          </div>
        </div>

        <div className="erp-register-intro">

          <span className="erp-register-tag">
            ENTERPRISE MANAGEMENT PLATFORM
          </span>

          <h1>
            Join your
            <br />
            <span>workplace.</span>
          </h1>

          <p>
            สร้างบัญชีผู้ใช้งานเพื่อเข้าถึงระบบบริหารจัดการองค์กร
            และเชื่อมต่อการทำงานของทุกแผนกไว้ในที่เดียว
          </p>

          <div className="erp-register-benefits">

            <div>
              <CheckCircle2 size={20} />
              <span>Centralized Enterprise Management</span>
            </div>

            <div>
              <CheckCircle2 size={20} />
              <span>Secure User Authentication</span>
            </div>

            <div>
              <CheckCircle2 size={20} />
              <span>Department-based Access Control</span>
            </div>

          </div>

        </div>

        <div className="erp-register-brand-footer">
          <ShieldCheck size={16} />
          Safety ERP · Development Environment
        </div>

      </section>

      <section className="erp-register-form-panel">

        <div className="erp-register-card">

          {success ? (

            <div className="erp-register-success">

              <div className="erp-register-success-icon">
                <CheckCircle2 size={42} />
              </div>

              <span>REGISTRATION COMPLETED</span>

              <h1>สมัครสมาชิกสำเร็จ</h1>

              <p>
                ระบบได้รับคำขอสมัครสมาชิกของคุณแล้ว
                ขณะนี้บัญชีอยู่ระหว่างรอผู้ดูแลระบบอนุมัติ
              </p>

              <div className="erp-register-pending">
                <span className="erp-register-pending-dot" />
                Pending Admin Approval
              </div>

              <Link
                to="/login"
                className="erp-register-submit"
              >
                กลับไปหน้าเข้าสู่ระบบ
                <ArrowRight size={19} />
              </Link>

            </div>

          ) : (

            <>

              <div className="erp-register-heading">

                <span>CREATE ACCOUNT</span>

                <h1>Create your account</h1>

                <p>
                  กรอกข้อมูลเพื่อสร้างบัญชีผู้ใช้งานใหม่
                </p>

              </div>

              {error && (
                <div className="erp-register-error" role="alert">
                  <AlertCircle size={19} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>

                <div className="erp-register-grid">

                  <div className="erp-register-field">
                    <label>First Name *</label>

                    <div className="erp-register-input">
                      <UserRound size={18} />

                      <input
                        name="firstName"
                        value={form.firstName}
                        onChange={handleChange}
                        placeholder="First name"
                        autoComplete="given-name"
                        maxLength={100}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Last Name *</label>

                    <div className="erp-register-input">
                      <UserRound size={18} />

                      <input
                        name="lastName"
                        value={form.lastName}
                        onChange={handleChange}
                        placeholder="Last name"
                        autoComplete="family-name"
                        maxLength={100}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Username *</label>

                    <div className="erp-register-input">
                      <UserRound size={18} />

                      <input
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        placeholder="Username"
                        autoComplete="username"
                        minLength={3}
                        maxLength={64}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Email *</label>

                    <div className="erp-register-input">
                      <Mail size={18} />

                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="name@example.com"
                        autoComplete="email"
                        maxLength={254}
                        required
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Phone Number</label>

                    <div className="erp-register-input">
                      <Phone size={18} />

                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="Phone number"
                        autoComplete="tel"
                        maxLength={30}
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Department</label>

                    <div className="erp-register-input">
                      <Building2 size={18} />

                      <input
                        name="department"
                        value={form.department}
                        onChange={handleChange}
                        placeholder="Department"
                        maxLength={120}
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field full-width">
                    <label>Position</label>

                    <div className="erp-register-input">
                      <BriefcaseBusiness size={18} />

                      <input
                        name="position"
                        value={form.position}
                        onChange={handleChange}
                        placeholder="Job position"
                        maxLength={120}
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Password *</label>

                    <div className="erp-register-input">
                      <LockKeyhole size={18} />

                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="At least 12 characters"
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={128}
                        required
                        disabled={submitting}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="erp-register-field">
                    <label>Confirm Password *</label>

                    <div className="erp-register-input">
                      <LockKeyhole size={18} />

                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        placeholder="Confirm password"
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={128}
                        required
                        disabled={submitting}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        aria-label="Toggle confirm password visibility"
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                </div>

                <div className="erp-register-password-note">
                  รหัสผ่านต้องมีอย่างน้อย 12 ตัวอักษร
                </div>

                <button
                  type="submit"
                  className="erp-register-submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={20}
                        className="erp-register-spinner"
                      />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>

              </form>

              <div className="erp-register-login-link">
                มีบัญชีอยู่แล้ว?
                <Link to="/login">เข้าสู่ระบบ</Link>
              </div>

              <div className="erp-register-security">
                <ShieldCheck size={17} />
                Protected by secure authentication
              </div>

            </>

          )}

        </div>

        <footer className="erp-register-footer">
          © {new Date().getFullYear()} Safety ERP. All rights reserved.
        </footer>

      </section>

    </div>
  );
}
