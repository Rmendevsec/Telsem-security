import React, { useState, useEffect, useCallback } from 'react';
import { scanSubdomain, getScanStatus } from '../service/api';
import GraphVisualization from './GraphVisualization';
import {
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Card,
  CardContent,
  Grid,
  Chip,
  LinearProgress,
  Alert,
  IconButton,
  Tooltip,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Collapse
} from '@mui/material';
import {
  Search,
  Refresh,
  Warning,
  CheckCircle,
  Error,
  ExpandMore,
  ExpandLess,
  Language,
  Dns,
  Cloud,
  Storage
} from '@mui/icons-material';

const SubdomainScanner = ({ user }) => {
  const [domain, setDomain] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanId, setScanId] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [polling, setPolling] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [currentMethod, setCurrentMethod] = useState('');
  const [expandedSubdomains, setExpandedSubdomains] = useState(false);

  const resetScanner = useCallback(() => {
    setDomain('');
    setScanning(false);
    setScanId(null);
    setResults(null);
    setError('');
    setPolling(false);
    setScanProgress(0);
    setCurrentMethod('');
  }, []);

  useEffect(() => {
    let pollInterval;
    let pollAttempts = 0;
    const MAX_POLL_ATTEMPTS = 60; 

    const pollScanStatus = async () => {
      if (pollAttempts >= MAX_POLL_ATTEMPTS) {
        clearInterval(pollInterval);
        setPolling(false);
        setScanning(false);
        setError('Scan timeout - taking too long');
        return;
      }

      try {
        const statusResponse = await getScanStatus(scanId);
        pollAttempts++;

        if (statusResponse.scan_methods) {
          const methodCount = statusResponse.scan_methods.length;
          const progress = Math.min((methodCount / 2) * 100, 90); 
          setScanProgress(progress);
          
          if (methodCount > 0) {
            setCurrentMethod(statusResponse.scan_methods[methodCount - 1]);
          }
        }
        
        if (statusResponse.status === 'completed') {
          setScanProgress(100);
          clearInterval(pollInterval);
          setPolling(false);
          setScanning(false);
          setResults(statusResponse);
          localStorage.setItem('lastScanId', statusResponse.scan_id);
        } else if (statusResponse.status === 'failed') {
          clearInterval(pollInterval);
          setPolling(false);
          setScanning(false);
          setError('Scan failed or was interrupted');
        }
      } catch (err) {
        console.error('Polling error:', err);
        if (pollAttempts >= MAX_POLL_ATTEMPTS) {
          clearInterval(pollInterval);
          setPolling(false);
          setScanning(false);
          setError('Error checking scan status');
        }
      }
    };

    if (polling && scanId) {
      pollInterval = setInterval(pollScanStatus, 5000); 
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [polling, scanId]);

  const handleScan = async (e) => {
    e.preventDefault();
    setError('');
    setResults(null);
    setScanning(true);
    setScanProgress(0);
    setCurrentMethod('Initializing ULTRA LOW CPU mode...');
    
    try {
      const response = await scanSubdomain(domain);
      setScanId(response.scan_id);
      setPolling(true);
      
    } catch (err) {
      console.error('Scan error:', err);
      setError(err.response?.data?.error || 'Scan failed to start');
      setScanning(false);
      setPolling(false);
    }
  };

  const isValidDomain = useCallback((domain) => {
    if (!domain) return false;
    const parts = domain.split('.');
    if (parts.length < 2) return false;
    
    const tld = parts[parts.length - 1];
    if (tld.length < 2) return false;
    
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$/;
    return parts.every(part => domainRegex.test(part));
  }, []);

  const getMethodIcon = useCallback((method) => {
    switch (method) {
      case 'subfinder': return <Search />;
      case 'amass': return <Dns />;
      case 'assetfinder': return <Storage />;
      case 'crt.sh': return <Language />;
      case 'securitytrails': return <Cloud />;
      case 'virustotal': return <Warning />;
      case 'dns_bruteforce': return <Dns />;
      default: return <Search />;
    }
  }, []);

  const getMethodColor = useCallback((method) => {
    switch (method) {
      case 'subfinder': return '#ff0022';
      case 'amass': return '#4ecdc4';
      case 'assetfinder': return '#45b7d1';
      case 'crt.sh': return '#96ceb4';
      case 'securitytrails': return '#ffa502';
      case 'virustotal': return '#ff4757';
      case 'dns_bruteforce': return '#2ed573';
      default: return '#b0b0b0';
    }
  }, []);

  const domainError = domain && !isValidDomain(domain);

  return (
    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}> {/* Reduced elevation */}
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Typography variant="h5" component="h1" gutterBottom sx={{ fontWeight: 'bold' }}>
          Subdomain Scanner
        </Typography>
        <Typography variant="subtitle2" color="text.secondary">
          ULTRA LOW CPU MODE - Limited but safe scanning
        </Typography>
      </Box>

      <Card sx={{ mb: 2 }} variant="outlined">
        <CardContent>
          <form onSubmit={handleScan}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              <TextField
                fullWidth
                label="Enter Domain"
                variant="outlined"
                value={domain}
                onChange={(e) => setDomain(e.target.value.toLowerCase())}
                placeholder="example.com"
                error={!!domainError}
                helperText={domainError ? 'Please enter a valid domain name' : ''}
                disabled={scanning}
                size="small"
              />
              <Button
                type="submit"
                variant="contained"
                size="medium"
                disabled={scanning || !domain || !isValidDomain(domain)}
                startIcon={scanning ? <CircularProgress size={16} /> : <Search />}
                sx={{ 
                  minWidth: 120,
                }}
              >
                {scanning ? 'Scanning...' : 'Start Scan'}
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      {!scanning && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <strong>CPU Conservation Mode:</strong> Scans will be very limited but safe for your system.
        </Alert>
      )}

      {error && (
        <Alert 
          severity="error" 
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={resetScanner}>
              Try Again
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {scanning && (
        <Card sx={{ mb: 2 }} variant="outlined">
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <CircularProgress size={20} sx={{ mr: 2 }} />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="body1" gutterBottom>
                  Scanning {domain}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Current: {currentMethod}
                </Typography>
              </Box>
              <Typography variant="body2" color="primary">
                {Math.round(scanProgress)}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={scanProgress}
              sx={{ height: 6, borderRadius: 3 }}
            />
            <Typography variant="caption" sx={{ mt: 1, display: 'block' }}>
              Ultra Low CPU Mode: Only running minimal scans to prevent system overload
            </Typography>
          </CardContent>
        </Card>
      )}

      {results && (
        <Box>
          <Card sx={{ mb: 2 }} variant="outlined">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Scan Results for {results.results?.domain}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Completed in {results.results?.scanDuration}
                  </Typography>
                  {results.results?.note && (
                    <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>
                      {results.results.note}
                    </Typography>
                  )}
                </Box>
                <Button 
                  variant="outlined" 
                  onClick={resetScanner}
                  startIcon={<Refresh />}
                  size="small"
                >
                  New Scan
                </Button>
              </Box>

              <Grid container spacing={1} sx={{ mb: 2 }}>
                <Grid item xs={6} sm={3}>
                  <Card variant="outlined" sx={{ textAlign: 'center', p: 1 }}>
                    <Typography variant="h6" color="primary">
                      {results.results?.totalFound || 0}
                    </Typography>
                    <Typography variant="caption">Total Found</Typography>
                  </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Card variant="outlined" sx={{ textAlign: 'center', p: 1 }}>
                    <Typography variant="h6" color="success.main">
                      {results.results?.statistics?.resolved || 0}
                    </Typography>
                    <Typography variant="caption">Resolved</Typography>
                  </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Card variant="outlined" sx={{ textAlign: 'center', p: 1 }}>
                    <Typography variant="h6" color="warning.main">
                      {results.results?.statistics?.unresolved || 0}
                    </Typography>
                    <Typography variant="caption">Unresolved</Typography>
                  </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Card variant="outlined" sx={{ textAlign: 'center', p: 1 }}>
                    <Typography variant="h6" color="info.main">
                      {results.results?.statistics?.unique_ips || 0}
                    </Typography>
                    <Typography variant="caption">Unique IPs</Typography>
                  </Card>
                </Grid>
              </Grid>

              <Typography variant="subtitle2" gutterBottom>Methods Used</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                {results.scan_methods?.map((method, index) => (
                  <Chip
                    key={index}
                    icon={getMethodIcon(method)}
                    label={method}
                    variant="outlined"
                    size="small"
                    sx={{ 
                      borderColor: getMethodColor(method),
                      color: getMethodColor(method)
                    }}
                  />
                ))}
              </Box>
            </CardContent>
          </Card>

          {results.results?.subdomains_detailed && results.results.subdomains_detailed.length > 0 && (
            <Card sx={{ mb: 2 }} variant="outlined">
              <CardContent>
                <Box 
                  sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}
                  onClick={() => setExpandedSubdomains(!expandedSubdomains)}
                >
                  <Typography variant="subtitle2">
                    Discovered Subdomains ({results.results.subdomains_detailed.length})
                  </Typography>
                  <IconButton size="small">
                    {expandedSubdomains ? <ExpandLess /> : <ExpandMore />}
                  </IconButton>
                </Box>
                
                <Collapse in={expandedSubdomains}>
                  <List sx={{ maxHeight: 300, overflow: 'auto' }} dense>
                    {results.results.subdomains_detailed.map((sub, index) => (
                      <div key={index}>
                        <ListItem>
                          <ListItemIcon sx={{ minWidth: 32 }}>
                            {sub.resolved ? (
                              <CheckCircle color="success" fontSize="small" />
                            ) : (
                              <Warning color="warning" fontSize="small" />
                            )}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                <Typography variant="body2" fontWeight="medium">
                                  {sub.subdomain}
                                </Typography>
                                {sub.ips && sub.ips.length > 0 && (
                                  <Chip
                                    label={sub.ips.join(', ')}
                                    size="small"
                                    variant="outlined"
                                    color="info"
                                  />
                                )}
                              </Box>
                            }
                            secondary={
                              <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                                <Chip
                                  icon={sub.resolved ? <CheckCircle /> : <Error />}
                                  label={sub.resolved ? 'Resolved' : 'Unresolved'}
                                  size="small"
                                  color={sub.resolved ? 'success' : 'warning'}
                                  variant="outlined"
                                />
                                <Typography variant="caption" color="text.secondary">
                                  {sub.ips?.length || 0} IP(s)
                                </Typography>
                              </Box>
                            }
                          />
                        </ListItem>
                        {index < results.results.subdomains_detailed.length - 1 && <Divider />}
                      </div>
                    ))}
                  </List>
                </Collapse>
              </CardContent>
            </Card>
          )}

          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                Network Graph Visualization
              </Typography>
              {results.graph && (
                <Box sx={{ height: 300, borderRadius: 1, overflow: 'hidden' }}>
                  <GraphVisualization graphData={results.graph} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Box>
      )}
    </Paper>
  );
};

export default React.memo(SubdomainScanner);