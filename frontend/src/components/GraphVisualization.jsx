import React, { useEffect, useRef, useState } from "react";
import { Network, DataSet } from "vis-network/standalone";
import "vis-network/styles/vis-network.css";
import {
  FaGlobe,
  FaServer,
  FaDatabase,
  FaUpload,
  FaDownload,
  FaInfoCircle,
  FaExclamationTriangle,
  FaShieldAlt,
  FaNetworkWired,
  FaCodeBranch,
  FaLink,
  FaTimes,
  FaFileExport,
  FaFileImport,
  FaSearch,
  FaFilter,
  FaHistory,
  FaChartBar,
  FaCogs,
  FaEye,
  FaEyeSlash,
  FaBug,
  FaPortrait,
  FaExclamationCircle,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaFileCode,
  FaFolder,
  FaFolderOpen,
  FaChartLine,
  FaExclamation,
  FaCheck,
  FaTimesCircle,
} from "react-icons/fa";

// Enhanced Node Sidebar Component
const EnhancedNodeSidebar = ({
  node,
  isOpen,
  onClose,
  theme,
  authToken,
  API_BASE,
}) => {

const getSeverityColor = (severity) => {
  const severityMap = {
    Critical: theme.critical,
    High: theme.high,
    Medium: theme.warning,
    Low: theme.low,
    Unknown: theme.textSecondary,
  };
  return severityMap[severity] || theme.textSecondary;
};

const getStatusColor = (status, theme) => {
  switch (status) {
    case 200:
      return theme.success;
    case 301:
    case 302:
      return theme.warning;
    case 403:
      return theme.danger;
    case 404:
      return theme.textSecondary;
    default:
      return theme.primary;
  }
};
  const [activeTab, setActiveTab] = useState("overview");
  const [directoryScan, setDirectoryScan] = useState(null);
  const [securityReport, setSecurityReport] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const fetchDirectoryScan = async () => {
    if (!node?.label) return;

    try {
      const response = await fetch(`${API_BASE}/node/scan-directories`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: node.label,
          type: node.category,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setDirectoryScan(data.scan_results);
      }
    } catch (error) {
      console.error("Directory scan fetch failed:", error);
    }
  };
  useEffect(() => {
    if (node && isOpen) {
      fetchSecurityReport();
      // Also fetch directory scan if not already available
      if (!node._rawData?.directoryScan) {
        fetchDirectoryScan();
      }
    }
  }, [node, isOpen]);

  const fetchSecurityReport = async () => {
    if (!node?._rawData) return;

    try {
      setIsScanning(true);
      const response = await fetch(`${API_BASE}/node/security-report`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ node_data: node._rawData }),
      });

      if (response.ok) {
        const data = await response.json();
        setSecurityReport(data.security_report);
      }
    } catch (error) {
      console.error("Failed to fetch security report:", error);
    } finally {
      setIsScanning(false);
    }
  };

  const scanDirectories = async () => {
    if (!node?.label) return;

    try {
      setIsScanning(true);
      const response = await fetch(`${API_BASE}/node/scan-directories`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: node.label,
          type: node.category,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setDirectoryScan(data.scan_results);
        setActiveTab("directories");
      }
    } catch (error) {
      console.error("Directory scan failed:", error);
    } finally {
      setIsScanning(false);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case "Critical":
        return theme.critical;
      case "High":
        return theme.high;
      case "Medium":
        return theme.warning;
      case "Low":
        return theme.success;
      default:
        return theme.textSecondary;
    }
  };

  const RiskIndicator = ({ score, level }) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "8px 12px",
        background: theme.darker,
        borderRadius: "6px",
        border: `1px solid ${getRiskColor(level)}`,
      }}
    >
      <div
        style={{
          width: "12px",
          height: "12px",
          borderRadius: "50%",
          background: getRiskColor(level),
        }}
      />
      <span
        style={{
          color: getRiskColor(level),
          fontWeight: "bold",
          fontSize: "14px",
        }}
      >
        {level} Risk ({score}%)
      </span>
    </div>
  );

  const getNodeIcon = (nodeData) => {
    const iconProps = { size: 16 };

    if (nodeData?.icon) {
      switch (nodeData.icon) {
        case "domain":
          return <FaGlobe {...iconProps} />;
        case "web":
          return <FaCodeBranch {...iconProps} />;
        case "server":
          return <FaServer {...iconProps} />;
        case "database":
          return <FaDatabase {...iconProps} />;
        case "mail":
          return <FaLink {...iconProps} />;
        case "file":
          return <FaFileCode {...iconProps} />;
        default:
          return <FaNetworkWired {...iconProps} />;
      }
    }

    const services = nodeData?.services || [];
    if (services.some((s) => s.includes("http")))
      return <FaCodeBranch {...iconProps} />;
    if (services.some((s) => s.includes("ssh")))
      return <FaServer {...iconProps} />;
    if (services.some((s) => s.includes("mysql")))
      return <FaDatabase {...iconProps} />;

    return <FaNetworkWired {...iconProps} />;
  };

  // Tab configuration
  const tabs = [
    { id: "overview", icon: FaInfoCircle, label: "Overview", count: 0 },
    {
      id: "ports",
      icon: FaPortrait,
      label: "Ports",
      count: node?._rawData?.open_ports?.length || 0,
    },
    {
      id: "vulnerabilities",
      icon: FaBug,
      label: "Vulnerabilities",
      count: node?._rawData?.vulnerabilities?.length || 0,
    },
    {
      id: "directories",
      icon: FaFolder,
      label: "Directories",
      count: directoryScan?.total_found || 0,
    },
    { id: "security", icon: FaShieldAlt, label: "Security", count: 0 },
  ];

  if (!isOpen || !node) return null;

  return (
    <div
      style={{
        position: "fixed",
        right: 0,
        top: 0,
        width: "600px",
        height: "100vh",
        background: `linear-gradient(180deg, ${theme.dark} 0%, ${theme.darker} 100%)`,
        borderLeft: `1px solid ${theme.primary}20`,
        boxShadow: `-10px 0 30px rgba(0, 0, 0, 0.5)`,
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "20px",
          borderBottom: `1px solid ${theme.primary}20`,
          background: theme.darker,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "15px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {getNodeIcon(node._rawData)}
            <div>
              <h3
                style={{
                  margin: 0,
                  color: theme.text,
                  fontFamily: "'Courier New', monospace",
                  fontSize: "16px",
                }}
              >
                {node.label}
              </h3>
              <div
                style={{
                  fontSize: "12px",
                  color: theme.textSecondary,
                  textTransform: "capitalize",
                }}
              >
                {node.category} •{" "}
                {node._rawData?.resolved ? "Resolved" : "Unresolved"}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: theme.textSecondary,
              cursor: "pointer",
              padding: "5px",
              borderRadius: "4px",
            }}
          >
            <FaTimes size={16} />
          </button>
        </div>

        {securityReport && (
          <RiskIndicator
            score={securityReport.risk_score}
            level={securityReport.risk_level}
          />
        )}
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: `1px solid ${theme.primary}20`,
          background: theme.darker,
        }}
      >
        {tabs.map((tab) => {
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "12px 16px",
                background:
                  activeTab === tab.id ? theme.primary : "transparent",
                border: "none",
                borderBottom: `2px solid ${
                  activeTab === tab.id ? theme.primary : "transparent"
                }`,
                color: activeTab === tab.id ? theme.dark : theme.text,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontWeight: "bold",
                fontSize: "12px",
                flex: 1,
                justifyContent: "center",
                transition: "all 0.3s ease",
              }}
            >
              <IconComponent size={14} />
              {tab.label}
              {tab.count > 0 && (
                <span
                  style={{
                    background:
                      activeTab === tab.id ? theme.dark : theme.primary,
                    color: activeTab === tab.id ? theme.primary : theme.dark,
                    borderRadius: "10px",
                    padding: "2px 6px",
                    fontSize: "10px",
                    minWidth: "20px",
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "20px",
        }}
      >
        {isScanning ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "200px",
              color: theme.textSecondary,
            }}
          >
            <FaCogs className="spin" size={24} />
            <div style={{ marginTop: "10px" }}>Scanning...</div>
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <div>
                <div style={{ marginBottom: "25px" }}>
                  <h4
                    style={{
                      color: theme.primary,
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      borderBottom: `1px solid ${theme.primary}20`,
                      paddingBottom: "8px",
                      fontSize: "14px",
                    }}
                  >
                    Basic Information
                  </h4>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: "1px solid rgba(255, 0, 34, 0.1)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        color: theme.primary,
                        fontWeight: "bold",
                        textTransform: "uppercase",
                      }}
                    >
                      Type
                    </span>
                    <span
                      style={{
                        fontSize: "13px",
                        color: theme.text,
                        fontWeight: "500",
                      }}
                    >
                      {node.category}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: "1px solid rgba(255, 0, 34, 0.1)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        color: theme.primary,
                        fontWeight: "bold",
                        textTransform: "uppercase",
                      }}
                    >
                      Status
                    </span>
                    <span
                      style={{
                        color: node._rawData?.resolved
                          ? theme.success
                          : theme.danger,
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "13px",
                      }}
                    >
                      {node._rawData?.resolved ? (
                        <FaCheckCircle />
                      ) : (
                        <FaExclamationCircle />
                      )}
                      {node._rawData?.resolved ? "Resolved" : "Unresolved"}
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: "25px" }}>
                  <h4
                    style={{
                      color: theme.primary,
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      borderBottom: `1px solid ${theme.primary}20`,
                      paddingBottom: "8px",
                      fontSize: "14px",
                    }}
                  >
                    Quick Stats
                  </h4>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "10px",
                    }}
                  >
                    <div
                      style={{
                        padding: "12px",
                        background: theme.darker,
                        border: `1px solid ${theme.warning}30`,
                        borderRadius: "6px",
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "18px",
                          fontWeight: "bold",
                          color: theme.warning,
                        }}
                      >
                        {node._rawData?.open_ports?.length || 0}
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: theme.textSecondary,
                          textTransform: "uppercase",
                        }}
                      >
                        Open Ports
                      </div>
                    </div>
                    <div
                      style={{
                        padding: "12px",
                        background: theme.darker,
                        border: `1px solid ${theme.danger}30`,
                        borderRadius: "6px",
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "18px",
                          fontWeight: "bold",
                          color: theme.danger,
                        }}
                      >
                        {node._rawData?.vulnerabilities?.length || 0}
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: theme.textSecondary,
                          textTransform: "uppercase",
                        }}
                      >
                        Vulnerabilities
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "ports" && (
              <div>
                <div style={{ marginBottom: "25px" }}>
                  <h4
                    style={{
                      color: theme.primary,
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      borderBottom: `1px solid ${theme.primary}20`,
                      paddingBottom: "8px",
                      fontSize: "14px",
                    }}
                  >
                    Open Ports Analysis
                  </h4>
                  {node._rawData?.open_ports &&
                  node._rawData.open_ports.length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      {node._rawData.open_ports.map((port, index) => (
                        <div
                          key={index}
                          style={{
                            padding: "15px",
                            background: theme.darker,
                            border: `1px solid ${theme.primary}30`,
                            borderRadius: "8px",
                            borderLeft: `4px solid ${getPortRiskColor(
                              port.port,
                              theme
                            )}`,
                          }}
                        >
                          <div
                            style={{ fontWeight: "bold", color: theme.text }}
                          >
                            Port {port.port}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: theme.textSecondary,
                            }}
                          >
                            {port.service} • {port.state}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "30px",
                        textAlign: "center",
                        color: theme.textSecondary,
                        background: theme.darker,
                        borderRadius: "8px",
                      }}
                    >
                      <FaPortrait
                        size={32}
                        style={{ marginBottom: "10px", opacity: 0.5 }}
                      />
                      <div>No open ports detected</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "vulnerabilities" && (
              <div>
                <div style={{ marginBottom: "25px" }}>
                  <h4
                    style={{
                      color: theme.primary,
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      borderBottom: `1px solid ${theme.primary}20`,
                      paddingBottom: "8px",
                      fontSize: "14px",
                    }}
                  >
                    <FaBug />
                    Vulnerability Analysis
                  </h4>

                  {node._rawData?.vulnerabilities &&
                  node._rawData.vulnerabilities.length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      {node._rawData.vulnerabilities.map((vuln, index) => (
                        <div
                          key={index}
                          style={{
                            padding: "15px",
                            background: theme.darker,
                            border: `1px solid ${getSeverityColor(
                              vuln.severity
                            )}30`,
                            borderRadius: "8px",
                            borderLeft: `4px solid ${getSeverityColor(
                              vuln.severity
                            )}`,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              marginBottom: "8px",
                            }}
                          >
                            <div
                              style={{
                                fontWeight: "bold",
                                color: theme.text,
                                fontSize: "14px",
                              }}
                            >
                              {vuln.id || `Vulnerability-${index + 1}`}
                            </div>
                            <div
                              style={{
                                padding: "4px 8px",
                                background: getSeverityColor(vuln.severity),
                                color: theme.dark,
                                borderRadius: "4px",
                                fontSize: "10px",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                              }}
                            >
                              {vuln.severity || "Unknown"}
                            </div>
                          </div>

                          <div
                            style={{
                              fontSize: "12px",
                              color: theme.textSecondary,
                              marginBottom: "8px",
                            }}
                          >
                            {vuln.description || "No description available"}
                          </div>

                          {vuln.cvss_score && (
                            <div
                              style={{
                                fontSize: "11px",
                                color: theme.textSecondary,
                              }}
                            >
                              CVSS Score: <strong>{vuln.cvss_score}</strong>
                            </div>
                          )}

                          {vuln.type && (
                            <div
                              style={{
                                fontSize: "11px",
                                color: theme.textSecondary,
                              }}
                            >
                              Type: <strong>{vuln.type}</strong>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "30px",
                        textAlign: "center",
                        color: theme.textSecondary,
                        background: theme.darker,
                        borderRadius: "8px",
                        border: `2px dashed ${theme.primary}20`,
                      }}
                    >
                      <FaCheckCircle
                        size={32}
                        style={{ marginBottom: "10px", opacity: 0.5 }}
                      />
                      <div>No vulnerabilities detected</div>
                      <div style={{ fontSize: "12px", marginTop: "5px" }}>
                        This node appears to be secure
                      </div>
                    </div>
                  )}
                </div>

                {/* Vulnerability Statistics */}
                {node._rawData?.vulnerabilities &&
                  node._rawData.vulnerabilities.length > 0 && (
                    <div style={{ marginBottom: "25px" }}>
                      <h4
                        style={{
                          color: theme.primary,
                          marginBottom: "15px",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          borderBottom: `1px solid ${theme.primary}20`,
                          paddingBottom: "8px",
                          fontSize: "14px",
                        }}
                      >
                        <FaChartBar />
                        Vulnerability Summary
                      </h4>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(120px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {(() => {
                          const severityCounts = {
                            Critical: 0,
                            High: 0,
                            Medium: 0,
                            Low: 0,
                            Unknown: 0,
                          };

                          node._rawData.vulnerabilities.forEach((vuln) => {
                            const severity = vuln.severity || "Unknown";
                            severityCounts[severity] =
                              (severityCounts[severity] || 0) + 1;
                          });

                          return Object.entries(severityCounts).map(
                            ([severity, count]) =>
                              count > 0 ? (
                                <div
                                  key={severity}
                                  style={{
                                    padding: "12px",
                                    background: theme.darker,
                                    border: `1px solid ${getSeverityColor(
                                      severity
                                    )}30`,
                                    borderRadius: "6px",
                                    textAlign: "center",
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: "18px",
                                      fontWeight: "bold",
                                      color: getSeverityColor(severity),
                                    }}
                                  >
                                    {count}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "10px",
                                      color: theme.textSecondary,
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    {severity}
                                  </div>
                                </div>
                              ) : null
                          );
                        })()}
                      </div>
                    </div>
                  )}
              </div>
            )}

            {activeTab === "directories" && (
              <div>
                <div style={{ marginBottom: "25px" }}>
                  <h4
                    style={{
                      color: theme.primary,
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      borderBottom: `1px solid ${theme.primary}20`,
                      paddingBottom: "8px",
                      fontSize: "14px",
                    }}
                  >
                    <FaFolderOpen />
                    Directory Scan Results
                  </h4>

                  {directoryScan ? (
                    <div>
                      {/* Summary Stats */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                          marginBottom: "20px",
                        }}
                      >
                        <div
                          style={{
                            padding: "12px",
                            background: theme.darker,
                            border: `1px solid ${theme.primary}30`,
                            borderRadius: "6px",
                            textAlign: "center",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "18px",
                              fontWeight: "bold",
                              color: theme.primary,
                            }}
                          >
                            {directoryScan.total_found || 0}
                          </div>
                          <div
                            style={{
                              fontSize: "10px",
                              color: theme.textSecondary,
                              textTransform: "uppercase",
                            }}
                          >
                            Total Found
                          </div>
                        </div>
                        <div
                          style={{
                            padding: "12px",
                            background: theme.darker,
                            border: `1px solid ${theme.warning}30`,
                            borderRadius: "6px",
                            textAlign: "center",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "18px",
                              fontWeight: "bold",
                              color: theme.warning,
                            }}
                          >
                            {directoryScan.directories?.length || 0}
                          </div>
                          <div
                            style={{
                              fontSize: "10px",
                              color: theme.textSecondary,
                              textTransform: "uppercase",
                            }}
                          >
                            Directories
                          </div>
                        </div>
                      </div>

                      {/* Directories List */}
                      {directoryScan.directories &&
                        directoryScan.directories.length > 0 && (
                          <div style={{ marginBottom: "20px" }}>
                            <h5
                              style={{
                                color: theme.text,
                                marginBottom: "10px",
                                fontSize: "13px",
                              }}
                            >
                              Found Directories
                            </h5>
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px",
                              }}
                            >
                              {directoryScan.directories
                                .slice(0, 20)
                                .map((dir, index) => (
                                  <div
                                    key={index}
                                    style={{
                                      padding: "10px 12px",
                                      background: theme.darker,
                                      border: `1px solid ${getStatusColor(
                                        dir.status,
                                        theme
                                      )}20`,
                                      borderRadius: "6px",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "12px",
                                        color: theme.text,
                                        fontFamily: "'Courier New', monospace",
                                      }}
                                    >
                                      {dir.url}
                                    </div>
                                    <div
                                      style={{
                                        padding: "2px 6px",
                                        background: getStatusColor(
                                          dir.status,
                                          theme
                                        ),
                                        color: theme.dark,
                                        borderRadius: "3px",
                                        fontSize: "10px",
                                        fontWeight: "bold",
                                        minWidth: "30px",
                                        textAlign: "center",
                                      }}
                                    >
                                      {dir.status}
                                    </div>
                                  </div>
                                ))}
                              {directoryScan.directories.length > 20 && (
                                <div
                                  style={{
                                    textAlign: "center",
                                    color: theme.textSecondary,
                                    fontSize: "12px",
                                    padding: "10px",
                                  }}
                                >
                                  ... and{" "}
                                  {directoryScan.directories.length - 20} more
                                  directories
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                      {/* Files List */}
                      {directoryScan.files &&
                        directoryScan.files.length > 0 && (
                          <div style={{ marginBottom: "20px" }}>
                            <h5
                              style={{
                                color: theme.text,
                                marginBottom: "10px",
                                fontSize: "13px",
                              }}
                            >
                              Found Files
                            </h5>
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px",
                              }}
                            >
                              {directoryScan.files
                                .slice(0, 10)
                                .map((file, index) => (
                                  <div
                                    key={index}
                                    style={{
                                      padding: "10px 12px",
                                      background: theme.darker,
                                      border: `1px solid ${getStatusColor(
                                        file.status,
                                        theme
                                      )}20`,
                                      borderRadius: "6px",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "12px",
                                        color: theme.text,
                                        fontFamily: "'Courier New', monospace",
                                      }}
                                    >
                                      {file.url}
                                    </div>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                      }}
                                    >
                                      {file.size && file.size !== "Unknown" && (
                                        <span
                                          style={{
                                            fontSize: "10px",
                                            color: theme.textSecondary,
                                          }}
                                        >
                                          {file.size}
                                        </span>
                                      )}
                                      <div
                                        style={{
                                          padding: "2px 6px",
                                          background: getStatusColor(
                                            file.status,
                                            theme
                                          ),
                                          color: theme.dark,
                                          borderRadius: "3px",
                                          fontSize: "10px",
                                          fontWeight: "bold",
                                          minWidth: "30px",
                                          textAlign: "center",
                                        }}
                                      >
                                        {file.status}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              {directoryScan.files.length > 10 && (
                                <div
                                  style={{
                                    textAlign: "center",
                                    color: theme.textSecondary,
                                    fontSize: "12px",
                                    padding: "10px",
                                  }}
                                >
                                  ... and {directoryScan.files.length - 10} more
                                  files
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "30px",
                        textAlign: "center",
                        color: theme.textSecondary,
                        background: theme.darker,
                        borderRadius: "8px",
                        border: `2px dashed ${theme.primary}20`,
                      }}
                    >
                      <FaFolder
                        size={32}
                        style={{ marginBottom: "10px", opacity: 0.5 }}
                      />
                      <div>No directory scan data available</div>
                      <div
                        style={{
                          fontSize: "12px",
                          marginTop: "5px",
                          marginBottom: "15px",
                        }}
                      >
                        Run a directory scan to discover exposed directories and
                        files
                      </div>
                      <button
                        type="button"
                        onClick={scanDirectories}
                        disabled={isScanning}
                        style={{
                          padding: "10px 20px",
                          background: isScanning
                            ? theme.textSecondary
                            : theme.primary,
                          color: theme.dark,
                          border: "none",
                          borderRadius: "6px",
                          cursor: isScanning ? "not-allowed" : "pointer",
                          fontWeight: "bold",
                          fontSize: "12px",
                        }}
                      >
                        {isScanning ? (
                          <>
                            <FaCogs
                              className="spin"
                              style={{ marginRight: "8px" }}
                            />
                            Scanning...
                          </>
                        ) : (
                          <>
                            <FaSearch style={{ marginRight: "8px" }} />
                            Scan Directories
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
            {activeTab === "security" && (
              <div
                style={{
                  padding: "30px",
                  textAlign: "center",
                  color: theme.textSecondary,
                  background: theme.darker,
                  borderRadius: "8px",
                }}
              >
                <FaShieldAlt
                  size={32}
                  style={{ marginBottom: "10px", opacity: 0.5 }}
                />
                <div>Security tab content</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// Helper function for port colors
const getPortRiskColor = (port, theme) => {
  const highRiskPorts = [21, 22, 23, 25, 53, 80, 443, 445, 3389, 5900];
  const mediumRiskPorts = [110, 111, 135, 139, 143, 993, 995, 1723, 3306, 8080];

  if (highRiskPorts.includes(port)) return theme.high;
  if (mediumRiskPorts.includes(port)) return theme.warning;
  return theme.success;
};

// Main Component
const SubdomainGraphCreative = () => {
  const networkRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [scanDomain, setScanDomain] = useState("");
  const [scanStatus, setScanStatus] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [uploadedScans, setUploadedScans] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [authToken, setAuthToken] = useState(localStorage.getItem("authToken"));
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );
  const [activeTab, setActiveTab] = useState("scan");
  const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [importedData, setImportedData] = useState(null);
  const [cveSearchTerm, setCveSearchTerm] = useState("");
  const [cveResults, setCveResults] = useState(null);
  const [isSearchingCve, setIsSearchingCve] = useState(false);
  const [networkAnalysisResults, setNetworkAnalysisResults] = useState(null);

  const [subdomainData, setSubdomainData] = useState([]);
  const [edgesData, setEdgesData] = useState([]);

  const API_BASE = "http://127.0.0.1:5000/api";

  const isValidDomain = (domain) => {
    if (!domain) return false;
    const domainRegex =
      /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return domainRegex.test(domain) && domain.length > 3 && domain.length < 253;
  };

  const theme = {
    primary: "#ff0022",
    secondary: "#000000",
    accent: "#ff0022",
    dark: "#0a0a0a",
    darker: "#000000",
    light: "#1a1a1a",
    text: "#ffffff",
    textSecondary: "#888888",
    success: "#00ff88",
    warning: "#ffaa00",
    danger: "#ff4444",
    critical: "#ff0022",
    high: "#ff4444",
    medium: "#ffaa00",
    low: "#00ff88",
  };

  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem("authToken");
      const userData = localStorage.getItem("user");
      setAuthToken(token);
      setUser(userData ? JSON.parse(userData) : null);
    };

    window.addEventListener("storage", handleStorageChange);
    const interval = setInterval(handleStorageChange, 1000);

    if (authToken) {
      fetchScanHistory();
      fetchUploadedScans();
    }

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [authToken]);

  const fetchScanHistory = async () => {
    if (!authToken) return;
    try {
      const response = await fetch(`${API_BASE}/subdomain/scan-history`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setScanHistory(data.history || []);
      }
    } catch (error) {
      console.error("Failed to fetch scan history:", error);
    }
  };

  const fetchUploadedScans = async () => {
    if (!authToken) return;
    try {
      const response = await fetch(`${API_BASE}/uploaded-scans`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setUploadedScans(data.scans || []);
      }
    } catch (error) {
      console.error("Failed to fetch uploaded scans:", error);
    }
  };

  const startSubdomainScan = async (domain) => {
    if (!authToken) {
      alert("Please login first");
      return;
    }

    setIsLoading(true);
    setScanStatus({ status: "starting", message: "Initializing scan..." });

    try {
      const response = await fetch(`${API_BASE}/subdomain/start-scan`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ domain }),
      });

      const data = await response.json();

      if (response.ok) {
        if (data.status === "completed" && data.cached) {
          setScanStatus({
            status: "completed",
            message: "Using cached results",
          });
          updateGraphFromScanData(data.results, data.graph);
        } else {
          setScanStatus({
            status: "running",
            message: "Scan in progress...",
            scanId: data.scan_id,
            note: data.note,
          });
          pollScanStatus(data.scan_id);
        }
      } else {
        setScanStatus({
          status: "error",
          message: data.error || "Failed to start scan",
        });
      }
    } catch (error) {
      setScanStatus({
        status: "error",
        message: "Network error starting scan",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const pollScanStatus = async (scanId) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(
          `${API_BASE}/subdomain/scan-status/${scanId}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );

        if (response.ok) {
          const data = await response.json();

          if (data.status === "completed") {
            clearInterval(pollInterval);
            setScanStatus({
              status: "completed",
              message: "Scan completed successfully",
              results: data.results,
            });
            updateGraphFromScanData(data.results, data.graph);
            fetchScanHistory();
          } else if (data.status === "failed") {
            clearInterval(pollInterval);
            setScanStatus({
              status: "error",
              message: data.results?.error || "Scan failed",
            });
          }
        }
      } catch (error) {
        clearInterval(pollInterval);
        setScanStatus({
          status: "error",
          message: "Network error during polling",
        });
      }
    }, 3000);

    setTimeout(() => {
      clearInterval(pollInterval);
      if (scanStatus?.status === "running") {
        setScanStatus({ status: "error", message: "Scan timeout" });
      }
    }, 600000);
  };

  const updateGraphFromScanData = (scanResults, graphData) => {
    if (!graphData || !graphData.nodes) return;

    const nodes = graphData.nodes.map((node) => {
      // Find detailed data for this node
      const detailedData =
        scanResults.subdomains_detailed?.find(
          (sub) => sub.subdomain === node.name
        ) || {};

      return {
        id: node.id,
        label: node.name,
        category: node.type,
        status: node.status || "active",
        color: getNodeColor({
          ...node,
          vulnerabilities: detailedData.vulnerabilities || [],
          open_ports: detailedData.open_ports || [],
          resolved: detailedData.resolved || false,
        }),
        shape: "dot",
        size: getNodeSize({
          ...node,
          vulnerabilities: detailedData.vulnerabilities || [],
          open_ports: detailedData.open_ports || [],
        }),
        title: createNodeTooltip({
          ...node,
          vulnerabilities: detailedData.vulnerabilities || [],
          open_ports: detailedData.open_ports || [],
          ips: detailedData.ips || [],
          resolved: detailedData.resolved || false,
        }),
        _rawData: {
          ...node,
          vulnerabilities: detailedData.vulnerabilities || [],
          open_ports: detailedData.open_ports || [],
          ips: detailedData.ips || [],
          resolved: detailedData.resolved || false,
          services: detailedData.services || [],
        },
      };
    });

    const edges = graphData.links.map((link) => ({
      from: link.source,
      to: link.target,
      color: getEdgeColor(link),
      width: 2,
      arrows: { to: { enabled: true, scaleFactor: 0.8 } },
    }));

    setSubdomainData(nodes);
    setEdgesData(edges);

    // Calculate enhanced statistics
    const totalVulnerabilities = nodes.reduce(
      (sum, node) => sum + (node._rawData.vulnerabilities?.length || 0),
      0
    );
    const totalOpenPorts = nodes.reduce(
      (sum, node) => sum + (node._rawData.open_ports?.length || 0),
      0
    );

    setGraphStats({
      nodes: nodes.length,
      edges: edges.length,
      statistics: {
        ...scanResults.statistics,
        vulnerabilities: totalVulnerabilities,
        open_ports: totalOpenPorts,
        critical_vulnerabilities: nodes.reduce(
          (sum, node) =>
            sum +
            (node._rawData.vulnerabilities?.filter(
              (v) => v.severity === "Critical"
            )?.length || 0),
          0
        ),
      },
    });
  };
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      alert("Please upload a JSON file");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/upload-scan`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setImportedData(data.results);
        updateGraphFromScanData(data.results, data.graph);
        setScanStatus({
          status: "completed",
          message: "File uploaded successfully",
        });
        fetchUploadedScans();
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUploadedScan = async (scanId) => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/uploaded-scan/${scanId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (response.ok) {
        const data = await response.json();
        setImportedData(data.results);
        updateGraphFromScanData(data.results, data.graph);
        setScanStatus({ status: "completed", message: "Uploaded scan loaded" });
        setActiveTab("scan");
      } else {
        alert("Failed to load scan");
      }
    } catch (error) {
      alert("Failed to load scan: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const exportToJSON = async () => {
    if (!scanStatus?.results && !importedData) {
      alert("No data to export");
      return;
    }

    const scanId = scanStatus?.scanId;
    if (!scanId) {
      const dataToExport = scanStatus?.results || importedData;
      const dataStr = JSON.stringify(dataToExport, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      downloadFile(dataBlob, `subdomain-scan-${Date.now()}.json`);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/export-scan/${scanId}?format=json`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        downloadFile(blob, `scan_${scanId}_export.json`);
      } else {
        alert("Export failed");
      }
    } catch (error) {
      alert("Export failed: " + error.message);
    }
  };

  const exportToCSV = async () => {
    const scanId = scanStatus?.scanId;
    if (!scanId) {
      alert("No scan data available for export");
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/export-scan/${scanId}?format=csv`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        downloadFile(blob, `scan_${scanId}_export.csv`);
      } else {
        alert("Export failed");
      }
    } catch (error) {
      alert("Export failed: " + error.message);
    }
  };

  const downloadFile = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const searchCVE = async () => {
    if (!cveSearchTerm.trim()) {
      alert("Please enter a search term");
      return;
    }

    setIsSearchingCve(true);
    try {
      const response = await fetch(`${API_BASE}/cve/search`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ keyword: cveSearchTerm }),
      });

      if (response.ok) {
        const data = await response.json();
        setCveResults(data);
      } else {
        alert("CVE search failed");
      }
    } catch (error) {
      alert("CVE search failed: " + error.message);
    } finally {
      setIsSearchingCve(false);
    }
  };

  const analyzeGraphMetrics = async () => {
    if (!scanStatus?.results && !importedData) {
      alert("No scan data available for analysis");
      return;
    }

    try {
      const scanData = scanStatus?.results || importedData;
      const response = await fetch(
        `${API_BASE}/network-analysis/graph-metrics`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ scan_data: scanData }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setNetworkAnalysisResults(data.metrics);
      } else {
        alert("Graph analysis failed");
      }
    } catch (error) {
      alert("Graph analysis failed: " + error.message);
    }
  };

  const importToNeo4j = async () => {
    if (!scanStatus?.results && !importedData) {
      alert("No scan data available for Neo4j import");
      return;
    }

    try {
      const scanData = scanStatus?.results || importedData;
      const response = await fetch(
        `${API_BASE}/network-analysis/neo4j-import`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ scan_data: scanData }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        alert("Data imported to Neo4j successfully");
        setNetworkAnalysisResults(data);
      } else {
        alert("Neo4j import failed");
      }
    } catch (error) {
      alert("Neo4j import failed: " + error.message);
    }
  };

  const getNodeColor = (node) => {
    if (!node.resolved)
      return { background: theme.secondary, border: "#333333" };

    // Get vulnerability and directory scan data
    const vulnerabilities = node.vulnerabilities || [];
    const directoryScan = node.directoryScan || {};
    const openPorts = node.open_ports || [];

    // Check for critical vulnerabilities
    const criticalVulns = vulnerabilities.filter(
      (v) => v.severity === "Critical" || v.severity === "High"
    );

    // Check for directory exposure (high risk if many directories found)
    const hasDirectoryExposure = directoryScan.total_found > 10;

    // Check for risky open ports
    const riskyPorts = [21, 22, 23, 25, 110, 135, 139, 445, 1433, 3389, 5900];
    const hasRiskyPorts = openPorts.some((port) =>
      riskyPorts.includes(port.port)
    );

    // Color priority: Critical vulnerabilities > Directory exposure > Risky ports > Other vulnerabilities > Safe
    if (criticalVulns.length > 0) {
      return {
        background: theme.critical,
        border: "#cc001b",
        riskLevel: "critical",
      };
    } else if (hasDirectoryExposure) {
      return {
        background: "#ff5500",
        border: "#cc4400",
        riskLevel: "high",
      };
    } else if (hasRiskyPorts) {
      return {
        background: theme.high,
        border: "#cc2233",
        riskLevel: "high",
      };
    } else if (vulnerabilities.length > 0) {
      return {
        background: theme.warning,
        border: "#cc8800",
        riskLevel: "medium",
      };
    } else if (openPorts.length > 0) {
      return {
        background: "#ff3355",
        border: "#ff0022",
        riskLevel: "low",
      };
    } else {
      return {
        background: theme.success,
        border: "#00cc66",
        riskLevel: "safe",
      };
    }
  };

  const getNodeSize = (node) => {
    const baseSizes = {
      domain: 30,
      subdomain: 20,
      default: 18,
    };

    let size = baseSizes[node.type] || baseSizes.default;

    // Increase size based on vulnerabilities
    const vulnCount = node.vulnerabilities ? node.vulnerabilities.length : 0;
    if (vulnCount > 0) {
      size += Math.min(vulnCount * 2, 10);
    }

    // Increase size based on directory exposure
    const directoryCount = node.directoryScan
      ? node.directoryScan.total_found
      : 0;
    if (directoryCount > 5) {
      size += Math.min(directoryCount * 0.5, 5);
    }

    // Increase size based on open ports
    const portCount = node.open_ports ? node.open_ports.length : 0;
    if (portCount > 3) {
      size += Math.min(portCount, 3);
    }

    return size;
  };

  const getEdgeColor = (link) => {
    return { color: theme.textSecondary, highlight: theme.primary };
  };

  const createNodeTooltip = (node) => {
    const vulnCount = node.vulnerabilities ? node.vulnerabilities.length : 0;
    const portCount = node.open_ports ? node.open_ports.length : 0;
    const directoryCount = node.directoryScan
      ? node.directoryScan.total_found
      : 0;

    return `
    <div style="
      background: ${theme.dark};
      border: 1px solid ${theme.primary};
      border-radius: 8px;
      padding: 12px;
      color: ${theme.text};
      font-family: 'Courier New', monospace;
      max-width: 300px;
      box-shadow: 0 4px 20px rgba(255, 0, 34, 0.3);
    ">
      <div style="font-weight: bold; color: ${
        theme.primary
      }; margin-bottom: 8px;">
        ${node.name}
      </div>
      <div style="font-size: 12px; line-height: 1.4;">
        <strong>Type:</strong> ${node.type}<br/>
        <strong>Status:</strong> <span style="color: ${
          node.resolved ? theme.primary : theme.danger
        }">${node.resolved ? "Resolved" : "Unresolved"}</span><br/>
        ${
          node.ips && node.ips.length > 0
            ? `<strong>IPs:</strong> ${node.ips.join(", ")}<br/>`
            : ""
        }
        ${portCount > 0 ? `<strong>Open Ports:</strong> ${portCount}<br/>` : ""}
        ${
          vulnCount > 0
            ? `<strong>Vulnerabilities:</strong> <span style="color: ${
                vulnCount > 0 ? theme.danger : theme.success
              }">${vulnCount}</span><br/>`
            : ""
        }
        ${
          directoryCount > 0
            ? `<strong>Directories Found:</strong> <span style="color: ${
                directoryCount > 5 ? theme.warning : theme.success
              }">${directoryCount}</span><br/>`
            : ""
        }
        <strong>Risk Level:</strong> <span style="color: ${
          getNodeColor(node).background
        }">${getNodeColor(node).riskLevel?.toUpperCase() || "UNKNOWN"}</span>
      </div>
    </div>
  `;
  };

  const getNodeIcon = (node) => {
    const iconProps = { size: 16 };

    if (node.icon) {
      switch (node.icon) {
        case "domain":
          return <FaGlobe {...iconProps} />;
        case "web":
          return <FaCodeBranch {...iconProps} />;
        case "server":
          return <FaServer {...iconProps} />;
        case "database":
          return <FaDatabase {...iconProps} />;
        case "mail":
          return <FaLink {...iconProps} />;
        case "file":
          return <FaFileCode {...iconProps} />;
        default:
          return <FaNetworkWired {...iconProps} />;
      }
    }

    const services = node.services || [];
    if (services.some((s) => s.includes("http")))
      return <FaCodeBranch {...iconProps} />;
    if (services.some((s) => s.includes("ssh")))
      return <FaServer {...iconProps} />;
    if (services.some((s) => s.includes("mysql")))
      return <FaDatabase {...iconProps} />;

    return <FaNetworkWired {...iconProps} />;
  };

  const getSeverityColor = (severity) => {
    const severityMap = {
      Critical: theme.critical,
      High: theme.high,
      Medium: theme.warning,
      Low: theme.low,
      Unknown: theme.textSecondary,
    };
    return severityMap[severity] || theme.textSecondary;
  };

  const handleNodeClick = (params) => {
    if (params.nodes.length) {
      const nodeId = params.nodes[0];
      const node = subdomainData.find((n) => n.id === nodeId);
      if (node) {
        setSelectedNode(node);
        setSidebarOpen(true);
      }
    } else {
      setSelectedNode(null);
      setSidebarOpen(false);
    }
  };

  useEffect(() => {
    if (!networkRef.current || !subdomainData.length) return;

    const filteredNodes = subdomainData.filter((node) => {
      const matchesSearch = node.label
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesCategory =
        categoryFilter === "all" || node.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });

    const filteredEdges = edgesData.filter((edge) => {
      const fromNode = filteredNodes.find((n) => n.id === edge.from);
      const toNode = filteredNodes.find((n) => n.id === edge.to);
      return fromNode && toNode;
    });

    const nodes = new DataSet(filteredNodes);
    const edges = new DataSet(filteredEdges);

    const network = new Network(
      networkRef.current,
      { nodes, edges },
      {
        nodes: {
          shape: "dot",
          borderWidth: 2,
          shadow: {
            enabled: true,
            color: "rgba(255, 0, 34, 0.5)",
            size: 10,
            x: 0,
            y: 0,
          },
          font: {
            color: theme.text,
            size: 12,
            face: "Courier New",
            strokeWidth: 2,
            strokeColor: theme.dark,
          },
        },
        edges: {
          width: 2,
          shadow: {
            enabled: true,
            color: "rgba(255, 0, 34, 0.3)",
            size: 5,
          },
          font: {
            color: theme.text,
            size: 10,
            strokeWidth: 2,
            strokeColor: theme.dark,
          },
          smooth: {
            type: "continuous",
            roundness: 0.3,
          },
        },
        physics: {
          enabled: true,
          stabilization: { iterations: 100 },
        },
        interaction: {
          hover: true,
          tooltipDelay: 100,
          dragNodes: true,
          dragView: true,
          zoomView: true,
          selectable: true,
          selectConnectedEdges: true,
        },
      }
    );

    network.on("click", handleNodeClick);
    network.on("doubleClick", handleNodeClick);

    network.on("hoverNode", () => {
      network.canvas.body.container.style.cursor = "pointer";
    });

    network.on("blurNode", () => {
      network.canvas.body.container.style.cursor = "default";
    });

    network.on("dragStart", () => {
      network.canvas.body.container.style.cursor = "grabbing";
    });

    return () => {
      if (network) {
        network.destroy();
      }
    };
  }, [subdomainData, edgesData, searchTerm, categoryFilter]);

  const categories = [...new Set(subdomainData.map((n) => n.category))];

  const resetPositions = () => {
    if (networkRef.current && subdomainData.length) {
      const nodes = new DataSet(
        subdomainData.map((node) => ({
          ...node,
          x: undefined,
          y: undefined,
          fixed: false,
        }))
      );
      const edges = new DataSet(edgesData);

      new Network(
        networkRef.current,
        { nodes, edges },
        {
          physics: { enabled: false },
          interaction: { dragNodes: true, dragView: true, zoomView: true },
        }
      );
    }
  };

  const handleStartScan = () => {
    if (!scanDomain.trim()) {
      alert("Please enter a domain to scan");
      return;
    }
    startSubdomainScan(scanDomain.trim());
  };

  const StatusIndicator = ({ status, progress }) => {
    const statusConfig = {
      running: {
        color: theme.primary,
        text: `Scanning... ${progress || ""}`,
      },
      completed: {
        color: theme.success,
        text: "Scan completed!",
      },
      error: {
        color: theme.danger,
        text: "Scan failed",
      },
      starting: {
        color: theme.warning,
        text: "Starting scan...",
      },
    };

    const config = statusConfig[status] || statusConfig.running;

    return (
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            backgroundColor: config.color,
            boxShadow: `0 0 10px ${config.color}`,
          }}
        />
        <span
          style={{ color: config.color, fontSize: "12px", fontWeight: "bold" }}
        >
          {config.text}
        </span>
      </div>
    );
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
    setSelectedNode(null);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getPortRiskLevel = (port) => {
    const highRiskPorts = [21, 22, 23, 25, 53, 80, 443, 445, 3389, 5900];
    const mediumRiskPorts = [
      110, 111, 135, 139, 143, 993, 995, 1723, 3306, 8080,
    ];

    if (highRiskPorts.includes(port)) return "High";
    if (mediumRiskPorts.includes(port)) return "Medium";
    return "Low";
  };

  const getPortVulnerabilities = (port) => {
    const vulnMap = {
      21: ["FTP bounce attacks", "Weak authentication"],
      22: ["SSH brute force", "Weak keys"],
      23: ["Telnet eavesdropping", "No encryption"],
      25: ["SMTP injection", "Open relay"],
      53: ["DNS poisoning", "Amplification attacks"],
      80: ["Web vulnerabilities", "Injection attacks"],
      443: ["SSL/TLS vulnerabilities", "Web attacks"],
      445: ["SMB exploits", "EternalBlue"],
      3389: ["RDP brute force", "BlueKeep"],
    };
    return vulnMap[port] || [];
  };

  const getPortRecommendation = (port) => {
    const recommendations = {
      21: "Use SFTP/FTPS instead of FTP",
      22: "Use key-based authentication and fail2ban",
      23: "Disable Telnet, use SSH",
      25: "Configure SMTP properly with authentication",
      53: "Implement DNSSEC",
      80: "Redirect to HTTPS",
      443: "Use modern TLS configurations",
      445: "Close if not needed for file sharing",
    };
    return recommendations[port] || "Ensure proper security configuration";
  };

  const getStatusColor = (status, theme) => {
    switch (status) {
      case 200:
        return theme.success;
      case 301:
      case 302:
        return theme.warning;
      case 403:
        return theme.danger;
      case 404:
        return theme.textSecondary;
      default:
        return theme.primary;
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case "Critical":
        return theme.critical;
      case "High":
        return theme.high;
      case "Medium":
        return theme.warning;
      case "Low":
        return theme.success;
      default:
        return theme.textSecondary;
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `linear-gradient(135deg, ${theme.darker} 0%, ${theme.dark} 50%, ${theme.darker} 100%)`,
        color: theme.text,
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      }}
    >
      {/* Animated Background */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
          radial-gradient(circle at 20% 80%, rgba(255, 0, 34, 0.1) 0%, transparent 50%),
          radial-gradient(circle at 80% 20%, rgba(0, 0, 0, 0.3) 0%, transparent 50%),
          radial-gradient(circle at 40% 40%, rgba(255, 0, 34, 0.05) 0%, transparent 50%)
        `,
          zIndex: 0,
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <header
          style={{
            background: `linear-gradient(90deg, ${theme.dark} 0%, rgba(26, 26, 26, 0.8) 100%)`,
            borderBottom: `1px solid ${theme.primary}20`,
            padding: "20px 0",
            backdropFilter: "blur(10px)",
          }}
        >
          <div
            style={{
              maxWidth: "1400px",
              margin: "0 auto",
              padding: "0 20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  background: `linear-gradient(45deg, ${theme.primary}, ${theme.danger})`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  fontSize: "2.5rem",
                  fontWeight: "bold",
                  fontFamily: "'Courier New', monospace",
                }}
              >
                Telsem
              </h1>
              <p
                style={{
                  margin: "5px 0 0 0",
                  color: theme.textSecondary,
                  fontSize: "1rem",
                }}
              >
                Advanced Subdomain Intelligence Platform
              </p>
            </div>

            {user && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "15px",
                }}
              >
                <div
                  style={{
                    padding: "8px 16px",
                    background: theme.light,
                    border: `1px solid ${theme.primary}30`,
                    borderRadius: "20px",
                    fontSize: "14px",
                  }}
                >
                  User: {user.username}
                </div>
              </div>
            )}
          </div>
        </header>

        <main
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "20px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "30px",
              borderBottom: `1px solid ${theme.primary}20`,
              paddingBottom: "10px",
              flexWrap: "wrap",
            }}
          >
            {[
              { id: "scan", icon: FaSearch, label: "Scan" },
              { id: "history", icon: FaHistory, label: "History" },
              { id: "uploads", icon: FaCloudUploadAlt, label: "Uploads" },
              { id: "cve", icon: FaBug, label: "CVE Search" },
              {
                id: "network-analysis",
                icon: FaNetworkWired,
                label: "Network Analysis",
              },
              { id: "tools", icon: FaCogs, label: "Tools" },
            ].map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: "12px 24px",
                    background:
                      activeTab === tab.id ? theme.primary : "transparent",
                    border: `1px solid ${
                      activeTab === tab.id ? theme.primary : theme.textSecondary
                    }30`,
                    borderRadius: "8px",
                    color: activeTab === tab.id ? theme.dark : theme.text,
                    fontWeight: "bold",
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    textTransform: "capitalize",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexShrink: 0,
                  }}
                >
                  <IconComponent size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "scan" && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "30px",
                marginBottom: "30px",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto auto auto",
                  gap: "15px",
                  alignItems: "end",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "8px",
                      color: theme.primary,
                      fontWeight: "bold",
                      fontSize: "14px",
                    }}
                  >
                    <FaSearch style={{ marginRight: "8px" }} />
                    DOMAIN TO SCAN
                  </label>
                  <input
                    type="text"
                    placeholder="Enter domain (e.g., example.com)"
                    value={scanDomain}
                    onChange={(e) => setScanDomain(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "15px",
                      background: theme.darker,
                      border: `1px solid ${theme.primary}40`,
                      borderRadius: "8px",
                      color: theme.text,
                      fontSize: "16px",
                      outline: "none",
                      transition: "all 0.3s ease",
                    }}
                    onFocus={(e) =>
                      (e.target.style.borderColor = theme.primary)
                    }
                    onBlur={(e) =>
                      (e.target.style.borderColor = `${theme.primary}40`)
                    }
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "8px",
                      color: theme.primary,
                      fontWeight: "bold",
                      fontSize: "14px",
                      opacity: 0,
                    }}
                  >
                    Upload
                  </label>
                  <label
                    style={{
                      padding: "15px 20px",
                      background: theme.darker,
                      border: `1px solid ${theme.primary}40`,
                      borderRadius: "8px",
                      color: theme.text,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <FaFileImport />
                    Import JSON
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileUpload}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "8px",
                      color: theme.primary,
                      fontWeight: "bold",
                      fontSize: "14px",
                      opacity: 0,
                    }}
                  >
                    Export
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      onClick={exportToJSON}
                      disabled={!scanStatus?.scanId && !importedData}
                      style={{
                        padding: "15px 20px",
                        background: theme.darker,
                        border: `1px solid ${theme.primary}40`,
                        borderRadius: "8px",
                        color: theme.text,
                        cursor:
                          !scanStatus?.scanId && !importedData
                            ? "not-allowed"
                            : "pointer",
                        opacity: !scanStatus?.scanId && !importedData ? 0.6 : 1,
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        transition: "all 0.3s ease",
                      }}
                    >
                      <FaFileExport />
                      JSON
                    </button>
                    <button
                      onClick={exportToCSV}
                      disabled={!scanStatus?.scanId}
                      style={{
                        padding: "15px 20px",
                        background: theme.darker,
                        border: `1px solid ${theme.primary}40`,
                        borderRadius: "8px",
                        color: theme.text,
                        cursor: !scanStatus?.scanId ? "not-allowed" : "pointer",
                        opacity: !scanStatus?.scanId ? 0.6 : 1,
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        transition: "all 0.3s ease",
                      }}
                    >
                      <FaFileExport />
                      CSV
                    </button>
                  </div>
                </div>

                {/* Scan Button */}
                <button
                  onClick={handleStartScan}
                  disabled={isLoading || !authToken}
                  style={{
                    padding: "15px 30px",
                    background: isLoading
                      ? theme.textSecondary
                      : `linear-gradient(45deg, ${theme.primary}, ${theme.danger})`,
                    border: "none",
                    borderRadius: "8px",
                    color: theme.dark,
                    fontWeight: "bold",
                    fontSize: "16px",
                    cursor: isLoading || !authToken ? "not-allowed" : "pointer",
                    opacity: isLoading || !authToken ? 0.6 : 1,
                    transition: "all 0.3s ease",
                    boxShadow: `0 4px 15px ${theme.primary}40`,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {isLoading ? <FaCogs className="spin" /> : ""}
                  {isLoading ? "SCANNING..." : "START SCAN"}
                </button>
              </div>

              {/* Status Display */}
              {scanStatus && (
                <div
                  style={{
                    padding: "20px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}30`,
                    borderRadius: "8px",
                    marginBottom: "20px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "10px",
                    }}
                  >
                    <StatusIndicator status={scanStatus.status} />
                    <span
                      style={{ color: theme.textSecondary, fontSize: "12px" }}
                    >
                      {scanStatus.note}
                    </span>
                  </div>
                  <div style={{ color: theme.text, fontSize: "14px" }}>
                    {scanStatus.message}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Network Analysis Panel */}
          {activeTab === "network-analysis" && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "30px",
                marginBottom: "30px",
              }}
            >
              <h3
                style={{
                  color: theme.primary,
                  marginBottom: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <FaNetworkWired />
                Network Analysis
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "20px",
                  marginBottom: "20px",
                }}
              >
                <button
                  onClick={analyzeGraphMetrics}
                  disabled={!scanStatus?.results && !importedData}
                  style={{
                    padding: "15px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}40`,
                    borderRadius: "8px",
                    color: theme.text,
                    cursor:
                      !scanStatus?.results && !importedData
                        ? "not-allowed"
                        : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    justifyContent: "center",
                  }}
                >
                  <FaChartBar />
                  Analyze Graph Metrics
                </button>

                <button
                  onClick={importToNeo4j}
                  disabled={!scanStatus?.results && !importedData}
                  style={{
                    padding: "15px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}40`,
                    borderRadius: "8px",
                    color: theme.text,
                    cursor:
                      !scanStatus?.results && !importedData
                        ? "not-allowed"
                        : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    justifyContent: "center",
                  }}
                >
                  <FaDatabase />
                  Import to Neo4j
                </button>
              </div>

              {/* Display analysis results */}
              {networkAnalysisResults && (
                <div
                  style={{
                    background: theme.darker,
                    border: `1px solid ${theme.primary}30`,
                    borderRadius: "8px",
                    padding: "20px",
                    marginTop: "20px",
                  }}
                >
                  <h4 style={{ color: theme.primary, marginBottom: "15px" }}>
                    Analysis Results
                  </h4>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "15px",
                    }}
                  >
                    <MetricCard
                      title="Critical Nodes"
                      value={networkAnalysisResults.criticalNodes?.length || 0}
                      color={theme.primary}
                    />
                    <MetricCard
                      title="Network Density"
                      value={networkAnalysisResults.density?.toFixed(3) || "0"}
                      color={theme.warning}
                    />
                    <MetricCard
                      title="Communities"
                      value={networkAnalysisResults.communities?.length || 0}
                      color={theme.success}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Uploads Panel */}
          {activeTab === "uploads" && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "30px",
                marginBottom: "30px",
              }}
            >
              <h3
                style={{
                  color: theme.primary,
                  marginBottom: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <FaCloudUploadAlt />
                Uploaded Scans
              </h3>

              {uploadedScans.length > 0 ? (
                <div
                  style={{
                    display: "grid",
                    gap: "15px",
                  }}
                >
                  {uploadedScans.map((scan) => (
                    <div
                      key={scan.id}
                      style={{
                        padding: "20px",
                        background: theme.darker,
                        border: `1px solid ${theme.primary}20`,
                        borderRadius: "8px",
                        cursor: "pointer",
                        transition: "all 0.3s ease",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                      onClick={() => loadUploadedScan(scan.id)}
                    >
                      <div>
                        <div
                          style={{
                            fontWeight: "bold",
                            color: theme.text,
                            marginBottom: "5px",
                          }}
                        >
                          {scan.filename}
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: theme.textSecondary,
                          }}
                        >
                          Size: {formatFileSize(scan.file_size)} • Uploaded:{" "}
                          {new Date(scan.uploaded_at).toLocaleString()}
                        </div>
                      </div>
                      <button
                        style={{
                          padding: "8px 16px",
                          background: theme.primary,
                          color: theme.dark,
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontWeight: "bold",
                          fontSize: "12px",
                        }}
                      >
                        Load Scan
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: "40px",
                    textAlign: "center",
                    color: theme.textSecondary,
                    background: theme.darker,
                    borderRadius: "8px",
                    border: `2px dashed ${theme.primary}30`,
                  }}
                >
                  <FaCloudUploadAlt
                    size={48}
                    style={{ marginBottom: "15px", opacity: 0.5 }}
                  />
                  <div>No uploaded scans yet</div>
                  <div style={{ fontSize: "14px", marginTop: "5px" }}>
                    Upload JSON scan results using the import button in the Scan
                    tab
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CVE Search Panel */}
          {activeTab === "cve" && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "30px",
                marginBottom: "30px",
              }}
            >
              <h3
                style={{
                  color: theme.primary,
                  marginBottom: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <FaBug />
                CVE Database Search
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: "15px",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <input
                    type="text"
                    placeholder="Search for CVEs (e.g., 'Apache', 'SSH', 'RCE')"
                    value={cveSearchTerm}
                    onChange={(e) => setCveSearchTerm(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "15px",
                      background: theme.darker,
                      border: `1px solid ${theme.primary}40`,
                      borderRadius: "8px",
                      color: theme.text,
                      fontSize: "16px",
                      outline: "none",
                    }}
                  />
                </div>
                <button
                  onClick={searchCVE}
                  disabled={isSearchingCve}
                  style={{
                    padding: "15px 30px",
                    background: `linear-gradient(45deg, ${theme.primary}, ${theme.danger})`,
                    border: "none",
                    borderRadius: "8px",
                    color: theme.dark,
                    fontWeight: "bold",
                    cursor: isSearchingCve ? "not-allowed" : "pointer",
                    opacity: isSearchingCve ? 0.6 : 1,
                  }}
                >
                  {isSearchingCve ? "Searching..." : "Search CVE"}
                </button>
              </div>

              {cveResults && (
                <div>
                  <h4 style={{ color: theme.text, marginBottom: "15px" }}>
                    Search Results
                  </h4>
                  <div
                    style={{
                      background: theme.darker,
                      borderRadius: "8px",
                      padding: "20px",
                      maxHeight: "400px",
                      overflowY: "auto",
                    }}
                  >
                    {cveResults.cves ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "15px",
                        }}
                      >
                        <div
                          style={{
                            color: theme.textSecondary,
                            textAlign: "center",
                          }}
                        >
                          CVE results would be displayed here
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          color: theme.textSecondary,
                          textAlign: "center",
                        }}
                      >
                        No CVE results found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tools Panel */}
          {activeTab === "tools" && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "30px",
                marginBottom: "30px",
              }}
            >
              <h3 style={{ color: theme.primary, marginBottom: "20px" }}>
                <FaCogs style={{ marginRight: "10px" }} />
                Data Tools
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                  gap: "20px",
                }}
              >
                <div
                  style={{
                    padding: "25px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}20`,
                    borderRadius: "8px",
                    textAlign: "center",
                  }}
                >
                  <FaFileImport
                    size={40}
                    style={{ color: theme.primary, marginBottom: "15px" }}
                  />
                  <div
                    style={{
                      fontWeight: "bold",
                      marginBottom: "8px",
                      fontSize: "16px",
                    }}
                  >
                    Import JSON
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: theme.textSecondary,
                      marginBottom: "15px",
                      lineHeight: "1.4",
                    }}
                  >
                    Upload existing scan results in JSON format
                  </div>
                  <label
                    style={{
                      padding: "10px 20px",
                      background: theme.primary,
                      color: theme.dark,
                      border: "none",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "14px",
                      fontWeight: "bold",
                      display: "inline-block",
                    }}
                  >
                    Choose File
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileUpload}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>

                <div
                  style={{
                    padding: "25px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}20`,
                    borderRadius: "8px",
                    textAlign: "center",
                  }}
                >
                  <FaFileExport
                    size={40}
                    style={{ color: theme.primary, marginBottom: "15px" }}
                  />
                  <div
                    style={{
                      fontWeight: "bold",
                      marginBottom: "8px",
                      fontSize: "16px",
                    }}
                  >
                    Export Data
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: theme.textSecondary,
                      marginBottom: "15px",
                      lineHeight: "1.4",
                    }}
                  >
                    Download scan results in multiple formats
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      justifyContent: "center",
                    }}
                  >
                    <button
                      onClick={exportToJSON}
                      disabled={!scanStatus?.scanId && !importedData}
                      style={{
                        padding: "10px 16px",
                        background: theme.primary,
                        color: theme.dark,
                        border: "none",
                        borderRadius: "6px",
                        cursor:
                          !scanStatus?.scanId && !importedData
                            ? "not-allowed"
                            : "pointer",
                        opacity: !scanStatus?.scanId && !importedData ? 0.6 : 1,
                        fontSize: "13px",
                        fontWeight: "bold",
                      }}
                    >
                      JSON
                    </button>
                    <button
                      onClick={exportToCSV}
                      disabled={!scanStatus?.scanId}
                      style={{
                        padding: "10px 16px",
                        background: theme.primary,
                        color: theme.dark,
                        border: "none",
                        borderRadius: "6px",
                        cursor: !scanStatus?.scanId ? "not-allowed" : "pointer",
                        opacity: !scanStatus?.scanId ? 0.6 : 1,
                        fontSize: "13px",
                        fontWeight: "bold",
                      }}
                    >
                      CSV
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Graph Container */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: sidebarOpen
                ? "280px 1fr 600px"
                : "280px 1fr",
              gap: "20px",
              height: "600px",
              transition: "grid-template-columns 0.3s ease",
            }}
          >
            {/* Left Sidebar */}
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {/* Search */}
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: theme.primary,
                    fontWeight: "bold",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FaSearch />
                  SEARCH
                </label>
                <input
                  type="text"
                  placeholder="Filter subdomains..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}30`,
                    borderRadius: "6px",
                    color: theme.text,
                    fontSize: "14px",
                  }}
                />
              </div>

              {/* Filters */}
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: theme.primary,
                    fontWeight: "bold",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FaFilter />
                  FILTER BY TYPE
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: theme.darker,
                    border: `1px solid ${theme.primary}30`,
                    borderRadius: "6px",
                    color: theme.text,
                    fontSize: "14px",
                  }}
                >
                  <option value="all">All Types</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stats */}
              <div
                style={{
                  padding: "15px",
                  background: theme.darker,
                  border: `1px solid ${theme.primary}20`,
                  borderRadius: "8px",
                }}
              >
                <h4
                  style={{
                    margin: "0 0 10px 0",
                    color: theme.primary,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FaChartBar />
                  STATISTICS
                </h4>
                <div style={{ fontSize: "12px", lineHeight: "1.6" }}>
                  <div>
                    Nodes: <strong>{graphStats.nodes}</strong>
                  </div>
                  <div>
                    Edges: <strong>{graphStats.edges}</strong>
                  </div>
                  {graphStats.statistics && (
                    <>
                      <div>
                        Resolved:{" "}
                        <strong>{graphStats.statistics.resolved}</strong>
                      </div>
                      <div>
                        Open Ports:{" "}
                        <strong>{graphStats.statistics.open_ports}</strong>
                      </div>
                      <div>
                        Vulnerabilities:{" "}
                        <strong style={{ color: theme.danger }}>
                          {graphStats.statistics.vulnerabilities}
                        </strong>
                      </div>
                    </>
                  )}
                  <div>
                    Filtered:{" "}
                    <strong>
                      {searchTerm || categoryFilter !== "all" ? "Yes" : "No"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <button
                onClick={resetPositions}
                style={{
                  padding: "10px",
                  background: "transparent",
                  border: `1px solid ${theme.primary}`,
                  borderRadius: "6px",
                  color: theme.primary,
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <FaCogs />
                Reset Layout
              </button>

              {/* Sidebar Toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{
                  padding: "10px",
                  background: sidebarOpen ? theme.primary : "transparent",
                  border: `1px solid ${theme.primary}`,
                  borderRadius: "6px",
                  color: sidebarOpen ? theme.dark : theme.primary,
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                {sidebarOpen ? <FaEyeSlash /> : <FaEye />}
                {sidebarOpen ? "Hide Details" : "Show Details"}
              </button>
            </div>

            {/* Graph */}
            <div
              style={{
                background: theme.darker,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                ref={networkRef}
                style={{
                  width: "100%",
                  height: "100%",
                  background: `radial-gradient(circle at center, ${theme.dark} 0%, ${theme.darker} 100%)`,
                }}
              />

              {/* Graph Overlay */}
              {subdomainData.length === 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    textAlign: "center",
                    color: theme.textSecondary,
                  }}
                >
                  <div style={{ fontSize: "48px", marginBottom: "10px" }}>
                    Network
                  </div>
                  <div>
                    Start a scan or upload JSON data to visualize subdomains
                  </div>
                </div>
              )}
            </div>

            {/* Enhanced Node Details Sidebar */}
            {sidebarOpen && selectedNode && (
              <EnhancedNodeSidebar
                node={selectedNode}
                isOpen={sidebarOpen}
                onClose={closeSidebar}
                theme={theme}
                authToken={authToken}
                API_BASE={API_BASE}
              />
            )}
          </div>

          {/* History Panel */}
          {activeTab === "history" && scanHistory.length > 0 && (
            <div
              style={{
                background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.dark} 100%)`,
                border: `1px solid ${theme.primary}20`,
                borderRadius: "15px",
                padding: "25px",
                marginTop: "20px",
              }}
            >
              <h3
                style={{
                  color: theme.primary,
                  marginBottom: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <FaHistory />
                Scan History
              </h3>
              <div
                style={{
                  display: "grid",
                  gap: "10px",
                }}
              >
                {scanHistory.map((scan) => (
                  <div
                    key={scan.id}
                    style={{
                      padding: "15px",
                      background: theme.darker,
                      border: `1px solid ${theme.primary}20`,
                      borderRadius: "8px",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <strong style={{ color: theme.text }}>
                        {scan.domain}
                      </strong>
                      <span
                        style={{
                          color:
                            scan.status === "completed"
                              ? theme.primary
                              : scan.status === "failed"
                              ? theme.danger
                              : theme.warning,
                          fontSize: "12px",
                          fontWeight: "bold",
                        }}
                      >
                        {scan.status.toUpperCase()}
                      </span>
                    </div>
                    <div
                      style={{ fontSize: "12px", color: theme.textSecondary }}
                    >
                      Found: {scan.subdomains_found} subdomains •{" "}
                      {new Date(scan.start_time).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .spin {
            animation: spin 1s linear infinite;
          }
        `}
      </style>
    </div>
  );
};

const MetricCard = ({ title, value, color }) => (
  <div
    style={{
      padding: "15px",
      background: "#0a0a0a",
      border: `1px solid ${color}30`,
      borderRadius: "8px",
      textAlign: "center",
    }}
  >
    <div
      style={{
        fontSize: "24px",
        fontWeight: "bold",
        color: color,
      }}
    >
      {value}
    </div>
    <div
      style={{
        fontSize: "12px",
        color: "#888888",
        textTransform: "uppercase",
      }}
    >
      {title}
    </div>
  </div>
);

export default SubdomainGraphCreative;