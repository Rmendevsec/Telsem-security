import React, { useState, useEffect } from 'react';
import './NotificationsAlerts.css';

const NotificationsAlerts = () => {
  const [activeTab, setActiveTab] = useState('alerts');
  const [notifications, setNotifications] = useState([]);
  const [alertRules, setAlertRules] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [newRule, setNewRule] = useState({
    name: '',
    type: 'vulnerability',
    severity: 'medium',
    condition: 'equals',
    value: '',
    action: 'email',
    enabled: true
  });
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [testMessage, setTestMessage] = useState('');

  // Mock data initialization
  useEffect(() => {
    const mockNotifications = [
      {
        id: 1,
        type: 'critical',
        title: 'Critical Vulnerability Detected',
        message: 'SQL injection vulnerability found in login endpoint',
        source: 'sqlmap',
        timestamp: new Date(Date.now() - 5 * 60000).toISOString(), // 5 minutes ago
        read: false,
        metadata: {
          target: 'https://app.example.com/login',
          severity: 'critical',
          confidence: 95
        }
      },
      {
        id: 2,
        type: 'warning',
        title: 'Unusual Login Activity',
        message: 'Multiple failed login attempts from IP 192.168.1.100',
        source: 'auth-system',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(), // 15 minutes ago
        read: false,
        metadata: {
          ip: '192.168.1.100',
          attempts: 12,
          location: 'Unknown'
        }
      },
      {
        id: 3,
        type: 'info',
        title: 'Scan Completed',
        message: 'Nmap scan finished for 192.168.1.0/24',
        source: 'nmap',
        timestamp: new Date(Date.now() - 2 * 3600000).toISOString(), // 2 hours ago
        read: true,
        metadata: {
          target: '192.168.1.0/24',
          hosts: 45,
          openPorts: 128
        }
      },
      {
        id: 4,
        type: 'success',
        title: 'Integration Connected',
        message: 'Shodan API integration established successfully',
        source: 'shodan',
        timestamp: new Date(Date.now() - 4 * 3600000).toISOString(), // 4 hours ago
        read: true,
        metadata: {
          apiCalls: 150,
          rateLimit: 1000
        }
      },
      {
        id: 5,
        type: 'critical',
        title: 'DDoS Attack Detected',
        message: 'Unusual traffic patterns detected from multiple IPs',
        source: 'network-monitor',
        timestamp: new Date(Date.now() - 1 * 3600000).toISOString(), // 1 hour ago
        read: false,
        metadata: {
          requests: '2500/min',
          sourceIPs: 45,
          target: 'https://api.example.com'
        }
      }
    ];

    const mockAlertRules = [
      {
        id: 1,
        name: 'Critical Vulnerabilities',
        type: 'vulnerability',
        severity: 'critical',
        condition: 'severity >= high',
        actions: ['email', 'slack'],
        enabled: true,
        lastTriggered: '2024-01-15T10:30:00Z',
        triggerCount: 12
      },
      {
        id: 2,
        name: 'Failed Login Alerts',
        type: 'authentication',
        severity: 'medium',
        condition: 'failed_attempts > 5',
        actions: ['email'],
        enabled: true,
        lastTriggered: '2024-01-15T09:15:00Z',
        triggerCount: 8
      },
      {
        id: 3,
        name: 'Port Scan Detection',
        type: 'network',
        severity: 'high',
        condition: 'port_scan_detected = true',
        actions: ['email', 'slack', 'webhook'],
        enabled: true,
        lastTriggered: '2024-01-14T16:45:00Z',
        triggerCount: 3
      },
      {
        id: 4,
        name: 'API Rate Limit',
        type: 'api',
        severity: 'low',
        condition: 'api_calls > 1000',
        actions: ['slack'],
        enabled: false,
        lastTriggered: '2024-01-13T14:20:00Z',
        triggerCount: 0
      }
    ];

    const mockIntegrations = [
      {
        id: 'email',
        name: 'Email',
        type: 'notification',
        status: 'connected',
        config: { recipients: 'admin@example.com' }
      },
      {
        id: 'slack',
        name: 'Slack',
        type: 'notification',
        status: 'connected',
        config: { channel: '#security-alerts' }
      },
      {
        id: 'webhook',
        name: 'Webhook',
        type: 'notification',
        status: 'connected',
        config: { url: 'https://hooks.example.com/security' }
      },
      {
        id: 'telegram',
        name: 'Telegram',
        type: 'notification',
        status: 'disconnected',
        config: { chatId: '' }
      },
      {
        id: 'discord',
        name: 'Discord',
        type: 'notification',
        status: 'available',
        config: { webhook: '' }
      }
    ];

    setNotifications(mockNotifications);
    setAlertRules(mockAlertRules);
    setIntegrations(mockIntegrations);
  }, []);

  const markAsRead = (notificationId) => {
    setNotifications(notifications.map(notif =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(notif => ({ ...notif, read: true })));
  };

  const deleteNotification = (notificationId) => {
    setNotifications(notifications.filter(notif => notif.id !== notificationId));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const toggleRule = (ruleId) => {
    setAlertRules(alertRules.map(rule =>
      rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
    ));
  };

  const handleCreateRule = (e) => {
    e.preventDefault();
    const rule = {
      id: alertRules.length + 1,
      ...newRule,
      lastTriggered: null,
      triggerCount: 0
    };
    setAlertRules([...alertRules, rule]);
    setNewRule({
      name: '',
      type: 'vulnerability',
      severity: 'medium',
      condition: 'equals',
      value: '',
      action: 'email',
      enabled: true
    });
    setShowRuleModal(false);
  };

  const testNotification = async (integrationId) => {
    // Simulate sending test notification
    setTimeout(() => {
      alert(`Test notification sent via ${integrationId}`);
    }, 1000);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'critical': return '🚨';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'success': return '✅';
      default: return '📢';
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'critical': return '#ff4444';
      case 'warning': return '#ffaa00';
      case 'info': return '#0088ff';
      case 'success': return '#00aa00';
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

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="notifications-alerts">
      <div className="na-header">
        <h2>Notifications & Alerts</h2>
        <p>Stay informed about security events and system activities</p>
      </div>

      {/* Quick Stats */}
      <div className="alert-stats">
        <div className="stat-card">
          <div className="stat-icon">🚨</div>
          <div className="stat-content">
            <h3>{notifications.filter(n => n.type === 'critical').length}</h3>
            <p>Critical Alerts</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚠️</div>
          <div className="stat-content">
            <h3>{notifications.filter(n => n.type === 'warning').length}</h3>
            <p>Warnings</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>{alertRules.filter(r => r.enabled).length}</h3>
            <p>Active Rules</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔔</div>
          <div className="stat-content">
            <h3>{unreadCount}</h3>
            <p>Unread Notifications</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="na-nav">
        <button 
          className={`nav-btn ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setActiveTab('alerts')}
        >
          🔔 Alerts ({unreadCount})
        </button>
        <button 
          className={`nav-btn ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
        >
          ⚙️ Alert Rules
        </button>
        <button 
          className={`nav-btn ${activeTab === 'integrations' ? 'active' : ''}`}
          onClick={() => setActiveTab('integrations')}
        >
          🔗 Integrations
        </button>
        <button 
          className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📋 History
        </button>
      </div>

      {/* Alerts View */}
      {activeTab === 'alerts' && (
        <div className="alerts-view">
          <div className="view-header">
            <h3>Security Alerts</h3>
            <div className="alert-actions">
              {unreadCount > 0 && (
                <button className="action-btn mark-read" onClick={markAllAsRead}>
                  Mark All as Read
                </button>
              )}
              {notifications.length > 0 && (
                <button className="action-btn clear" onClick={clearAll}>
                  Clear All
                </button>
              )}
            </div>
          </div>

          {notifications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔔</div>
              <h4>No Alerts</h4>
              <p>You're all caught up! No new security alerts.</p>
            </div>
          ) : (
            <div className="notifications-list">
              {notifications.map(notification => (
                <div 
                  key={notification.id} 
                  className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                  style={{ borderLeftColor: getNotificationColor(notification.type) }}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  <div className="notification-content">
                    <div className="notification-header">
                      <h4>{notification.title}</h4>
                      <span className="notification-time">
                        {getTimeAgo(notification.timestamp)}
                      </span>
                    </div>
                    
                    <p className="notification-message">{notification.message}</p>
                    
                    <div className="notification-meta">
                      <span className="source">Source: {notification.source}</span>
                      {notification.metadata && (
                        <div className="metadata">
                          {Object.entries(notification.metadata).map(([key, value]) => (
                            <span key={key} className="meta-item">
                              {key}: <strong>{value}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="notification-actions">
                    {!notification.read && (
                      <button 
                        className="action-btn read-btn"
                        onClick={() => markAsRead(notification.id)}
                        title="Mark as read"
                      >
                        ✓
                      </button>
                    )}
                    <button 
                      className="action-btn delete-btn"
                      onClick={() => deleteNotification(notification.id)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Alert Rules View */}
      {activeTab === 'rules' && (
        <div className="rules-view">
          <div className="view-header">
            <h3>Alert Rules</h3>
            <button 
              className="create-btn"
              onClick={() => setShowRuleModal(true)}
            >
              + New Rule
            </button>
          </div>

          <div className="rules-grid">
            {alertRules.map(rule => (
              <div key={rule.id} className="rule-card">
                <div className="rule-header">
                  <div className="rule-info">
                    <h4>{rule.name}</h4>
                    <div className="rule-meta">
                      <span className={`type-badge ${rule.type}`}>
                        {rule.type}
                      </span>
                      <span className={`severity-badge ${rule.severity}`}>
                        {rule.severity}
                      </span>
                    </div>
                  </div>
                  <div className="rule-toggle">
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={() => toggleRule(rule.id)}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>
                </div>

                <div className="rule-condition">
                  <strong>Condition:</strong> {rule.condition}
                </div>

                <div className="rule-actions">
                  <div className="action-badges">
                    {rule.actions.map(action => (
                      <span key={action} className="action-badge">
                        {action}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rule-stats">
                  <span>Triggered: {rule.triggerCount} times</span>
                  {rule.lastTriggered && (
                    <span>Last: {getTimeAgo(rule.lastTriggered)}</span>
                  )}
                </div>

                <div className="rule-footer">
                  <button className="action-btn edit">Edit</button>
                  <button className="action-btn test">Test</button>
                  <button className="action-btn delete">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Integrations View */}
      {activeTab === 'integrations' && (
        <div className="integrations-view">
          <div className="view-header">
            <h3>Notification Integrations</h3>
            <button className="action-btn refresh">Refresh Status</button>
          </div>

          <div className="integrations-grid">
            {integrations.map(integration => (
              <div key={integration.id} className="integration-card">
                <div className="integration-header">
                  <div className="integration-info">
                    <div className="integration-icon">
                      {integration.id === 'email' && '📧'}
                      {integration.id === 'slack' && '💬'}
                      {integration.id === 'webhook' && '🌐'}
                      {integration.id === 'telegram' && '📱'}
                      {integration.id === 'discord' && '🎮'}
                    </div>
                    <div>
                      <h4>{integration.name}</h4>
                      <span className={`status ${integration.status}`}>
                        {integration.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="integration-actions">
                    {integration.status === 'connected' ? (
                      <>
                        <button 
                          className="action-btn test"
                          onClick={() => testNotification(integration.id)}
                        >
                          Test
                        </button>
                        <button className="action-btn disconnect">
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button className="action-btn connect">
                        Connect
                      </button>
                    )}
                  </div>
                </div>

                <div className="integration-config">
                  <h5>Configuration</h5>
                  {Object.entries(integration.config).map(([key, value]) => (
                    <div key={key} className="config-field">
                      <label>{key}:</label>
                      <input
                        type="text"
                        value={value}
                        placeholder={`Enter ${key}`}
                        className="config-input"
                      />
                    </div>
                  ))}
                </div>

                <div className="integration-stats">
                  <div className="stat">
                    <span>Messages Sent:</span>
                    <strong>1,247</strong>
                  </div>
                  <div className="stat">
                    <span>Success Rate:</span>
                    <strong>98.5%</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History View */}
      {activeTab === 'history' && (
        <div className="history-view">
          <div className="view-header">
            <h3>Notification History</h3>
            <div className="history-filters">
              <select className="filter-select">
                <option>All Types</option>
                <option>Critical</option>
                <option>Warning</option>
                <option>Info</option>
              </select>
              <input 
                type="text" 
                placeholder="Search notifications..." 
                className="search-input"
              />
            </div>
          </div>

          <div className="history-stats">
            <div className="stat-item">
              <span className="label">Total Notifications</span>
              <span className="value">1,247</span>
            </div>
            <div className="stat-item">
              <span className="label">This Week</span>
              <span className="value">45</span>
            </div>
            <div className="stat-item">
              <span className="label">Critical Alerts</span>
              <span className="value">12</span>
            </div>
            <div className="stat-item">
              <span className="label">Avg Response Time</span>
              <span className="value">2.3min</span>
            </div>
          </div>

          <div className="history-chart">
            <h4>Notifications Over Time</h4>
            <div className="chart-placeholder">
              <p>📈 Notification trend chart would be displayed here</p>
            </div>
          </div>

          <div className="export-section">
            <button className="export-btn">Export History (CSV)</button>
            <button className="export-btn">Export Report (PDF)</button>
          </div>
        </div>
      )}

      {/* Create Rule Modal */}
      {showRuleModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Create Alert Rule</h3>
              <button onClick={() => setShowRuleModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateRule}>
              <div className="form-group">
                <label>Rule Name</label>
                <input
                  type="text"
                  value={newRule.name}
                  onChange={(e) => setNewRule({...newRule, name: e.target.value})}
                  required
                  placeholder="e.g., Critical Vulnerability Alert"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Alert Type</label>
                  <select
                    value={newRule.type}
                    onChange={(e) => setNewRule({...newRule, type: e.target.value})}
                  >
                    <option value="vulnerability">Vulnerability</option>
                    <option value="authentication">Authentication</option>
                    <option value="network">Network</option>
                    <option value="system">System</option>
                    <option value="api">API</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Severity</label>
                  <select
                    value={newRule.severity}
                    onChange={(e) => setNewRule({...newRule, severity: e.target.value})}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Condition</label>
                <div className="condition-builder">
                  <select
                    value={newRule.condition}
                    onChange={(e) => setNewRule({...newRule, condition: e.target.value})}
                  >
                    <option value="equals">Equals</option>
                    <option value="contains">Contains</option>
                    <option value="greater">Greater than</option>
                    <option value="less">Less than</option>
                    <option value="matches">Matches pattern</option>
                  </select>
                  <input
                    type="text"
                    value={newRule.value}
                    onChange={(e) => setNewRule({...newRule, value: e.target.value})}
                    placeholder="Value to match"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Actions</label>
                <div className="action-selector">
                  {['email', 'slack', 'webhook', 'telegram'].map(action => (
                    <label key={action} className="action-option">
                      <input
                        type="checkbox"
                        checked={newRule.action === action}
                        onChange={() => setNewRule({...newRule, action})}
                      />
                      <span>{action}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={newRule.enabled}
                    onChange={(e) => setNewRule({...newRule, enabled: e.target.checked})}
                  />
                  <span>Enable rule immediately</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowRuleModal(false)}>
                  Cancel
                </button>
                <button type="submit">Create Rule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsAlerts;