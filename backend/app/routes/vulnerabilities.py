from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import Vulnerability, VulnerabilityCreate, VulnerabilityResponse, User, Scan, Project
from security import get_current_user
from typing import List, Optional
import uuid

router = APIRouter()
from flask import Blueprint, request, jsonify
from app.models.vulnerability import Vulnerability
from app.models.database import db

vulnerabilities_bp = Blueprint('vulnerabilities', __name__)

@vulnerabilities_bp.route('/vulnerabilities', methods=['GET'])
def get_vulnerabilities():
    vulnerabilities = Vulnerability.query.all()
    return jsonify([vuln.to_dict() for vuln in vulnerabilities])

@vulnerabilities_bp.route('/vulnerabilities', methods=['POST'])
def create_vulnerability():
    data = request.get_json()
    vulnerability = Vulnerability(
        title=data['title'],
        severity=data['severity'],
        target=data['target'],
        status=data.get('status', 'open')
    )
    db.session.add(vulnerability)
    db.session.commit()
    return jsonify(vulnerability.to_dict()), 201

@vulnerabilities_bp.route('/vulnerabilities/<int:vuln_id>', methods=['PUT'])
def update_vulnerability(vuln_id):
    vulnerability = Vulnerability.query.get_or_404(vuln_id)
    data = request.get_json()
    
    if 'status' in data:
        vulnerability.status = data['status']
    if 'severity' in data:
        vulnerability.severity = data['severity']
    
    db.session.commit()
    return jsonify(vulnerability.to_dict())
@router.post("/", response_model=VulnerabilityResponse)
async def create_vulnerability(
    vuln_data: VulnerabilityCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate scan and project
    scan = db.query(Scan).filter(Scan.id == vuln_data.scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found"
        )
    
    project = db.query(Project).filter(Project.id == vuln_data.project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    # Create vulnerability
    vulnerability = Vulnerability(
        id=str(uuid.uuid4()),
        title=vuln_data.title,
        description=vuln_data.description,
        severity=vuln_data.severity.value,
        category=vuln_data.category,
        target=vuln_data.target,
        cvss_score=vuln_data.cvss_score,
        cvss_vector=vuln_data.cvss_vector,
        evidence=vuln_data.evidence,
        discovered_by_id=current_user.id,
        scan_id=vuln_data.scan_id,
        project_id=vuln_data.project_id,
        status="open"
    )
    
    db.add(vulnerability)
    db.commit()
    db.refresh(vulnerability)
    
    return vulnerability

@router.get("/", response_model=List[VulnerabilityResponse])
async def get_vulnerabilities(
    skip: int = 0,
    limit: int = 100,
    project_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Vulnerability)
    
    # Filter by user's projects
    user_projects = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    project_ids = [p.id for p in user_projects]
    query = query.filter(Vulnerability.project_id.in_(project_ids))
    
    if project_id:
        query = query.filter(Vulnerability.project_id == project_id)
    
    if severity:
        query = query.filter(Vulnerability.severity == severity)
    
    if status:
        query = query.filter(Vulnerability.status == status)
    
    vulnerabilities = query.order_by(Vulnerability.created_at.desc()).offset(skip).limit(limit).all()
    return vulnerabilities

@router.get("/{vuln_id}", response_model=VulnerabilityResponse)
async def get_vulnerability(
    vuln_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    vulnerability = db.query(Vulnerability).filter(Vulnerability.id == vuln_id).first()
    if not vulnerability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vulnerability not found"
        )
    
    # Check if user has access to the project
    project = db.query(Project).filter(Project.id == vulnerability.project_id).first()
    if project.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return vulnerability

@router.put("/{vuln_id}", response_model=VulnerabilityResponse)
async def update_vulnerability(
    vuln_id: str,
    update_data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    vulnerability = db.query(Vulnerability).filter(Vulnerability.id == vuln_id).first()
    if not vulnerability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vulnerability not found"
        )
    
    # Check permissions
    project = db.query(Project).filter(Project.id == vulnerability.project_id).first()
    if project.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Update allowed fields
    allowed_fields = ["title", "description", "severity", "category", "status", 
                     "cvss_score", "cvss_vector", "remediation_steps", 
                     "remediation_priority", "assigned_to_id", "due_date"]
    
    for field, value in update_data.items():
        if field in allowed_fields and hasattr(vulnerability, field):
            setattr(vulnerability, field, value)
    
    db.commit()
    db.refresh(vulnerability)
    return vulnerability

@router.get("/statistics/summary")
async def get_vulnerability_statistics(
    project_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Base query for user's projects
    user_projects = db.query(Project.id).filter(Project.owner_id == current_user.id).all()
    project_ids = [p.id for p in user_projects]
    
    query = db.query(Vulnerability).filter(Vulnerability.project_id.in_(project_ids))
    
    if project_id:
        query = query.filter(Vulnerability.project_id == project_id)
    
    # Get counts by severity and status
    vulnerabilities = query.all()
    
    stats = {
        "total": len(vulnerabilities),
        "by_severity": {
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0
        },
        "by_status": {
            "open": 0,
            "in-progress": 0,
            "resolved": 0,
            "false-positive": 0,
            "risk-accepted": 0
        }
    }
    
    for vuln in vulnerabilities:
        stats["by_severity"][vuln.severity] += 1
        stats["by_status"][vuln.status] += 1
    
    return stats

@router.delete("/{vuln_id}")
async def delete_vulnerability(
    vuln_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    vulnerability = db.query(Vulnerability).filter(Vulnerability.id == vuln_id).first()
    if not vulnerability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vulnerability not found"
        )
    
    # Check permissions
    project = db.query(Project).filter(Project.id == vulnerability.project_id).first()
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    db.delete(vulnerability)
    db.commit()
    
    return {"message": "Vulnerability deleted successfully"}