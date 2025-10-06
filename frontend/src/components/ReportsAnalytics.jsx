import React, { useState, useEffect } from 'react';
import './ReportsAnalytics.css';

const ReportsAnalytics = () => {
  const [activeReport, setActiveReport] = useState('dashboard');
  const [timeRange, setTimeRange] = useState('7d');
  const [reports, setReports] = useState([]);
  const [exportLoading, setExportLoading] = useState(false);

  // Mock data for demonstration
  const mockData = {
    vulnerabilities: [
      { type: 'SQL Injection', count: 45, severity: 'High', trend: 'up' },
      { type: 'XSS', count: 32, severity: 'Medium', trend: 'down' },
      { type: 'CSRF', count: 18, severity: 'Medium', trend: 'stable' },
      { type: 'Broken Auth', count: 12, severity: 'High', trend: 'up' },
      { type: 'Security Misconfig', count: 28, severity: 'Low', trend: 'stable' }
    ],
    scanHistory: [
      { date: '2024-01-15', target: 'https://app.example.com', issues: 15, status: 'Completed' },
      { date: '2024-01-14', target: 'https://api.example.com', issues: 8, status: 'Completed' },
      { date: '2024-01-13', target: 'https://admin.example.com', issues: 23, status: 'Completed' },
      { date: '2024-01-12', target: 'https://test.example.com', issues: 5, status: 'Failed' },
      { date: '2024-01-11', target: 'https://dev.example.com', issues: 12, status: 'Completed' }
    ],
    severityDistribution: {
      high: 25,
      medium: 45,
      low: 30
    },
    trendData: {
      labels: ['Jan 08', 'Jan 09', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14', 'Jan 15'],
      vulnerabilities: [45, 38, 42, 35, 28, 32, 30, 25],
      scans: [8, 12, 10, 15, 18, 20, 22, 25]
    }
  };

  useEffect(() => {
    // Simulate loading reports
    const loadReports = () => {
      const mockReports = [
        {
          id: 1,
          title: 'Web Application Security Assessment',
          date: '2024-01-15',
          type: 'Comprehensive Scan',
          target: 'https://app.example.com',
          issues: 15,
          status: 'completed'
        },
        {
          id: 2,
          title: 'API Security Review',
          date: '2024-01-14',
          type: 'API Scan',
          target: 'https://api.example.com',
          issues: 8,
          status: 'completed'
        },
        {
          id: 3,
          title: 'Network Infrastructure Scan',
          date: '2024-01-13',
          type: 'Network Scan',
          target: '192.168.1.0/24',
          issues: 23,
          status: 'completed'
        }
      ];
      setReports(mockReports);
    };

    loadReports();
  }, []);

  const handleExport = async (format, reportId = null) => {
    setExportLoading(true);
    
    // Simulate export process
    setTimeout(() => {
      alert(`${format.toUpperCase()} export ${reportId ? `for report ${reportId}` : 'of all reports'} completed!`);
      setExportLoading(false);
    }, 2000);
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up': return '📈';
      case 'down': return '📉';
      default: return '➡️';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity.toLowerCase()) {
      case 'high': return '#ff4444';
      case 'medium': return '#ffaa00';
      case 'low': return '#00aa00';
      default: return '#666666';
    }
  };

  return (
    <div className="reports-analytics">
      <div className="reports-header">
        <h2>Reports & Analytics</h2>
        <p>Comprehensive security insights and exportable reports</p>
      </div>

      {/* Time Range Filter */}
      <div className="filters-section">
        <div className="time-filter">
          <label>Time Range:</label>
          <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
        
        <div className="export-actions">
          <button 
            onClick={() => handleExport('pdf')}
            disabled={exportLoading}
            className="export-btn"
          >
            {exportLoading ? 'Exporting...' : 'Export PDF'}
          </button>
          <button 
            onClick={() => handleExport('csv')}
            disabled={exportLoading}
            className="export-btn"
          >
            {exportLoading ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="reports-nav">
        <button 
          className={`nav-btn ${activeReport === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveReport('dashboard')}
        >
          📊 Dashboard
        </button>
        <button 
          className={`nav-btn ${activeReport === 'vulnerabilities' ? 'active' : ''}`}
          onClick={() => setActiveReport('vulnerabilities')}
        >
          🎯 Vulnerabilities
        </button>
        <button 
          className={`nav-btn ${activeReport === 'scans' ? 'active' : ''}`}
          onClick={() => setActiveReport('scans')}
        >
          🔍 Scan History
        </button>
        <button 
          className={`nav-btn ${activeReport === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveReport('reports')}
        >
          📋 Generated Reports
        </button>
      </div>

      {/* Dashboard View */}
      {activeReport === 'dashboard' && (
        <div className="dashboard-view">
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card total-scans">
              <div className="card-icon">🔍</div>
              <div className="card-content">
                <h3>128</h3>
                <p>Total Scans</p>
              </div>
            </div>
            
            <div className="summary-card critical-issues">
              <div className="card-icon">🚨</div>
              <div className="card-content">
                <h3>25</h3>
                <p>Critical Issues</p>
              </div>
            </div>
            
            <div className="summary-card resolved">
              <div className="card-icon">✅</div>
              <div className="card-content">
                <h3>89</h3>
                <p>Resolved</p>
              </div>
            </div>
            
            <div className="summary-card success-rate">
              <div className="card-icon">📈</div>
              <div className="card-content">
                <h3>94%</h3>
                <p>Success Rate</p>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="charts-grid">
            {/* Severity Distribution */}
            <div className="chart-card">
              <h4>Vulnerability Severity Distribution</h4>
              <div className="severity-chart">
                {Object.entries(mockData.severityDistribution).map(([severity, percentage]) => (
                  <div key={severity} className="severity-bar">
                    <div className="bar-label">
                      <span>{severity.toUpperCase()}</span>
                      <span>{percentage}%</span>
                    </div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: getSeverityColor(severity)
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trend Chart */}
            <div className="chart-card">
              <h4>Vulnerability Trends</h4>
              <div className="trend-chart">
                <div className="chart-lines">
                  {mockData.trendData.vulnerabilities.map((value, index) => (
                    <div 
                      key={index}
                      className="data-point"
                      style={{ 
                        height: `${(value / 50) * 100}%`,
                        left: `${(index / (mockData.trendData.labels.length - 1)) * 100}%`
                      }}
                      title={`${value} vulnerabilities`}
                    ></div>
                  ))}
                </div>
                <div className="chart-labels">
                  {mockData.trendData.labels.map((label, index) => (
                    <span key={index} className="chart-label">{label}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="recent-activity">
            <h4>Recent Scan Activity</h4>
            <div className="activity-list">
              {mockData.scanHistory.slice(0, 5).map((scan, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-info">
                    <strong>{scan.target}</strong>
                    <span>{scan.date}</span>
                  </div>
                  <div className="activity-status">
                    <span className={`status-badge ${scan.status.toLowerCase()}`}>
                      {scan.status}
                    </span>
                    <span className="issues-count">{scan.issues} issues</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vulnerabilities View */}
      {activeReport === 'vulnerabilities' && (
        <div className="vulnerabilities-view">
          <div className="view-header">
            <h3>Vulnerability Analysis</h3>
            <button className="filter-btn">🔧 Filter & Sort</button>
          </div>

          <div className="vulnerabilities-grid">
            {mockData.vulnerabilities.map((vuln, index) => (
              <div key={index} className="vuln-card">
                <div className="vuln-header">
                  <h4>{vuln.type}</h4>
                  <div className="vuln-meta">
                    <span 
                      className="severity-badge"
                      style={{ backgroundColor: getSeverityColor(vuln.severity) }}
                    >
                      {vuln.severity}
                    </span>
                    <span className="trend-indicator">
                      {getTrendIcon(vuln.trend)}
                    </span>
                  </div>
                </div>
                <div className="vuln-count">
                  <span className="count">{vuln.count}</span>
                  <span className="label">instances found</span>
                </div>
                <div className="vuln-actions">
                  <button className="action-btn view">View Details</button>
                  <button className="action-btn export">Export</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scan History View */}
      {activeReport === 'scans' && (
        <div className="scans-view">
          <div className="view-header">
            <h3>Scan History</h3>
            <button className="filter-btn">🔧 Filter Scans</button>
          </div>

          <div className="scans-table">
            <div className="table-header">
              <span>Date</span>
              <span>Target</span>
              <span>Type</span>
              <span>Issues</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {mockData.scanHistory.map((scan, index) => (
              <div key={index} className="table-row">
                <span>{scan.date}</span>
                <span className="target-url">{scan.target}</span>
                <span>Web App Scan</span>
                <span className={`issues-count ${scan.issues > 10 ? 'high' : scan.issues > 5 ? 'medium' : 'low'}`}>
                  {scan.issues}
                </span>
                <span className={`status ${scan.status.toLowerCase()}`}>
                  {scan.status}
                </span>
                <div className="action-buttons">
                  <button className="icon-btn" title="View Report">👁️</button>
                  <button className="icon-btn" title="Export">📤</button>
                  <button className="icon-btn" title="Delete">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generated Reports View */}
      {activeReport === 'reports' && (
        <div className="reports-view">
          <div className="view-header">
            <h3>Generated Reports</h3>
            <button className="generate-btn">+ Generate New Report</button>
          </div>

          <div className="reports-list">
            {reports.map(report => (
              <div key={report.id} className="report-card">
                <div className="report-info">
                  <h4>{report.title}</h4>
                  <div className="report-meta">
                    <span>📅 {report.date}</span>
                    <span>🎯 {report.target}</span>
                    <span>📊 {report.type}</span>
                  </div>
                  <div className="report-stats">
                    <span className={`issues-badge ${report.issues > 10 ? 'high' : 'medium'}`}>
                      {report.issues} Issues
                    </span>
                    <span className={`status ${report.status}`}>
                      {report.status}
                    </span>
                  </div>
                </div>
                <div className="report-actions">
                  <button 
                    onClick={() => handleExport('pdf', report.id)}
                    className="action-btn primary"
                  >
                    📄 PDF
                  </button>
                  <button 
                    onClick={() => handleExport('csv', report.id)}
                    className="action-btn secondary"
                  >
                    📊 CSV
                  </button>
                  <button className="action-btn view">
                    👁️ View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsAnalytics;