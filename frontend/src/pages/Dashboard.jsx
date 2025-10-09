import React, { useState, useEffect } from 'react'
import './Dashboard.css';
import ReportsAnalytics from '../components/ReportsAnalytics';
import { FaArrowLeft, FaArrowRight, FaServer, FaGlobe, FaFolder, FaDesktop, FaNetworkWired, FaDownload } from "react-icons/fa";
import { MdDashboard } from "react-icons/md";
import { GoCodescan } from "react-icons/go";
import { IoIosHelpCircle } from "react-icons/io";
import { HiOutlineDocumentReport } from "react-icons/hi";
import logo from '../components/logo.png';
import AssetGraphVisualization from '../components/AssetGraphVisualization';

const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentScans, setRecentScans] = useState([]);
  const [activeVulnerabilities, setActiveVulnerabilities] = useState([]);
  const [systemStatus, setSystemStatus] = useState({});
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scanResults, setScanResults] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  const sidebarTabs = [
    { id: 'dashboard', icon: <MdDashboard />, label: 'Dashboard' },
    { id: 'scanner', icon: <GoCodescan />, label: 'Vulnerability Scanner' },
    { id: 'reports', icon: <HiOutlineDocumentReport />, label: 'Reports & Analytics' },
    { id: 'help', icon: <IoIosHelpCircle />, label: 'Help & Support' }
  ];

  // Mock data for demonstration
  useEffect(() => {
    // Simulate fetching data
    setStats({
      totalEndpoints: 42,
      subdomains: 15,
      ips: 8,
      assets: 67,
      vulnerabilities: 12
    });

    setRecentScans([
      { id: 1, domain: 'example.com', date: '2023-10-15', status: 'Completed', endpoints: 23 },
      { id: 2, domain: 'api.example.com', date: '2023-10-14', status: 'Completed', endpoints: 15 },
      { id: 3, domain: 'test.org', date: '2023-10-13', status: 'Failed', endpoints: 0 }
    ]);

    setActiveVulnerabilities([
      { id: 1, severity: 'High', type: 'SQL Injection', endpoint: '/api/users' },
      { id: 2, severity: 'Medium', type: 'XSS', endpoint: '/contact' },
      { id: 3, severity: 'Low', type: 'Information Disclosure', endpoint: '/api/config' }
    ]);

    setSystemStatus({
      scanner: 'Online',
      database: 'Online',
      api: 'Online'
    });
  }, []);

  // Function to simulate API scanning
  const startScan = async (domain) => {
    setIsScanning(true);
    
    // Simulate API call
    setTimeout(() => {
      const mockResults = {
        domain: domain,
        timestamp: new Date().toISOString(),
        subdomains: [
          { name: 'api.example.com', type: 'subdomain', icon: 'globe' },
          { name: 'admin.example.com', type: 'subdomain', icon: 'globe' },
          { name: 'cdn.example.com', type: 'subdomain', icon: 'globe' }
        ],
        endpoints: [
          { path: '/api/v1/users', method: 'GET', type: 'endpoint', icon: 'server' },
          { path: '/api/v1/users/{id}', method: 'GET', type: 'endpoint', icon: 'server' },
          { path: '/api/v1/products', method: 'GET', type: 'endpoint', icon: 'server' },
          { path: '/admin', method: 'GET', type: 'folder', icon: 'folder' },
          { path: '/static/images', method: 'GET', type: 'folder', icon: 'folder' }
        ],
        ips: [
          { address: '192.168.1.1', type: 'server', icon: 'desktop' },
          { address: '192.168.1.2', type: 'load-balancer', icon: 'network' },
          { address: '192.168.1.3', type: 'database', icon: 'server' }
        ],
        assets: [
          { name: 'Web Server', type: 'server', icon: 'server', ip: '192.168.1.1' },
          { name: 'Database Server', type: 'database', icon: 'server', ip: '192.168.1.3' },
          { name: 'Main Website', type: 'domain', icon: 'globe', domain: 'example.com' },
          { name: 'API Gateway', type: 'subdomain', icon: 'globe', domain: 'api.example.com' },
          { name: 'Admin Panel', type: 'folder', icon: 'folder', path: '/admin' }
        ]
      };
      
      setScanResults(mockResults);
      setIsScanning(false);
    }, 3000);
  };

  const exportData = () => {
    if (!scanResults) return;
    
    const dataStr = JSON.stringify(scanResults, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scan-results-${scanResults.domain}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="dashboard-content">
            <div className="dashboard-header">
              <h1>API Endpoint Scanner Dashboard</h1>
              <p>Comprehensive security scanning and visualization</p>
            </div>

            {/* Stats Overview */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon endpoints">
                  <FaServer />
                </div>
                <div className="stat-info">
                  <h3>{stats.totalEndpoints || 0}</h3>
                  <p>API Endpoints</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon subdomains">
                  <FaGlobe />
                </div>
                <div className="stat-info">
                  <h3>{stats.subdomains || 0}</h3>
                  <p>Subdomains</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon ips">
                  <FaNetworkWired />
                </div>
                <div className="stat-info">
                  <h3>{stats.ips || 0}</h3>
                  <p>IP Addresses</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon vulnerabilities">
                  <FaDesktop />
                </div>
                <div className="stat-info">
                  <h3>{stats.vulnerabilities || 0}</h3>
                  <p>Vulnerabilities</p>
                </div>
              </div>
            </div>

            {/* Quick Scan Section */}
            <div className="scan-section">
              <h2>Quick Domain Scan</h2>
              <div className="scan-input-group">
                <input 
                  type="text" 
                  placeholder="Enter domain to scan (e.g., example.com)" 
                  className="scan-input"
                  id="scanDomain"
                />
                <button 
                  className="scan-button"
                  onClick={() => {
                    const domain = document.getElementById('scanDomain').value;
                    if (domain) startScan(domain);
                  }}
                  disabled={isScanning}
                >
                  {isScanning ? 'Scanning...' : 'Start Scan'}
                </button>
              </div>
            </div>

            {/* Recent Scans */}
            <div className="recent-scans">
              <h2>Recent Scans</h2>
              <div className="scans-list">
                {recentScans.map(scan => (
                  <div key={scan.id} className="scan-item">
                    <div className="scan-domain">{scan.domain}</div>
                    <div className="scan-date">{scan.date}</div>
                    <div className={`scan-status ${scan.status.toLowerCase()}`}>
                      {scan.status}
                    </div>
                    <div className="scan-endpoints">{scan.endpoints} endpoints</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'scanner':
        return < AssetGraphVisualization />
      case 'reports':
        return <ReportsAnalytics scanData={scanResults} />;
      case 'help':
        return (
          <div className="help-content">
            <h2>Help & Support</h2>
            <div className="help-sections">
              <div className="help-section">
                <h3>How to Use the Scanner</h3>
                <p>Enter a domain in the scanner tab to discover all subdomains, API endpoints, and associated assets.</p>
              </div>
              <div className="help-section">
                <h3>Understanding the Visualization</h3>
                <p>The graph visualization uses different icons to represent various asset types:</p>
                <ul>
                  <li><FaDesktop /> Computer/Server</li>
                  <li><FaGlobe /> Domain/Subdomain</li>
                  <li><FaFolder /> Folder/Directory</li>
                  <li><FaServer /> API Endpoint</li>
                  <li><FaNetworkWired /> Network Device</li>
                </ul>
              </div>
            </div>
          </div>
        );
      default:
        return <div>Select a tab from the sidebar</div>;
    }
  };

  return (
    <div className={`dashboard-container ${darkMode ? 'dark' : 'light'}`}>
      {/* Sidebar */}
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!sidebarCollapsed && (
            <div className="logo-section">
              <img src={logo} alt="" className='dashboard-logo'/>
            </div>
          )}
          <button 
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? <FaArrowRight /> : <FaArrowLeft />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {sidebarTabs.map(tab => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="nav-icon">{tab.icon}</span>
              {!sidebarCollapsed && <span className="nav-label">{tab.label}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
     
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {renderActiveComponent()}
      </div>
    </div>
  );
};

export default Dashboard;