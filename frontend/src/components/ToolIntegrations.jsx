import React, { useState, useEffect } from 'react';
import './ToolIntegrations.css';

const ToolIntegrations = () => {
  const [activeTab, setActiveTab] = useState('connected');
  const [integrations, setIntegrations] = useState([]);
  const [apiKeys, setApiKeys] = useState({});
  const [testResults, setTestResults] = useState({});
  const [loading, setLoading] = useState({});

  // Available security tools for integration
  const availableTools = [
    {
      id: 'nmap',
      name: 'Nmap',
      description: 'Network discovery and security auditing',
      category: 'network',
      status: 'connected',
      icon: '🔍',
      apiRequired: false,
      config: { host: '', ports: '1-1000', timing: 'T4' }
    },
    {
      id: 'sqlmap',
      name: 'sqlmap',
      description: 'Automatic SQL injection and database takeover tool',
      category: 'web',
      status: 'connected',
      icon: '🗃️',
      apiRequired: false,
      config: { url: '', level: '1', risk: '1' }
    },
    {
      id: 'metasploit',
      name: 'Metasploit',
      description: 'Penetration testing framework',
      category: 'exploitation',
      status: 'disconnected',
      icon: '⚡',
      apiRequired: true,
      config: { host: '127.0.0.1', port: '55553' }
    },
    {
      id: 'shodan',
      name: 'Shodan',
      description: 'Search engine for Internet-connected devices',
      category: 'reconnaissance',
      status: 'disconnected',
      icon: '🌐',
      apiRequired: true,
      config: { apiKey: '' }
    },
    {
      id: 'virustotal',
      name: 'VirusTotal',
      description: 'Analyze suspicious files and URLs',
      category: 'malware',
      status: 'disconnected',
      icon: '🦠',
      apiRequired: true,
      config: { apiKey: '' }
    },
    {
      id: 'nessus',
      name: 'Nessus',
      description: 'Vulnerability scanner',
      category: 'vulnerability',
      status: 'disconnected',
      icon: '📊',
      apiRequired: true,
      config: { host: '', port: '8834', accessKey: '', secretKey: '' }
    },
    {
      id: 'burpsuite',
      name: 'Burp Suite',
      description: 'Web application security testing',
      category: 'web',
      status: 'disconnected',
      icon: '🕷️',
      apiRequired: true,
      config: { host: '127.0.0.1', port: '8080' }
    },
    {
      id: 'wireshark',
      name: 'Wireshark',
      description: 'Network protocol analyzer',
      category: 'network',
      status: 'available',
      icon: '📡',
      apiRequired: false,
      config: { interface: 'eth0', filter: '' }
    },
    {
      id: 'openvas',
      name: 'OpenVAS',
      description: 'Open source vulnerability scanner',
      category: 'vulnerability',
      status: 'available',
      icon: '🔓',
      apiRequired: true,
      config: { host: '', port: '9392', username: '', password: '' }
    }
  ];

  useEffect(() => {
    // Load saved integrations and API keys
    const savedIntegrations = JSON.parse(localStorage.getItem('security-integrations') || '[]');
    const savedApiKeys = JSON.parse(localStorage.getItem('security-api-keys') || '{}');
    
    setIntegrations(savedIntegrations.length ? savedIntegrations : availableTools);
    setApiKeys(savedApiKeys);
  }, []);

  const handleConnect = async (toolId) => {
    setLoading(prev => ({ ...prev, [toolId]: true }));
    
    // Simulate API connection
    setTimeout(() => {
      const updatedIntegrations = integrations.map(tool =>
        tool.id === toolId ? { ...tool, status: 'connected' } : tool
      );
      
      setIntegrations(updatedIntegrations);
      localStorage.setItem('security-integrations', JSON.stringify(updatedIntegrations));
      setLoading(prev => ({ ...prev, [toolId]: false }));
      
      // Show success message
      const tool = availableTools.find(t => t.id === toolId);
      alert(`Successfully connected to ${tool.name}`);
    }, 2000);
  };

  const handleDisconnect = (toolId) => {
    const updatedIntegrations = integrations.map(tool =>
      tool.id === toolId ? { ...tool, status: 'disconnected' } : tool
    );
    
    setIntegrations(updatedIntegrations);
    localStorage.setItem('security-integrations', JSON.stringify(updatedIntegrations));
  };

  const handleApiKeyUpdate = (toolId, key) => {
    const updatedApiKeys = { ...apiKeys, [toolId]: key };
    setApiKeys(updatedApiKeys);
    localStorage.setItem('security-api-keys', JSON.stringify(updatedApiKeys));
  };

  const handleTestTool = async (toolId) => {
    setLoading(prev => ({ ...prev, [toolId]: true }));
    
    // Simulate tool testing
    setTimeout(() => {
      const tool = integrations.find(t => t.id === toolId);
      const success = Math.random() > 0.3; // 70% success rate for demo
      
      setTestResults(prev => ({
        ...prev,
        [toolId]: {
          success,
          message: success ? 'Tool is working correctly' : 'Tool test failed - check configuration',
          timestamp: new Date().toISOString()
        }
      }));
      
      setLoading(prev => ({ ...prev, [toolId]: false }));
    }, 3000);
  };

  const handleQuickScan = async (toolId, target) => {
    setLoading(prev => ({ ...prev, [`scan-${toolId}`]: true }));
    
    // Simulate scan execution
    setTimeout(() => {
      const mockResults = {
        nmap: {
          openPorts: ['22/tcp', '80/tcp', '443/tcp'],
          services: ['SSH', 'HTTP', 'HTTPS'],
          os: 'Linux 3.x',
          completed: true
        },
        sqlmap: {
          vulnerabilities: ['SQL injection in login form'],
          risk: 'High',
          completed: true
        },
        shodan: {
          devices: 5,
          services: ['HTTP', 'SSH', 'MySQL'],
          locations: ['US', 'DE', 'JP'],
          completed: true
        }
      };
      
      alert(`Scan completed with ${toolId}:\n${JSON.stringify(mockResults[toolId] || { completed: true }, null, 2)}`);
      setLoading(prev => ({ ...prev, [`scan-${toolId}`]: false }));
    }, 4000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return '#00aa00';
      case 'disconnected': return '#ff4444';
      case 'available': return '#ffaa00';
      default: return '#666666';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'network': return '#0088ff';
      case 'web': return '#ff4444';
      case 'exploitation': return '#ff00ff';
      case 'reconnaissance': return '#00aa00';
      case 'malware': return '#ffaa00';
      case 'vulnerability': return '#ff4444';
      default: return '#666666';
    }
  };

  const filteredIntegrations = integrations.filter(tool => {
    switch (activeTab) {
      case 'connected': return tool.status === 'connected';
      case 'disconnected': return tool.status === 'disconnected';
      case 'available': return tool.status === 'available';
      default: return true;
    }
  });

  return (
    <div className="tool-integrations">
      <div className="integrations-header">
        <h2>Security Tool Integrations</h2>
        <p>Connect and automate your favorite security tools with our platform</p>
      </div>

      {/* Integration Stats */}
      <div className="integration-stats">
        <div className="stat-card">
          <div className="stat-icon">🔗</div>
          <div className="stat-content">
            <h3>{integrations.filter(t => t.status === 'connected').length}</h3>
            <p>Connected Tools</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-content">
            <h3>12</h3>
            <p>Scans This Week</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🛡️</div>
          <div className="stat-content">
            <h3>8</h3>
            <p>Active Integrations</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-content">
            <h3>94%</h3>
            <p>Success Rate</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="integrations-nav">
        <button 
          className={`nav-btn ${activeTab === 'connected' ? 'active' : ''}`}
          onClick={() => setActiveTab('connected')}
        >
          🔗 Connected ({integrations.filter(t => t.status === 'connected').length})
        </button>
        <button 
          className={`nav-btn ${activeTab === 'disconnected' ? 'active' : ''}`}
          onClick={() => setActiveTab('disconnected')}
        >
          🔌 Disconnected ({integrations.filter(t => t.status === 'disconnected').length})
        </button>
        <button 
          className={`nav-btn ${activeTab === 'available' ? 'active' : ''}`}
          onClick={() => setActiveTab('available')}
        >
          📦 Available ({integrations.filter(t => t.status === 'available').length})
        </button>
        <button 
          className={`nav-btn ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          🛠️ All Tools ({integrations.length})
        </button>
      </div>

      {/* Tools Grid */}
      <div className="tools-grid">
        {filteredIntegrations.map(tool => (
          <div key={tool.id} className="tool-card">
            <div className="tool-header">
              <div className="tool-info">
                <div className="tool-icon">{tool.icon}</div>
                <div className="tool-details">
                  <h4>{tool.name}</h4>
                  <span 
                    className="category-badge"
                    style={{ backgroundColor: getCategoryColor(tool.category) }}
                  >
                    {tool.category}
                  </span>
                </div>
              </div>
              <div className="tool-status">
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(tool.status) }}
                >
                  {tool.status}
                </span>
              </div>
            </div>

            <p className="tool-description">{tool.description}</p>

            {/* API Key Input for tools that require it */}
            {tool.apiRequired && (
              <div className="api-key-section">
                <label>API Key:</label>
                <div className="api-input-group">
                  <input
                    type="password"
                    placeholder="Enter your API key"
                    value={apiKeys[tool.id] || ''}
                    onChange={(e) => handleApiKeyUpdate(tool.id, e.target.value)}
                    className="api-key-input"
                  />
                  {apiKeys[tool.id] && (
                    <span className="key-status valid">✓</span>
                  )}
                </div>
              </div>
            )}

            {/* Configuration Options */}
            <div className="tool-config">
              <h5>Configuration</h5>
              {Object.entries(tool.config).map(([key, value]) => (
                <div key={key} className="config-field">
                  <label>{key}:</label>
                  <input
                    type="text"
                    placeholder={value}
                    className="config-input"
                  />
                </div>
              ))}
            </div>

            {/* Test Results */}
            {testResults[tool.id] && (
              <div className={`test-result ${testResults[tool.id].success ? 'success' : 'error'}`}>
                <strong>Test Result:</strong> {testResults[tool.id].message}
              </div>
            )}

            {/* Action Buttons */}
            <div className="tool-actions">
              {tool.status === 'connected' ? (
                <>
                  <button 
                    className="action-btn test"
                    onClick={() => handleTestTool(tool.id)}
                    disabled={loading[tool.id]}
                  >
                    {loading[tool.id] ? 'Testing...' : 'Test Connection'}
                  </button>
                  
                  {['nmap', 'sqlmap', 'shodan'].includes(tool.id) && (
                    <button 
                      className="action-btn scan"
                      onClick={() => {
                        const target = prompt('Enter target for scan:');
                        if (target) handleQuickScan(tool.id, target);
                      }}
                      disabled={loading[`scan-${tool.id}`]}
                    >
                      {loading[`scan-${tool.id}`] ? 'Scanning...' : 'Quick Scan'}
                    </button>
                  )}
                  
                  <button 
                    className="action-btn disconnect"
                    onClick={() => handleDisconnect(tool.id)}
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button 
                  className="action-btn connect"
                  onClick={() => handleConnect(tool.id)}
                  disabled={loading[tool.id]}
                >
                  {loading[tool.id] ? 'Connecting...' : 'Connect Tool'}
                </button>
              )}
            </div>

            {/* Quick Actions Menu */}
            {tool.status === 'connected' && (
              <div className="quick-actions">
                <h5>Quick Actions</h5>
                <div className="action-buttons">
                  {tool.id === 'nmap' && (
                    <>
                      <button className="quick-btn">Port Scan</button>
                      <button className="quick-btn">OS Detection</button>
                      <button className="quick-btn">Service Scan</button>
                    </>
                  )}
                  {tool.id === 'sqlmap' && (
                    <>
                      <button className="quick-btn">SQLi Test</button>
                      <button className="quick-btn">DB Enumeration</button>
                    </>
                  )}
                  {tool.id === 'shodan' && (
                    <>
                      <button className="quick-btn">IP Lookup</button>
                      <button className="quick-btn">Service Search</button>
                    </>
                  )}
                  {tool.id === 'virustotal' && (
                    <>
                      <button className="quick-btn">File Scan</button>
                      <button className="quick-btn">URL Analysis</button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* API Documentation Section */}
      <div className="api-docs-section">
        <h3>API Integration Guide</h3>
        <div className="docs-grid">
          <div className="doc-card">
            <h4>REST API Endpoints</h4>
            <div className="endpoint-list">
              <div className="endpoint">
                <code>POST /api/v1/scan/nmap</code>
                <span>Execute Nmap scan</span>
              </div>
              <div className="endpoint">
                <code>GET /api/v1/results/{'{scan_id}'}</code>
                <span>Retrieve scan results</span>
              </div>
              <div className="endpoint">
                <code>POST /api/v1/integration/test</code>
                <span>Test tool connection</span>
              </div>
            </div>
          </div>

          <div className="doc-card">
            <h4>Webhook Configuration</h4>
            <div className="webhook-info">
              <p>Receive real-time notifications for:</p>
              <ul>
                <li>Scan completion</li>
                <li>Critical vulnerabilities</li>
                <li>Tool status changes</li>
              </ul>
              <div className="webhook-url">
                <code>https://your-platform.com/webhooks/security</code>
              </div>
            </div>
          </div>

          <div className="doc-card">
            <h4>Authentication</h4>
            <div className="auth-info">
              <p>Use your API key in request headers:</p>
              <code>Authorization: Bearer YOUR_API_KEY</code>
              <div className="key-management">
                <button className="action-btn generate">Generate API Key</button>
                <button className="action-btn view">View Documentation</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="recent-activity">
        <h3>Integration Activity</h3>
        <div className="activity-list">
          <div className="activity-item">
            <div className="activity-icon">🔍</div>
            <div className="activity-content">
              <strong>Nmap scan</strong> completed on 192.168.1.1
              <span className="activity-time">2 minutes ago</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">🛡️</div>
            <div className="activity-content">
              <strong>VirusTotal</strong> integration connected
              <span className="activity-time">1 hour ago</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">⚡</div>
            <div className="activity-content">
              <strong>sqlmap</strong> detected SQL injection vulnerability
              <span className="activity-time">3 hours ago</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">🌐</div>
            <div className="activity-content">
              <strong>Shodan</strong> scan found 15 open devices
              <span className="activity-time">5 hours ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ToolIntegrations;