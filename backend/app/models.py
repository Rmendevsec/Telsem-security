from pydantic import BaseModel, EmailStr, validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from database import Base
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def set_password(self, password):
        self.hashed_password = pwd_context.hash(password)

    def check_password(self, password):
        return pwd_context.verify(password, self.hashed_password)
class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
    SECURITY_ANALYST = "security-analyst"

class ScanType(str, Enum):
    WEB_APP = "web-app"
    NETWORK = "network"
    MOBILE = "mobile"
    API = "api"
    CUSTOM = "custom"

class ScanTool(str, Enum):
    NMAP = "nmap"
    SQLMAP = "sqlmap"
    SHODAN = "shodan"
    CUSTOM = "custom"
    METASPLOIT = "metasploit"
    NESSUS = "nessus"

class ScanStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in-progress"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class Severity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class AlertType(str, Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    INFO = "info"
    SUCCESS = "success"

# Base schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: UserRole = UserRole.USER

class UserCreate(UserBase):
    password: str

    @validator('password')
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: str
    avatar: Optional[str] = None
    bio: Optional[str] = None
    is_active: bool
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Scan schemas
class ScanBase(BaseModel):
    name: str
    target: str
    type: ScanType
    tool: ScanTool
    priority: str = "medium"
    configuration: Optional[Dict[str, Any]] = None

class ScanCreate(ScanBase):
    project_id: Optional[str] = None

class ScanResponse(ScanBase):
    id: str
    status: ScanStatus
    results: Optional[Dict[str, Any]] = None
    owner_id: str
    project_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Project schemas
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    target: str
    type: str
    priority: str = "medium"
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: str
    status: str
    total_scans: int
    completed_scans: int
    critical_issues: int
    total_issues: int
    owner_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Vulnerability schemas
class VulnerabilityBase(BaseModel):
    title: str
    description: str
    severity: Severity
    category: str
    target: str
    cvss_score: Optional[float] = None
    cvss_vector: Optional[str] = None

class VulnerabilityCreate(VulnerabilityBase):
    scan_id: str
    project_id: str
    evidence: Optional[Dict[str, Any]] = None

class VulnerabilityResponse(VulnerabilityBase):
    id: str
    status: str
    discovered_by_id: str
    scan_id: str
    project_id: str
    assigned_to_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Alert schemas - updated to match database
class AlertBase(BaseModel):
    type: AlertType
    title: str
    message: str
    source: str
    alert_data: Optional[Dict[str, Any]] = None  # Changed from metadata

class AlertResponse(AlertBase):
    id: str
    is_read: bool
    triggered_by_id: Optional[str] = None
    related_scan_id: Optional[str] = None
    related_vulnerability_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Integration schemas
class IntegrationBase(BaseModel):
    name: str
    type: str
    configuration: Dict[str, Any]

class IntegrationResponse(IntegrationBase):
    id: str
    status: str
    last_used: Optional[datetime] = None
    usage_count: int
    success_rate: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Dashboard statistics
class DashboardStats(BaseModel):
    total_scans: int
    critical_issues: int
    resolved_issues: int
    success_rate: float
    active_projects: int
    team_members: int
    uptime: float
    response_time: str

# Search and filter
class SearchQuery(BaseModel):
    query: str
    filters: Optional[Dict[str, Any]] = None
    page: int = 1
    limit: int = 20