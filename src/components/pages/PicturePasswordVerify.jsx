import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import { doc, getDoc } from "firebase/firestore";

const PicturePasswordVerify = () => {
  const navigate = useNavigate();
  const [images, setImages] = useState([]);
  const [selected, setSelected] = useState([]);
  const [savedPassword, setSavedPassword] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch saved picture password + image list
  useEffect(() => {
    const fetchData = async () => {
      try {
        const userId =
          sessionStorage.getItem("userId") || localStorage.getItem("userId");

        if (!userId) {
          alert("Session expired. Please log in again.");
          navigate("/login");
          return;
        }

        const userRef = doc(db, "users", userId);
        const snapshot = await getDoc(userRef);

        if (!snapshot.exists()) {
          alert("User not found. Please register again.");
          navigate("/register");
          return;
        }

        const storedImages = [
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

        setImages(storedImages);

        const storedPassword = snapshot.data().picturePassword || [];
        const cleanedPassword = storedPassword.map((img) =>
          img.replace("/images/", "").trim()
        );

        setSavedPassword(cleanedPassword);
      } catch (err) {
        console.error("❌ Error loading data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  const toggleSelect = (img) => {
    if (selected.includes(img)) {
      setSelected((prev) => prev.filter((i) => i !== img));
    } else if (selected.length < savedPassword.length) {
      setSelected((prev) => [...prev, img]);
    }
  };

  const handleVerify = () => {
    const cleanedSelected = selected.map((img) =>
      img.replace("/images/", "").trim()
    );

    if (JSON.stringify(cleanedSelected) === JSON.stringify(savedPassword)) {
      alert("✅ Picture Password Verified!");
      navigate("/dashboard");
    } else {
      alert("❌ Incorrect Image Order! Try Again.");
      setSelected([]);
    }
  };

  if (loading) return <p style={{ textAlign: "center", marginTop: "50px" }}>Loading...</p>;

  return (
    <div
      style={{
        textAlign: "center",
        padding: "40px",
        maxWidth: "650px",
        margin: "60px auto",
        background: "#fff",
        borderRadius: "12px",
        boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
      }}
    >
      <h2 style={{ color: "#1e90ff", marginBottom: "10px" }}>
        Verify Picture Password 🔒
      </h2>

      <p style={{ color: "#666", marginBottom: "25px" }}>
        Select your images in the <b>same order</b> as registration.
      </p>

      {/* FIXED GRID */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "18px",
          width: "100%",
          maxWidth: "450px",
          margin: "0 auto",
        }}
      >
        {images.map((img, idx) => {
          const isSelected = selected.includes(img);
          const number = isSelected ? selected.indexOf(img) + 1 : null;

          return (
            <div key={idx} onClick={() => toggleSelect(img)} style={{ position: "relative", cursor: "pointer" }}>
              <img
                src={img}
                alt={`verify-${idx}`}
                style={{
                  width: "100%",
                  height: "140px",
                  objectFit: "cover",
                  border: isSelected ? "4px solid #1e90ff" : "2px solid #ccc",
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
                    background: "#1e90ff",
                    color: "#fff",
                    width: "26px",
                    height: "26px",
                    borderRadius: "50%",
                    fontSize: "14px",
                    fontWeight: "bold",
                    lineHeight: "26px",
                    textAlign: "center",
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
          marginTop: "20px",
          fontWeight: "bold",
          color: selected.length < savedPassword.length ? "#d9534f" : "#28a745",
        }}
      >
        Selected: {selected.length} / {savedPassword.length}
      </p>

      <button
        onClick={handleVerify}
        disabled={selected.length !== savedPassword.length}
        style={{
          marginTop: "20px",
          padding: "12px 30px",
          fontSize: "18px",
          fontWeight: "bold",
          borderRadius: "6px",
          border: "none",
          cursor: selected.length !== savedPassword.length ? "not-allowed" : "pointer",
          background: selected.length !== savedPassword.length ? "#999" : "#1e90ff",
          color: "#fff",
          transition: "background 0.3s",
        }}
      >
        Verify Password
      </button>
    </div>
  );
};

export default PicturePasswordVerify;
