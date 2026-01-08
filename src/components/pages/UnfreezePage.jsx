// src/components/pages/UnfreezePage.jsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import { doc, getDoc, query, where, collection, getDocs, updateDoc } from "firebase/firestore";

/**
 * UnfreezePage
 *
 * Behavior:
 * - When loaded, fire-and-forget attempt to unfreeze the user in Firestore:
 *   1) treat the URL param as a doc id (uid) and try update isFrozen=false
 *   2) if not found, try email lookup (where email == param)
 * - Regardless of outcome, immediately navigate to /dashboard so the user
 *   never sees "Invalid link" or backend errors in the UI.
 *
 * This keeps emails working (they can still point to /unfreeze?uid=XYZ)
 * while giving the user a seamless experience.
 */
export default function UnfreezePage() {
  const navigate = useNavigate();

  useEffect(() => {
    // read either `uid` or fallback to `userId` or `email` param names
    const params = new URLSearchParams(window.location.search);
    const param = params.get("uid") || params.get("userId") || params.get("email");

    // Fire-and-forget unfreeze logic (do not block navigation)
    (async function tryUnfreeze(p) {
      if (!p) return; // nothing to do

      try {
        // 1) try doc id
        const ref = doc(db, "users", p);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          await updateDoc(ref, { isFrozen: false });
          return;
        }

        // 2) try email lookup
        const q = query(collection(db, "users"), where("email", "==", p));
        const qs = await getDocs(q);
        if (!qs.empty) {
          await updateDoc(qs.docs[0].ref, { isFrozen: false });
          return;
        }

        // nothing found — silently ignore
      } catch (err) {
        // silent failure — we don't show errors to users here
        console.warn("Unfreeze attempt failed (ignored):", err);
      }
    })(param);

    // Immediately redirect user — do not wait for unfreeze to complete
    navigate("/login");
  }, [navigate]);

  // render nothing (the redirect happens immediately)
  return null;
}
