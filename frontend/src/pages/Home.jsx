import React from "react";
import "./home.css";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import Footer from "../components/Footer";
function Home() {
  return (
    <>
<div className="top-bulb">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="900"
    height="900"
    viewBox="0 0 825 1210"
    fill="none"
  >
    <g filter="url(#bulb_glow)">
      <circle cx="412.5" cy="200" r="280" fill="url(#white_bulb)" />
    </g>

    <defs>
      <filter
        id="bulb_glow"
        x="0"
        y="-300"
        width="1300"
        height="1300"
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feFlood floodOpacity="0" result="BackgroundImageFix" />
        <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
        <feGaussianBlur stdDeviation="150" result="effect1_foregroundBlur" />
      </filter>

      <radialGradient
        id="white_bulb"
        cx="40%"
        cy="50%"
        r="100%"
        fx="10%"
        fy="50%"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="white" stopOpacity="1" />
        <stop offset="60%" stopColor="white" stopOpacity="0.6" />
        <stop offset="100%" stopColor="white" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
</div>

      <div>
        
        <Hero />
        <HowItWorks />
        
      </div>
    </>
  );
}

export default Home;
