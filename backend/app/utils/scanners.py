import asyncio
import subprocess
import json
from typing import Dict, List, Any
from datetime import datetime

class Scanner:
    """Base scanner class with common functionality"""
    
    def __init__(self, scan_id: str, target: str, config: Dict[str, Any]):
        self.scan_id = scan_id
        self.target = target
        self.config = config
        self.results = {}
    
    async def execute(self) -> Dict[str, Any]:
        """Execute the scan and return results"""
        raise NotImplementedError("Subclasses must implement execute method")
    
    def parse_results(self, raw_output: str) -> Dict[str, Any]:
        """Parse raw scanner output into structured results"""
        raise NotImplementedError("Subclasses must implement parse_results method")

class NmapScanner(Scanner):
    """Nmap network scanner implementation"""
    
    async def execute(self) -> Dict[str, Any]:
        try:
            # Build nmap command
            cmd = ["nmap"]
            
            # Add timing template
            timing = self.config.get("timing", "T4")
            cmd.append(f"-{timing}")
            
            # Add port range
            ports = self.config.get("ports", "1-1000")
            cmd.extend(["-p", ports])
            
            # Add OS detection if requested
            if self.config.get("os_detection", False):
                cmd.append("-O")
            
            # Add service detection
            if self.config.get("service_detection", False):
                cmd.append("-sV")
            
            # Add target
            cmd.append(self.target)
            
            # Execute nmap
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            
            if process.returncode == 0:
                return self.parse_results(stdout.decode())
            else:
                return {
                    "error": f"Nmap failed: {stderr.decode()}",
                    "vulnerabilities": [],
                    "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
                }
                
        except Exception as e:
            return {
                "error": f"Nmap execution error: {str(e)}",
                "vulnerabilities": [],
                "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
            }
    
    def parse_results(self, raw_output: str) -> Dict[str, Any]:
        """Parse nmap output into structured vulnerabilities"""
        vulnerabilities = []
        lines = raw_output.split('\n')
        
        for line in lines:
            line = line.strip()
            if '/tcp' in line and 'open' in line:
                # Example: "80/tcp open  http"
                parts = line.split()
                if len(parts) >= 3:
                    port_proto = parts[0]
                    state = parts[1]
                    service = parts[2] if len(parts) > 2 else "unknown"
                    
                    vulnerability = {
                        "type": "Open Port",
                        "severity": self._get_port_severity(port_proto, service),
                        "description": f"{service.upper()} service running on {port_proto}",
                        "location": f"{self.target}:{port_proto}",
                        "evidence": line,
                        "remediation": "Ensure only necessary ports are open"
                    }
                    vulnerabilities.append(vulnerability)
        
        return {
            "vulnerabilities": vulnerabilities,
            "summary": self._calculate_summary(vulnerabilities),
            "raw_output": raw_output,
            "scan_duration": 120  # Mock duration
        }
    
    def _get_port_severity(self, port_proto: str, service: str) -> str:
        """Determine severity based on port and service"""
        port = port_proto.split('/')[0]
        
        # High-risk services
        high_risk_services = ["ftp", "telnet", "rpc", "netbios"]
        if any(service in svc for svc in high_risk_services):
            return "high"
        
        # Medium-risk services
        medium_risk_ports = ["21", "23", "135", "139", "445"]
        if port in medium_risk_ports:
            return "medium"
        
        return "low"
    
    def _calculate_summary(self, vulnerabilities: List[Dict]) -> Dict[str, int]:
        """Calculate vulnerability summary"""
        summary = {"total": len(vulnerabilities), "critical": 0, "high": 0, "medium": 0, "low": 0}
        
        for vuln in vulnerabilities:
            summary[vuln["severity"]] += 1
        
        return summary

class SQLMapScanner(Scanner):
    """SQLMap vulnerability scanner implementation"""
    
    async def execute(self) -> Dict[str, Any]:
        try:
            # Mock SQLMap execution (in production, this would call actual sqlmap)
            await asyncio.sleep(3)  # Simulate scan time
            
            # Mock vulnerabilities based on configuration
            vulnerabilities = []
            
            if self.config.get("test_forms", True):
                vulnerabilities.extend(self._mock_form_vulnerabilities())
            
            if self.config.get("test_headers", False):
                vulnerabilities.extend(self._mock_header_vulnerabilities())
            
            return {
                "vulnerabilities": vulnerabilities,
                "summary": self._calculate_summary(vulnerabilities),
                "raw_output": "Mock SQLMap scan completed successfully",
                "scan_duration": 180
            }
            
        except Exception as e:
            return {
                "error": f"SQLMap execution error: {str(e)}",
                "vulnerabilities": [],
                "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
            }
    
    def _mock_form_vulnerabilities(self) -> List[Dict]:
        """Mock SQL injection vulnerabilities in forms"""
        return [
            {
                "type": "SQL Injection",
                "severity": "critical",
                "description": "SQL injection vulnerability in login form",
                "location": f"{self.target}/login",
                "evidence": "Parameter: username - Type: boolean-based blind",
                "remediation": "Use parameterized queries and input validation"
            },
            {
                "type": "SQL Injection",
                "severity": "high",
                "description": "Time-based SQL injection in search form",
                "location": f"{self.target}/search",
                "evidence": "Parameter: query - Type: time-based blind",
                "remediation": "Implement proper input sanitization"
            }
        ]
    
    def _mock_header_vulnerabilities(self) -> List[Dict]:
        """Mock header-based vulnerabilities"""
        return [
            {
                "type": "Header Injection",
                "severity": "medium",
                "description": "Potential header injection in user-agent",
                "location": f"{self.target}",
                "evidence": "User-Agent header susceptible to injection",
                "remediation": "Validate and sanitize all HTTP headers"
            }
        ]
    
    def _calculate_summary(self, vulnerabilities: List[Dict]) -> Dict[str, int]:
        """Calculate vulnerability summary"""
        summary = {"total": len(vulnerabilities), "critical": 0, "high": 0, "medium": 0, "low": 0}
        
        for vuln in vulnerabilities:
            summary[vuln["severity"]] += 1
        
        return summary

class ShodanScanner(Scanner):
    """Shodan internet scanner implementation"""
    
    async def execute(self) -> Dict[str, Any]:
        try:
            api_key = self.config.get("api_key")
            if not api_key:
                return {
                    "error": "Shodan API key not provided",
                    "vulnerabilities": [],
                    "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
                }
            
            # Mock Shodan scan (replace with actual API call)
            await asyncio.sleep(2)
            
            vulnerabilities = self._mock_shodan_vulnerabilities()
            
            return {
                "vulnerabilities": vulnerabilities,
                "summary": self._calculate_summary(vulnerabilities),
                "raw_output": "Mock Shodan scan completed",
                "scan_duration": 120
            }
            
        except Exception as e:
            return {
                "error": f"Shodan scan error: {str(e)}",
                "vulnerabilities": [],
                "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
            }
    
    def _mock_shodan_vulnerabilities(self) -> List[Dict]:
        """Mock Shodan vulnerabilities"""
        return [
            {
                "type": "Open Service",
                "severity": "medium",
                "description": "HTTP service exposed to internet",
                "location": self.target,
                "evidence": "Port 80/tcp open - HTTP service",
                "remediation": "Restrict access to internal network only"
            },
            {
                "type": "Service Banner",
                "severity": "low",
                "description": "Service version information exposed",
                "location": self.target,
                "evidence": "Server: Apache/2.4.29 (Ubuntu)",
                "remediation": "Hide server version information"
            },
            {
                "type": "SSL/TLS",
                "severity": "high",
                "description": "Weak SSL/TLS configuration",
                "location": f"{self.target}:443",
                "evidence": "TLS 1.0 enabled, weak cipher suites",
                "remediation": "Update SSL/TLS configuration to modern standards"
            }
        ]
    
    def _calculate_summary(self, vulnerabilities: List[Dict]) -> Dict[str, int]:
        """Calculate vulnerability summary"""
        summary = {"total": len(vulnerabilities), "critical": 0, "high": 0, "medium": 0, "low": 0}
        
        for vuln in vulnerabilities:
            summary[vuln["severity"]] += 1
        
        return summary

class CustomScriptScanner(Scanner):
    """Custom script scanner for user-provided scripts"""
    
    async def execute(self) -> Dict[str, Any]:
        try:
            script_content = self.config.get("script", "")
            parameters = self.config.get("parameters", {})
            
            if not script_content:
                return {
                    "error": "No custom script provided",
                    "vulnerabilities": [],
                    "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
                }
            
            # In production, this would execute the custom script securely
            # For now, we'll mock the execution
            await asyncio.sleep(2)
            
            # Mock vulnerabilities from custom script
            vulnerabilities = [
                {
                    "type": "Custom Finding",
                    "severity": "medium",
                    "description": "Custom script identified potential issue",
                    "location": self.target,
                    "evidence": "Script output analysis",
                    "remediation": "Review custom script findings"
                }
            ]
            
            return {
                "vulnerabilities": vulnerabilities,
                "summary": self._calculate_summary(vulnerabilities),
                "raw_output": "Custom script executed successfully",
                "scan_duration": 120
            }
            
        except Exception as e:
            return {
                "error": f"Custom script execution error: {str(e)}",
                "vulnerabilities": [],
                "summary": {"total": 0, "critical": 0, "high": 0, "medium": 0, "low": 0}
            }
    
    def _calculate_summary(self, vulnerabilities: List[Dict]) -> Dict[str, int]:
        """Calculate vulnerability summary"""
        summary = {"total": len(vulnerabilities), "critical": 0, "high": 0, "medium": 0, "low": 0}
        
        for vuln in vulnerabilities:
            summary[vuln["severity"]] += 1
        
        return summary

# Scanner factory
def get_scanner(scan_type: str, scan_id: str, target: str, config: Dict[str, Any]) -> Scanner:
    """Factory function to get appropriate scanner"""
    scanners = {
        "nmap": NmapScanner,
        "sqlmap": SQLMapScanner,
        "shodan": ShodanScanner,
        "custom": CustomScriptScanner
    }
    
    scanner_class = scanners.get(scan_type)
    if not scanner_class:
        raise ValueError(f"Unsupported scanner type: {scan_type}")
    
    return scanner_class(scan_id, target, config)