import React from "react";
import "./Hero.css";
import { Link } from "react-router-dom";

function Hero() {
  return (
    <>
      <div className="hero">
        {/* White glowing effect */}
        <div className="hero-glow"></div>

        <div className="hero-header">
          <h1>
            Guarding the Digital World with <br />
            the Wisdom of Telsem
          </h1>
        </div>
        <p className="hero-description">
          In ancient Ethiopia, Telsem was a symbol of unseen protection. <br />
          Today, we carry that spirit forward helping developers and businesses
          secure their web apps and APIs with clarity, trust, and strength.
        </p>
        <div className="buttons">
          <Link to="/register" className="get-started">
            Get Started
          </Link>
          <Link to="/about" className="learn-more">
            Learn More
          </Link>
        </div>
      </div>
    </>
  );
}

export default Hero;
