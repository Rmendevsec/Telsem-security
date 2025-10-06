import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import VulnerabilityScanner from '../components/VulnerabilityScanner';
import ReportsAnalytics from '../components/ReportsAnalytics';
import ProjectManagement from '../components/ProjectManagement';
import ToolIntegrations from '../components/ToolIntegrations';
import NotificationsAlerts from '../components/NotificationsAlerts';

const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentScans, setRecentScans] = useState([]);
  const [activeVulnerabilities, setActiveVulnerabilities] = useState([]);
  const [systemStatus, setSystemStatus] = useState({});
  const [darkMode, setDarkMode] = useState(true);

  // Mock data initialization
  useEffect(() => {
    const mockStats = {
      totalScans: 128,
      criticalIssues: 12,
      resolvedIssues: 89,
      successRate: 94,
      activeProjects: 8,
      teamMembers: 15,
      uptime: 99.8,
      responseTime: '2.3s'
    };

    const mockRecentScans = [
      {
        id: 1,
        name: 'Web App Security Scan',
        target: 'https://app.example.com',
        status: 'completed',
        issues: 5,
        duration: '45m',
        timestamp: new Date(Date.now() - 30 * 60000).toISOString()
      },
      {
        id: 2,
        name: 'Network Infrastructure',
        target: '192.168.1.0/24',
        status: 'in-progress',
        issues: 0,
        duration: '12m',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString()
      },
      {
        id: 3,
        name: 'API Security Assessment',
        target: 'https://api.example.com',
        status: 'completed',
        issues: 2,
        duration: '28m',
        timestamp: new Date(Date.now() - 2 * 3600000).toISOString()
      },
      {
        id: 4,
        name: 'Mobile App Testing',
        target: 'com.example.app',
        status: 'failed',
        issues: 0,
        duration: '5m',
        timestamp: new Date(Date.now() - 5 * 3600000).toISOString()
      }
    ];

    const mockVulnerabilities = [
      {
        id: 1,
        title: 'SQL Injection',
        severity: 'critical',
        target: 'Login Endpoint',
        discovered: '2 hours ago',
        status: 'open'
      },
      {
        id: 2,
        title: 'XSS Vulnerability',
        severity: 'high',
        target: 'Search Function',
        discovered: '5 hours ago',
        status: 'in-progress'
      },
      {
        id: 3,
        title: 'CORS Misconfiguration',
        severity: 'medium',
        target: 'API Gateway',
        discovered: '1 day ago',
        status: 'open'
      },
      {
        id: 4,
        title: 'Information Disclosure',
        severity: 'low',
        target: 'Error Pages',
        discovered: '2 days ago',
        status: 'resolved'
      }
    ];

    const mockSystemStatus = {
      scanner: { status: 'online', lastCheck: '2 min ago' },
      database: { status: 'online', lastCheck: '1 min ago' },
      api: { status: 'online', lastCheck: '30 sec ago' },
      notifications: { status: 'degraded', lastCheck: '5 min ago' }
    };

    setStats(mockStats);
    setRecentScans(mockRecentScans);
    setActiveVulnerabilities(mockVulnerabilities);
    setSystemStatus(mockSystemStatus);
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#00aa00';
      case 'in-progress': return '#ffaa00';
      case 'failed': return '#ff4444';
      case 'online': return '#00aa00';
      case 'degraded': return '#ffaa00';
      case 'offline': return '#ff4444';
      default: return '#666666';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#ff0000';
      case 'high': return '#ff4444';
      case 'medium': return '#ffaa00';
      case 'low': return '#00aa00';
      default: return '#666666';
    }
  };

  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = now - time;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const quickActions = [
    { icon: '🔍', label: 'Quick Scan', action: () => alert('Starting quick scan...') },
    { icon: '📊', label: 'New Report', action: () => alert('Creating new report...') },
    { icon: '🛡️', label: 'Security Check', action: () => alert('Running security check...') },
    { icon: '🔔', label: 'View Alerts', action: () => alert('Showing alerts...') },
    { icon: '📋', label: 'Create Project', action: () => alert('Creating new project...') },
    { icon: '⚙️', label: 'Settings', action: () => alert('Opening settings...') }
  ];

  return (
    <div className={`dashboard ${darkMode ? 'dark' : 'light'}`}>
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>Security Dashboard</h1>
          <p>Real-time overview of your security posture</p>
        </div>
        <div className="header-actions">
          <div className="theme-toggle">
            <button 
              className={`theme-btn ${darkMode ? 'active' : ''}`}
              onClick={() => setDarkMode(true)}
            >
              🌙
            </button>
            <button 
              className={`theme-btn ${!darkMode ? 'active' : ''}`}
              onClick={() => setDarkMode(false)}
            >
              ☀️
            </button>
          </div>
          <div className="search-bar">
            <input type="text" placeholder="Search scans, projects, vulnerabilities..." />
            <button className="search-btn">🔍</button>
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Overview Cards */}
        <div className="overview-cards">
          <div className="stat-card total-scans">
            <div className="card-icon">🔍</div>
            <div className="card-content">
              <h3>{stats.totalScans}</h3>
              <p>Total Scans</p>
              <span className="trend positive">+12% this week</span>
            </div>
          </div>

          <div className="stat-card critical-issues">
            <div className="card-icon">🚨</div>
            <div className="card-content">
              <h3>{stats.criticalIssues}</h3>
              <p>Critical Issues</p>
              <span className="trend negative">-5% this week</span>
            </div>
          </div>

          <div className="stat-card resolved">
            <div className="card-icon">✅</div>
            <div className="card-content">
              <h3>{stats.resolvedIssues}</h3>
              <p>Resolved</p>
              <span className="trend positive">+8% this week</span>
            </div>
          </div>

          <div className="stat-card success-rate">
            <div className="card-icon">📈</div>
            <div className="card-content">
              <h3>{stats.successRate}%</h3>
              <p>Success Rate</p>
              <span className="trend positive">+2% this week</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions-section">
          <h3>Quick Actions</h3>
          <div className="actions-grid">
            {quickActions.map((action, index) => (
              <button
                key={index}
                className="action-card"
                onClick={action.action}
              >
                <div className="action-icon">{action.icon}</div>
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Scans */}
        <div className="recent-scans">
          <div className="section-header">
            <h3>Recent Scans</h3>
            <button className="view-all-btn">View All →</button>
          </div>
          <div className="scans-list">
            {recentScans.map(scan => (
              <div key={scan.id} className="scan-item">
                <div className="scan-info">
                  <h4>{scan.name}</h4>
                  <p className="scan-target">{scan.target}</p>
                  <div className="scan-meta">
                    <span>{getTimeAgo(scan.timestamp)}</span>
                    <span>•</span>
                    <span>{scan.duration}</span>
                    {scan.issues > 0 && (
                      <>
                        <span>•</span>
                        <span className="issues-count">{scan.issues} issues</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="scan-status">
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(scan.status) }}
                  >
                    {scan.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Vulnerabilities */}
        <div className="active-vulnerabilities">
          <div className="section-header">
            <h3>Active Vulnerabilities</h3>
            <button className="view-all-btn">View All →</button>
          </div>
          <div className="vulnerabilities-list">
            {activeVulnerabilities.map(vuln => (
              <div key={vuln.id} className="vulnerability-item">
                <div className="vuln-severity">
                  <div 
                    className="severity-dot"
                    style={{ backgroundColor: getSeverityColor(vuln.severity) }}
                  ></div>
                </div>
                <div className="vuln-info">
                  <h4>{vuln.title}</h4>
                  <p className="vuln-target">{vuln.target}</p>
                  <span className="discovered">Discovered {vuln.discovered}</span>
                </div>
                <div className="vuln-status">
                  <span className={`status ${vuln.status}`}>{vuln.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Status */}
        <div className="system-status">
          <h3>System Status</h3>
          <div className="status-grid">
            {Object.entries(systemStatus).map(([service, info]) => (
              <div key={service} className="status-item">
                <div className="service-info">
                  <span className="service-name">{service}</span>
                  <span className="last-check">{info.lastCheck}</span>
                </div>
                <div className="status-indicator">
                  <div 
                    className="status-dot"
                    style={{ backgroundColor: getStatusColor(info.status) }}
                  ></div>
                  <span className="status-text">{info.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="performance-metrics">
          <h3>Performance Metrics</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-value">{stats.uptime}%</div>
              <div className="metric-label">Uptime</div>
              <div className="metric-trend positive">+0.2%</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">{stats.responseTime}</div>
              <div className="metric-label">Avg Response</div>
              <div className="metric-trend negative">-0.3s</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">{stats.activeProjects}</div>
              <div className="metric-label">Active Projects</div>
              <div className="metric-trend positive">+2</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">{stats.teamMembers}</div>
              <div className="metric-label">Team Members</div>
              <div className="metric-trend stable">0</div>
            </div>
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="activity-timeline">
          <h3>Recent Activity</h3>
          <div className="timeline">
            <div className="timeline-item">
              <div className="timeline-marker"></div>
              <div className="timeline-content">
                <strong>SQL Injection scan</strong> completed
                <span className="timeline-time">2 minutes ago</span>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-marker"></div>
              <div className="timeline-content">
                <strong>New vulnerability</strong> detected in API endpoint
                <span className="timeline-time">15 minutes ago</span>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-marker"></div>
              <div className="timeline-content">
                <strong>Security report</strong> generated for Project Alpha
                <span className="timeline-time">1 hour ago</span>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-marker"></div>
              <div className="timeline-content">
                <strong>System backup</strong> completed successfully
                <span className="timeline-time">3 hours ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
<VulnerabilityScanner />
<ReportsAnalytics />
<ProjectManagement />
<ToolIntegrations />
<NotificationsAlerts />
    </div>
  );
};

export default Dashboard;