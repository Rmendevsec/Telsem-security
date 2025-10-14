import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="notfound-wrapper">
      <div className="scanlines"></div>
      <div className="overlay"></div>
      <div className="content">
        <div className="logo-glow">Telsem<span>Security</span></div>
        <h1 className="glitch-text" data-text="404">404</h1>
        <p className="desc">ACCESS DENIED — PAGE NOT FOUND</p>
        <Link to="/" className="btn-return">⟵ Return to Safety</Link>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@600;900&family=Inter:wght@400;700&display=swap');

        body, html, .notfound-wrapper {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          background: radial-gradient(circle at 20% 20%, #1a0000, #000);
          color: #fff;
          font-family: 'Inter', sans-serif;
        }

        .notfound-wrapper {
          position: relative;
          display: flex;
          justify-content: center;
          align-items: center;
          text-align: center;
          flex-direction: column;
        }

        .overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(45deg, rgba(255,0,0,0.05) 0%, transparent 100%);
          animation: rotateGradient 12s linear infinite;
          z-index: 1;
        }

        @keyframes rotateGradient {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .scanlines::before {
          content: '';
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(transparent, rgba(255,255,255,0.03) 2px, transparent 4px);
          animation: flicker 1.5s infinite;
          z-index: 2;
          pointer-events: none;
        }

        @keyframes flicker {
          0%, 100% { opacity: 0.05; }
          50% { opacity: 0.15; }
        }

        .logo-glow {
          font-family: 'Orbitron', sans-serif;
          font-size: 1.2rem;
          text-transform: uppercase;
          letter-spacing: 4px;
          color: #ff2d2d;
          text-shadow: 0 0 15px #ff2d2d, 0 0 40px #b70b0b;
          z-index: 3;
          margin-bottom: 1rem;
        }

        .logo-glow span {
          color: #fff;
        }

        .glitch-text {
          position: relative;
          font-family: 'Orbitron', sans-serif;
          font-size: 10rem;
          font-weight: 900;
          color: #ff2d2d;
          text-shadow: 0 0 30px #ff2d2d, 0 0 80px #b70b0b;
          z-index: 3;
          animation: glowPulse 2s infinite;
        }

        .glitch-text::before, .glitch-text::after {
          content: attr(data-text);
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          color: #ff2d2d;
          overflow: hidden;
          clip: rect(0, 900px, 0, 0);
        }

        .glitch-text::before {
          animation: glitchTop 2s infinite linear alternate-reverse;
          color: #ff0000;
        }

        .glitch-text::after {
          animation: glitchBottom 3s infinite linear alternate-reverse;
          color: #b70b0b;
        }

        @keyframes glitchTop {
          0% { clip: rect(0, 9999px, 0, 0); transform: translate(0); }
          20% { clip: rect(20px, 9999px, 85px, 0); transform: translate(-2px, -2px); }
          40% { clip: rect(10px, 9999px, 100px, 0); transform: translate(2px, 2px); }
          60% { clip: rect(40px, 9999px, 60px, 0); transform: translate(-1px, 0); }
          80% { clip: rect(15px, 9999px, 70px, 0); transform: translate(1px, 2px); }
          100% { clip: rect(0, 9999px, 0, 0); transform: translate(0); }
        }

        @keyframes glitchBottom {
          0% { clip: rect(0, 9999px, 0, 0); transform: translate(0); }
          25% { clip: rect(70px, 9999px, 120px, 0); transform: translate(-2px, 0); }
          50% { clip: rect(50px, 9999px, 150px, 0); transform: translate(2px, -1px); }
          75% { clip: rect(80px, 9999px, 110px, 0); transform: translate(-1px, 1px); }
          100% { clip: rect(0, 9999px, 0, 0); transform: translate(0); }
        }

        @keyframes glowPulse {
          0%, 100% { text-shadow: 0 0 20px #ff2d2d, 0 0 40px #b70b0b; }
          50% { text-shadow: 0 0 40px #ff0000, 0 0 80px #ff2d2d; }
        }

        .desc {
          font-size: 1.2rem;
          color: #ccc;
          z-index: 3;
          letter-spacing: 2px;
          margin: 1rem 0 2rem;
        }

        .btn-return {
          display: inline-block;
          background: linear-gradient(90deg, #b70b0b, #ff2d2d);
          padding: 0.8rem 2.5rem;
          border-radius: 30px;
          color: white;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 1px;
          text-decoration: none;
          box-shadow: 0 0 25px #b70b0b;
          transition: all 0.4s ease;
          z-index: 3;
        }

        .btn-return:hover {
          transform: scale(1.05);
          box-shadow: 0 0 35px #ff2d2d, 0 0 50px #b70b0b;
        }

        footer {
          position: absolute;
          bottom: 20px;
          width: 100%;
          text-align: center;
          color: #777;
          font-size: 0.9rem;
          letter-spacing: 1px;
          z-index: 3;
        }

        footer span {
          color: #ff2d2d;
          font-weight: 600;
        }

        @media (max-width: 600px) {
          .glitch-text { font-size: 6rem; }
          .desc { font-size: 1rem; }
          .btn-return { padding: 0.7rem 1.5rem; }
        }
      `}</style>
    </div>
  );
}
