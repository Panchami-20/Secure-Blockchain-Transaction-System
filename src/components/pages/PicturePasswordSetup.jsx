import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import { doc, setDoc } from "firebase/firestore";

const images = [
  "/images/pic1.jpg",
  "/images/pic2.jpg",
  "/images/pic3.jpg",
  "/images/pic4.jpg",
  "/images/pic5.jpg",
  "/images/pic6.jpg",
  "/images/pic7.jpg",
  "/images/pic8.jpg",
  "/images/pic9.jpg",
];

const PicturePasswordSetup = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleSelect = (img) => {
    if (selected.includes(img)) {
      setSelected((prev) => prev.filter((i) => i !== img));
    } else if (selected.length < 6) {
      setSelected((prev) => [...prev, img]);
    }
    setError("");
  };

  const handleSavePicturePassword = async () => {
    setError("");

    if (selected.length < 3) {
      setError("Please select at least 3 images in order.");
      return;
    }

    const userId = sessionStorage.getItem("userId");
    if (!userId) {
      setError("User ID not found. Please log in or register again.");
      return;
    }

    setLoading(true);

    try {
      const userRef = doc(db, "users", userId);
      await setDoc(
        userRef,
        {
          picturePassword: selected,
          picturePasswordSetOn: new Date().toISOString(),
        },
        { merge: true }
      );

      navigate("/login");
    } catch (err) {
      console.error(err);
      setError("Failed to save picture password. Please check Firestore rules.");
    } finally {
      setLoading(false);
    }
  };

  return (
    // FULL SCREEN + CENTERED
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background:
          "radial-gradient(circle at top, #2b3566 0, #050922 45%, #02010f 100%)",
        overflow: "hidden",
        padding: "20px",
      }}
    >
      {/* CARD */}
      <div
        style={{
          textAlign: "center",
          padding: "35px",
          width: "100%",
          maxWidth: "520px", // 🔥 fits like your screenshot
          background: "#111827",
          borderRadius: "16px",
          boxShadow: "0 20px 45px rgba(0,0,0,0.45)",
          border: "1px solid rgba(255,255,255,0.04)",
        }}
      >
        <h2
          style={{
            color: "#ffffff",
            marginBottom: "10px",
            fontSize: "24px",
            fontWeight: "700",
          }}
        >
          Step 3: Setup Picture Password 📸
        </h2>

        <p
          style={{
            color: "#d1d5db",
            marginBottom: "25px",
            fontSize: "14px",
          }}
        >
          Select at least <b>3 unique images</b> in order. Use same order while
          logging in.
        </p>

        {/* IMAGE GRID */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "14px",
            margin: "0 auto 18px auto",
          }}
        >
          {images.map((img, idx) => {
            const isSelected = selected.includes(img);
            const number = isSelected ? selected.indexOf(img) + 1 : null;

            return (
              <div
                key={idx}
                onClick={() => toggleSelect(img)}
                style={{
                  position: "relative",
                  cursor: "pointer",
                }}
              >
                <img
                  src={img}
                  alt={`pic-${idx}`}
                  style={{
                    width: "100%",
                    height: "120px",
                    objectFit: "cover",
                    border: isSelected
                      ? "3px solid #3b82f6"
                      : "2px solid #374151",
                    borderRadius: "10px",
                    transform: isSelected ? "scale(1.06)" : "scale(1)",
                    transition: "all 0.25s ease",
                  }}
                />

                {number && (
                  <span
                    style={{
                      position: "absolute",
                      top: "6px",
                      right: "6px",
                      background: "#3b82f6",
                      color: "#fff",
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      fontSize: "13px",
                      fontWeight: "bold",
                      lineHeight: "24px",
                      textAlign: "center",
                      boxShadow: "0 0 10px rgba(59,130,246,0.7)",
                    }}
                  >
                    {number}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <p
          style={{
            margin: "10px 0 15px 0",
            fontWeight: "bold",
            color: selected.length < 3 ? "#f87171" : "#4ade80",
            fontSize: "14px",
          }}
        >
          Selected: {selected.length} / Minimum 3
        </p>

        {error && (
          <p
            style={{
              color: "#fecaca",
              background: "rgba(127,29,29,0.4)",
              padding: "10px",
              borderRadius: "6px",
              border: "1px solid rgba(248,113,113,0.5)",
              fontSize: "13px",
              marginBottom: "10px",
            }}
          >
            {error}
          </p>
        )}

        {/* BUTTON */}
        <button
          onClick={handleSavePicturePassword}
          disabled={loading || selected.length < 3}
          style={{
            background:
              loading || selected.length < 3 ? "#4b5563" : "#3b82f6",
            color: "#fff",
            border: "none",
            padding: "12px 30px",
            borderRadius: "999px",
            cursor: loading || selected.length < 3 ? "not-allowed" : "pointer",
            fontSize: "16px",
            fontWeight: "600",
            width: "100%",
            marginTop: "10px",
            transition: "all 0.25s ease",
          }}
        >
          {loading ? "Saving..." : "Save Picture Password"}
        </button>
      </div>
    </div>
  );
};

export default PicturePasswordSetup;
