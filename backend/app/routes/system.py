from flask import Blueprint, jsonify
from datetime import datetime

system_bp = Blueprint('system', __name__)

@system_bp.route('/system/status', methods=['GET'])
def get_system_status():
    system_status = {
        'scanner': {'status': 'online', 'lastCheck': '2 min ago'},
        'database': {'status': 'online', 'lastCheck': '1 min ago'},
        'api': {'status': 'online', 'lastCheck': '30 sec ago'},
        'notifications': {'status': 'degraded', 'lastCheck': '5 min ago'}
    }
    return jsonify(system_status)