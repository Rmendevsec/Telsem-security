# scope_validator.py
import ipaddress
from urllib.parse import urlparse

class ScopeValidator:
    def __init__(self, db):
        self.db = db
    
    def validate_target(self, user_id: int, target: str) -> bool:
        """Validate if user is allowed to scan target"""
        user_scope = self.get_user_scope(user_id)
        
        # Parse target
        if self.is_ip(target):
            return self.validate_ip(target, user_scope)
        elif self.is_domain(target):
            return self.validate_domain(target, user_scope)
        elif self.is_url(target):
            return self.validate_url(target, user_scope)
        
        return False
    
    def validate_ip(self, ip: str, scope) -> bool:
        try:
            ip_obj = ipaddress.ip_address(ip)
            for allowed_network in scope.allowed_networks:
                if ip_obj in allowed_network:
                    return True
            return False
        except ValueError:
            return False