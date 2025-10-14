import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import { 
  FaArrowLeft, FaArrowRight, FaGlobe, FaNetworkWired, FaShieldAlt,
  FaBug, FaCogs, FaChartBar
} from "react-icons/fa";
import { MdDashboard } from "react-icons/md";
import { IoIosHelpCircle } from "react-icons/io";
import { HiOutlineDocumentReport } from "react-icons/hi";
import logo from '../components/logo.png';
import SubdomainGraphCreative from '../components/GraphVisualization';
import SecurityScanDashboar from '../components/SecurityScanDashboard';

const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentScans, setRecentScans] = useState([]);
  const [activeVulnerabilities, setActiveVulnerabilities] = useState([]);
  const [systemStatus, setSystemStatus] = useState({});
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [authToken, setAuthToken] = useState(localStorage.getItem('authToken'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));

  const sidebarTabs = [
    { id: 'dashboard', icon: <MdDashboard />, label: 'Dashboard' },
    { id: 'subdomain-scanner', icon: <FaGlobe />, label: 'Subdomain Scanner' },
    { id: 'security-scanner', icon: <FaShieldAlt />, label: 'Security Scanner' },
    { id: 'api-scanner', icon: <FaCogs />, label: 'API Security' },
    { id: 'network-scanner', icon: <FaNetworkWired />, label: 'Network Scan' },
    { id: 'reports', icon: <HiOutlineDocumentReport />, label: 'Reports & Analytics' },
    { id: 'help', icon: <IoIosHelpCircle />, label: 'Help & Support' }
  ];

  useEffect(() => {
    setStats({
      totalEndpoints: 42,
      subdomains: 15,
      ips: 8,
      assets: 67,
      vulnerabilities: 12,
      apiEndpoints: 23,
      securityScore: 76
    });

    setRecentScans([
      { id: 1, domain: 'example.com', date: '2023-10-15', status: 'Completed' },
      { id: 2, domain: 'api.example.com', date: '2023-10-14', status: 'Completed' },
      { id: 3, domain: 'test.org', date: '2023-10-13', status: 'Failed' },
      { id: 4, domain: 'target.com', date: '2023-10-12', status: 'Completed' }
    ]);

    setActiveVulnerabilities([
      { id: 1, severity: 'High', type: 'SQL Injection', endpoint: '/api/users' },
      { id: 2, severity: 'Medium', type: 'XSS', endpoint: '/contact' },
      { id: 3, severity: 'Critical', type: 'Command Injection', endpoint: '/api/admin' }
    ]);

    setSystemStatus({
      scanner: 'Online',
      database: 'Online',
      api: 'Online',
      ai_engine: 'Online'
    });

    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    if (token) {
      setAuthToken(token);
      setUser(userData ? JSON.parse(userData) : null);
    }
  }, []);

  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <EnhancedDashboardHome 
            stats={stats}
            recentScans={recentScans}
            vulnerabilities={activeVulnerabilities}
            authToken={authToken}
            user={user}
          />
        );
      case 'subdomain-scanner':
        return <SubdomainGraphCreative />;
      case 'security-scanner':
      case 'api-scanner':
      case 'network-scanner':
        return <SecurityScanDashboar activeTab={activeTab} authToken={authToken} />;
      case 'reports':
        return <ReportsAnalytics />;
      case 'help':
        return <HelpSupport />;
      default:
        return <EnhancedDashboardHome 
          stats={stats}
          recentScans={recentScans}
          vulnerabilities={activeVulnerabilities}
          authToken={authToken}
          user={user}
        />;
    }
  };

  return (
    <div className={`dashboard-container ${darkMode ? 'dark' : 'light'}`}>
      {/* Sidebar */}
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!sidebarCollapsed && (
            <div className="logo-section">
              <img src={logo} alt="Telsem" className="dashboard-logo" />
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
          {!authToken ? (
            <button 
              className="auth-button login"
              onClick={() => window.location.href = '/login'}
            >
              {sidebarCollapsed ? <FaCogs /> : 'Login / Register'}
            </button>
          ) : (
            <div className="user-info">
              <span className="user-name">{user ? user.name : 'User'}</span>
              <button 
                className="auth-button logout"
                onClick={() => {
                  localStorage.removeItem('authToken');
                  localStorage.removeItem('user');
                  setAuthToken(null);
                  setUser(null);
                  alert('Logged out successfully');
                  window.location.href = '/';
                }}
              >
                {sidebarCollapsed ? <FaCogs /> : 'Logout'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {renderActiveComponent()}
      </div>
    </div>
  );
};

// === Dashboard Home (with username edit) ===
const EnhancedDashboardHome = ({ stats, recentScans, vulnerabilities, authToken, user }) => {
  const [editableName, setEditableName] = useState(user?.name || '');
  const [isEditing, setIsEditing] = useState(false);

  const handleSaveName = () => {
    const updatedUser = { ...user, name: editableName };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setIsEditing(false);
    alert('Username updated successfully!');
    window.location.reload();
  };

  return (
    <div className="enhanced-dashboard-home">
      <div className="user-edit-section">
        <h2>User Profile</h2>
        <div className="edit-container">
          <label>Username:</label>
          {isEditing ? (
            <div className="edit-field">
              <input
                type="text"
                value={editableName}
                onChange={(e) => setEditableName(e.target.value)}
                className="edit-input"
              />
              <button className="save-btn" onClick={handleSaveName}>Save</button>
              <button className="cancel-btn" onClick={() => setIsEditing(false)}>Cancel</button>
            </div>
          ) : (
            <div className="display-field">
              <span className="username-display">{editableName}</span>
              <button className="edit-btn" onClick={() => setIsEditing(true)}>Edit</button>
            </div>
          )}
        </div>
      </div>

      {/* Add any additional dashboard sections here */}
      <div className="recent-activity">
        <div className="activity-section">
          <h3>Recent Scans</h3>
          <div className="scan-list">
            {recentScans.map(scan => (
              <div key={scan.id} className="scan-item">
                <strong>{scan.domain}</strong> — {scan.status}
              </div>
            ))}
          </div>
        </div>

        <div className="activity-section">
          <h3>Active Vulnerabilities</h3>
          <div className="vulnerabilities-list">
            {vulnerabilities.map(vuln => (
              <div key={vuln.id} className={`vulnerability-item ${vuln.severity.toLowerCase()}`}>
                <div className="vuln-severity">{vuln.severity}</div>
                <div className="vuln-details">
                  <div className="vuln-type">{vuln.type}</div>
                  <div className="vuln-endpoint">{vuln.endpoint}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// === Reports & Help (unchanged) ===
const ReportsAnalytics = () => (
  <div className="reports-analytics">
    <h1>Security Reports & Analytics</h1>
    <div className="reports-grid">
      <div className="report-card">
        <FaChartBar className="report-icon" />
        <h3>Vulnerability Trends</h3>
        <p>Track security issues over time</p>
      </div>
      <div className="report-card">
        <FaShieldAlt className="report-icon" />
        <h3>Security Score</h3>
        <p>Overall security assessment</p>
      </div>
      <div className="report-card">
        <FaNetworkWired className="report-icon" />
        <h3>Network Map</h3>
        <p>Visualize your network topology</p>
      </div>
      <div className="report-card">
        <FaBug className="report-icon" />
        <h3>Threat Intelligence</h3>
        <p>Latest security threats</p>
      </div>
    </div>
  </div>
);

const HelpSupport = () => (
  <div className="help-support">
    <h1>Help & Support</h1>
    <div className="help-sections">
      <div className="help-section">
        <h3>Getting Started</h3>
        <p>Learn how to use the Telsem security platform</p>
      </div>
      <div className="help-section">
        <h3>Scan Types</h3>
        <ul>
          <li><strong>Comprehensive Scan:</strong> Full security assessment</li>
          <li><strong>API Security Scan:</strong> Test API endpoints</li>
          <li><strong>Network Scan:</strong> Discover network assets</li>
          <li><strong>Subdomain Discovery:</strong> Find all subdomains</li>
        </ul>
      </div>
    </div>
  </div>
);

export default Dashboard;
