import React from "react";
import { RiQrScan2Line } from "react-icons/ri";
import { FiBookOpen } from "react-icons/fi";
import { PiDetective } from "react-icons/pi";
import "./HowItWorks.css";

function RedGlow() {
  return (
    <div className="card-glow">
      <svg xmlns="http://www.w3.org/2000/svg" width="427" height="370" viewBox="0 0 427 370" fill="none">
        <g filter="url(#filter0_f_102_23)">
          <path
            d="M376 129.398C376 163.86 349.923 270 301.622 270C253.32 270 19 163.86 19 129.398C19 94.9367 110.626 67 158.927 67C207.228 67 376 94.9367 376 129.398Z"
            fill="url(#paint0_linear_102_23)"
          />
        </g>
        <defs>
          <filter
            id="filter0_f_102_23"
            x="-81"
            y="-33"
            width="557"
            height="403"
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feFlood floodOpacity="0" result="BackgroundImageFix" />
            <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
            <feGaussianBlur stdDeviation="50" result="effect1_foregroundBlur_102_23" />
          </filter>
          <linearGradient
            id="paint0_linear_102_23"
            x1="205.238"
            y1="77.7735"
            x2="195.251"
            y2="235.954"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#660000" />
            <stop offset="1" stopColor="#FF0000" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function HowItWorks() {
  return (
    <div className="how-it-works">
      {/* White glowing top bulb */}
      <div className="white-glow">
        <svg xmlns="http://www.w3.org/2000/svg" width="825" height="1210" viewBox="0 0 825 1210" fill="none">
          <g filter="url(#filter0_f_44_3)">
            <path
              d="M780.5 225.597C657.61 259.228 338.982 1021.79 304.246 894.869C269.51 767.945 479.493 48.6236 602.382 14.9922C725.272 -18.6393 853.053 56.9894 887.788 183.914C922.524 310.838 903.39 191.966 780.5 225.597Z"
              fill="url(#paint0_linear_44_3)"
            />
          </g>
          <defs>
            <filter
              id="filter0_f_44_3"
              x="0.420044"
              y="-292.997"
              width="1202.79"
              height="1502.1"
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feFlood floodOpacity="0" result="BackgroundImageFix" />
              <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
              <feGaussianBlur stdDeviation="150" result="effect1_foregroundBlur_44_3" />
            </filter>
            <linearGradient id="paint0_linear_44_3" x1="887.788" y1="183.914" x2="442.766" y2="305.704" gradientUnits="userSpaceOnUse">
              <stop />
              <stop offset="1" stopColor="white" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="header">
        <h1>How It Works?</h1>
      </div>

      <div className="steps">
        <div className="step step1">
          <RedGlow />
          <RiQrScan2Line size={80} />
          <h2>Scan & Discover</h2>
          <p className="description">
            Finds hidden paths like /admin, /api, or forgotten test routes. Maps out endpoints, parameters, and methods.
          </p>
        </div>

        <div className="step">
          <RedGlow />
          <PiDetective size={80} />
          <h2>Detect & Explain</h2>
          <p className="description">
            Checks for SQL injection, XSS, weak login systems, misconfigured headers, broken access controls, and more.
          </p>
        </div>

        <div className="step step3">
          <RedGlow />
          <FiBookOpen size={80} />
          <h2>Fix & Learn</h2>
          <p className="description">
            Learn as you go — it’s not just a scanner, it’s a teacher. Export clean reports for teams, managers, or auditors.
          </p>
        </div>
      </div>
    </div>
  );
}

export default HowItWorks;
