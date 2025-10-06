from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from models import Scan, ScanCreate, ScanResponse, User, Project
from security import get_current_user
from typing import List, Optional
import uuid
from datetime import datetime
import asyncio

router = APIRouter()

# Mock scanner functions
async def run_nmap_scan(scan_id: str, target: str, config: dict):
    """Mock Nmap scan execution"""
    await asyncio.sleep(2)  # Simulate scan time
    
    # Mock results
    return {
        "vulnerabilities": [
            {
                "type": "Open Port",
                "severity": "medium",
                "description": f"Port {port} is open"
            } for port in [22, 80, 443, 8080]
        ],
        "summary": {
            "total": 4,
            "critical": 0,
            "high": 0,
            "medium": 4,
            "low": 0
        },
        "raw_output": "Mock Nmap scan completed",
        "scan_duration": 120
    }

async def run_sqlmap_scan(scan_id: str, target: str, config: dict):
    """Mock SQLMap scan execution"""
    await asyncio.sleep(3)
    
    return {
        "vulnerabilities": [
            {
                "type": "SQL Injection",
                "severity": "critical",
                "description": "SQL injection vulnerability in login form",
                "location": "/login",
                "remediation": "Use parameterized queries"
            }
        ],
        "summary": {
            "total": 1,
            "critical": 1,
            "high": 0,
            "medium": 0,
            "low": 0
        },
        "raw_output": "Mock SQLMap scan completed",
        "scan_duration": 180
    }

async def run_shodan_scan(scan_id: str, target: str, config: dict):
    """Mock Shodan scan execution"""
    await asyncio.sleep(1)
    
    return {
        "vulnerabilities": [
            {
                "type": "Service Detection",
                "severity": "low",
                "description": f"Service {service} detected"
            } for service in ["HTTP", "SSH", "MySQL"]
        ],
        "summary": {
            "total": 3,
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 3
        },
        "raw_output": "Mock Shodan scan completed",
        "scan_duration": 60
    }

SCAN_FUNCTIONS = {
    "nmap": run_nmap_scan,
    "sqlmap": run_sqlmap_scan,
    "shodan": run_shodan_scan
}

async def execute_scan(scan_id: str, db: Session):
    """Background task to execute scan"""
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        return
    
    # Update status to in-progress
    scan.status = "in-progress"
    db.commit()
    
    try:
        # Execute scan based on tool
        if scan.tool in SCAN_FUNCTIONS:
            results = await SCAN_FUNCTIONS[scan.tool](
                scan_id, scan.target, scan.configuration or {}
            )
            
            # Update scan with results
            scan.results = results
            scan.status = "completed"
            scan.completed_at = datetime.utcnow()
        else:
            scan.status = "failed"
            scan.results = {"error": f"Tool {scan.tool} not supported"}
    
    except Exception as e:
        scan.status = "failed"
        scan.results = {"error": str(e)}
    
    db.commit()

@router.post("/", response_model=ScanResponse)
async def create_scan(
    scan_data: ScanCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate project if provided
    if scan_data.project_id:
        project = db.query(Project).filter(Project.id == scan_data.project_id).first()
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )
    
    # Create scan
    scan = Scan(
        id=str(uuid.uuid4()),
        name=scan_data.name,
        target=scan_data.target,
        type=scan_data.type.value,
        tool=scan_data.tool.value,
        priority=scan_data.priority,
        configuration=scan_data.configuration,
        owner_id=current_user.id,
        project_id=scan_data.project_id,
        status="pending"
    )
    
    db.add(scan)
    db.commit()
    db.refresh(scan)
    
    # Start scan in background
    background_tasks.add_task(execute_scan, scan.id, db)
    
    return scan

@router.get("/", response_model=List[ScanResponse])
async def get_scans(
    skip: int = 0,
    limit: int = 100,
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Scan).filter(Scan.owner_id == current_user.id)
    
    if project_id:
        query = query.filter(Scan.project_id == project_id)
    
    if status:
        query = query.filter(Scan.status == status)
    
    scans = query.order_by(Scan.created_at.desc()).offset(skip).limit(limit).all()
    return scans

@router.get("/{scan_id}", response_model=ScanResponse)
async def get_scan(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found"
        )
    
    if scan.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return scan

@router.post("/{scan_id}/execute")
async def execute_scan_now(
    scan_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found"
        )
    
    if scan.owner_id != current_user.id and current_user.role not in ["admin", "security-analyst"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Reset scan and execute
    scan.status = "pending"
    scan.results = None
    scan.completed_at = None
    db.commit()
    
    background_tasks.add_task(execute_scan, scan.id, db)
    
    return {"message": "Scan execution started"}

@router.delete("/{scan_id}")
async def delete_scan(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found"
        )
    
    if scan.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    db.delete(scan)
    db.commit()
    
    return {"message": "Scan deleted successfully"}

from flask import Blueprint, request, jsonify
from app.models.scan import Scan
from app.models.database import db

scans_bp = Blueprint('scans', __name__)

@scans_bp.route('/scans', methods=['GET'])
def get_scans():
    scans = Scan.query.all()
    return jsonify([scan.to_dict() for scan in scans])

@scans_bp.route('/scans', methods=['POST'])
def create_scan():
    data = request.get_json()
    scan = Scan(
        name=data['name'],
        target=data['target'],
        status=data.get('status', 'pending')
    )
    db.session.add(scan)
    db.session.commit()
    return jsonify(scan.to_dict()), 201

@scans_bp.route('/scans/<int:scan_id>', methods=['PUT'])
def update_scan(scan_id):
    scan = Scan.query.get_or_404(scan_id)
    data = request.get_json()
    
    if 'status' in data:
        scan.status = data['status']
    if 'issues' in data:
        scan.issues = data['issues']
    if 'duration' in data:
        scan.duration = data['duration']
    
    db.session.commit()
    return jsonify(scan.to_dict())