// src/components/pages/TransactionSuccessPage.jsx
import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export default function TransactionSuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const { sender, recipient, amount } = location.state || {};
  const userId = sessionStorage.getItem("userId");

  // Save transaction to Firestore
  useEffect(() => {
    const saveTransaction = async () => {
      if (!userId || !sender || !recipient || !amount) return;

      try {
        const txRef = doc(
          db,
          "users",
          userId,
          "transactions",
          Date.now().toString()
        );

        await setDoc(txRef, {
          sender,
          recipient,
          amount,
          status: "success",
          timestamp: serverTimestamp(),
        });

        console.log("Transaction saved to Firestore!");
      } catch (err) {
        console.error("Error saving transaction:", err);
      }
    };

    saveTransaction();

    const timer = setTimeout(() => navigate("/dashboard"), 4000);
    return () => clearTimeout(timer);
  }, [navigate, sender, recipient, amount, userId]);

  if (!location.state) {
    return <p>No transaction data available.</p>;
  }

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
          width: "100%",
          maxWidth: "450px",
          textAlign: "center",
        }}
      >
        <h2 style={{ color: "#1e90ff", marginBottom: "20px" }}>
          ✅ Transaction Successful!
        </h2>
        <p>
          <strong>Sender:</strong> {sender}
        </p>
        <p>
          <strong>Recipient:</strong> {recipient}
        </p>
        <p>
          <strong>Amount:</strong> {amount} ETH
        </p>
        <p style={{ marginTop: "20px" }}>Redirecting back to Dashboard...</p>
      </div>
    </div>
  );
}
