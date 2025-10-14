import React, { useState } from 'react';
import { FaShieldAlt, FaCode, FaNetworkWired, FaRobot, FaSpinner } from 'react-icons/fa';

const SecurityScanDashboard = ({ activeTab, authToken }) => {
  const [target, setTarget] = useState('');
  const [scanResults, setScanResults] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanType, setScanType] = useState('comprehensive');

  const API_BASE = 'http://127.0.0.1:5000/api';

  const getScanConfig = () => {
    switch (scanType) {
      case 'comprehensive':
        return {
          endpoint: '/security/comprehensive-scan',
          name: 'Comprehensive Security Scan',
          description: 'Full security assessment including AI analysis'
        };
      case 'api':
        return {
          endpoint: '/security/api-scan',
          name: 'API Security Scan',
          description: 'API endpoint discovery and vulnerability testing'
        };
      case 'network':
        return {
          endpoint: '/security/network-scan',
          name: 'Network Security Scan',
          description: 'Network discovery and port scanning'
        };
      case 'ai':
        return {
          endpoint: '/security/ai-scan',
          name: 'AI Security Scan',
          description: 'AI-powered security analysis'
        };
      default:
        return {
          endpoint: '/security/comprehensive-scan',
          name: 'Comprehensive Security Scan',
          description: 'Full security assessment'
        };
    }
  };

  const startScan = async () => {
    if (!target.trim()) {
      alert('Please enter a target URL');
      return;
    }

    if (!authToken) {
      alert('Please login first');
      return;
    }

    setIsScanning(true);
    setScanResults(null);

    try {
      const config = getScanConfig();
      const response = await fetch(`${API_BASE}${config.endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: target })
      });

      const data = await response.json();

      if (response.ok) {
        setScanResults(data);
      } else {
        alert(data.error || 'Scan failed');
      }
    } catch (error) {
      alert('Scan failed: ' + error.message);
    } finally {
      setIsScanning(false);
    }
  };

  const renderResults = () => {
    if (!scanResults) return null;

    return (
      <div className="scan-results-container">
        <h3>Scan Results</h3>
        <div className="results-grid">
          {scanResults.results && (
            <>
              {scanResults.results.ai_security_scan && (
                <div className="result-section">
                  <h4>AI Security Analysis</h4>
                  <p>Risk Score: {scanResults.results.ai_security_scan.risk_score || 'N/A'}</p>
                  <p>Vulnerabilities Found: {scanResults.results.ai_security_scan.vulnerabilities?.length || 0}</p>
                </div>
              )}
              
              {scanResults.results.network_discovery && (
                <div className="result-section">
                  <h4>Network Discovery</h4>
                  <p>Subdomains Found: {scanResults.results.network_discovery.subdomains?.length || 0}</p>
                  <p>Open Ports: {scanResults.results.network_discovery.open_ports?.length || 0}</p>
                </div>
              )}
              
              {scanResults.results.api_security && (
                <div className="result-section">
                  <h4>API Security</h4>
                  <p>Endpoints Tested: {scanResults.results.api_security.endpoints_tested || 0}</p>
                  <p>Vulnerabilities Found: {scanResults.results.api_security.vulnerabilities_found || 0}</p>
                </div>
              )}
            </>
          )}
        </div>
        
        <div className="raw-results">
          <details>
            <summary>Raw Results</summary>
            <pre>{JSON.stringify(scanResults, null, 2)}</pre>
          </details>
        </div>
      </div>
    );
  };

  return (
    <div className="security-scan-dashboard">
      <div className="scan-header">
        <h1>
          {activeTab === 'security-scanner' && <><FaShieldAlt /> Security Scanner</>}
          {activeTab === 'api-scanner' && <><FaCode /> API Security Scanner</>}
          {activeTab === 'network-scanner' && <><FaNetworkWired /> Network Scanner</>}
        </h1>
        <p>Advanced security scanning powered by AI and comprehensive analysis</p>
      </div>
      
      <div className="scan-controls">
        <div className="target-section">
          <label>Target URL</label>
          <input
            type="text"
            placeholder="https://example.com"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="target-input"
          />
        </div>
        
        <div className="scan-configuration">
          <div className="scan-type-section">
            <label>Scan Type</label>
            <select value={scanType} onChange={(e) => setScanType(e.target.value)}>
              <option value="comprehensive">Comprehensive Security Scan</option>
              <option value="api">API Security Scan</option>
              <option value="network">Network Security Scan</option>
              <option value="ai">AI Security Scan</option>
            </select>
          </div>

          <button 
            onClick={startScan} 
            disabled={isScanning || !authToken}
            className={`scan-button ${isScanning ? 'scanning' : ''}`}
          >
            {isScanning ? (
              <>
                <FaSpinner className="spinner" />
                Scanning...
              </>
            ) : (
              <>
                <FaRobot />
                Start {getScanConfig().name}
              </>
            )}
          </button>
        </div>

        {!authToken && (
          <div className="auth-warning">
            Please login to access scanning features
          </div>
        )}
      </div>

      {renderResults()}
    </div>
  );
};

export default SecurityScanDashboard;