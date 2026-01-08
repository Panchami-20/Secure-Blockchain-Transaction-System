// supabase/functions/send-unfreeze/index.ts
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

serve(async (req: Request): Promise<Response> => {
  // --- CORS & common headers ---
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, apikey, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  // --- parse body ---
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: "Invalid JSON body" }),
      { status: 400, headers }
    );
  }

  const { email, userId } = body;
  if (!email || !userId) {
    return new Response(
      JSON.stringify({ success: false, error: "Missing email or userId" }),
      { status: 400, headers }
    );
  }

  // --- required secrets ---
  const SENDGRID_API_KEY = Deno.env.get("SENDGRID_API_KEY");
  const FROM_EMAIL = Deno.env.get("FROM_EMAIL");
  const FRONTEND_URL = Deno.env.get("FRONTEND_URL") || "http://localhost:5173";

  if (!SENDGRID_API_KEY || !FROM_EMAIL) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Missing SENDGRID_API_KEY or FROM_EMAIL",
      }),
      { status: 500, headers }
    );
  }

  // --- build unfreeze link using FRONTEND_URL (safe, no trailing slash) ---
  const baseUrl = FRONTEND_URL.replace(/\/$/, "");
  // keep compatibility with older emails that used `uid` param
  const verifyLink = `${baseUrl}/unfreeze?uid=${encodeURIComponent(userId)}`;

  // debug log (you'll see this in Supabase function logs)
  console.log("DEBUG: send-unfreeze verifyLink =", verifyLink);

  // --- email payload for SendGrid ---
  const sgBody = {
    personalizations: [
      {
        to: [{ email }],
        subject: "Unfreeze Your Wallet Account",
      },
    ],
    from: { email: FROM_EMAIL, name: "Secure Wallet App" },
    reply_to: { email: FROM_EMAIL, name: "Secure Wallet App" },

    content: [
      {
        type: "text/html",
        value: `
          <h2>Unfreeze Your Account</h2>
          <p>Your wallet account was frozen due to failed verification.</p>
          <p>Click the button below to unfreeze it:</p>
          <a href="${verifyLink}"
             style="padding:10px 20px;background:#007bff;color:white;border-radius:6px;text-decoration:none;">
             Unfreeze My Account
          </a>
        `,
      },
    ],
  };

  // --- call SendGrid ---
  try {
    const resp = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SENDGRID_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sgBody),
    });

    if (!resp.ok) {
      const text = await resp.text();
      console.error("SendGrid error:", text);
      return new Response(
        JSON.stringify({ success: false, error: "Failed to send email" }),
        { status: 500, headers }
      );
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error("send-unfreeze caught error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "Unexpected error sending email" }),
      { status: 500, headers }
    );
  }
});
