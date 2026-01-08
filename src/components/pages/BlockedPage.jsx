import React from "react";

const BlockedPage = () => {
  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #1e1e2f, #2c2c54)",
        fontFamily: "Poppins, sans-serif",
        color: "#fff",
      }}
    >
      <div
        style={{
          background: "#2a2a40",
          padding: "40px",
          borderRadius: "16px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
          textAlign: "center",
          maxWidth: "450px",
          width: "100%",
        }}
      >
        <h1 style={{ color: "#ff4b4b", fontSize: "2rem", fontWeight: "bold" }}>
          ❌ Your account is blocked!
        </h1>
        <p style={{ marginTop: "15px", color: "#ccc" }}>
          Please contact support.
        </p>
      </div>
    </div>
  );
};

export default BlockedPage;
