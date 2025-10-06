import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, List, Any
import httpx
import asyncio
from database import SessionLocal
from models import Alert, User, Integration
from config import settings

class NotificationManager:
    """Manage notifications and alerts"""
    
    def __init__(self):
        self.db = SessionLocal()
    
    async def send_alert(self, alert_data: Dict[str, Any]) -> bool:
        """Send alert through configured channels"""
        try:
            # Create alert in database
            alert = Alert(**alert_data)
            self.db.add(alert)
            self.db.commit()
            
            # Send through integrations
            await self._send_through_integrations(alert)
            
            return True
            
        except Exception as e:
            print(f"Error sending alert: {str(e)}")
            return False
    
    async def _send_through_integrations(self, alert: Alert):
        """Send alert through all connected integrations"""
        integrations = self.db.query(Integration).filter(
            Integration.status == "connected"
        ).all()
        
        for integration in integrations:
            try:
                if integration.name == "email":
                    await self._send_email_alert(integration, alert)
                elif integration.name == "slack":
                    await self._send_slack_alert(integration, alert)
                elif integration.name == "webhook":
                    await self._send_webhook_alert(integration, alert)
                    
            except Exception as e:
                print(f"Error sending through {integration.name}: {str(e)}")
    
    async def _send_email_alert(self, integration: Integration, alert: Alert):
        """Send alert via email"""
        if not settings.SMTP_SERVER:
            return
        
        try:
            # Get recipients from integration config or user preferences
            recipients = integration.configuration.get("recipients", [])
            if not recipients:
                # Fallback to users who want email notifications
                users = self.db.query(User).filter(
                    User.email_notifications == True
                ).all()
                recipients = [user.email for user in users]
            
            if not recipients:
                return
            
            # Create email message
            msg = MIMEMultipart()
            msg['Subject'] = f"[{alert.type.upper()}] {alert.title}"
            msg['From'] = settings.SMTP_USERNAME
            msg['To'] = ', '.join(recipients)
            
            # Email body
            body = f"""
            Security Alert - {alert.title}
            
            Message: {alert.message}
            Source: {alert.source}
            Time: {alert.created_at}
            
            {alert.alert_data or ''}
            
            ---
            Telsem Security Platform
            """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                server.starttls()
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(msg)
                
        except Exception as e:
            print(f"Email alert error: {str(e)}")
    
    async def _send_slack_alert(self, integration: Integration, alert: Alert):
        """Send alert via Slack webhook"""
        webhook_url = integration.configuration.get("webhook_url")
        if not webhook_url:
            return
        
        try:
            # Format Slack message
            color_map = {
                "critical": "#ff0000",
                "warning": "#ffaa00",
                "info": "#0088ff",
                "success": "#00aa00"
            }
            
            slack_message = {
                "attachments": [
                    {
                        "color": color_map.get(alert.type, "#666666"),
                        "title": alert.title,
                        "text": alert.message,
                        "fields": [
                            {
                                "title": "Source",
                                "value": alert.source,
                                "short": True
                            },
                            {
                                "title": "Type",
                                "value": alert.type,
                                "short": True
                            }
                        ],
                        "ts": alert.created_at.timestamp()
                    }
                ]
            }
            
            async with httpx.AsyncClient() as client:
                await client.post(webhook_url, json=slack_message)
                
        except Exception as e:
            print(f"Slack alert error: {str(e)}")
    
    async def _send_webhook_alert(self, integration: Integration, alert: Alert):
        """Send alert via custom webhook"""
        webhook_url = integration.configuration.get("url")
        if not webhook_url:
            return
        
        try:
            webhook_data = {
                "alert_id": alert.id,
                "type": alert.type,
                "title": alert.title,
                "message": alert.message,
                "source": alert.source,
                "alert_data": alert.alert_data,  # Changed from metadata
                "timestamp": alert.created_at.isoformat()
            }
            
            async with httpx.AsyncClient() as client:
                await client.post(webhook_url, json=webhook_data)
                
        except Exception as e:
            print(f"Webhook alert error: {str(e)}")
    
    def create_scan_complete_alert(self, scan, user) -> Dict[str, Any]:
        """Create alert for scan completion"""
        return {
            "type": "success",
            "title": "Scan Completed",
            "message": f"Scan '{scan.name}' has been completed successfully",
            "source": "scanner",
            "triggered_by_id": user.id,
            "related_scan_id": scan.id,
            "alert_data": {  # Changed from metadata
                "scan_id": str(scan.id),
                "target": scan.target,
                "issues_found": scan.results.get("summary", {}).get("total", 0) if scan.results else 0
            }
        }
    
    def create_critical_vulnerability_alert(self, vulnerability, user) -> Dict[str, Any]:
        """Create alert for critical vulnerability"""
        return {
            "type": "critical",
            "title": "Critical Vulnerability Detected",
            "message": f"Critical vulnerability '{vulnerability.title}' found in {vulnerability.target}",
            "source": "scanner",
            "triggered_by_id": user.id,
            "related_vulnerability_id": vulnerability.id,
            "alert_data": {  # Changed from metadata
                "vulnerability_id": str(vulnerability.id),
                "target": vulnerability.target,
                "severity": vulnerability.severity,
                "cvss_score": vulnerability.cvss_score
            }
        }
    
    def create_failed_scan_alert(self, scan, user, error: str) -> Dict[str, Any]:
        """Create alert for failed scan"""
        return {
            "type": "warning",
            "title": "Scan Failed",
            "message": f"Scan '{scan.name}' failed: {error}",
            "source": "scanner",
            "triggered_by_id": user.id,
            "related_scan_id": scan.id,
            "alert_data": {  # Changed from metadata
                "scan_id": str(scan.id),
                "target": scan.target,
                "error": error
            }
        }
    
    def __del__(self):
        """Clean up database session"""
        if hasattr(self, 'db'):
            self.db.close()