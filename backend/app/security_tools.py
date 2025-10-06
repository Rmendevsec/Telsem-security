# security_tools.py
import subprocess
import json
import asyncio
from typing import Dict, List

class SecurityToolManager:
    def __init__(self):
        self.tool_configs = self.load_tool_configs()
    
    def load_tool_configs(self):
        """Load tool configurations from database or file"""
        return {
            'nmap': {
                'path': 'nmap',
                'timeout': 3600,
                'max_targets': 100
            },
            'naabu': {
                'path': 'naabu',
                'timeout': 1800,
            },
            'sqlmap': {
                'path': 'sqlmap',
                'timeout': 7200,
            }
        }
    
    async def run_tool_async(self, tool_name: str, options: Dict) -> Dict:
        """Run security tool asynchronously"""
        config = self.tool_configs.get(tool_name)
        if not config:
            return {'error': f'Tool {tool_name} not configured'}
        
        try:
            if tool_name == 'nmap':
                return await self.run_async_nmap(options, config)
            # Add other tools...
            
        except asyncio.TimeoutError:
            return {'error': f'Tool {tool_name} timed out'}
    
    async def run_async_nmap(self, options: Dict, config: Dict):
        """Run Nmap asynchronously"""
        target = options.get('target')
        scan_type = options.get('scan_type', '-sS')
        
        cmd = [config['path'], scan_type, '-oX', '-', target]
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        try:
            stdout, stderr = await asyncio.wait_for(
                process.communicate(),
                timeout=config['timeout']
            )
            
            return {
                'tool': 'nmap',
                'command': ' '.join(cmd),
                'stdout': stdout.decode(),
                'stderr': stderr.decode(),
                'return_code': process.returncode
            }
            
        except asyncio.TimeoutError:
            process.kill()
            await process.wait()
            return {'error': 'Nmap scan timed out'}