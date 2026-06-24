from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)
SECURITY_BEARER = HTTPBearer(auto_error=False)

API_KEY = settings.API_KEY

class AuthService:
    @staticmethod
    def verify_api_key(api_key: str = Security(API_KEY_HEADER)) -> str:
        """
        Verifies simple X-API-Key header authentication.
        """
        if not api_key:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="X-API-Key header is missing"
            )
        if api_key != API_KEY:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid API Key"
            )
        return api_key

    @staticmethod
    def verify_copilot_token(credentials: HTTPAuthorizationCredentials = Security(SECURITY_BEARER)) -> dict:
        """
        Validates Microsoft Copilot authentication token (JWT Bearer Token).
        In production, this would decode and verify the JWT against Azure AD public keys.
        """
        if not credentials:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Bearer token missing"
            )
        
        token = credentials.credentials
        
        # Placeholder validation logic for Copilot / Direct Line Token
        # You will verify Azure AD tokens or custom partner tokens here
        if settings.ENV == "production":
            # Decode Azure/Copilot AD tokens here
            pass
            
        return {"client_id": "copilot_studio_client", "scopes": ["actions.read", "actions.write"]}
