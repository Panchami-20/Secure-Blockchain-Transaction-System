import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  orderBy,
} from "firebase/firestore";

const DashboardPage = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState(1000);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [history, setHistory] = useState([]);
  const [addressLabels, setAddressLabels] = useState({});
  const [registeredUsers, setRegisteredUsers] = useState([]); // ⭐ NEW

  // Load logged-in user
  useEffect(() => {
    const loadUser = async () => {
      const userId = localStorage.getItem("userId");
      if (!userId) return;

      const snap = await getDoc(doc(db, "users", userId));
      if (snap.exists()) {
        setUser({ id: snap.id, ...snap.data() });
      }
    };
    loadUser();
  }, []);

  // ⭐ Load ONLY REGISTERED USERS from Firebase
  useEffect(() => {
    const loadRegisteredUsers = async () => {
      const snap = await getDocs(collection(db, "users"));

      const users = [];
      const labelMap = {};

      snap.forEach((d) => {
        const data = d.data();
        if (data.connectedBlockchainAccount && data.username) {
          users.push({
            username: data.username,
            address: data.connectedBlockchainAccount,
          });

          // Map address to username
          labelMap[data.connectedBlockchainAccount.toLowerCase()] =
            data.username;
        }
      });

      setRegisteredUsers(users);
      setAddressLabels(labelMap);
    };

    loadRegisteredUsers();
  }, []);

  // Generate blockchain account based on phone/id
  const computeConnectedAccountFromUser = (userObj, usersList) => {
    if (!userObj || usersList.length === 0) return null;

    const key = (userObj.phone || userObj.id).toString();
    const digits = key.replace(/\D/g, "");

    let sum = 0;
    for (let ch of digits) sum += parseInt(ch);

    return usersList[sum % usersList.length];
  };

  // Assign connected blockchain account
  useEffect(() => {
    if (!user || registeredUsers.length === 0) return;

    const apply = async () => {
      const acc = computeConnectedAccountFromUser(user, registeredUsers);
      if (!acc) return;

      setAccount(acc.address);

      if (user.connectedBlockchainAccount !== acc.address) {
        await updateDoc(doc(db, "users", user.id), {
          connectedBlockchainAccount: acc.address,
        });
      }
    };

    apply();
  }, [user, registeredUsers]);

  // Load balance
  useEffect(() => {
    if (!account) return;

    const fetchBalance = async () => {
      const ref = collection(db, "accounts");
      const q = query(ref, where("address", "==", account));
      const snap = await getDocs(q);

      if (snap.empty) {
        await addDoc(ref, { address: account, balance: 1000 });
        setBalance(1000);
      } else {
        const docSnap = snap.docs[0];
        const bal = parseFloat(docSnap.data().balance);
        setBalance(isNaN(bal) ? 1000 : bal);
      }
    };
    fetchBalance();
  }, [account]);

  // Load global transactions
  useEffect(() => {
    const loadHistory = async () => {
      const txRef = collection(db, "transactionsGlobal");
      const q = query(txRef, orderBy("verifiedOn", "desc"));
      const snap = await getDocs(q);

      const rows = snap.docs.map((d) => {
        const data = d.data();

        return {
          id: d.id,
          sender: addressLabels[data.sender?.toLowerCase()] || data.sender,
          recipient:
            addressLabels[data.recipient?.toLowerCase()] || data.recipient,
          amount: data.amount,
          timestamp: data.verifiedOn,
        };
      });

      setHistory(rows);
    };

    loadHistory();
  }, [addressLabels]);

  const handleSend = () => {
    if (!recipient || !amount) {
      alert("Enter recipient and amount");
      return;
    }

    navigate("/zkp-challenge", {
      state: { walletAddress: account, recipient, amount },
    });
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div style={{ padding: "20px", color: "white" }}>
      <button
        onClick={logout}
        style={{
          float: "right",
          padding: "8px 14px",
          background: "red",
          color: "white",
          border: "none",
        }}
      >
        Logout
      </button>

      {user && <h2>Welcome, {user.username} 👋</h2>}

      <h2>Dashboard</h2>

      <p>
        <strong>Connected Blockchain Account:</strong> {account}
      </p>
      <p>
        <strong>Balance:</strong> {balance} ETH
      </p>

      <hr />

      <h3>Send Funds</h3>

      <label>
        <strong>Select Recipient:</strong>
      </label>
      <br />

      {/* ⭐ ONLY REGISTERED USERS SHOWN HERE */}
      <select
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
        style={{ width: "470px", padding: "6px" }}
      >
        <option value="">-- Select Recipient --</option>

        {registeredUsers
          .filter((u) => u.address !== account) // Exclude logged-in user
          .map((u, i) => (
            <option key={i} value={u.address}>
              {u.username}
            </option>
          ))}
      </select>

      <div style={{ marginTop: "10px" }}>
        <input
          type="number"
          placeholder="Amount in ETH"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ width: "200px", marginRight: "10px", padding: "6px" }}
        />
        <button onClick={handleSend}>Send</button>
      </div>

      <hr />

      <h3>Transaction History</h3>

      {history.length === 0 ? (
        <p>No transactions found.</p>
      ) : (
        <table border="1" style={{ width: "100%", color: "white" }}>
          <thead>
            <tr>
              <th>Sender</th>
              <th>Recipient</th>
              <th>Amount</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {history.map((tx) => (
              <tr key={tx.id}>
                <td>{tx.sender}</td>
                <td>{tx.recipient}</td>
                <td>{tx.amount}</td>
                <td>{new Date(tx.timestamp).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default DashboardPage;
