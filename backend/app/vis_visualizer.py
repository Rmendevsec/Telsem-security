import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
import webbrowser
import sys

class NetworkVisualizer:
    def __init__(self):
        self.html_template = self.create_html_template()

    def create_html_template(self):
        """Create HTML template with horizontal layout and full-width visualization"""
        return """<!DOCTYPE html>
<html>
<head>
    <title>Network Topology Dashboard</title>
    <script type="text/javascript" src="https://unpkg.com/vis-network/standalone/umd/vis-network.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
            color: #ffffff;
            min-height: 100vh;
        }

        .dashboard-container {
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            padding: 20px;
            gap: 20px;
        }

        /* Summary Section - Horizontal Layout */
        .summary-section {
            background: linear-gradient(135deg, #2d2d2d 0%, #3d3d3d 100%);
            border-radius: 12px;
            padding: 25px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            border: 1px solid #444;
        }

        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 15px;
        }

        .stat-card {
            background: linear-gradient(135deg, #444 0%, #555 100%);
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            border-left: 4px solid #4fc3f7;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
        }

        .stat-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
        }

        .stat-card.router { border-left-color: #ff4444; }
        .stat-card.web_server { border-left-color: #44ff44; }
        .stat-card.linux_server { border-left-color: #4444ff; }
        .stat-card.windows_server { border-left-color: #ff44ff; }
        .stat-card.client { border-left-color: #666666; }
        .stat-card.unknown { border-left-color: #888888; }

        .stat-value {
            font-size: 2.2em;
            font-weight: 800;
            color: #4fc3f7;
            margin-bottom: 5px;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }

        .stat-card.router .stat-value { color: #ff4444; }
        .stat-card.web_server .stat-value { color: #44ff44; }
        .stat-card.linux_server .stat-value { color: #4444ff; }
        .stat-card.windows_server .stat-value { color: #ff44ff; }
        .stat-card.client .stat-value { color: #666666; }
        .stat-card.unknown .stat-value { color: #888888; }

        .stat-label {
            font-size: 0.9em;
            color: #cccccc;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .stat-detail {
            font-size: 0.8em;
            color: #999;
            margin-top: 5px;
        }

        /* Main Content Area */
        .main-content {
            display: flex;
            gap: 20px;
            flex: 1;
            min-height: 600px;
        }

        /* Visualization Area - Full Width */
        .visualization-area {
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 500px; 
            max-height: 110vh;
            background: #1a1a1a;
            border-radius: 12px;
            overflow: hidden; /* Contains graph */
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            border: 1px solid #444;
        }

        .visualization-header {
            background: #3d3d3d;
            padding: 20px;
            border-bottom: 1px solid #444;
        }

        .visualization-header h2 {
            color: #4fc3f7;
            margin-bottom: 10px;
        }

        .visualization-controls {
            display: flex;
            gap: 15px;
            flex-wrap: wrap;
        }

        .control-group {
            display: flex;
            gap: 10px;
            align-items: center;
        }

        .control-group select, .control-group button {
            background: #444;
            color: white;
            border: 1px solid #555;
            padding: 8px 12px;
            border-radius: 6px;
            cursor: pointer;
            transition: background 0.3s ease;
        }

        .control-group select:hover, .control-group button:hover {
            background: #555;
        }

        #mynetwork {
                width: 100%;
                height: 100%; 
                flex: 1; /* Expands to available space */
                background: #1a1a1a;
        }

        /* Sidebar */
        .sidebar {
            width: 350px;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        .sidebar-section {
            background: #2d2d2d;
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            border: 1px solid #444;
        }

        .sidebar-section h3 {
            color: #4fc3f7;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px solid #444;
        }

        .subnet-group {
            background: #3d3d3d;
            margin: 10px 0;
            border-radius: 8px;
            overflow: hidden;
        }

        .subnet-header {
            background: #444;
            padding: 12px 15px;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            transition: background 0.3s ease;
        }

        .subnet-header:hover {
            background: #555;
        }

        .subnet-devices {
            max-height: 0;
            overflow: hidden;
            transition: max-height 0.3s ease-out;
        }

        .subnet-devices.expanded {
            max-height: 300px;
            overflow-y: auto;
        }

        .device-item {
            padding: 10px 15px;
            border-bottom: 1px solid #444;
            cursor: pointer;
            transition: background 0.3s ease;
        }

        .device-item:hover {
            background: #4d4d4d;
        }

        .device-item:last-child {
            border-bottom: none;
        }

        .device-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .device-type {
            font-size: 0.75em;
            padding: 3px 8px;
            border-radius: 12px;
            background: #666;
            color: white;
        }

        .node-details {
            background: #3d3d3d;
            padding: 20px;
            border-radius: 8px;
        }

        .detail-section {
            margin-bottom: 20px;
        }

        .detail-section h4 {
            color: #ff9800;
            margin-bottom: 10px;
            border-bottom: 1px solid #555;
            padding-bottom: 5px;
        }

        .detail-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
        }

        .detail-item {
            margin-bottom: 8px;
        }

        .detail-label {
            font-weight: 600;
            color: #ccc;
            font-size: 0.9em;
        }

        .detail-value {
            color: white;
            word-break: break-all;
        }

        .ports-list {
            max-height: 200px;
            overflow-y: auto;
        }

        .port-item {
            background: #444;
            padding: 8px;
            margin: 5px 0;
            border-radius: 4px;
            border-left: 3px solid #4fc3f7;
        }

        /* Scrollbar Styling */
        ::-webkit-scrollbar {
            width: 8px;
        }

        ::-webkit-scrollbar-track {
            background: #2d2d2d;
        }

        ::-webkit-scrollbar-thumb {
            background: #555;
            border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb:hover {
            background: #666;
        }

        /* Responsive Design */
        @media (max-width: 1200px) {
            .main-content {
                flex-direction: column;
            }
            
            .sidebar {
                width: 100%;
            }
            
            .summary-grid {
                grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            }
        }

        @media (max-width: 768px) {
            .dashboard-container {
                padding: 10px;
            }
            
            .summary-grid {
                grid-template-columns: 1fr 1fr;
            }
            
            .visualization-controls {
                flex-direction: column;
            }
        }
    </style>
</head>
<body>
    <div class="dashboard-container">
        <!-- Summary Section - Horizontal Layout -->
        <div class="summary-section">
            <h2>Network Overview</h2>
            <div class="summary-grid" id="networkStats">
                <!-- Summary cards will be populated by JavaScript -->
            </div>
        </div>

        <!-- Main Content Area -->
        <div class="main-content">
            <!-- Visualization Area - Full Width -->
            <div class="visualization-area">
                <div class="visualization-header">
                    <h2>Network Topology</h2>
                    <div class="visualization-controls">
                        <div class="control-group">
                            <label>Filter by Type:</label>
                            <select id="deviceFilter" onchange="filterNodes()">
                                <option value="all">All Devices</option>
                                <option value="router">Routers</option>
                                <option value="web_server">Web Servers</option>
                                <option value="linux_server">Linux Servers</option>
                                <option value="windows_server">Windows Servers</option>
                                <option value="dns_server">DNS Servers</option>
                                <option value="client">Clients</option>
                                <option value="unknown">Unknown</option>
                            </select>
                        </div>
                        <div class="control-group">
                            <label>Layout:</label>
                            <button onclick="resetPhysics()">Reset Layout</button>
                            <button onclick="togglePhysics()">Toggle Physics</button>
                        </div>
                        <div class="control-group">
                            <button onclick="collapseAllSubnets()">Collapse All</button>
                            <button onclick="expandAllSubnets()">Expand All</button>
                        </div>
                    </div>
                </div>
                <div id="mynetwork"></div>
            </div>

            <!-- Sidebar -->
            <div class="sidebar">
                <!-- Subnet Groups -->
                <div class="sidebar-section">
                    <h3>Network Subnets</h3>
                    <div id="subnetList">
                        <!-- Subnet groups will be populated by JavaScript -->
                    </div>
                </div>

                <!-- Node Details -->
                <div class="sidebar-section">
                    <div id="nodeDetails" class="node-details" style="display: none;">
                        <h3>Device Details</h3>
                        <div id="detailsContent">
                            <!-- Node details will be populated by JavaScript -->
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script type="text/javascript">
        var network;
        var allNodes = [];
        var allEdges = [];
        var subnetGroups = {};
        var physicsEnabled = true;

        // Load network data
        fetch('network_graph.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok: ' + response.status);
                }
                return response.json();
            })
            .then(data => {
                console.log('Data loaded successfully:', data);
                if (data && data.nodes) {
                    initializeNetwork(data);
                } else {
                    showError('Invalid data structure: missing nodes');
                }
            })
            .catch(error => {
                showError('Error loading network data: ' + error.message);
                console.error('Fetch error:', error);
            });

        function initializeNetwork(data) {
            try {
                console.log('Initializing network with data:', data);
                
                allNodes = data.nodes || [];
                allEdges = data.edges || [];
                
                if (allNodes.length === 0) {
                    showError('No nodes found in data');
                    return;
                }

                // Create vis-network dataset
                var nodes = new vis.DataSet(allNodes);
                var edges = new vis.DataSet(allEdges);

                // Create subnet groups and update summary
                createSubnetGroups(allNodes);
                updateNetworkSummary(data);
                
                // Set network container
                var container = document.getElementById('mynetwork');
                
                // Define network options
                var options = {
                    physics: {
                        enabled: true,
                        stabilization: { iterations: 100 },
                        barnesHut: {
                            gravitationalConstant: -8000,
                            springConstant: 0.04,
                            springLength: 95
                        }
                    },
                    interaction: {
                        hover: true,
                        tooltipDelay: 200,
                        selectConnectedEdges: true,
                        hoverConnectedEdges: true
                    },
                    nodes: {
                        borderWidth: 2,
                        borderWidthSelected: 4,
                        shadow: true,
                        font: { 
                            size: 14, 
                            face: 'Segoe UI', 
                            color: '#ffffff',
                            strokeWidth: 2,
                            strokeColor: '#000000'
                        },
                        shape: 'dot',
                        scaling: {
                            min: 10,
                            max: 30
                        }
                    },
                    edges: {
                        color: { 
                            color: '#666666', 
                            highlight: '#ff4444',
                            hover: '#ff4444'
                        },
                        width: 2,
                        smooth: { 
                            enabled: true, 
                            type: 'continuous',
                            roundness: 0.5
                        },
                        arrows: { 
                            to: { 
                                enabled: true, 
                                scaleFactor: 0.8 
                            } 
                        },
                        hoverWidth: 3
                    },
                    groups: {
                        router: {
                            color: { background: '#ff4444', border: '#cc0000' },
                            shape: 'diamond',
                            size: 25
                        },
                        web_server: {
                            color: { background: '#44ff44', border: '#00cc00' },
                            shape: 'square',
                            size: 20
                        },
                        linux_server: {
                            color: { background: '#4444ff', border: '#0000cc' },
                            shape: 'triangle',
                            size: 20
                        },
                        windows_server: {
                            color: { background: '#ff44ff', border: '#cc00cc' },
                            shape: 'square',
                            size: 20
                        },
                        dns_server: {
                            color: { background: '#ffff44', border: '#cccc00' },
                            shape: 'triangle',
                            size: 18
                        },
                        infrastructure: {
                            color: { background: '#ff8844', border: '#cc6600' },
                            shape: 'diamond',
                            size: 25
                        },
                        client: {
                            color: { background: '#666666', border: '#444444' },
                            shape: 'dot',
                            size: 15
                        },
                        unknown: {
                            color: { background: '#888888', border: '#666666' },
                            shape: 'dot',
                            size: 15
                        }
                    }
                };

                // Initialize network
                network = new vis.Network(container, { nodes: nodes, edges: edges }, options);
                
                // Add event listeners
                network.on("click", function(properties) {
                    if (properties.nodes.length > 0) {
                        var nodeId = properties.nodes[0];
                        showNodeDetails(nodeId);
                        network.selectNodes([nodeId]);
                    } else {
                        hideNodeDetails();
                        network.selectNodes([]);
                    }
                });

                network.on("doubleClick", function(properties) {
                    if (properties.nodes.length > 0) {
                        network.focus(properties.nodes[0], { scale: 1.2, animation: true });
                    }
                });

                network.on("hoverNode", function(properties) {
                    var nodeId = properties.node;
                    highlightConnectedNodes(nodeId, true);
                });

                network.on("blurNode", function(properties) {
                    highlightConnectedNodes(properties.node, false);
                });

                console.log('Network initialized successfully');
                
            } catch (error) {
                showError('Error initializing network: ' + error.message);
                console.error('Initialization error:', error);
            }
        }

        function createSubnetGroups(nodes) {
            try {
                subnetGroups = {};
                var subnetList = document.getElementById('subnetList');
                subnetList.innerHTML = '';
                
                // Group nodes by subnet
                nodes.forEach(function(node) {
                    var subnet = node.subnet || node.group || 'default';
                    if (!subnetGroups[subnet]) {
                        subnetGroups[subnet] = [];
                    }
                    subnetGroups[subnet].push(node);
                });

                // Create subnet UI elements
                for (var subnet in subnetGroups) {
                    var subnetDiv = document.createElement('div');
                    subnetDiv.className = 'subnet-group';
                    subnetDiv.innerHTML = `
                        <div class="subnet-header" onclick="toggleSubnet('${subnet}')">
                            <span>${subnet}</span>
                            <span>${subnetGroups[subnet].length} devices</span>
                        </div>
                        <div id="devices-${subnet}" class="subnet-devices"></div>
                    `;
                    subnetList.appendChild(subnetDiv);
                    
                    updateSubnetDevices(subnet);
                }
                
                if (Object.keys(subnetGroups).length === 0) {
                    subnetList.innerHTML = '<div style="color: #999; text-align: center; padding: 20px;">No subnets found</div>';
                }
                
            } catch (error) {
                showError('Error creating subnet groups: ' + error.message);
            }
        }

        function updateSubnetDevices(subnet) {
            try {
                var devicesContainer = document.getElementById('devices-' + subnet);
                devicesContainer.innerHTML = '';
                
                subnetGroups[subnet].forEach(function(node) {
                    var deviceDiv = document.createElement('div');
                    deviceDiv.className = 'device-item';
                    deviceDiv.innerHTML = `
                        <div class="device-info">
                            <div>
                                <strong>${node.label || node.id}</strong>
                                <div style="font-size: 0.8em; color: #ccc;">${node.ip || 'No IP'}</div>
                            </div>
                            <span class="device-type">${node.type || 'unknown'}</span>
                        </div>
                    `;
                    deviceDiv.onclick = function() { 
                        showNodeDetails(node.id);
                        network.focus(node.id, { scale: 1.2, animation: true });
                        network.selectNodes([node.id]);
                    };
                    devicesContainer.appendChild(deviceDiv);
                });
            } catch (error) {
                showError('Error updating subnet devices: ' + error.message);
            }
        }

        function toggleSubnet(subnet) {
            try {
                var devices = document.getElementById('devices-' + subnet);
                devices.classList.toggle('expanded');
            } catch (error) {
                showError('Error toggling subnet: ' + error.message);
            }
        }

        function collapseAllSubnets() {
            try {
                for (var subnet in subnetGroups) {
                    var devices = document.getElementById('devices-' + subnet);
                    devices.classList.remove('expanded');
                }
            } catch (error) {
                showError('Error collapsing subnets: ' + error.message);
            }
        }

        function expandAllSubnets() {
            try {
                for (var subnet in subnetGroups) {
                    var devices = document.getElementById('devices-' + subnet);
                    devices.classList.add('expanded');
                }
            } catch (error) {
                showError('Error expanding subnets: ' + error.message);
            }
        }

        function showNodeDetails(nodeId) {
            try {
                var node = allNodes.find(n => n.id == nodeId);
                if (!node) {
                    showError('Node not found: ' + nodeId);
                    return;
                }

                var detailsContent = document.getElementById('detailsContent');
                var nodeDetails = document.getElementById('nodeDetails');
                
                var detailsHTML = `
                    <div class="detail-section">
                        <h4>Basic Information</h4>
                        <div class="detail-grid">
                            <div class="detail-item">
                                <div class="detail-label">IP Address</div>
                                <div class="detail-value">${node.ip || 'Unknown'}</div>
                            </div>
                            <div class="detail-item">
                                <div class="detail-label">Hostname</div>
                                <div class="detail-value">${node.hostname || 'Unknown'}</div>
                            </div>
                            <div class="detail-item">
                                <div class="detail-label">MAC Address</div>
                                <div class="detail-value">${node.mac || 'Unknown'}</div>
                            </div>
                            <div class="detail-item">
                                <div class="detail-label">Vendor</div>
                                <div class="detail-value">${node.vendor || 'Unknown'}</div>
                            </div>
                            <div class="detail-item">
                                <div class="detail-label">OS</div>
                                <div class="detail-value">${node.os || 'Unknown'}</div>
                            </div>
                            <div class="detail-item">
                                <div class="detail-label">Type</div>
                                <div class="detail-value">${node.type || 'Unknown'}</div>
                            </div>
                        </div>
                    </div>
                `;

                if (node.open_ports && node.open_ports.length > 0) {
                    detailsHTML += `
                        <div class="detail-section">
                            <h4>Open Ports (${node.open_ports.length})</h4>
                            <div class="ports-list">
                    `;
                    
                    node.open_ports.forEach(function(port) {
                        detailsHTML += `
                            <div class="port-item">
                                <strong>Port ${port.port}</strong> (${port.protocol || 'tcp'})<br>
                                <span style="font-size: 0.9em;">Service: ${port.service} ${port.version || ''}</span><br>
                                <span style="font-size: 0.8em; color: #ccc;">State: ${port.state}</span>
                            </div>
                        `;
                    });
                    
                    detailsHTML += `
                            </div>
                        </div>
                    `;
                }

                detailsContent.innerHTML = detailsHTML;
                nodeDetails.style.display = 'block';
                
            } catch (error) {
                showError('Error showing node details: ' + error.message);
            }
        }

        function hideNodeDetails() {
            document.getElementById('nodeDetails').style.display = 'none';
        }

        function filterNodes() {
            try {
                var filterValue = document.getElementById('deviceFilter').value;
                var filteredNodes = allNodes.filter(function(node) {
                    return filterValue === 'all' || node.type === filterValue;
                });
                
                var filteredEdges = allEdges.filter(function(edge) {
                    return filteredNodes.some(n => n.id === edge.from) && 
                           filteredNodes.some(n => n.id === edge.to);
                });
                
                network.setData({
                    nodes: filteredNodes,
                    edges: filteredEdges
                });
                
            } catch (error) {
                showError('Error filtering nodes: ' + error.message);
            }
        }

        function updateNetworkSummary(data) {
            try {
                var statsContainer = document.getElementById('networkStats');
                var deviceTypes = {};
                var totalPorts = 0;
                var subnets = new Set();
                
                data.nodes.forEach(function(node) {
                    var type = node.type || 'unknown';
                    deviceTypes[type] = (deviceTypes[type] || 0) + 1;
                    if (node.open_ports) {
                        totalPorts += node.open_ports.length;
                    }
                    if (node.subnet) {
                        subnets.add(node.subnet);
                    }
                });

                var summaryHTML = `
                    <div class="stat-card">
                        <div class="stat-value">${data.nodes.length}</div>
                        <div class="stat-label">Total Devices</div>
                        <div class="stat-detail">Network Assets</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${data.edges.length}</div>
                        <div class="stat-label">Connections</div>
                        <div class="stat-detail">Network Paths</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${totalPorts}</div>
                        <div class="stat-label">Open Ports</div>
                        <div class="stat-detail">Services Running</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${subnets.size}</div>
                        <div class="stat-label">Subnets</div>
                        <div class="stat-detail">Network Segments</div>
                    </div>
                `;

                // Add device type cards
                for (var type in deviceTypes) {
                    var typeClass = type.toLowerCase().replace(' ', '_');
                    summaryHTML += `
                        <div class="stat-card ${typeClass}">
                            <div class="stat-value">${deviceTypes[type]}</div>
                            <div class="stat-label">${type.replace('_', ' ').toUpperCase()}</div>
                            <div class="stat-detail">${type.replace('_', ' ')} Devices</div>
                        </div>
                    `;
                }
                
                statsContainer.innerHTML = summaryHTML;
                
            } catch (error) {
                showError('Error updating network summary: ' + error.message);
            }
        }

        function highlightConnectedNodes(nodeId, highlight) {
            try {
                if (highlight) {
                    var connectedEdges = network.getConnectedEdges(nodeId);
                    var connectedNodes = [];
                    
                    connectedEdges.forEach(function(edgeId) {
                        var edge = allEdges.find(e => e.id === edgeId);
                        if (edge) {
                            if (edge.from === nodeId) connectedNodes.push(edge.to);
                            if (edge.to === nodeId) connectedNodes.push(edge.from);
                        }
                    });
                    
                    network.selectNodes([nodeId].concat(connectedNodes));
                } else {
                    network.selectNodes([]);
                }
            } catch (error) {
                showError('Error highlighting nodes: ' + error.message);
            }
        }

        function togglePhysics() {
            physicsEnabled = !physicsEnabled;
            network.setOptions({ physics: { enabled: physicsEnabled } });
        }

        function resetPhysics() {
            network.stabilize(100);
        }

        function showError(message) {
            console.error('Dashboard Error:', message);
            // You could add a visible error display here if needed
        }
    </script>
</body>
</html>"""

    def create_visualization(self, data_file_path, output_path, port=8000):
        """Create the interactive visualization with proper encoding"""
        try:
            # Check if data file exists
            if not os.path.exists(data_file_path):
                print(f"❌ Error: Data file {data_file_path} not found.")
                print("💡 Please run the scanner first: python enhanced_scanner.py")
                return None

            print(f"📂 Loading data from: {data_file_path}")
            
            # Load network data with UTF-8 encoding
            with open(data_file_path, 'r', encoding='utf-8') as source:
                data = json.load(source)

            print(f"📊 Data loaded: {len(data.get('nodes', []))} nodes, {len(data.get('edges', []))} edges")
            
            # Validate data structure
            if 'nodes' not in data:
                print("❌ Error: Invalid data structure - missing 'nodes'")
                return None

            # Ensure output directory exists
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            
            # Write HTML file with UTF-8 encoding
            with open(output_path, 'w', encoding='utf-8') as f:
                f.write(self.html_template)
            
            # Write data file to templates directory with UTF-8 encoding
            data_dir = os.path.join(os.path.dirname(output_path), 'network_graph.json')
            with open(data_dir, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            print(f"✅ Interactive visualization created: {output_path}")
            return output_path
            
        except Exception as e:
            print(f"❌ Error creating visualization: {e}")
            return None

    def start_web_server(self, port=8000):
        """Start a simple web server to serve the visualization"""
        try:
            # Change to templates directory
            templates_dir = '../templates'
            if not os.path.exists(templates_dir):
                print(f"❌ Error: Templates directory {templates_dir} not found.")
                return
                
            os.chdir(templates_dir)
            server_address = ('', port)
            httpd = HTTPServer(server_address, SimpleHTTPRequestHandler)
            
            print(f"🌐 Starting web server at http://localhost:{port}")
            print("🖱️ Opening browser automatically...")
            webbrowser.open(f'http://localhost:{port}/network_dashboard.html')
            
            print("✅ Server is running. Press Ctrl+C to stop the server.")
            print("🎨 Features:")
            print("   • Horizontal summary table with statistics")
            print("   • Full-width network visualization")
            print("   • Interactive device filtering")
            print("   • Collapsible subnet groups")
            print("   • Detailed device information panels")
            httpd.serve_forever()
            
        except OSError as e:
            if "address in use" in str(e).lower():
                print(f"⚠️ Port {port} is busy. Trying port {port + 1}")
                self.start_web_server(port + 1)
            else:
                print(f"❌ Server error: {e}")
        except Exception as e:
            print(f"❌ Unexpected error: {e}")
        finally:
            # Return to src directory
            os.chdir('../src')

def main():
    visualizer = NetworkVisualizer()
    
    try:
        print("🚀 Creating enhanced network visualization...")
        print("   - Horizontal summary table")
        print("   - Full-width graph visualization")
        print("   - Modern responsive design")
        
        # Create visualization
        html_path = visualizer.create_visualization(
            '../data/network_graph.json',
            '../templates/network_dashboard.html'
        )
        
        if html_path:
            # Start web server
            visualizer.start_web_server()
        else:
            print("❌ Failed to create visualization.")
            print("💡 Troubleshooting steps:")
            print("   1. Run: python enhanced_scanner.py")
            print("   2. Check if ../data/network_graph.json exists")
            print("   3. Verify the JSON file is not empty or corrupted")
            
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user.")
    except Exception as e:
        print(f"❌ Unexpected error in main: {e}")

if __name__ == "__main__":
    main()