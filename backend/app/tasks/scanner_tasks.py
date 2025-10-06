import asyncio
from datetime import datetime
from typing import Dict, Any
from database import SessionLocal
from models import Scan
from utils.scanners import get_scanner
from utils.notifications import NotificationManager

class ScannerTasks:
    """Background tasks for scanner operations"""
    
    def __init__(self):
        self.db = SessionLocal()
        self.notification_manager = NotificationManager()
    
    async def execute_scan(self, scan_id: str):
        """Execute a scan in the background"""
        try:
            scan = self.db.query(Scan).filter(Scan.id == scan_id).first()
            if not scan:
                print(f"Scan {scan_id} not found")
                return
            
            # Update status to in-progress
            scan.status = "in-progress"
            self.db.commit()
            
            # Get scanner instance
            scanner = get_scanner(scan.tool, scan_id, scan.target, scan.configuration or {})
            
            # Execute scan
            results = await scanner.execute()
            
            # Update scan with results
            scan.results = results
            scan.status = "completed" if "error" not in results else "failed"
            scan.completed_at = datetime.utcnow()
            
            self.db.commit()
            
            # Send notification
            if scan.status == "completed":
                alert_data = self.notification_manager.create_scan_complete_alert(scan, scan.owner)
                await self.notification_manager.send_alert(alert_data)
            elif scan.status == "failed":
                alert_data = self.notification_manager.create_failed_scan_alert(
                    scan, scan.owner, results.get("error", "Unknown error")
                )
                await self.notification_manager.send_alert(alert_data)
            
            print(f"Scan {scan_id} completed successfully")
            
        except Exception as e:
            print(f"Error executing scan {scan_id}: {str(e)}")
            
            # Update scan status to failed
            scan = self.db.query(Scan).filter(Scan.id == scan_id).first()
            if scan:
                scan.status = "failed"
                scan.results = {"error": str(e)}
                self.db.commit()
    
    async def schedule_recurring_scans(self):
        """Check for and execute scheduled scans"""
        try:
            # Find scans scheduled for execution
            scheduled_scans = self.db.query(Scan).filter(
                Scan.schedule_type != "once",
                Scan.next_run <= datetime.utcnow(),
                Scan.status.in_(["completed", "failed"])
            ).all()
            
            for scan in scheduled_scans:
                # Create a new scan instance for the recurring execution
                new_scan = Scan(
                    id=str(scan.id),  # This would be a new UUID in production
                    name=f"{scan.name} - {datetime.utcnow().strftime('%Y-%m-%d')}",
                    target=scan.target,
                    type=scan.type,
                    tool=scan.tool,
                    priority=scan.priority,
                    configuration=scan.configuration,
                    owner_id=scan.owner_id,
                    project_id=scan.project_id,
                    status="pending",
                    schedule_type=scan.schedule_type
                )
                
                self.db.add(new_scan)
                self.db.commit()
                
                # Schedule the new scan for execution
                asyncio.create_task(self.execute_scan(new_scan.id))
                
                # Update next run time for the original scan
                if scan.schedule_type == "daily":
                    scan.next_run = datetime.utcnow().replace(
                        day=datetime.utcnow().day + 1
                    )
                elif scan.schedule_type == "weekly":
                    scan.next_run = datetime.utcnow().replace(
                        day=datetime.utcnow().day + 7
                    )
                elif scan.schedule_type == "monthly":
                    scan.next_run = datetime.utcnow().replace(
                        month=datetime.utcnow().month + 1
                    )
                
                self.db.commit()
                
        except Exception as e:
            print(f"Error in scheduled scans: {str(e)}")
    
    def __del__(self):
        """Clean up resources"""
        if hasattr(self, 'db'):
            self.db.close()