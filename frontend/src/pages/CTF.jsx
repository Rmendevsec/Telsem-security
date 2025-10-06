import React, { useState } from "react";
import HeroImg from "../assets/ctf.jpg";
import "./CTF.css";

const challenges = [
  { id: 1, category: "Web", severity: "High", title: "Broken Ciphertext - XOR Cipher", hint: "Recover the plaintext", file: "ciphertext.txt", expectedFlag: "TSF{xor_recovered}" },
  { id: 2, category: "Crypto", severity: "Medium", title: "Key on the Loose - RSA Key Leak", hint: "Reconstruct the key", file: "key.pem", expectedFlag: "TSF{rsa_key_rebuilt}" },
  { id: 3, category: "Web", severity: "Low", title: "Randomness Roulette - Predictable Tokens", hint: "Brute-force the tokens", file: "token_data.txt" },
  { id: 4, category: "Forensics", severity: "Medium", title: "Memory Dump Analysis", hint: "Find the hidden clue", file: "memory.dmp", expectedFlag: "TSF{memory_found}" },
  { id: 5, category: "Crypto", severity: "High", title: "AES Misconfiguration", hint: "Decrypt the secret", file: "secret.enc", expectedFlag: "TSF{aes_cracked}" },
  { id: 6, category: "Web", severity: "Medium", title: "SQL Injection Playground", hint: "Extract user data", file: "login.sql", expectedFlag: "TSF{sql_mastered}" },
  { id: 7, category: "Reverse", severity: "High", title: "Crack the Executable", hint: "Reverse engineer the program", file: "challenge.exe", expectedFlag: "TSF{reverse_done}" },
  { id: 8, category: "Crypto", severity: "Low", title: "Substitution Cipher", hint: "Decrypt the message", file: "cipher.txt", expectedFlag: "TSF{substitution_cracked}" },
  { id: 9, category: "Web", severity: "Medium", title: "XSS Challenge", hint: "Inject your payload", file: "xss.html", expectedFlag: "TSF{xss_success}" },
  { id: 10, category: "Forensics", severity: "Low", title: "Steganography Image", hint: "Find hidden info", file: "hidden.png", expectedFlag: "TSF{hidden_found}" },
  { id: 11, category: "Reverse", severity: "Medium", title: "Simple Crackme", hint: "Find the correct key", file: "crackme.exe", expectedFlag: "TSF{key_found}" },
  { id: 12, category: "Web", severity: "High", title: "Server Misconfiguration", hint: "Exploit the server", file: "server.log", expectedFlag: "TSF{server_pwned}" }
];

const categories = ["All", ...Array.from(new Set(challenges.map(c => c.category)))];

function CTF() {
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [activeTab, setActiveTab] = useState("All");
  const [flagInput, setFlagInput] = useState("");
  const [flagMessage, setFlagMessage] = useState(null);

  const filtered = activeTab === "All"
    ? challenges
    : challenges.filter(c => c.category === activeTab);

  function submitFlag(challenge) {
    setFlagMessage(null);
    if (!flagInput.trim()) {
      setFlagMessage({ type: "error", text: "Please enter a flag (TSF{...})" });
      return;
    }
    if (challenge.expectedFlag) {
      if (flagInput.trim() === challenge.expectedFlag) {
        setFlagMessage({ type: "success", text: "Correct! 🎉 Flag accepted." });
      } else {
        setFlagMessage({ type: "error", text: "Incorrect flag. Try again." });
      }
    } else {
      setFlagMessage({ type: "info", text: "Flag submitted — server validation pending." });
    }
  }

  return (
    <div className="ctf-container">
      {/* Hero Section */}
      <div className="ctf-hero">
        <div className="hero-text-left">
          <h1>
            Learn Hacking by Playing
            <span className="glow-dot"></span>
          </h1>
          <p className="hero-desc">
            At Telsem Security, we believe the best way to learn cybersecurity is through practice. Our CTF platform lets you explore real-world hacking scenarios in a safe, legal, and fun environment.
          </p>
        </div>
        <div className="hero-image-right">
          {/* <img src={HeroImg} alt="CTF Hero" /> */}
          <div className="hero-glow"></div>
          <div className="hero-particles"></div>
        </div>
      </div>

      {/* What’s a CTF Section */}
      <div className="ctf-info">
        <div className="info-image-left">
          <img src={HeroImg} alt="CTF Example" />
        </div>
        <div className="info-text-right">
          <h2>What’s a CTF?</h2>
          <p>
            A CTF tests your cybersecurity skills with challenges in web exploitation, cryptography, reverse engineering, and forensics. Each challenge lets you find hidden flags and practice real-world hacking techniques safely.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {categories.map(cat => (
          <button
            key={cat}
            className={`tab ${activeTab === cat ? "active" : ""}`}
            onClick={() => setActiveTab(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Challenges Grid */}
      <h2 className="challenge-heading">Challenge Categories</h2>
      <div className="challenges-grid">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="challenge-card"
            onClick={() => { setSelectedChallenge(c); setFlagInput(""); setFlagMessage(null); }}
          >
            <div className="card-glow"></div>
            <div className="badge">
              <span className={`category ${c.category.toLowerCase()}`}>{c.category}</span>
              <span className={`severity ${c.severity.toLowerCase()}`}>{c.severity}</span>
            </div>
            <h3>{c.title}</h3>
            <p className="card-desc">{c.hint}</p>
            <div className="card-actions">
              <button className="detail-btn" onClick={(e) => { e.stopPropagation(); setSelectedChallenge(c); }}>See Detail</button>
              <button className="download-small" onClick={(e) => { e.stopPropagation(); alert(`Download ${c.file}`); }}>Download</button>
            </div>
          </div>
        ))}
      </div>

      {/* Sidebar */}
      {selectedChallenge && (
        <div className="challenge-sidebar">
          <button className="close-btn" onClick={() => setSelectedChallenge(null)}>&times;</button>
          <h3>{selectedChallenge.title}</h3>
          <p><strong>Category:</strong> {selectedChallenge.category}</p>
          <p><strong>Severity:</strong> {selectedChallenge.severity}</p>
          <h4>Hint:</h4>
          <p>{selectedChallenge.hint}</p>

          <div className="flag-form">
            <label htmlFor="flag">Submit Flag</label>
            <input
              id="flag"
              value={flagInput}
              onChange={(e) => setFlagInput(e.target.value)}
              placeholder="TSF{your-flag-here}"
            />
            <button className="submit-flag" onClick={() => submitFlag(selectedChallenge)}>Submit</button>
            {flagMessage && <div className={`flag-msg ${flagMessage.type}`}>{flagMessage.text}</div>}
          </div>

          <button className="download-btn" onClick={() => alert(`Download ${selectedChallenge.file}`)}>Download Files</button>
        </div>
      )}
    </div>
  );
}

export default CTF;
