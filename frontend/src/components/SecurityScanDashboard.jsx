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
    console.log(`Starting ${config.name} for: ${target}`);
    
    const response = await fetch(`${API_BASE}${config.endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: target })
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } catch (e) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('Scan completed:', data);
    setScanResults(data);
    
  } catch (error) {
    console.error('Scan failed:', error);
    alert(`Scan failed: ${error.message}`);
  } finally {
    setIsScanning(false);
  }
};
const renderResults = () => {
  if (!scanResults) return null;

  return (
    <div className="scan-results-container">
      <h3>Scan Results</h3>
      
      {scanResults.results && (
        <div className="results-summary">
          <h4>Scan Summary</h4>
          <div className="summary-grid">
            {scanResults.results.ai_security_scan && (
              <div className="summary-item">
                <strong>AI Security Score:</strong> {scanResults.results.ai_security_scan.risk_score || 'N/A'}
              </div>
            )}
            {scanResults.results.network_discovery && (
              <div className="summary-item">
                <strong>Subdomains Found:</strong> {scanResults.results.network_discovery.subdomains?.length || 0}
              </div>
            )}
            {scanResults.results.api_security && (
              <div className="summary-item">
                <strong>API Vulnerabilities:</strong> {scanResults.results.api_security.vulnerabilities_found || 0}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="detailed-results">
        <h4>Detailed Findings</h4>
        
        {/* Vulnerabilities */}
        {scanResults.results?.ai_security_scan?.vulnerabilities?.length > 0 && (
          <div className="vulnerability-section">
            <h5>Security Vulnerabilities</h5>
            {scanResults.results.ai_security_scan.vulnerabilities.map((vuln, index) => (
              <div key={index} className={`vulnerability-item ${vuln.severity?.toLowerCase()}`}>
                <div className="vuln-header">
                  <span className="vuln-type">{vuln.type}</span>
                  <span className={`vuln-severity ${vuln.severity?.toLowerCase()}`}>
                    {vuln.severity}
                  </span>
                </div>
                <div className="vuln-url">{vuln.url}</div>
                <div className="vuln-evidence">{vuln.evidence}</div>
              </div>
            ))}
          </div>
        )}

        {/* Subdomains */}
        {scanResults.results?.network_discovery?.subdomains?.length > 0 && (
          <div className="subdomain-section">
            <h5>Discovered Subdomains</h5>
            <div className="subdomain-list">
              {scanResults.results.network_discovery.subdomains.map((subdomain, index) => (
                <div key={index} className="subdomain-item">
                  {subdomain}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {scanResults.results?.recommendations?.length > 0 && (
          <div className="recommendations-section">
            <h5>Security Recommendations</h5>
            {scanResults.results.recommendations.map((rec, index) => (
              <div key={index} className="recommendation-item">
                <div className="rec-category">{rec.category}</div>
                <div className="rec-title">{rec.title}</div>
                <div className="rec-description">{rec.description}</div>
                <div className="rec-action">
                  <strong>Action:</strong> {rec.action}
                </div>
              </div>
            ))}
          </div>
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