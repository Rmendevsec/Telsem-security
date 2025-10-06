from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import Alert, AlertResponse, User, Scan, Vulnerability, Project
from security import get_current_user
from typing import List, Optional
import uuid
from datetime import datetime, timedelta

router = APIRouter()
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./security_dashboard.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Create all tables
def create_tables():
    Base.metadata.create_all(bind=engine)
@router.get("/", response_model=List[AlertResponse])
async def get_alerts(
    skip: int = 0,
    limit: int = 100,
    is_read: Optional[bool] = None,
    alert_type: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Alert)
    
    # Filter by user's alerts (alerts triggered by user or related to user's projects)
    user_project_ids = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    user_project_ids = [p.id for p in user_project_ids]
    
    # This is a simplified approach - in production you'd want a more robust relationship
    query = query.filter(
        (Alert.triggered_by_id == current_user.id) |
        (Alert.related_scan.has(Scan.project_id.in_(user_project_ids))) |
        (Alert.related_vulnerability.has(Vulnerability.project_id.in_(user_project_ids)))
    )
    
    if is_read is not None:
        query = query.filter(Alert.is_read == is_read)
    
    if alert_type:
        query = query.filter(Alert.type == alert_type)
    
    alerts = query.order_by(Alert.created_at.desc()).offset(skip).limit(limit).all()
    return alerts

@router.get("/unread/count")
async def get_unread_alert_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Similar filtering logic as above
    user_project_ids = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    user_project_ids = [p.id for p in user_project_ids]
    
    count = db.query(Alert).filter(
        (Alert.triggered_by_id == current_user.id) |
        (Alert.related_scan.has(Scan.project_id.in_(user_project_ids))) |
        (Alert.related_vulnerability.has(Vulnerability.project_id.in_(user_project_ids))),
        Alert.is_read == False
    ).count()
    
    return {"unread_count": count}

@router.post("/{alert_id}/read")
async def mark_alert_as_read(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    
    # Verify user has access to this alert
    user_project_ids = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    user_project_ids = [p.id for p in user_project_ids]
    
    has_access = (
        alert.triggered_by_id == current_user.id or
        (alert.related_scan and alert.related_scan.project_id in user_project_ids) or
        (alert.related_vulnerability and alert.related_vulnerability.project_id in user_project_ids)
    )
    
    if not has_access and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    alert.is_read = True
    db.commit()
    
    return {"message": "Alert marked as read"}

@router.post("/read-all")
async def mark_all_alerts_as_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_project_ids = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    user_project_ids = [p.id for p in user_project_ids]
    
    alerts = db.query(Alert).filter(
        (Alert.triggered_by_id == current_user.id) |
        (Alert.related_scan.has(Scan.project_id.in_(user_project_ids))) |
        (Alert.related_vulnerability.has(Vulnerability.project_id.in_(user_project_ids))),
        Alert.is_read == False
    ).all()
    
    for alert in alerts:
        alert.is_read = True
    
    db.commit()
    
    return {"message": f"Marked {len(alerts)} alerts as read"}

@router.delete("/{alert_id}")
async def delete_alert(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    
    # Verify permissions
    if alert.triggered_by_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    db.delete(alert)
    db.commit()
    
    return {"message": "Alert deleted successfully"}