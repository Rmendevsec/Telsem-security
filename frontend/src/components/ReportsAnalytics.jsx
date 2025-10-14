import React, { useState, useEffect } from 'react';
import GraphVisualization from '../components/AssetGraphVisualization';
import NodeSidebar from '../components/NodeSidebar';
import { scanAPI } from '../service/api';
import { Plus, RefreshCw } from 'lucide-react';

const Dashboard = () => {
  const [scans, setScans] = useState([]);
  const [currentScan, setCurrentScan] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newScanDomain, setNewScanDomain] = useState('');

  const createNewScan = async () => {
    if (!newScanDomain) return;
    
    try {
      const response = await scanAPI.createScan(newScanDomain);
      alert(`Scan started with ID: ${response.data.scan_id}`);
      setNewScanDomain('');
    } catch (error) {
      alert('Error starting scan');
    }
  };

  const handleNodeClick = (node) => {
    setSelectedNode(node);
    setSidebarOpen(true);
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '30px' }}>
        <h1>Subdomain Discovery Dashboard</h1>
        
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Enter domain to scan (e.g., example.com)"
            value={newScanDomain}
            onChange={(e) => setNewScanDomain(e.target.value)}
            style={{
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '5px',
              flex: 1,
              maxWidth: '400px'
            }}
          />
          <button
            onClick={createNewScan}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            <Plus size={16} />
            Start Scan
          </button>
        </div>
      </div>

      {/* Demo Data for Visualization */}
      {!currentScan && (
        <div>
          <GraphVisualization 
            data={{
              target_domain: 'example.com',
              subdomains: [
                { id: 1, subdomain: 'api.example.com', ip_address: '192.168.1.1', source: 'subfinder' },
                { id: 2, subdomain: 'admin.example.com', ip_address: '192.168.1.2', source: 'crt.sh' },
                { id: 3, subdomain: 'test.example.com', ip_address: '192.168.1.3', source: 'shodan' },
                { id: 4, subdomain: 'dev.example.com', ip_address: '192.168.1.4', source: 'subfinder' },
              ]
            }}
            onNodeClick={handleNodeClick}
          />
        </div>
      )}

      <NodeSidebar 
        node={selectedNode}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
    </div>
  );
};

export default Dashboard;