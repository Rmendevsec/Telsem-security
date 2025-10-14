// components/CustomizableNetworkGraph.jsx
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useDrag, useDrop } from 'react-dnd';
import { 
  Paper, 
  Typography, 
  Box, 
  IconButton, 
  Tooltip, 
  Chip,
  TextField,
  Switch,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Slider,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Edit,
  Delete,
  Add,
  Visibility,
  VisibilityOff,
  Category,
  Link,
  AutoFixHigh,
  Search,
  Save,
  Upload,
  Download,
  ZoomIn,
  ZoomOut,
  FitScreen
} from '@mui/icons-material';
import { throttle } from 'lodash';

// Function to process real subdomain data from backend
const processRealSubdomainData = (subdomains, domain) => {
  const nodes = [];
  const links = [];
  
  // Color schemes based on real subdomain types
  const colorSchemes = {
    root: '#ff4444',
    api: '#ff6b6b',
    admin: '#ff8e8e',
    www: '#ffaaaa',
    mail: '#ff6b6b',
    dev: '#ff8e8e',
    staging: '#ffaaaa',
    test: '#ff6b6b',
    blog: '#ff8e8e',
    shop: '#ffaaaa',
    cdn: '#4fc3f7',
    db: '#81c784',
    ftp: '#ba68c8',
    vpn: '#f06292',
    fileserver: '#ffb74d',
    dns: '#ba68c8',
    loadbalancer: '#4fc3f7',
    server: '#81c784',
    other: '#c8d6e5'
  };

  // Main domain as central node
  const rootNode = {
    id: domain,
    name: domain,
    group: 'root',
    size: 60,
    color: colorSchemes.root,
    type: 'root',
    visible: true,
    highlighted: false,
    x: 400,
    y: 300
  };
  nodes.push(rootNode);

  // Categorize real subdomains
  const categorized = subdomains.reduce((acc, subdomain) => {
    const sub = subdomain.split('.')[0].toLowerCase();
    
    let category = 'other';
    if (sub.includes('api')) category = 'api';
    else if (sub.includes('admin')) category = 'admin';
    else if (sub === 'www') category = 'www';
    else if (sub.includes('mail')) category = 'mail';
    else if (sub.includes('dev')) category = 'dev';
    else if (sub.includes('staging')) category = 'staging';
    else if (sub.includes('test')) category = 'test';
    else if (sub.includes('blog')) category = 'blog';
    else if (sub.includes('shop')) category = 'shop';
    else if (sub.includes('cdn')) category = 'cdn';
    else if (sub.includes('db') || sub.includes('database')) category = 'db';
    else if (sub.includes('ftp')) category = 'ftp';
    else if (sub.includes('vpn')) category = 'vpn';
    else if (sub.includes('dns') || sub.includes('ns')) category = 'dns';
    else if (sub.includes('files') || sub.includes('storage')) category = 'fileserver';
    else if (sub.includes('load') || sub.includes('balancer')) category = 'loadbalancer';
    else if (sub.includes('server')) category = 'server';
    
    if (!acc[category]) acc[category] = [];
    acc[category].push({ subdomain, category });
    return acc;
  }, {});

  // Create nodes and links from real data
  Object.entries(categorized).forEach(([category, subs], categoryIndex) => {
    // Category node
    const categoryNode = {
      id: `category-${category}`,
      name: category.toUpperCase(),
      group: 'category',
      size: 40,
      color: colorSchemes[category] || colorSchemes.other,
      type: 'category',
      visible: true,
      highlighted: false,
      x: 200 + (categoryIndex % 3) * 200,
      y: 100 + Math.floor(categoryIndex / 3) * 150
    };
    nodes.push(categoryNode);

    // Link from root to category
    links.push({
      source: domain,
      target: `category-${category}`,
      color: colorSchemes[category],
      width: 2
    });

    // Subdomain nodes from real data
    subs.forEach((sub, subIndex) => {
      const subNode = {
        id: sub.subdomain,
        name: sub.subdomain,
        group: 'subdomain',
        size: 32,
        color: colorSchemes[category],
        type: 'subdomain',
        category: category,
        visible: true,
        highlighted: false,
        x: categoryNode.x - 100 + (subIndex % 4) * 60,
        y: categoryNode.y + 80 + Math.floor(subIndex / 4) * 60
      };
      nodes.push(subNode);

      // Link from category to subdomain
      links.push({
        source: `category-${category}`,
        target: sub.subdomain,
        color: colorSchemes[category],
        width: 2
      });
    });
  });

  return { nodes, links };
};

const NodeElement = ({ node, onEdit, onDelete, onToggleVisibility, isSelected }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'node',
    item: { id: node.id, x: node.x, y: node.y },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <div
      ref={drag}
      style={{
        opacity: isDragging ? 0.5 : 1,
        cursor: 'move',
        position: 'absolute',
        left: node.x,
        top: node.y,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <Box
        sx={{
          width: node.size,
          height: node.size,
          borderRadius: '50%',
          background: node.color,
          border: `3px solid ${isSelected ? '#ffeb3b' : node.highlighted ? '#ff6b6b' : '#fff'}`,
          boxShadow: `0 4px 20px ${isSelected ? 'rgba(255, 235, 59, 0.5)' : 'rgba(0,0,0,0.3)'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: node.size * 0.3,
          position: 'relative',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'scale(1.1)',
            boxShadow: `0 6px 25px ${node.color}80`,
          },
        }}
      >
        {node.name.charAt(0).toUpperCase()}
        
        {/* Node controls */}
        <Box
          sx={{
            position: 'absolute',
            top: -30,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 0.5,
            opacity: 0,
            transition: 'opacity 0.2s',
            '&:hover': { opacity: 1 },
          }}
          className="node-controls"
        >
          <Tooltip title="Edit">
            <IconButton
              size="small"
              sx={{ bgcolor: 'rgba(255,255,255,0.9)', '&:hover': { bgcolor: 'rgba(255,255,255,1)' } }}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(node);
              }}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Toggle Visibility">
            <IconButton
              size="small"
              sx={{ bgcolor: 'rgba(255,255,255,0.9)', '&:hover': { bgcolor: 'rgba(255,255,255,1)' } }}
              onClick={(e) => {
                e.stopPropagation();
                onToggleVisibility(node.id);
              }}
            >
              {node.visible ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              size="small"
              sx={{ bgcolor: 'rgba(255,0,0,0.9)', color: 'white', '&:hover': { bgcolor: 'rgba(255,0,0,1)' } }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(node.id);
              }}
            >
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
      
      {/* Node label */}
      {node.visible && (
        <Typography
          variant="caption"
          sx={{
            position: 'absolute',
            top: node.size + 5,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.8)',
            color: 'white',
            padding: '2px 8px',
            borderRadius: '12px',
            fontSize: '10px',
            whiteSpace: 'nowrap',
            fontWeight: 'bold',
            backdropFilter: 'blur(10px)',
            border: `1px solid ${node.color}80`,
          }}
        >
          {node.name}
        </Typography>
      )}
    </div>
  );
};

const NodeEditDialog = ({ open, node, onSave, onClose }) => {
  const [editedNode, setEditedNode] = useState(node);

  useEffect(() => {
    setEditedNode(node);
  }, [node]);

  const handleSave = () => {
    onSave(editedNode);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Edit Node: {node?.name}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          <TextField
            label="Node Name"
            value={editedNode?.name || ''}
            onChange={(e) => setEditedNode(prev => ({ ...prev, name: e.target.value }))}
            fullWidth
          />
          <FormControl fullWidth>
            <InputLabel>Node Type</InputLabel>
            <Select
              value={editedNode?.type || 'subdomain'}
              onChange={(e) => setEditedNode(prev => ({ ...prev, type: e.target.value }))}
              label="Node Type"
            >
              <MenuItem value="root">Root Domain</MenuItem>
              <MenuItem value="category">Category</MenuItem>
              <MenuItem value="subdomain">Subdomain</MenuItem>
              <MenuItem value="api">API</MenuItem>
              <MenuItem value="database">Database</MenuItem>
              <MenuItem value="server">Server</MenuItem>
              <MenuItem value="firewall">Firewall</MenuItem>
              <MenuItem value="cdn">CDN</MenuItem>
            </Select>
          </FormControl>
          <Box>
            <Typography gutterBottom>Node Size: {editedNode?.size}</Typography>
            <Slider
              value={editedNode?.size || 40}
              onChange={(e, newValue) => setEditedNode(prev => ({ ...prev, size: newValue }))}
              min={20}
              max={100}
              step={5}
            />
          </Box>
          <TextField
            label="Node Color"
            type="color"
            value={editedNode?.color || '#ff4444'}
            onChange={(e) => setEditedNode(prev => ({ ...prev, color: e.target.value }))}
            fullWidth
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained">Save</Button>
      </DialogActions>
    </Dialog>
  );
};

const CustomizableNetworkGraph = ({ subdomains, domain, onGraphChange }) => {
  const graphRef = useRef();
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [customizations, setCustomizations] = useState({
    nodeSize: 40,
    showLabels: true,
    linkWidth: 2,
    physics: true,
    showCategories: true,
    autoArrange: true,
  });

  // Generate graph data from real subdomain data
  useEffect(() => {
    if (subdomains && domain) {
      const processedData = processRealSubdomainData(subdomains, domain);
      setGraphData(processedData);
    }
  }, [subdomains, domain]);

  // Save graph data when it changes
  useEffect(() => {
    if (graphData.nodes.length > 0) {
      localStorage.setItem(`graph-${domain}`, JSON.stringify(graphData));
    }
  }, [graphData, domain]);

  // Filter nodes based on search
  const filteredNodes = useMemo(() => {
    if (!searchTerm) return graphData.nodes;
    return graphData.nodes.filter(node => 
      node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (node.category && node.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [graphData.nodes, searchTerm]);

  const handleNodeDrag = useCallback(throttle((node, newPos) => {
    const updatedNodes = graphData.nodes.map(n => 
      n.id === node.id ? { ...n, x: newPos.x, y: newPos.y, fx: newPos.x, fy: newPos.y } : n
    );
    setGraphData(prev => ({ ...prev, nodes: updatedNodes }));
    
    if (onGraphChange) {
      onGraphChange({ nodes: updatedNodes, links: graphData.links });
    }
  }, 16), [graphData, onGraphChange]);

  const handleNodeEdit = (node) => {
    setSelectedNode(node);
    setEditDialogOpen(true);
  };

  const handleNodeSave = (updatedNode) => {
    const updatedNodes = graphData.nodes.map(n =>
      n.id === updatedNode.id ? { ...n, ...updatedNode } : n
    );
    setGraphData(prev => ({ ...prev, nodes: updatedNodes }));
    
    if (onGraphChange) {
      onGraphChange({ nodes: updatedNodes, links: graphData.links });
    }
  };

  const handleNodeDelete = (nodeId) => {
    const updatedNodes = graphData.nodes.filter(n => n.id !== nodeId);
    const updatedLinks = graphData.links.filter(
      link => link.source.id !== nodeId && link.target.id !== nodeId
    );
    setGraphData({ nodes: updatedNodes, links: updatedLinks });
    
    if (onGraphChange) {
      onGraphChange({ nodes: updatedNodes, links: updatedLinks });
    }
  };

  const handleToggleVisibility = (nodeId) => {
    const updatedNodes = graphData.nodes.map(n =>
      n.id === nodeId ? { ...n, visible: !n.visible } : n
    );
    setGraphData(prev => ({ ...prev, nodes: updatedNodes }));
  };

  const updateCustomization = (key, value) => {
    const newCustomizations = { ...customizations, [key]: value };
    setCustomizations(newCustomizations);
  };

  const exportGraph = () => {
    const dataStr = JSON.stringify(graphData, null, 2);
    const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
    
    const exportFileDefaultName = `subdomain-network-${domain}-${Date.now()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importGraph = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedData = JSON.parse(e.target.result);
          setGraphData(importedData);
        } catch (error) {
          console.error('Error importing graph data:', error);
          alert('Error importing graph data. Please check the file format.');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleZoomIn = () => {
    if (graphRef.current) {
      graphRef.current.zoom(graphRef.current.zoom() * 1.2, 400);
      setZoomLevel(graphRef.current.zoom());
    }
  };

  const handleZoomOut = () => {
    if (graphRef.current) {
      graphRef.current.zoom(graphRef.current.zoom() / 1.2, 400);
      setZoomLevel(graphRef.current.zoom());
    }
  };

  const handleFitView = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400, 50);
      setZoomLevel(graphRef.current.zoom());
    }
  };

  const resetGraph = () => {
    localStorage.removeItem(`graph-${domain}`);
    const processedData = processRealSubdomainData(subdomains, domain);
    setGraphData(processedData);
  };

  return (
    <Paper elevation={8} sx={{ p: 3, borderRadius: 4, background: 'rgba(20, 0, 0, 0.9)' }}>
      {/* Graph Controls */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h6" sx={{ color: '#ff6b6b', display: 'flex', alignItems: 'center' }}>
          <AutoFixHigh sx={{ mr: 1 }} />
          Interactive Network Graph
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search Box */}
          <TextField
            size="small"
            placeholder="Search nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: '#ff8e8e', mr: 1 }} />
            }}
            sx={{
              width: 200,
              '& .MuiOutlinedInput-root': {
                color: 'white',
                '& fieldset': { borderColor: '#ff6b6b' },
                '&:hover fieldset': { borderColor: '#ff8e8e' },
              }
            }}
          />

          {/* Zoom Controls */}
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title="Zoom In">
              <IconButton onClick={handleZoomIn} size="small" sx={{ color: '#ff6b6b' }}>
                <ZoomIn />
              </IconButton>
            </Tooltip>
            <Tooltip title="Zoom Out">
              <IconButton onClick={handleZoomOut} size="small" sx={{ color: '#ff6b6b' }}>
                <ZoomOut />
              </IconButton>
            </Tooltip>
            <Tooltip title="Fit View">
              <IconButton onClick={handleFitView} size="small" sx={{ color: '#ff6b6b' }}>
                <FitScreen />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Customization Chips */}
          <Tooltip title="Node Size">
            <Chip
              label={`Size: ${customizations.nodeSize}`}
              onClick={() => updateCustomization('nodeSize', 
                customizations.nodeSize === 40 ? 60 : customizations.nodeSize === 60 ? 30 : 40
              )}
              sx={{ bgcolor: '#ff4444', color: 'white', cursor: 'pointer' }}
            />
          </Tooltip>
          
          <Tooltip title="Toggle Labels">
            <Chip
              label={customizations.showLabels ? "Labels: ON" : "Labels: OFF"}
              onClick={() => updateCustomization('showLabels', !customizations.showLabels)}
              sx={{ bgcolor: '#ff6b6b', color: 'white', cursor: 'pointer' }}
            />
          </Tooltip>
          
          <Tooltip title="Toggle Physics">
            <Chip
              label={customizations.physics ? "Physics: ON" : "Physics: OFF"}
              onClick={() => updateCustomization('physics', !customizations.physics)}
              sx={{ bgcolor: '#ff8e8e', color: 'white', cursor: 'pointer' }}
            />
          </Tooltip>

          {/* Export/Import */}
          <Tooltip title="Export Graph">
            <IconButton onClick={exportGraph} sx={{ color: '#ff6b6b' }}>
              <Download />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Import Graph">
            <IconButton component="label" sx={{ color: '#ff6b6b' }}>
              <Upload />
              <input type="file" accept=".json" hidden onChange={importGraph} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Save Layout">
            <IconButton onClick={() => localStorage.setItem(`graph-${domain}`, JSON.stringify(graphData))} sx={{ color: '#ff6b6b' }}>
              <Save />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Graph Container */}
      <Box sx={{ 
        height: 600, 
        border: '2px dashed rgba(255, 0, 0, 0.3)', 
        borderRadius: 3,
        background: 'rgba(0, 0, 0, 0.5)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <ForceGraph2D
          ref={graphRef}
          graphData={{ nodes: filteredNodes, links: graphData.links }}
          nodeLabel={node => `
            <div style="
              background: rgba(0,0,0,0.9); 
              color: white; 
              padding: 8px; 
              border-radius: 6px; 
              border: 1px solid ${node.color};
              font-size: 12px;
              max-width: 200px;
              backdrop-filter: blur(10px);
            ">
              <strong>${node.name}</strong><br/>
              Type: ${node.type}<br/>
              ${node.category ? `Category: ${node.category}` : ''}<br/>
              ${node.visible ? '🟢 Visible' : '🔴 Hidden'}
            </div>
          `}
          nodeColor={node => node.visible ? node.color : '#666'}
          nodeRelSize={6}
          nodeCanvasObject={(node, ctx, globalScale) => {
            if (!node.visible) return;

            const label = node.name;
            const fontSize = customizations.showLabels ? 12/globalScale : 0;
            ctx.font = `${fontSize}px Sans-Serif`;
            
            // Node circle
            ctx.fillStyle = node.color;
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.size, 0, 2 * Math.PI, false);
            ctx.fill();

            // Node border for selected/highlighted nodes
            if (selectedNode && selectedNode.id === node.id) {
              ctx.strokeStyle = '#ffeb3b';
              ctx.lineWidth = 4;
              ctx.stroke();
            } else if (node.highlighted) {
              ctx.strokeStyle = '#ff6b6b';
              ctx.lineWidth = 3;
              ctx.stroke();
            }

            // Node label
            if (customizations.showLabels && globalScale > 0.7) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
              ctx.fillText(label, node.x - ctx.measureText(label).width / 2, node.y + node.size + 15);
            }
          }}
          linkColor={link => link.color}
          linkWidth={link => customizations.linkWidth}
          linkDirectionalParticles={2}
          linkDirectionalParticleSpeed={0.005}
          linkDirectionalParticleWidth={3}
          onNodeDrag={handleNodeDrag}
          onNodeClick={(node) => {
            setSelectedNode(node);
            // Toggle highlight on click
            const updatedNodes = graphData.nodes.map(n =>
              n.id === node.id ? { ...n, highlighted: !n.highlighted } : n
            );
            setGraphData(prev => ({ ...prev, nodes: updatedNodes }));
          }}
          onBackgroundClick={() => setSelectedNode(null)}
          cooldownTicks={customizations.physics ? 100 : 0}
          d3AlphaDecay={customizations.physics ? 0.01 : 0}
          d3VelocityDecay={customizations.physics ? 0.3 : 0}
          enableNodeDrag={true}
          onZoom={(zoom) => setZoomLevel(zoom.k)}
        />

        {/* Legend */}
        <Box sx={{
          position: 'absolute',
          top: 10,
          right: 10,
          background: 'rgba(0, 0, 0, 0.8)',
          padding: 2,
          borderRadius: 2,
          border: '1px solid rgba(255, 0, 0, 0.3)',
          backdropFilter: 'blur(10px)',
          maxWidth: 200
        }}>
          <Typography variant="subtitle2" sx={{ color: '#ff6b6b', mb: 1 }}>
            LEGEND
          </Typography>
          {[
            { color: '#ff4444', label: 'Root Domain' },
            { color: '#ff6b6b', label: 'API Services' },
            { color: '#ff8e8e', label: 'Admin' },
            { color: '#4fc3f7', label: 'CDN/Database' },
            { color: '#81c784', label: 'Server' },
            { color: '#f06292', label: 'VPN/Firewall' },
            { color: '#ba68c8', label: 'DNS/FTP' },
            { color: '#ffb74d', label: 'File Server' },
            { color: '#ffaaaa', label: 'WWW/Other' }
          ].map((item, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
              <Box sx={{ 
                width: 12, 
                height: 12, 
                borderRadius: '50%', 
                bgcolor: item.color, 
                mr: 1,
                border: '1px solid rgba(255,255,255,0.3)'
              }} />
              <Typography variant="caption" sx={{ color: '#ff8e8e' }}>
                {item.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Instructions */}
        <Box sx={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          background: 'rgba(0, 0, 0, 0.8)',
          padding: 2,
          borderRadius: 2,
          border: '1px solid rgba(255, 0, 0, 0.3)',
          backdropFilter: 'blur(10px)'
        }}>
          <Typography variant="caption" sx={{ color: '#ff8e8e' }}>
            🖱️ Drag nodes to reposition<br/>
            🔍 Scroll to zoom ({(zoomLevel * 100).toFixed(0)}%)<br/>
            🎯 Click to select/highlight<br/>
            💾 Use controls to customize<br/>
            🔎 Search to filter nodes
          </Typography>
        </Box>

        {/* Selected Node Info */}
        {selectedNode && (
          <Box sx={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(0, 0, 0, 0.9)',
            padding: 2,
            borderRadius: 2,
            border: `2px solid ${selectedNode.color}`,
            backdropFilter: 'blur(10px)',
            maxWidth: 300
          }}>
            <Typography variant="subtitle2" sx={{ color: selectedNode.color, mb: 1 }}>
              SELECTED NODE
            </Typography>
            <Typography variant="body2" sx={{ color: 'white', mb: 0.5 }}>
              <strong>Name:</strong> {selectedNode.name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'white', mb: 0.5 }}>
              <strong>Type:</strong> {selectedNode.type}
            </Typography>
            {selectedNode.category && (
              <Typography variant="body2" sx={{ color: 'white', mb: 0.5 }}>
                <strong>Category:</strong> {selectedNode.category}
              </Typography>
            )}
            <Typography variant="body2" sx={{ color: 'white', mb: 0.5 }}>
              <strong>Visibility:</strong> {selectedNode.visible ? '🟢 Visible' : '🔴 Hidden'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'white' }}>
              <strong>Position:</strong> ({Math.round(selectedNode.x)}, {Math.round(selectedNode.y)})
            </Typography>
          </Box>
        )}
      </Box>

      {/* Customization Panel */}
      <Box sx={{ mt: 3, p: 2, background: 'rgba(40, 0, 0, 0.7)', borderRadius: 2, backdropFilter: 'blur(10px)' }}>
        <Typography variant="subtitle2" sx={{ color: '#ff6b6b', mb: 2 }}>
          GRAPH CUSTOMIZATION
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Chip
            icon={<Category />}
            label={`Nodes: ${filteredNodes.length}`}
            variant="outlined"
            sx={{ color: '#ff8e8e', borderColor: '#ff6b6b' }}
          />
          <Chip
            icon={<Link />}
            label={`Links: ${graphData.links.length}`}
            variant="outlined"
            sx={{ color: '#ff8e8e', borderColor: '#ff6b6b' }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={customizations.physics}
                onChange={(e) => updateCustomization('physics', e.target.checked)}
                sx={{
                  color: '#ff6b6b',
                  '&.Mui-checked': { color: '#ff6b6b' }
                }}
              />
            }
            label="Physics"
            sx={{ color: '#ff8e8e' }}
          />
          <Chip
            label="Reset Layout"
            onClick={resetGraph}
            sx={{ bgcolor: '#ff4444', color: 'white', cursor: 'pointer' }}
          />
          <Chip
            label="Fit to View"
            onClick={handleFitView}
            sx={{ bgcolor: '#ff6b6b', color: 'white', cursor: 'pointer' }}
          />
        </Box>
      </Box>

      {/* Node Edit Dialog */}
      <NodeEditDialog
        open={editDialogOpen}
        node={selectedNode}
        onSave={handleNodeSave}
        onClose={() => setEditDialogOpen(false)}
      />
    </Paper>
  );
};

export default CustomizableNetworkGraph;