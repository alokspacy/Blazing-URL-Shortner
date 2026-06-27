import React, { useState, useRef, useEffect } from "react";
import { Mail, Lock, LogIn, UserPlus, ArrowLeft, Loader2, KeyRound, CheckCircle2, RotateCcw } from "lucide-react";

export default function AuthCard({ onAuthSuccess, onBack, backendUrl, showToast }) {
  // Modes: "login", "register", "signup_otp", "forgot", "reset_otp"
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  // OTP array of 4 digits
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [shake, setShake] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);

  // Refs for the 4 OTP input boxes
  const inputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null)
  ];

  // Countdown timer for resending OTP
  useEffect(() => {
    let interval = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Focus the first input box when sliding into OTP modes
  useEffect(() => {
    if (mode === "signup_otp" || mode === "reset_otp") {
      setTimeout(() => {
        if (inputRefs[0].current) inputRefs[0].current.focus();
      }, 200);
      setOtp(["", "", "", ""]);
      setVerifySuccess(false);
    }
  }, [mode]);

  const triggerErrorShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setPassword("");
    setConfirmPassword("");
    setNewPassword("");
    setOtp(["", "", "", ""]);
  };

  // OTP Inputs handling
  const handleOtpChange = (index, value) => {
    // Only accept numeric inputs
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input box
    if (value !== "" && index < 3) {
      inputRefs[index + 1].current.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    // Handle backspace navigation
    if (e.key === "Backspace") {
      if (otp[index] === "" && index > 0) {
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputRefs[index - 1].current.focus();
      } else {
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
      }
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").trim();
    if (!/^\d{4}$/.test(pasteData)) {
      showToast("Please paste a 4-digit number", "error");
      return;
    }

    const digits = pasteData.split("");
    setOtp(digits);
    inputRefs[3].current.focus();
  };

  // Submit operations
  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    if (mode === "login") {
      if (!email || !password) {
        showToast("Please enter email and password", "error");
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`${backendUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Login failed");
        
        showToast("Login successful!", "success");
        onAuthSuccess(data.token, data.user);
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setLoading(false);
      }
    } 
    
    else if (mode === "register") {
      if (!email || !password) {
        showToast("Please fill in all fields", "error");
        return;
      }
      if (password !== confirmPassword) {
        showToast("Passwords do not match", "error");
        return;
      }
      if (password.length < 6) {
        showToast("Password must be at least 6 characters", "error");
        return;
      }
      
      setLoading(true);
      try {
        const res = await fetch(`${backendUrl}/api/auth/send-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send OTP");
        
        showToast(
          data.mode === "production" 
            ? "Verification code sent to your email!" 
            : "Verification code dispatched! Please check your console.", 
          "info"
        );
        setResendTimer(45);
        setMode("signup_otp");
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    const otpCode = otp.join("");
    if (otpCode.length < 4) {
      showToast("Please enter all 4 digits of the OTP", "error");
      triggerErrorShake();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP code");

      // Animate success sparkles
      setVerifySuccess(true);
      setTimeout(() => {
        showToast("Account created successfully!", "success");
        onAuthSuccess(data.token, data.user);
      }, 1000);
    } catch (err) {
      triggerErrorShake();
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSendForgotPasswordOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      showToast("Please enter your email address", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password reset failed");

      showToast(
        data.mode === "production" 
          ? "Reset OTP sent to your email!" 
          : "Reset OTP dispatched! Please check your console.", 
        "info"
      );
      setResendTimer(45);
      setMode("reset_otp");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    const otpCode = otp.join("");
    if (otpCode.length < 4) {
      showToast("Please enter the 4-digit OTP", "error");
      triggerErrorShake();
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showToast("New password must be at least 6 characters", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode, newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");

      setVerifySuccess(true);
      setTimeout(() => {
        showToast("Password updated! Please log in.", "success");
        handleModeChange("login");
      }, 1200);
    } catch (err) {
      triggerErrorShake();
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const endpoint = mode === "signup_otp" ? "/api/auth/send-otp" : "/api/auth/forgot-password";
      const payload = mode === "signup_otp" ? { email, password } : { email };
      
      const res = await fetch(`${backendUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resend code");

      showToast("New OTP code sent! Please check your terminal console.", "success");
      setResendTimer(45);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      {/* Back Button */}
      <button 
        onClick={
          mode === "signup_otp" 
            ? () => handleModeChange("register") 
            : mode === "reset_otp" 
            ? () => handleModeChange("forgot") 
            : mode === "forgot" 
            ? () => handleModeChange("login") 
            : onBack
        } 
        style={styles.backBtn}
      >
        <ArrowLeft size={16} />
        <span>
          {mode === "signup_otp" 
            ? "Change registration info" 
            : mode === "reset_otp" 
            ? "Back to Email reset" 
            : mode === "forgot" 
            ? "Back to Sign In" 
            : "Back to Home"}
        </span>
      </button>

      {/* Glassmorphic Panel */}
      <div className="glass-panel" style={styles.card}>
        
        {/* State 1 & 2: LOGIN / REGISTER FORMS */}
        {(mode === "login" || mode === "register") && (
          <>
            <div style={styles.header}>
              <h2 style={styles.title}>{mode === "login" ? "Sign In" : "Create Account"}</h2>
              <p style={styles.subtitle}>
                {mode === "login" 
                  ? "Access your dashboard to customize short URLs & track analytics" 
                  : "Register a free account to unlock premium URL features"
                }
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} style={styles.form}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Email Address</label>
                <div style={styles.inputWrapper}>
                  <Mail size={18} style={styles.inputIcon} />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                    className="premium-input"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>Password</label>
                <div style={styles.inputWrapper}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={styles.input}
                    className="premium-input"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              {mode === "register" && (
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Confirm Password</label>
                  <div style={styles.inputWrapper}>
                    <Lock size={18} style={styles.inputIcon} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      style={styles.input}
                      className="premium-input"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>
              )}

              {/* Forgot password label (Only for login view) */}
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => handleModeChange("forgot")}
                  style={styles.forgotBtn}
                >
                  Forgot password?
                </button>
              )}

              <button type="submit" className="glow-btn" style={styles.submitBtn} disabled={loading}>
                {loading ? (
                  <Loader2 size={18} style={styles.spin} />
                ) : mode === "login" ? (
                  <>
                    <LogIn size={18} />
                    <span>Sign In</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={18} />
                    <span>Request Email OTP</span>
                  </>
                )}
              </button>
            </form>

            <div style={styles.toggleSection}>
              <span style={styles.toggleText}>
                {mode === "login" ? "New to Blazing?" : "Already have an account?"}
              </span>
              <button onClick={() => handleModeChange(mode === "login" ? "register" : "login")} style={styles.toggleBtn} disabled={loading}>
                {mode === "login" ? "Create an account" : "Sign in here"}
              </button>
            </div>
          </>
        )}

        {/* State 3: SIGNUP OTP VERIFY */}
        {mode === "signup_otp" && (
          <div style={styles.otpContainer}>
            <div style={styles.header}>
              <div style={styles.iconBox}><KeyRound size={28} color="var(--primary)" /></div>
              <h2 style={styles.title}>Confirm Registration</h2>
              <p style={styles.subtitle}>
                We logged a 4-digit confirmation code for <strong>{email}</strong>. Paste or enter the digits below to verify.
              </p>
            </div>

            {verifySuccess ? (
              <div style={styles.successBlock}>
                <CheckCircle2 size={54} color="var(--success)" style={styles.checkIcon} />
                <span style={styles.successText}>Verification Successful!</span>
              </div>
            ) : (
              <form onSubmit={handleVerifySignupOtp} style={styles.form}>
                {/* 6 Grid OTP split Inputs */}
                <div 
                  style={styles.otpGrid} 
                  className={shake ? "shake-anim" : ""}
                >
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={inputRefs[idx]}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      style={{
                        ...styles.otpBox,
                        boxShadow: digit ? "0 0 12px rgba(255, 106, 0, 0.25)" : "none",
                        borderColor: digit ? "var(--primary)" : "var(--border-muted)"
                      }}
                      className="premium-input"
                      disabled={loading}
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>

                <button type="submit" className="glow-btn" style={styles.submitBtn} disabled={loading}>
                  {loading ? <Loader2 size={18} style={styles.spin} /> : "Verify Account"}
                </button>
              </form>
            )}

            {!verifySuccess && (
              <div style={styles.resendSection}>
                {resendTimer > 0 ? (
                  <span style={styles.timerText}>Resend code in {resendTimer}s</span>
                ) : (
                  <button onClick={resendCode} style={styles.resendBtn} disabled={loading}>
                    <RotateCcw size={12} />
                    <span>Resend OTP Code</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* State 4: FORGOT PASSWORD REQUEST */}
        {mode === "forgot" && (
          <>
            <div style={styles.header}>
              <h2 style={styles.title}>Reset Password</h2>
              <p style={styles.subtitle}>
                Enter your registered email address and we'll dispatch an OTP code to let you reset your credentials.
              </p>
            </div>

            <form onSubmit={handleSendForgotPasswordOtp} style={styles.form}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Email Address</label>
                <div style={styles.inputWrapper}>
                  <Mail size={18} style={styles.inputIcon} />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                    className="premium-input"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="glow-btn" style={styles.submitBtn} disabled={loading}>
                {loading ? (
                  <Loader2 size={18} style={styles.spin} />
                ) : (
                  <>
                    <KeyRound size={18} />
                    <span>Request Reset OTP</span>
                  </>
                )}
              </button>
            </form>
          </>
        )}

        {/* State 5: RESET PASSWORD WITH OTP */}
        {mode === "reset_otp" && (
          <div style={styles.otpContainer}>
            <div style={styles.header}>
              <div style={styles.iconBox}><Lock size={28} color="var(--accent-blue)" /></div>
              <h2 style={styles.title}>Update Credentials</h2>
              <p style={styles.subtitle}>
                Enter the 4-digit reset code logged in your console and select a secure new password.
              </p>
            </div>

            {verifySuccess ? (
              <div style={styles.successBlock}>
                <CheckCircle2 size={54} color="var(--success)" style={styles.checkIcon} />
                <span style={styles.successText}>Password Reset Complete!</span>
              </div>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} style={styles.form}>
                
                {/* 6 Digit Split Input */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Reset OTP Code</label>
                  <div 
                    style={styles.otpGrid} 
                    className={shake ? "shake-anim" : ""}
                  >
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={inputRefs[idx]}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        style={{
                          ...styles.otpBox,
                          boxShadow: digit ? "0 0 12px rgba(56, 189, 248, 0.25)" : "none",
                          borderColor: digit ? "var(--accent-blue)" : "var(--border-muted)"
                        }}
                        className="premium-input"
                        disabled={loading}
                      />
                    ))}
                  </div>
                </div>

                {/* New Password */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>New Secure Password</label>
                  <div style={styles.inputWrapper}>
                    <Lock size={18} style={styles.inputIcon} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      style={styles.input}
                      className="premium-input"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="glow-btn" style={styles.submitBtn} disabled={loading}>
                  {loading ? <Loader2 size={18} style={styles.spin} /> : "Update Password"}
                </button>
              </form>
            )}

            {!verifySuccess && (
              <div style={styles.resendSection}>
                {resendTimer > 0 ? (
                  <span style={styles.timerText}>Resend code in {resendTimer}s</span>
                ) : (
                  <button onClick={resendCode} style={styles.resendBtn} disabled={loading}>
                    <RotateCcw size={12} />
                    <span>Resend OTP Code</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "calc(100vh - 180px)",
    width: "100%",
    padding: "20px",
  },
  backBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "0.9rem",
    fontWeight: "500",
    marginBottom: "16px",
    transition: "color 0.2s ease",
  },
  card: {
    width: "100%",
    maxWidth: "440px",
    padding: "36px",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    textAlign: "center",
    marginBottom: "24px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  iconBox: {
    background: "rgba(255, 255, 255, 0.02)",
    border: "1px solid var(--border-muted)",
    padding: "12px",
    borderRadius: "50%",
    marginBottom: "16px",
  },
  title: {
    fontSize: "1.8rem",
    fontWeight: "800",
    color: "var(--text-main)",
    marginBottom: "8px",
  },
  subtitle: {
    fontSize: "0.85rem",
    color: "var(--text-muted)",
    lineHeight: "1.4",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
    width: "100%"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "0.78rem",
    fontWeight: "600",
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  inputWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  inputIcon: {
    position: "absolute",
    left: "14px",
    color: "var(--text-dark)",
  },
  input: {
    width: "100%",
    padding: "12px 16px 12px 42px",
    fontSize: "0.95rem",
  },
  forgotBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    fontSize: "0.82rem",
    fontWeight: "500",
    alignSelf: "flex-end",
    transition: "color 0.2s ease",
  },
  submitBtn: {
    marginTop: "8px",
    padding: "12px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    fontSize: "0.95rem",
  },
  spin: {
    animation: "spinner 1s linear infinite",
  },
  toggleSection: {
    marginTop: "24px",
    display: "flex",
    justifyContent: "center",
    gap: "6px",
    fontSize: "0.85rem",
  },
  toggleText: {
    color: "var(--text-muted)",
  },
  toggleBtn: {
    background: "transparent",
    border: "none",
    color: "var(--primary)",
    fontWeight: "600",
    cursor: "pointer",
    textDecoration: "underline",
  },

  // OTP confirmation screen styles
  otpContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%"
  },
  otpGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "12px",
    width: "100%",
    maxWidth: "240px",
    margin: "12px auto 16px auto",
  },
  otpBox: {
    textAlign: "center",
    padding: "10px 0",
    fontSize: "1.4rem",
    fontWeight: "700",
    fontFamily: "monospace",
    borderRadius: "8px",
    aspectRatio: "1",
    width: "100%",
    maxWidth: "50px",
    height: "50px",
  },
  resendSection: {
    marginTop: "20px",
    textAlign: "center",
  },
  timerText: {
    fontSize: "0.82rem",
    color: "var(--text-dark)",
    fontWeight: "500",
  },
  resendBtn: {
    background: "transparent",
    border: "none",
    color: "var(--primary)",
    cursor: "pointer",
    fontSize: "0.82rem",
    fontWeight: "600",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    transition: "opacity 0.2s ease",
  },
  successBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
    padding: "24px 0",
    animation: "slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
  },
  checkIcon: {
    animation: "pulse 1s ease-in-out infinite",
  },
  successText: {
    fontSize: "1.1rem",
    fontWeight: "700",
    color: "var(--success)",
  }
};
