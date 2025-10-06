# rate_limiting.py
from fastapi import Request, HTTPException
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)

# Apply different limits based on user role
def get_role_based_limit(user):
    limits = {
        "client": "10/minute",
        "pentester": "100/minute", 
        "admin": "1000/minute"
    }
    return limits.get(user.role, "10/minute")