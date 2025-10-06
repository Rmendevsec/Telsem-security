# job_runner.py
import threading
import time
import subprocess
import json
from sqlalchemy.orm import Session
from models import Job, JobStatus
from database import SessionLocal
import asyncio

class JobRunner:
    def __init__(self, max_workers=3):
        self.max_workers = max_workers
        self.active_workers = 0
        self.running = True
        self.start_dispatcher()
    
    def start_dispatcher(self):
        """Start the job dispatcher in background thread"""
        def dispatcher():
            while self.running:
                if self.active_workers < self.max_workers:
                    self.process_pending_jobs()
                time.sleep(2)  # Check every 2 seconds
        
        thread = threading.Thread(target=dispatcher, daemon=True)
        thread.start()
    
    def process_pending_jobs(self):
        """Process pending jobs from database"""
        db = SessionLocal()
        try:
            pending_jobs = db.query(Job).filter(
                Job.status == JobStatus.PENDING
            ).limit(self.max_workers - self.active_workers).all()
            
            for job in pending_jobs:
                self.active_workers += 1
                thread = threading.Thread(
                    target=self.run_job,
                    args=(job.id,),
                    daemon=True
                )
                thread.start()
                
        finally:
            db.close()
    
    def run_job(self, job_id):
        """Execute a job with its pipeline steps"""
        db = SessionLocal()
        try:
            job = db.query(Job).filter(Job.id == job_id).first()
            if not job:
                return
            
            job.status = JobStatus.RUNNING
            job.start_time = datetime.utcnow()
            db.commit()
            
            # Execute pipeline steps
            pipeline_steps = job.pipeline.steps
            results = []
            
            for step_index, step in enumerate(pipeline_steps):
                if job.status == JobStatus.ABORTED:
                    break
                    
                job.current_step = step_index
                job.progress = int((step_index / len(pipeline_steps)) * 100)
                db.commit()
                
                # Execute tool
                tool_result = self.execute_tool(step)
                results.append(tool_result)
                
                # Parse findings
                if tool_result.get('findings'):
                    self.save_findings(job.id, tool_result['findings'], db)
            
            job.status = JobStatus.COMPLETED
            job.progress = 100
            job.end_time = datetime.utcnow()
            job.results = results
            db.commit()
            
        except Exception as e:
            job.status = JobStatus.FAILED
            job.logs = f"Error: {str(e)}"
            db.commit()
        finally:
            self.active_workers -= 1
            db.close()
    
    def execute_tool(self, step_config):
        """Execute security tool based on configuration"""
        tool_name = step_config.get('tool')
        options = step_config.get('options', {})
        
        try:
            if tool_name == 'nmap':
                return self.run_nmap(options)
            elif tool_name == 'naabu':
                return self.run_naabu(options)
            elif tool_name == 'sqlmap':
                return self.run_sqlmap(options)
            # Add more tools...
            
        except subprocess.TimeoutExpired:
            return {'error': f'Tool {tool_name} timed out'}
        except Exception as e:
            return {'error': f'Tool {tool_name} failed: {str(e)}'}
    
    def run_nmap(self, options):
        """Run Nmap scan"""
        target = options.get('target', '')
        scan_type = options.get('scan_type', '-sS')
        
        cmd = ['nmap', scan_type, '-oX', '-', target]
        
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=3600  # 1 hour timeout
        )
        
        return {
            'tool': 'nmap',
            'command': ' '.join(cmd),
            'stdout': result.stdout,
            'stderr': result.stderr,
            'return_code': result.returncode,
            'findings': self.parse_nmap_output(result.stdout)
        }
    
    def parse_nmap_output(self, xml_output):
        """Parse Nmap XML output for findings"""
        # Implement XML parsing logic
        findings = []
        # Add parsing logic here
        return findings
    
    def stop_job(self, job_id):
        """Stop a running job"""
        db = SessionLocal()
        try:
            job = db.query(Job).filter(Job.id == job_id).first()
            if job and job.pid:
                # Kill the process
                try:
                    import os
                    import signal
                    os.kill(job.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
            
            job.status = JobStatus.ABORTED
            db.commit()
        finally:
            db.close()