import React from 'react';
import Img1 from "../assets/about1.jpg";
import Img2 from "../assets/about2.jpg";
import "./About.css";

function About() {
  return (
    <div className="about-container">
      <div className="about-section">
        <div className="about-text">
          <h1>Guarding Your Digital Assets, Today and Tomorrow</h1>
          <p>
            Telsem Security is a cutting-edge cybersecurity company dedicated to helping organizations protect their digital presence. Our mission is simple: empower businesses to identify, understand, and fix security vulnerabilities before they can be exploited.
          </p>
        </div>
        <div className="about-image">
          <img src={Img1} alt="Cybersecurity" />
        </div>
      </div>

      <div className="about-section reverse">
        <div className="about-text">
          <h1>Why Choose Us?</h1>
          <p>
            Unlike traditional scanners, Telsem Security focuses on complete visibility + clarity. We don’t just give you raw data — we provide intelligent insights, interactive visualizations, and clear explanations so your team can take action immediately.
          </p>
        </div>

        <div className="about-image">
          <img src={Img2} alt="Cybersecurity" />
        </div>
        
      </div>
    </div>
  );
}

export default About;
