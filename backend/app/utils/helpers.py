from datetime import datetime

def get_time_ago(timestamp):
    if isinstance(timestamp, str):
        timestamp = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    
    now = datetime.utcnow()
    diff = now - timestamp
    
    minutes = diff.total_seconds() / 60
    hours = minutes / 60
    days = hours / 24
    
    if minutes < 1:
        return 'Just now'
    if minutes < 60:
        return f'{int(minutes)}m ago'
    if hours < 24:
        return f'{int(hours)}h ago'
    return f'{int(days)}d ago'