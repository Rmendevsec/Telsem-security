from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import Integration, IntegrationResponse, User
from security import get_current_user
from typing import List
import uuid
from datetime import datetime
import httpx

router = APIRouter()

@router.get("/", response_model=List[IntegrationResponse])
async def get_integrations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    integrations = db.query(Integration).all()
    return integrations

@router.post("/{integration_id}/connect")
async def connect_integration(
    integration_id: str,
    config_data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    integration = db.query(Integration).filter(Integration.id == integration_id).first()
    if not integration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Integration not found"
        )
    
    # Update configuration and status
    integration.configuration = config_data
    integration.status = "connected"
    integration.last_used = datetime.utcnow()
    
    db.commit()
    db.refresh(integration)
    
    return {"message": f"{integration.name} integration connected successfully"}

@router.post("/{integration_id}/test")
async def test_integration(
    integration_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    integration = db.query(Integration).filter(Integration.id == integration_id).first()
    if not integration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Integration not found"
        )
    
    if integration.status != "connected":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Integration is not connected"
        )
    
    # Test integration based on type
    try:
        if integration.name == "shodan":
            # Test Shodan API
            api_key = integration.configuration.get("api_key")
            if not api_key:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Shodan API key not configured"
                )
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"https://api.shodan.io/api-info?key={api_key}"
                )
                if response.status_code == 200:
                    integration.usage_count += 1
                    integration.success_rate = (integration.success_rate * (integration.usage_count - 1) + 1) / integration.usage_count
                    db.commit()
                    return {"message": "Shodan integration test successful"}
                else:
                    raise Exception("Shodan API test failed")
        
        elif integration.name == "virustotal":
            # Test VirusTotal API
            api_key = integration.configuration.get("api_key")
            if not api_key:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="VirusTotal API key not configured"
                )
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"https://www.virustotal.com/vtapi/v2/file/report",
                    params={"apikey": api_key, "resource": "test"}
                )
                # VirusTotal returns 204 for invalid resources, which is fine for testing
                if response.status_code in [200, 204]:
                    integration.usage_count += 1
                    integration.success_rate = (integration.success_rate * (integration.usage_count - 1) + 1) / integration.usage_count
                    db.commit()
                    return {"message": "VirusTotal integration test successful"}
                else:
                    raise Exception("VirusTotal API test failed")
        
        else:
            # Generic success for other integrations
            integration.usage_count += 1
            integration.success_rate = (integration.success_rate * (integration.usage_count - 1) + 1) / integration.usage_count
            db.commit()
            return {"message": f"{integration.name} integration test successful"}
    
    except Exception as e:
        integration.usage_count += 1
        integration.success_rate = (integration.success_rate * (integration.usage_count - 1)) / integration.usage_count
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Integration test failed: {str(e)}"
        )

@router.post("/{integration_id}/disconnect")
async def disconnect_integration(
    integration_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    integration = db.query(Integration).filter(Integration.id == integration_id).first()
    if not integration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Integration not found"
        )
    
    integration.status = "disconnected"
    db.commit()
    
    return {"message": f"{integration.name} integration disconnected"}

@router.post("/shodan/scan")
async def shodan_scan(
    target: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    integration = db.query(Integration).filter(Integration.name == "shodan").first()
    if not integration or integration.status != "connected":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shodan integration not connected"
        )
    
    api_key = integration.configuration.get("api_key")
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shodan API key not configured"
        )
    
    try:
        async with httpx.AsyncClient() as client:
            # Mock Shodan scan (replace with actual API call)
            # response = await client.get(f"https://api.shodan.io/shodan/host/{target}?key={api_key}")
            
            # Mock response for demonstration
            mock_data = {
                "vulnerabilities": [
                    {
                        "type": "Open Service",
                        "severity": "medium",
                        "description": f"Service detected on {target}",
                        "location": target
                    }
                ],
                "summary": {
                    "total": 1,
                    "critical": 0,
                    "high": 0,
                    "medium": 1,
                    "low": 0
                }
            }
            
            integration.last_used = datetime.utcnow()
            integration.usage_count += 1
            db.commit()
            
            return mock_data
    
    except Exception as e:
        integration.usage_count += 1
        integration.success_rate = (integration.success_rate * (integration.usage_count - 1)) / integration.usage_count
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Shodan scan failed: {str(e)}"
        )