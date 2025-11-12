from dotenv import load_dotenv
load_dotenv()

from flask import Flask, jsonify
from flask_cors import CORS

# Importaciones relativas
import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.routes import property_bp, suggestion_bp
from backend.logging_config import get_logger

# Configurar logging
logger = get_logger('app')

def create_app():
    # Inicializamos la aplicación Flask
    app = Flask(__name__)
    CORS(app)

    # Health check endpoint
    @app.route('/', methods=['GET'])
    def health_check():
        return jsonify({
            "status": "ok",
            "message": "Server is running",
            "endpoints": {
                "suggestions": "/api/suggestions?query=search_term",
                "properties": "/api/properties?location=City,State&search_type=type&property_type=type"
            }
        }), 200
        
    # Registrar blueprints
    app.register_blueprint(property_bp, url_prefix='/api/properties')
    app.register_blueprint(suggestion_bp, url_prefix='/api/suggestions')
    
    return app

# Para ejecutar con python -m backend.app
if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)