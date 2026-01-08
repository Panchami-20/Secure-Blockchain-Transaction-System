// src/components/pages/BiometricPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getUserImageData } from "../../firebase";

const BiometricPage = () => {
  const navigate = useNavigate();
  const [allImages, setAllImages] = useState([]);
  const [savedPassword, setSavedPassword] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const userId =
          sessionStorage.getItem("userId") || localStorage.getItem("userId");

        if (!userId) {
          alert("Session expired. Please log in again.");
          navigate("/login");
          return;
        }

        const { allImages, savedPassword } = await getUserImageData(userId);
        setAllImages(allImages);
        setSavedPassword(savedPassword || []);
      } catch (error) {
        console.error("❌ Error loading images:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchImages();
  }, [navigate]);

  const handleSelect = (img) => {
    if (selectedImages.includes(img)) {
      setSelectedImages(selectedImages.filter((i) => i !== img));
    } else if (selectedImages.length < 3) {
      setSelectedImages([...selectedImages, img]);
    }
  };

  // Normalize filenames safely
  const normalizeArray = (arr) =>
    arr.map((img) => {
      try {
        const u = new URL(img, window.location.origin);
        return decodeURIComponent(u.pathname.split("/").pop().toLowerCase().trim());
      } catch {
        return decodeURIComponent(
          img.toString().split("/").pop().toLowerCase().trim()
        );
      }
    });

  const handleVerify = () => {
    const selected = normalizeArray(selectedImages);
    const saved = normalizeArray(savedPassword);

    // Debug console only (no UI)
    console.log("DEBUG selected (normalized):", selected);
    console.log("DEBUG saved (normalized):", saved);

    if (
      selected.length === saved.length &&
      selected.every((v, i) => v === saved[i])
    ) {
      alert("✅ Picture Password Verified!");
      navigate("/dashboard");
    } else {
      alert("❌ Incorrect Picture Password! Try again.");
      setSelectedImages([]);
    }
  };

  if (loading) {
    return (
      <div style={loadingStyle}>
        <p>Loading images...</p>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h2 style={titleStyle}>Step 3: Verify Picture Password 🔒</h2>

        {/* Image Grid */}
        <div style={gridStyle}>
          {allImages.map((img, index) => (
            <img
              key={index}
              src={img}
              alt={`pic-${index}`}
              onClick={() => handleSelect(img)}
              onError={(e) =>
                (e.target.src = `${window.location.origin}/images/fallback.jpg`)
              }
              style={{
                ...imageStyle,
                border: selectedImages.includes(img)
                  ? "3px solid #1e90ff"
                  : "2px solid #444",
                transform: selectedImages.includes(img) ? "scale(1.08)" : "scale(1)",
              }}
            />
          ))}
        </div>

        <p
          style={{
            marginTop: "10px",
            color: selectedImages.length < 3 ? "red" : "#32CD32",
            fontWeight: "500",
          }}
        >
          Selected: {selectedImages.length} / 3
        </p>

        <button
          onClick={handleVerify}
          disabled={selectedImages.length < 3}
          style={{
            ...buttonStyle,
            backgroundColor: selectedImages.length === 3 ? "#1e90ff" : "#555",
            cursor: selectedImages.length === 3 ? "pointer" : "not-allowed",
          }}
        >
          Verify Picture Password
        </button>
      </div>
    </div>
  );
};

/* ---- Styles ---- */

const loadingStyle = {
  height: "100vh",
  width: "100vw",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg, #1e1e2f, #2c2c54)",
  fontFamily: "Poppins, sans-serif",
  color: "#fff",
};

const containerStyle = {
  height: "100vh",
  width: "100vw",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg, #1e1e2f, #2c2c54)",
  fontFamily: "Poppins, sans-serif",
};

const cardStyle = {
  background: "#2a2a40",
  padding: "40px",
  borderRadius: "16px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
  textAlign: "center",
  maxWidth: "500px",
  width: "100%",
};

const titleStyle = {
  color: "#1e90ff",
  marginBottom: "15px",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: "15px",
  justifyItems: "center",
  marginBottom: "20px",
};

const imageStyle = {
  width: "100px",
  height: "100px",
  objectFit: "cover",
  borderRadius: "10px",
  cursor: "pointer",
  transition: "0.3s",
};

const buttonStyle = {
  marginTop: "15px",
  color: "white",
  padding: "12px 25px",
  borderRadius: "8px",
  border: "none",
  fontWeight: "600",
  fontSize: "16px",
  transition: "0.3s",
};

export default BiometricPage;
