import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import axios from "axios";
import cors from "cors";

dotenv.config();

const app = express();

/* ----------------------------------------------------
   CORS CONFIG
---------------------------------------------------- */
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

/* ----------------------------------------------------
   SUPABASE UNFREEZE EMAIL (FAST VERSION)
---------------------------------------------------- */
const SEND_UNFREEZE_URL =
  "https://mwmafrfqnrmjearwakei.functions.supabase.co/send-unfreeze";

const ANON_KEY = process.env.SUPABASE_ANON_KEY;

app.post("/api/send-unfreeze", (req, res) => {
  const { email, userId } = req.body;

  if (!email || !userId) {
    return res.status(400).json({ error: "email or userId missing" });
  }

  // 🔥 FIRE & FORGET (NO await → instant response)
  fetch(SEND_UNFREEZE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({ email, userId }),
  })
    .then((r) => r.json())
    .then((data) => {
      console.log("Unfreeze email triggered:", data);
    })
    .catch((err) => {
      console.error("Unfreeze email error:", err.message);
    });

  // 🚀 Respond immediately to frontend
  return res.json({
    success: true,
    msg: "Unfreeze request accepted",
  });
});

/* ----------------------------------------------------
   OTP SYSTEM (2Factor)
---------------------------------------------------- */
const TWOFACTOR_KEY = process.env.TWOFACTOR_KEY;

// Send OTP
app.post("/auth/otp/send-otp", async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res
      .status(400)
      .json({ success: false, msg: "Phone is required" });
  }

  try {
    const response = await axios.get(
      `https://2factor.in/API/V1/${TWOFACTOR_KEY}/SMS/${phone}/AUTOGEN`
    );

    if (response.data.Status !== "Success") {
      return res
        .status(500)
        .json({ success: false, msg: "Failed to send OTP" });
    }

    res.json({
      success: true,
      msg: "OTP sent successfully",
      sessionId: response.data.Details,
    });
  } catch (err) {
    console.error("OTP send error:", err.response?.data || err.message);
    res.status(500).json({ success: false, msg: "Error sending OTP" });
  }
});

// Verify OTP
app.post("/auth/otp/verify-otp", async (req, res) => {
  const { sessionId, otp } = req.body;

  if (!sessionId || !otp) {
    return res
      .status(400)
      .json({ success: false, msg: "Missing OTP details" });
  }

  try {
    const response = await axios.get(
      `https://2factor.in/API/V1/${TWOFACTOR_KEY}/SMS/VERIFY/${sessionId}/${otp}`
    );

    if (response.data.Status === "Success") {
      res.json({ success: true, msg: "OTP verified successfully" });
    } else {
      res.status(400).json({ success: false, msg: "Invalid OTP" });
    }
  } catch (err) {
    console.error("Verify error:", err.response?.data || err.message);
    res.status(500).json({ success: false, msg: "Verification failed" });
  }
});

/* ----------------------------------------------------
   START SERVER
---------------------------------------------------- */
const PORT = 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});