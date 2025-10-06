from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import Project, ProjectCreate, ProjectResponse, User, Scan, Vulnerability
from security import get_current_user
from typing import List
import uuid
from datetime import datetime

router = APIRouter()

@router.post("/", response_model=ProjectResponse)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = Project(
        id=str(uuid.uuid4()),
        name=project_data.name,
        description=project_data.description,
        target=project_data.target,
        type=project_data.type,
        priority=project_data.priority,
        start_date=project_data.start_date,
        end_date=project_data.end_date,
        owner_id=current_user.id,
        status="planned"
    )
    
    db.add(project)
    db.commit()
    db.refresh(project)
    
    return project

@router.get("/", response_model=List[ProjectResponse])
async def get_projects(
    skip: int = 0,
    limit: int = 100,
    status: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Project).filter(Project.owner_id == current_user.id)
    
    if status:
        query = query.filter(Project.status == status)
    
    projects = query.order_by(Project.created_at.desc()).offset(skip).limit(limit).all()
    return projects

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    if project.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return project

@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    project_data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Update allowed fields
    allowed_fields = ["name", "description", "target", "type", "priority", "status", 
                     "start_date", "end_date", "auto_scan", "notifications", "report_frequency"]
    for field, value in project_data.items():
        if field in allowed_fields and hasattr(project, field):
            setattr(project, field, value)
    
    db.commit()
    db.refresh(project)
    return project

@router.get("/{project_id}/statistics")
async def get_project_statistics(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    if project.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Calculate statistics
    total_scans = db.query(Scan).filter(Scan.project_id == project_id).count()
    completed_scans = db.query(Scan).filter(
        Scan.project_id == project_id, 
        Scan.status == "completed"
    ).count()
    
    critical_issues = db.query(Vulnerability).filter(
        Vulnerability.project_id == project_id,
        Vulnerability.severity == "critical"
    ).count()
    
    total_issues = db.query(Vulnerability).filter(
        Vulnerability.project_id == project_id
    ).count()
    
    # Update project statistics
    project.total_scans = total_scans
    project.completed_scans = completed_scans
    project.critical_issues = critical_issues
    project.total_issues = total_issues
    db.commit()
    
    return {
        "total_scans": total_scans,
        "completed_scans": completed_scans,
        "critical_issues": critical_issues,
        "total_issues": total_issues,
        "progress": round((completed_scans / total_scans * 100) if total_scans > 0 else 0, 1)
    }

@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    db.delete(project)
    db.commit()
    
    return {"message": "Project deleted successfully"}