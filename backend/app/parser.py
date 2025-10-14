import re
import json
import base64

class Parser:
    def __init__(self):
        self.jwt_tokens = set()
        self.sensitive_data = []

    JWT_PATTERN = re.compile(r'eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+')

    API_KEY_PATTERNS = {
        'AWS_ACCESS_KEY': r'AKIA[0-9A-Z]{16}',
        'AWS_SECRET_KEY': r'[0-9a-zA-Z/+]{40}',
        'Google_API_KEY': r'AIza[0-9A-Za-z\-_]{35}',
        'Google_OAUTH': r'ya29\.[0-9A-Za-z\-_]+',
        'Facebook_ACCESS_TOKEN': r'EAACEdEose0cBA[0-9A-Za-z]+',
        'Twitter_ACCESS_TOKEN': r'[0-9a-zA-Z]{35,44}',
        'GitHub_ACCESS_TOKEN': r'ghp_[0-9a-zA-Z]{36}',
        'Slack_ACCESS_TOKEN': r'xox[baprs]-[0-9a-zA-Z]{10,48}',
        'Stripe_API_KEY': r'sk_live_[0-9a-zA-Z]{24}',
        'Twilio_API_KEY': r'SK[0-9a-fA-F]{32}',
        'Password': r'password[=:]\s*[\'"]?([^\'"\s]+)',
        'Email': r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}',
        'Credit Card': r'\b(?:\d[ -]*?){13,16}\b',
        'JWT': JWT_PATTERN.pattern
    }

    HEADER_KEYWORDS = ['auth', 'token', 'jwt', 'key', 'secret', 'password', 'credential']

    def extract_jwt_tokens(self, response) -> list:
        """Extract JWT tokens from response text and headers"""
        # Text scan
        for token in self.JWT_PATTERN.findall(response.text):
            self.jwt_tokens.add(token)

        # Header scan
        for header, value in response.headers.items():
            if any(k in header.lower() for k in ['auth', 'token', 'jwt']):
                for token in self.JWT_PATTERN.findall(value):
                    self.jwt_tokens.add(token)

        return list(self.jwt_tokens)

    def extract_sensitive_data(self, response, url) -> list:
        """Extract API keys, passwords, emails, JWTs, etc., from response"""
        # Body scan
        for data_type, pattern in self.API_KEY_PATTERNS.items():
            for match in re.findall(pattern, response.text):
                if not any(sd['value'] == match for sd in self.sensitive_data):
                    self.sensitive_data.append({
                        'type': data_type,
                        'value': match,
                        'url': url
                    })

        # Header scan
        for header, value in response.headers.items():
            if value and any(keyword in header.lower() for keyword in self.HEADER_KEYWORDS):
                if not any(sd['value'] == value for sd in self.sensitive_data):
                    self.sensitive_data.append({
                        'type': f'Header_{header}',
                        'value': value,
                        'url': url
                    })

        return self.sensitive_data

    def get_jwt_tokens(self) -> list:
        """Return list of extracted JWT tokens"""
        return list(self.jwt_tokens)

    def get_sensitive_data(self) -> list:
        """Return list of extracted sensitive data"""
        return self.sensitive_data

    @staticmethod
    def decode_jwt_payload(token: str) -> dict:
        """Decode JWT payload without verifying signature"""
        try:
            payload = token.split('.')[1]
            # add padding if needed
            payload += '=' * (-len(payload) % 4)
            decoded = base64.urlsafe_b64decode(payload)
            return json.loads(decoded)
        except Exception:
            return {}
