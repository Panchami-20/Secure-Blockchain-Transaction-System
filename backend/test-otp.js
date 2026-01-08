import axios from "axios";

// inside your /send-otp route
const otpResponse = await axios.get(
  `https://2factor.in/API/V1/${process.env.TWO_FACTOR_API_KEY}/SMS/${phone}/AUTOGEN`
);

if (otpResponse.data.Status !== "Success") {
  return res.status(500).json({ msg: "Failed to send OTP" });
}

// return the sessionId for verification
res.json({
  success: true,
  msg: "OTP sent to your phone!",
  sessionId: otpResponse.data.Details
});
