import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import { doc, getDoc, query, collection, where, getDocs, updateDoc } from "firebase/firestore";

export default function UnfreezeVerificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const uidParam = params.get("uid");

  const [status, setStatus] = useState("Checking link...");
  const [debug, setDebug] = useState("");

  useEffect(() => {
    if (!uidParam) {
      setStatus("Invalid link.");
      return;
    }

    const run = async () => {
      let dbg = "";
      try {
        dbg += `Received param: ${uidParam}\n\n`;

        // 1) Try using param as Firestore document ID
        const docRef = doc(db, "users", uidParam);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          dbg += "Found Firestore document by ID.\nUnfreezing...\n";
          await updateDoc(docRef, { isFrozen: false });
          setStatus("Your account has been unfrozen. Redirecting...");
          setDebug(dbg);

          setTimeout(() => navigate("/zkp-challenge"), 1500);
          return;
        } else {
          dbg += "No document found by ID.\nTrying email lookup...\n";
        }

        // 2) Try using param as EMAIL
        const q = query(collection(db, "users"), where("email", "==", uidParam));
        const snap = await getDocs(q);

        if (!snap.empty) {
          const userDoc = snap.docs[0];
          dbg += `Found Firestore document by email: ${userDoc.id}\nUnfreezing...\n`;

          await updateDoc(userDoc.ref, { isFrozen: false });

          setStatus("Your account has been unfrozen. Redirecting...");
          setDebug(dbg);

          setTimeout(() => navigate("/zkp-challenge"), 1500);
          return;
        }

        dbg += "No matching user by email either.\n";
        setStatus("Invalid link.");
        setDebug(dbg);
      } catch (err) {
        dbg += "\nERROR:\n" + err.message;
        setStatus("Something went wrong.");
        setDebug(dbg);
      }
    };

    run();
  }, [uidParam, navigate]);

  return (
    <div style={{ padding: "40px" }}>
      <h2>Unfreeze Verification</h2>
      <p><b>Status:</b> {status}</p>

      <pre style={{
        background: "#f0f0f0",
        padding: "20px",
        marginTop: "20px",
        whiteSpace: "pre-wrap"
      }}>
        {debug}
      </pre>
    </div>
  );
}
