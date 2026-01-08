import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { db } from "../../firebase.js";
import {
  doc,
  getDoc,
  writeBatch,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  addDoc,
} from "firebase/firestore";

const SEND_UNFREEZE_URL = "https://mwmafrfqnrmjearwakei.functions.supabase.co/send-unfreeze";
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export default function ZKPChallengePage() {
  const navigate = useNavigate();
  const location = useLocation();

  // 🔹 receive transactionId also
  const { walletAddress, recipient, amount, transactionId } = location.state || {};

  const [answers, setAnswers] = useState(["", "", "", ""]);
  const [correctAnswers, setCorrectAnswers] = useState(null);
  const [message, setMessage] = useState("Loading ZKP data...");
  const [loading, setLoading] = useState(true);
  const [isAccountFrozen, setIsAccountFrozen] = useState(false);
  const [user, setUser] = useState(null);

  const userId = sessionStorage.getItem("userId");

  async function triggerUnfreezeEmail(email, userId) {
    if (!email || !userId) throw new Error("Missing email or userId");

    const res = await fetch(SEND_UNFREEZE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ANON_KEY}`,
      },
      body: JSON.stringify({ email, userId }),
    });

    const text = await res.text();
    try {
      const json = JSON.parse(text);
      if (!res.ok) throw new Error(`Status ${res.status}: ${JSON.stringify(json)}`);
      return json;
    } catch (e) {
      if (!res.ok) throw new Error(`Status ${res.status}: ${text}`);
      return text;
    }
  }

  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) {
        setMessage("User not logged in.");
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, "users", userId);
        const docSnap = await getDoc(userRef);

        if (!docSnap.exists()) {
          setMessage("User data not found in Firestore.");
          setLoading(false);
          return;
        }

        const data = docSnap.data();
        setUser(data);

        if (data.isFrozen) {
          setMessage("🔴 Account frozen due to prior failed verification.");
          setIsAccountFrozen(true);
          setLoading(false);
          return;
        }

        const pin = data.zkpPIN || data.zkpPin || "";
        if (!pin || !/^\d{4}$/.test(pin)) {
          setMessage("Invalid or missing 4-digit ZKP PIN.");
          setLoading(false);
          return;
        }

        calculateZkpAnswers(pin);
      } catch (err) {
        console.error("Error fetching user:", err);
        setMessage("Error loading user data.");
      } finally {
        setLoading(false);
      }
    };

    const calculateZkpAnswers = (pin) => {
      const P1 = parseInt(pin[0]);
      const P2 = parseInt(pin[1]);
      const P3 = parseInt(pin[2]);
      const P4 = parseInt(pin[3]);

      const Q1 = P1 + P3;
      const Q2 = Q1 + P2;
      const Q3 = P1 * P4;
      const Q4 = P3 - P1;

      setCorrectAnswers([Q1.toString(), Q2.toString(), Q3.toString(), Q4.toString()]);
      setMessage("Enter answers for the ZKP challenge below.");
    };

    fetchUser();
  }, [userId]);

  const handleChange = (index, value) => {
    if (isAccountFrozen) return;
    const updated = [...answers];
    updated[index] = value;
    setAnswers(updated);
  };

  const handleVerify = async () => {
    if (isAccountFrozen || !correctAnswers) return;

    setMessage("Verifying your Zero Knowledge Proof...");
    setLoading(true);

    const trimmed = answers.map((a) => a.trim());
    const success = trimmed.every((ans, i) => ans === correctAnswers[i]);

    // 🔴 FAILURE
    if (!success) {
      setMessage("❌ ZKP verification failed. Account frozen for security.");
      setAnswers(["", "", "", ""]);
      setIsAccountFrozen(true);

      try {
        await updateDoc(doc(db, "users", userId), { isFrozen: true });

        // 🔹 update main transaction
        if (transactionId) {
          await updateDoc(doc(db, "transactions", transactionId), { status: "FAILED" });
        }
      } catch (err) {
        console.error("Error freezing account:", err);
      }

      try {
        await triggerUnfreezeEmail(user?.email, userId);
      } catch (err) {
        console.error("Error sending unfreeze email:", err);
      }

      setLoading(false);
      setTimeout(() => navigate("/blocked"), 1500);
      return;
    }

    // 🟢 SUCCESS — existing logic untouched
    try {
      const batch = writeBatch(db);
      const accountsRef = collection(db, "accounts");

      let senderWallet = walletAddress || user?.walletAddress || "0x12345";

      let senderSnap = await getDocs(query(accountsRef, where("address", "==", senderWallet)));
      if (senderSnap.empty) {
        await addDoc(accountsRef, { address: senderWallet, balance: 5000 });
        senderSnap = await getDocs(query(accountsRef, where("address", "==", senderWallet)));
      }

      let recipientSnap = await getDocs(query(accountsRef, where("address", "==", recipient)));
      if (recipientSnap.empty) {
        await addDoc(accountsRef, { address: recipient, balance: 0 });
        recipientSnap = await getDocs(query(accountsRef, where("address", "==", recipient)));
      }

      const senderDoc = senderSnap.docs[0];
      const recipientDoc = recipientSnap.docs[0];

      const senderBal = parseFloat(senderDoc.data().balance || 0);
      const recipientBal = parseFloat(recipientDoc.data().balance || 0);
      const transferAmount = parseFloat(amount || 0);

      if (senderBal < transferAmount) throw new Error("Insufficient funds in sender account.");

      batch.update(senderDoc.ref, { balance: (senderBal - transferAmount).toFixed(2) });
      batch.update(recipientDoc.ref, { balance: (recipientBal + transferAmount).toFixed(2) });
      await batch.commit();

      // 🔹 update main transaction
      if (transactionId) {
        await updateDoc(doc(db, "transactions", transactionId), { status: "SUCCESS" });
      }

      setMessage("✅ ZKP Verified! Transaction successful.");

      setTimeout(() => {
        navigate("/transaction-success", {
          state: { sender: senderWallet, recipient, amount: transferAmount },
        });
      }, 1500);
    } catch (err) {
      console.error("Transaction error:", err);
      setMessage("❌ Transaction failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  async function handleResendUnfreeze() {
    try {
      setLoading(true);
      await triggerUnfreezeEmail(user?.email, userId);
      alert("📩 Unfreeze email sent. Check your inbox.");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to send unfreeze email: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  // 🧱 UI remains exactly the same below
  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", justifyContent: "center", alignItems: "center", background: "linear-gradient(135deg, #1e1e2f, #2c2c54)", fontFamily: "Poppins, sans-serif", color: "#fff" }}>
      <div style={{ background: "#2a2a40", padding: "40px", borderRadius: "16px", boxShadow: "0 10px 30px rgba(0,0,0,0.3)", width: "100%", maxWidth: "500px", textAlign: "center" }}>
        <h2 style={{ color: "#1e90ff", marginBottom: "20px" }}>Zero Knowledge Challenge 🔐</h2>
        <p>{message}</p>

        {!loading && !isAccountFrozen && correctAnswers && (
          <>
            <ol style={{ textAlign: "left", paddingLeft: "30px" }}>
              {["Sum of 1st and 3rd digits:", "Previous answer + 2nd digit:", "Product of 1st and 4th digits:", "Difference between 3rd and 1st digits:"].map((label, i) => (
                <li key={i}>{label}
                  <input type="number" value={answers[i]} onChange={(e) => handleChange(i, e.target.value)} style={inputStyle} />
                </li>
              ))}
            </ol>

            <button onClick={handleVerify} disabled={loading || answers.some(a => a === "")} style={buttonStyle}>
              {loading ? "Processing..." : "Verify & Proceed"}
            </button>
          </>
        )}

        {isAccountFrozen && (
          <>
            <p style={{ color: "tomato", marginTop: "20px" }}>🔒 Account frozen due to incorrect ZKP attempt.</p>
            {user?.email && (
              <div style={{ marginTop: "20px" }}>
                <button style={resendButtonStyle} onClick={handleResendUnfreeze}>Send Unfreeze Email</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Styles
const inputStyle = { marginLeft: "15px", padding: "6px", borderRadius: "6px", border: "1px solid #ccc", width: "80px", textAlign: "center" };
const buttonStyle = { marginTop: "20px", padding: "10px 25px", background: "#1e90ff", color: "#fff", border: "none", borderRadius: "8px", fontSize: "16px", fontWeight: "bold", cursor: "pointer" };
const resendButtonStyle = { padding: "10px 20px", background: "#1e90ff", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer" };
