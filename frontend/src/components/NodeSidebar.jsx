import React from 'react';
import { X, Globe, Server, Shield, ExternalLink } from 'lucide-react';

const NodeSidebar = ({ node, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="sidebar" style={{
      position: 'fixed',
      right: 0,
      top: 0,
      width: '400px',
      height: '100vh',
      background: 'white',
      boxShadow: '-2px 0 10px rgba(0,0,0,0.1)',
      padding: '20px',
      overflowY: 'auto',
      zIndex: 1000
    }}>
      <div className="sidebar-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        borderBottom: '1px solid #eee',
        paddingBottom: '10px'
      }}>
        <h3 style={{ margin: 0 }}>Node Details</h3>
        <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
          <X size={20} />
        </button>
      </div>

      <div className="node-info">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '15px' }}>
          <Globe style={{ marginRight: '10px' }} size={20} />
          <div>
            <h4 style={{ margin: 0 }}>{node.name}</h4>
            <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
              {node.isRoot ? 'Root Domain' : 'Subdomain'}
            </p>
          </div>
        </div>

        {node.ip_address && (
          <div style={{ marginBottom: '15px' }}>
            <strong>IP Address:</strong> {node.ip_address}
          </div>
        )}

        {node.source && (
          <div style={{ marginBottom: '15px' }}>
            <strong>Discovered via:</strong> {node.source}
          </div>
        )}

        {/* Port Information */}
        {node.ports && node.ports.length > 0 && (
          <div style={{ marginBottom: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
              <Server size={16} style={{ marginRight: '8px' }} />
              <strong>Open Ports</strong>
            </div>
            <div style={{ background: '#f8f9fa', padding: '10px', borderRadius: '5px' }}>
              {node.ports.map(port => (
                <div key={port.id} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between',
                  padding: '5px 0',
                  borderBottom: '1px solid #eee'
                }}>
                  <span>Port {port.port_number}/{port.protocol}</span>
                  {port.service && <span style={{ color: '#666' }}>{port.service}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
            <Shield size={16} style={{ marginRight: '8px' }} />
            <strong>Quick Actions</strong>
          </div>
          <button style={{
            display: 'flex',
            alignItems: 'center',
            padding: '8px 12px',
            background: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '14px'
          }}>
            <ExternalLink size={16} style={{ marginRight: '8px' }} />
            Scan Ports
          </button>
        </div>
      </div>
    </div>
  );
};

export default NodeSidebar;