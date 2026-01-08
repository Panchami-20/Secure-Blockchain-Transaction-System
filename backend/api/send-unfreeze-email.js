import nodemailer from "nodemailer";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email, userId } = req.body || {};
  if (!email || !userId) {
    return res
      .status(400)
      .json({ success: false, error: "Missing email or userId" });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "vandanagowda86@gmail.com",
        pass: "fhbi akju pvgp fitk",
      },
    });

    // 🔥 FIX: Hardcode your local frontend URL for now
    const FRONTEND_URL = "http://localhost:5173";

    // final correct link
    const verifyLink = `${FRONTEND_URL}/unfreeze?userId=${encodeURIComponent(
      userId
    )}`;

    console.log("DEBUG: verifyLink =", verifyLink);

    await transporter.sendMail({
      from: '"Secure Wallet" <vandanagowda86@gmail.com>',
      to: email,
      subject: "🔓 Unfreeze Your Account",
      html: `<p>Click the button below to unfreeze your account:</p>
             <a href="${verifyLink}" 
                style="display:inline-block;padding:10px 20px;background:#007bff;color:white;border-radius:6px;text-decoration:none;">
                Unfreeze Account
             </a>`,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Error sending email:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
