// src/components/pages/LoginPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkIfPhoneExists } from "../../firebase";

const API_BASE = "http://localhost:4000"; // <---- SINGLE FIXED URL

const LoginPage = () => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // -------------------------------
  // SEND REAL OTP USING BACKEND
  // -------------------------------
  const handleSendOtp = async () => {
    setError("");
    setMessage("");

    if (!phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    setLoading(true);

    try {
      const userData = await checkIfPhoneExists(phone);

      if (!userData) {
        setError("This phone number is not registered. Redirecting...");
        setTimeout(() => navigate("/register"), 1500);
        return;
      }

      // Call backend to send OTP
      const res = await fetch(`${API_BASE}/auth/otp/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ phone }),
      });

      if (!res.ok) {
        setError("Server error while sending OTP.");
        setLoading(false);
        return;
      }

      const data = await res.json();

      if (!data.success) {
        setError(data.msg || "Failed to send OTP");
        setLoading(false);
        return;
      }

      setSessionId(data.sessionId);
      setOtpSent(true);
      setMessage("OTP sent successfully!");
      setLoading(false);

    } catch (err) {
      console.error("Error:", err);
      setError("Could not send OTP. Check backend server.");
      setLoading(false);
    }
  };

  // -------------------------------
  // VERIFY REAL OTP
  // -------------------------------
  const handleVerifyOtp = async () => {
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/auth/otp/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ sessionId, otp }),
      });

      if (!res.ok) {
        setError("Server error verifying OTP.");
        return;
      }

      const data = await res.json();

      if (!data.success) {
        setError("Invalid OTP.");
        return;
      }

      // Firestore user check
      const userData = await checkIfPhoneExists(phone);

      if (userData && userData.id) {
        sessionStorage.setItem("userId", userData.id);
        localStorage.setItem("userId", userData.id);

        setMessage("Login successful!");
        setTimeout(() => navigate("/biometric"), 800);
      } else {
        setError("User ID not found.");
      }

    } catch (err) {
      console.error("Verify Error:", err);
      setError("Could not verify OTP.");
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #1e1e2f, #2c2c54)",
        color: "#fff",
        fontFamily: "Poppins, sans-serif",
      }}
    >
      <div
        style={{
          background: "#2a2a40",
          padding: "40px",
          borderRadius: "16px",
          boxShadow: "0 0 20px rgba(0, 0, 0, 0.3)",
          width: "100%",
          maxWidth: "420px",
        }}
      >
        <h2 style={{ textAlign: "center", marginBottom: "20px" }}>
          Login with Phone & OTP 📲
        </h2>

        <input
          type="tel"
          placeholder="Enter Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          style={inputStyle}
        />

        <button
          onClick={handleSendOtp}
          disabled={loading || !phone || otpSent}
          style={{ ...buttonStyle, opacity: otpSent ? 0.6 : 1 }}
        >
          {loading ? "Sending OTP..." : "Send OTP"}
        </button>

        {otpSent && (
          <>
            <input
              type="number"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              style={inputStyle}
            />

            <button
              onClick={handleVerifyOtp}
              disabled={!otp}
              style={buttonStyle}
            >
              Verify OTP
            </button>
          </>
        )}

        {message && (
          <p style={{ color: "#32CD32", textAlign: "center", marginTop: "15px" }}>
            {message}
          </p>
        )}
        {error && (
          <p style={{ color: "tomato", textAlign: "center", marginTop: "15px" }}>
            {error}
          </p>
        )}

        <p style={{ marginTop: "25px", textAlign: "center" }}>
          New user?{" "}
          <span
            style={{ color: "#1e90ff", cursor: "pointer", fontWeight: "bold" }}
            onClick={() => navigate("/register")}
          >
            Register here
          </span>
        </p>
      </div>
    </div>
  );
};

const inputStyle = {
  display: "block",
  width: "100%",
  marginBottom: "12px",
  padding: "12px",
  borderRadius: "8px",
  border: "1px solid #444",
  background: "#3a3a5a",
  color: "#fff",
  fontSize: "16px",
  outline: "none",
};

const buttonStyle = {
  background: "#1e90ff",
  color: "#fff",
  border: "none",
  padding: "12px 20px",
  borderRadius: "8px",
  cursor: "pointer",
  marginTop: "10px",
  width: "100%",
  fontWeight: "600",
  fontSize: "16px",
  transition: "background 0.2s",
};

export default LoginPage;
