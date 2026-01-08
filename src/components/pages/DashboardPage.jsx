import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import {
  doc,
  getDoc,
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
  const [registeredRecipients, setRegisteredRecipients] = useState([]);

  // Load user
  useEffect(() => {
    const loadUser = async () => {
      const id = localStorage.getItem("userId");
      if (!id) return;
      const snap = await getDoc(doc(db, "users", id));
      if (snap.exists()) setUser({ id: snap.id, ...snap.data() });
    };
    loadUser();
  }, []);

  // Load recipients & mapping
  useEffect(() => {
    const loadUsers = async () => {
      const snap = await getDocs(collection(db, "users"));
      const map = {};
      const rec = [];
      snap.forEach(d => {
        const data = d.data();
        if (data.connectedBlockchainAccount && data.username) {
          map[data.connectedBlockchainAccount.toLowerCase()] = data.username;
          rec.push({ address: data.connectedBlockchainAccount, username: data.username });
        }
      });
      setAddressLabels(map);
      setRegisteredRecipients(rec);
    };
    loadUsers();
  }, []);

  useEffect(() => {
    if (!user) return;
    setAccount(user.connectedBlockchainAccount);
  }, [user]);

  // Balance
  useEffect(() => {
    if (!account) return;
    const fetchBalance = async () => {
      const q = query(collection(db, "accounts"), where("address", "==", account));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, "accounts"), { address: account, balance: 1000 });
        setBalance(1000);
      } else {
        setBalance(parseFloat(snap.docs[0].data().balance));
      }
    };
    fetchBalance();
  }, [account]);

  // History
  useEffect(() => {
    const loadHistory = async () => {
      const snap = await getDocs(query(collection(db, "transactions"), orderBy("verifiedOn", "desc")));
      const rows = snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          sender: addressLabels[data.sender?.toLowerCase()] || data.sender,
          recipient: addressLabels[data.recipient?.toLowerCase()] || data.recipient,
          amount: data.amount,
          timestamp: data.verifiedOn?.toDate?.(),
          status: data.status || "SUCCESS"
        };
      });
      setHistory(rows);
    };
    loadHistory();
  }, [addressLabels]);

  const handleSend = async () => {
    if (!recipient || !amount) return alert("Missing fields");

    const txRef = await addDoc(collection(db, "transactions"), {
      sender: account,
      recipient,
      amount: Number(amount),
      verifiedOn: new Date(),
      status: ""
    });

    navigate("/zkp-challenge", {
      state: { walletAddress: account, recipient, amount, transactionId: txRef.id }
    });
  };

  const statusStyle = (status) => ({
    fontWeight: "bold",
    fontSize: "12px",
    padding: "2px 8px",
    borderRadius: "6px",
    background: status === "FAILED" ? "#3d1111" : "#113d2c",
    color: status === "FAILED" ? "#ff6b6b" : "#33ffb1",
    textAlign: "center"
  });

  return (
    <div style={{
      minHeight: "100vh",
      width: "100vw",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "linear-gradient(135deg, #1e1e2f, #2c2c54)",
      color: "#fff"
    }}>
      <div style={{
        background: "#2a2a40",
        padding: 24,
        borderRadius: 16,
        width: "100%",
        maxWidth: 600,
        minHeight: "90vh",
        display: "flex",
        flexDirection: "column"
      }}>

        <button onClick={() => { localStorage.removeItem("userId"); navigate("/login"); }}
          style={{ alignSelf: "flex-end", background: "#ff3b3b", border: "none", borderRadius: 6, padding: "8px 12px", color: "#fff" }}>
          Logout
        </button>

        <h2 style={{ textAlign: "center", margin: "10px 0" }}>Welcome, {user?.username} 👋</h2>
        <p style={{ textAlign: "center" }}><b>Connected:</b> {account}</p>
        <p style={{ textAlign: "center", marginBottom: 10 }}><b>Balance:</b> {balance} ETH</p>

        <h3>Send Funds</h3>

        <select value={recipient} onChange={e => setRecipient(e.target.value)}
          style={{ padding: 10, borderRadius: 8, marginBottom: 8, background: "#3a3a5a", color: "#fff" }}>
          <option value="">-- Select Recipient Account --</option>
          {registeredRecipients.filter(r => r.address !== account).map((r, i) => (
            <option key={i} value={r.address}>{r.username}</option>
          ))}
        </select>

        <div style={{ display: "flex", marginBottom: 8 }}>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
            placeholder="Amount in ETH"
            style={{ flex: 1, padding: 10, borderRadius: 8, background: "#3a3a5a", color: "#fff", marginRight: 8 }} />
          <button onClick={handleSend}
            style={{ background: "#1e90ff", color: "#fff", border: "none", borderRadius: 8, padding: "10px 14px" }}>
            Send
          </button>
        </div>

        <h3 style={{ margin: "8px 0 4px" }}>Transaction History</h3>

        <div style={{ flex: 1, overflowY: "auto", border: "1px solid #555", borderRadius: 8, padding: 6 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontSize: "12px" }} border="1" cellPadding="4">
            <thead style={{ fontSize: "13px" }}>
              <tr>
                <th>Sender</th>
                <th>Recipient</th>
                <th>Amount</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map(tx => (
                <tr key={tx.id} style={{ wordBreak: "break-all" }}>
                  <td>{tx.sender}</td>
                  <td>{tx.recipient}</td>
                  <td>{tx.amount}</td>
                  <td>{tx.timestamp?.toLocaleString()}</td>
                  <td><div style={statusStyle(tx.status)}>{tx.status}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};

export default DashboardPage;
