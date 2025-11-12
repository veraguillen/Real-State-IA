import json
import requests
import os
from dotenv import load_dotenv
from openai import OpenAI
from backend.logging_config import get_logger
from backend.config import (
   WEATHER_API_KEY,
    AIR_NOW_API,
    WALK_API,
    API_GEMI,
    DEEP_API_FREE
)

load_dotenv()

logger = get_logger('utils')

def add_weather_data(response, city, state):
    """Añade datos de clima al diccionario de respuesta usando OpenWeather API."""
    try:
        logger.info(f"Solicitando datos de clima para {city}, {state}")
        url = "http://api.openweathermap.org/data/2.5/weather"
        params = {
            "q": f"{city},{state},US",
            "appid": WEATHER_API_KEY,
            "units": "metric"
        }
        res = requests.get(url, params=params, timeout=5)
        if res.status_code != 200:
            logger.error(f"Error en OpenWeather API: Código {res.status_code}, Detalle: {res.text}")
            response["weather"] = {"temperature": "N/A", "humidity": "N/A", "condition": "N/A"}
            return

        data = res.json()
        response["weather"] = {
            "temperature": f"{data['main']['temp']} °C",
            "humidity": f"{data['main']['humidity']}%",
            "condition": data["weather"][0]["description"].capitalize()
        }
        logger.debug(f"Datos de clima añadidos: {response['weather']}")
    except Exception as e:
        logger.error(f"Error al obtener datos de clima para {city}, {state}: {str(e)}")
        response["weather"] = {"temperature": "N/A", "humidity": "N/A", "condition": "N/A"}

def add_air_quality_data(response, lat, lon, extension=1.0):
    """Añade datos de calidad del aire al diccionario de respuesta usando AirNow API."""
    try:
        logger.info(f"Solicitando datos de calidad del aire para ({lat}, {lon})")
        url = "https://www.airnowapi.org/aq/forecast/latLong/"
        params = {
            "format": "application/json",
            "latitude": lat,
            "longitude": lon,
            "distance": int(extension * 25),  # Convertir extensión a millas aproximadas
            "API_KEY":os.getenv("AIRNOW_API_KEY", AIR_NOW_API),
        }
        res = requests.get(url, params=params, timeout=5)
        if res.status_code != 200:
            logger.error(f"Error en AirNow API: Código {res.status_code}, Detalle: {res.text}")
            response["air_quality"] = {"aqi": "N/A", "category": "N/A", "pollutant": "N/A"}
            return

        data = res.json()
        if not data:
            logger.warning(f"No se encontraron datos de calidad del aire para ({lat}, {lon})")
            response["air_quality"] = {"aqi": "N/A", "category": "N/A", "pollutant": "N/A"}
            return

        latest_forecast = data[0]  # Tomar la primera predicción
        response["air_quality"] = {
            "aqi": latest_forecast.get("AQI", "N/A"),
            "category": latest_forecast.get("Category", {}).get("Name", "N/A"),
            "pollutant": latest_forecast.get("ParameterName", "N/A")
        }
        logger.debug(f"Datos de calidad del aire añadidos: {response['air_quality']}")
    except Exception as e:
        logger.error(f"Error al obtener datos de calidad del aire para ({lat}, {lon}): {str(e)}")
        response["air_quality"] = {"aqi": "N/A", "category": "N/A", "pollutant": "N/A"}

def get_walk_score(lat, lon):
    """Obtiene el Walk Score para las coordenadas dadas usando Walk Score API."""
    try:
        logger.info(f"Solicitando Walk Score para ({lat}, {lon})")
        url = "http://api.walkscore.com/score"
        params = {
            "format": "json",
            "lat": lat,
            "lon": lon,
            "wsapikey": WALK_API
        }
        res = requests.get(url, params=params, timeout=5)
        if res.status_code != 200:
            logger.error(f"Error en Walk Score API: Código {res.status_code}, Detalle: {res.text}")
            return {"walkscore": "N/A", "description": "Información no disponible"}

        data = res.json()
        return {
            "walkscore": data.get("walkscore", "N/A"),
            "description": data.get("description", "Información no disponible")
        }
    except Exception as e:
        logger.error(f"Error al obtener Walk Score para ({lat}, {lon}): {str(e)}")
        return {"walkscore": "N/A", "description": "Información no disponible"}

def get_transit_score(lat, lon):
    """Obtiene el Transit Score para las coordenadas dadas usando Walk Score API."""
    try:
        logger.info(f"Solicitando Transit Score para ({lat}, {lon})")
        url = "http://api.walkscore.com/score"
        params = {
            "format": "json",
            "lat": lat,
            "lon": lon,
            "transit": 1,  # Solicitar información de tránsito
            "wsapikey": WALK_API
        }
        res = requests.get(url, params=params, timeout=5)
        if res.status_code != 200:
            logger.error(f"Error en Transit Score API: Código {res.status_code}, Detalle: {res.text}")
            return {
                "transit_score": "N/A",
                "description": "Información no disponible",
                "summary": "N/A"
            }

        data = res.json()
        return {
            "transit_score": data.get("transit_score", "N/A"),
            "description": data.get("description", "Información no disponible"),
            "summary": data.get("summary", "N/A")
        }
    except Exception as e:
        logger.error(f"Error al obtener Transit Score para ({lat}, {lon}): {str(e)}")
        return {
            "transit_score": "N/A",
            "description": "Información no disponible",
            "summary": "N/A"
        }

def get_nearby_places(latitude, longitude, radius=1000):
    """Obtiene lugares cercanos usando Google Places API."""
    try:
        logger.info(f"Solicitando lugares cercanos para ({latitude}, {longitude}), radio {radius}m")
        url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
        params = {
            "location": f"{latitude},{longitude}",
            "radius": radius,
            "key":API_GEMI,
            "type": "point_of_interest"
        }
        res = requests.get(url, params=params, timeout=10)
        if res.status_code != 200:
            logger.error(f"Error en Google Places API: Código {res.status_code}, Detalle: {res.text}")
            return []

        data = res.json()
        if data.get("status") != "OK":
            logger.error(f"Error en respuesta de Google Places: {data.get('status')}")
            return []

        places = process_places_data(data.get("results", []))
        logger.debug(f"Lugares cercanos obtenidos: {len(places)} resultados")
        return places
    except Exception as e:
        logger.error(f"Error al obtener lugares cercanos para ({latitude}, {longitude}): {str(e)}")
        return []

def process_places_data(places_data):
    """Procesa datos de lugares cercanos para devolver un formato consistente."""
    try:
        processed_places = []
        for place in places_data:
            processed_places.append({
                "place_id": place.get("place_id", ""),
                "name": place.get("name", "Nombre desconocido"),
                "distance": place.get("distance", None),  # Distancia no siempre disponible en Google Places
                "types": place.get("types", []),
                "vicinity": place.get("vicinity", "N/A")
            })
        return processed_places
    except Exception as e:
        logger.error(f"Error al procesar datos de lugares: {str(e)}")
        return []

def earthquake_history_details(lat, lon):
    """Obtiene historial de terremotos usando USGS Earthquake API."""
    try:
        logger.info(f"Solicitando historial de terremotos para ({lat}, {lon})")
        url = "https://earthquake.usgs.gov/fdsnws/event/1/query"
        params = {
            "format": "geojson",
            "latitude": lat,
            "longitude": lon,
            "maxradiuskm": 100,
            "limit": 50,
            "orderby": "time-desc"
        }
        response = requests.get(url, params=params, timeout=10)
        if response.status_code != 200:
            logger.error(f"Error en USGS Earthquake API: Código {response.status_code}, Detalle: {response.text}")
            raise requests.RequestException("Error al conectar con la API de terremotos")

        data = response.json()
        earthquakes = [
            {
                "magnitude": feature["properties"]["mag"],
                "place": feature["properties"]["place"],
                "time": feature["properties"]["time"]
            }
            for feature in data.get("features", [])
        ]
        result = {
            "count": len(earthquakes),
            "earthquakes": earthquakes
        }
        logger.debug(f"Historial de terremotos obtenido: {result['count']} eventos")
        return result
    except Exception as e:
        logger.error(f"Error en earthquake_history_details: {str(e)}")
        raise

def normalize_ai_output(data, model_name):
    """Normaliza la salida de la IA para un formato consistente."""
    try:
        zpid = data.get("zpid", "unknown")
        structured_data = data.get("ai_structured_analysis", {})

        normalized_output = {
            "property_id": zpid,
            "valuation": {
                "value": structured_data.get("valuation", {}).get("value", None),
                "confidence_interval": structured_data.get("valuation", {}).get("confidence_interval", None),
                "confidence_score": structured_data.get("valuation", {}).get("confidence_score", None),
                "comparables": structured_data.get("valuation", {}).get("comparables", None),
            },
            "sentiment": {
                "overall": structured_data.get("sentiment", {}).get("overall", "Neutral"),
                "numeric_score": structured_data.get("sentiment", {}).get("numeric_score", 0.0),
                "keywords": structured_data.get("sentiment", {}).get("keywords", []),
            },
            "features": {
                "strengths": structured_data.get("features", {}).get("strengths", []),
                "risks": structured_data.get("features", {}).get("risks", []),
            },
            "renovations": structured_data.get("renovations", []),
            "condition": structured_data.get("condition", "Unknown"),
            "size_category": structured_data.get("size_category", "Unknown"),
            "bedrooms": structured_data.get("bedrooms", None),
            "bathrooms": structured_data.get("bathrooms", None),
            "source_model": model_name,
        }

        if model_name == "DeepSeek":
            normalized_output["valuation"]["confidence_interval"] = None
            normalized_output["valuation"]["confidence_score"] = None
            normalized_output["valuation"]["comparables"] = None
            normalized_output["renovations"] = []

        logger.info(f"Normalización completada para ZPID: {zpid}, modelo: {model_name}")
        return normalized_output
    except Exception as e:
        logger.error(f"Error al normalizar salida de IA para ZPID {data.get('zpid', 'unknown')}: {str(e)}")
        return data.get("ai_structured_analysis", {})

def generate_property_analysis_v2(data):
    """Genera análisis de propiedad usando un proveedor de IA (DeepSeek)."""
    try:
        zpid_info = data.get("zpid", "unknown")
        logger.info(f"Generando análisis para ZPID: {zpid_info}")

        # Configurar múltiples proveedores con diferentes claves API
        providers = []
        deep_api_key = os.getenv('DEEP_API_KEY')
        deep_api_free = os.getenv('DEEP_API_FREE')

        if deep_api_key:
            providers.append({"name": "deepseek_primary", "client": OpenAI(base_url="https://api.deepseek.com/v1", api_key=deep_api_key)})
        if deep_api_free:
            providers.append({"name": "deepseek_secondary", "client": OpenAI(base_url="https://api.deepseek.com/v1", api_key=deep_api_free)})

        if not providers:
            logger.error("No se han configurado las claves API de DeepSeek")
            return "Error de configuración: no hay claves API disponibles"

        current_provider_index = 0

        while current_provider_index < len(providers):
            provider = providers[current_provider_index]
            logger.debug(f"Intentando con proveedor: {provider['name']} para ZPID: {zpid_info}")
            try:
                prompt = f"""
                Como experto en inversiones inmobiliarias, analiza la propiedad ubicada en {data['address']} 
                con precio de {data['price']}. Considera los siguientes aspectos en detalle:

                1. **RESUMEN EJECUTIVO:** 
                   - Elabora un párrafo completo (mínimo 250 palabras) que resuma todos los aspectos analizados.
                   - Incluye interpretación integral de las métricas financieras y explicación clara de las fortalezas y riesgos.
                   - Concluye con recomendación concreta (comprar, pasar, invertir con condiciones).
                   - Utiliza lenguaje profesional pero comprensible.

                2. **Análisis comparativo de mercado (CMA):** 
                   - Comparar con al menos 3 propiedades similares vendidas en los últimos 6 meses.
                   - Incluir dirección, precio de venta, y características clave de cada propiedad comparable.
                
                3. **Proyección de apreciación:**
                   - Basarse en tendencias históricas de los últimos 5 años en el área.
                   - Considerar factores económicos locales y planes de desarrollo urbano.
                   - Proporcionar una proyección anual de apreciación para los próximos 5 años.
                
                4. **Análisis de riesgo detallado (asignar puntuaciones de 0 a 10):**
                   - Desastres naturales: frecuencia e intensidad histórica de terremotos, inundaciones, incendios.
                   - Volatilidad del mercado: variación de precios en los últimos 3 años.
                   - Riesgo regulatorio: cambios recientes en leyes de alquileres, impuestos, o zonificación.
                
                5. **Estrategias de inversión:**
                   - Renovaciones: sugerir mejoras con alto ROI (ej: remodelación de cocina, paneles solares).
                   - Oportunidades de valor añadido: posibilidades de subdivisión, cambio de uso comercial, o ampliación.

                6. **Tendencias del vecindario:**
                   - Evalúa la dirección de desarrollo del vecindario (ascendente/descendente/estable).
                   - Identifica cambios demográficos importantes (últimos 5 años y proyección próximos 5).
                   - Analiza tendencias de criminalidad, calidad de escuelas y servicios.

                7. **Análisis avanzado de métricas financieras** - Incluye los siguientes datos:
                  - purchase_price: precio de compra estimado (USD)
                  - renovation_costs: costo estimado de renovaciones (USD)
                  - rental_income: ingreso mensual por alquiler (USD)
                  - annual_expenses: gastos anuales estimados (USD)
                  - cap_rate: porcentaje (NOI / property_value)
                  - cash_on_cash: porcentaje (flujo anual / inversión inicial)
                  - appreciation: valorización anual estimada (%)
                  - break_even_point: punto de equilibrio en meses
                  - expense_ratio: ratio de gastos (%)
                  - gross_rent_multiplier: multiplicador de renta bruta
                  - price_to_income_ratio: ratio precio/ingreso

                Formato de salida:
                ---JSON_START---
                {{
                  "executive_summary": "[PÁRRAFO COMPLETO CON RESUMEN Y RECOMENDACIÓN]",
                  
                  "valuation": {{
                    "valor_actual": {{ "min": X, "max": Y, "moneda": "USD" }},
                    "comparables": [
                      {{ "direccion": "...", "precio": ..., "caracteristicas": [...] }},
                      ...
                    ]
                  }},
                  
                  "proyeccion_apreciacion": [
                    {{ "anio": 2025, "porcentaje": Z }},
                    ...
                  ],
                  
                  "risk_analysis": {{
                    "desastres_naturales": N,
                    "volatilidad_mercado": M,
                    "riesgo_regulatorio": P
                  }},
                  
                  "investment_strategies": {{
                    "renovation_ideas": [
                      {{ "idea": "...", "costo_estimado": ..., "roi_esperado": ... }},
                      ...
                    ],
                    "value_add_opportunities": [
                      {{ "oportunidad": "...", "beneficio_potencial": ... }},
                      ...
                    ]
                  }},
                  
                  "neighborhood_trends": {{
                    "direction": "ascendente",  // o "descendente" o "estable"
                    "demographic_changes": [...],
                    "crime_trend": "...",
                    "school_quality_trend": "...",
                    "development_projects": [...]
                  }},
                  
                  "financial_metrics": {{
                    "purchase_price": ...,
                    "renovation_costs": ...,
                    "rental_income": ...,
                    "annual_expenses": ...,
                    "cap_rate": ...,
                    "cash_on_cash": ...,
                    "appreciation": ...,
                    "break_even_point": ...,
                    "expense_ratio": ...,
                    "gross_rent_multiplier": ...,
                    "price_to_income_ratio": ...
                  }},
                  
                  "market_comparison": {{
                    "local_avg_cap_rate": ...,
                    "similar_properties_metrics": [...],
                    "competitive_position": "..."
                  }}
                }}
                ---JSON_END---
                """
                response = provider["client"].chat.completions.create(
                    model="deepseek-chat",
                    messages=[
                        {"role": "system", "content": "Eres un experto en análisis inmobiliario."},
                        {"role": "user", "content": prompt}
                    ],
                    max_tokens=1000,
                    temperature=0.5
                )

                if response.choices and response.choices[0].message and response.choices[0].message.content:
                    logger.info(f"Análisis generado exitosamente con {provider['name']} para ZPID: {zpid_info}")
                    return response.choices[0].message.content
                else:
                    logger.warning(f"Respuesta vacía de {provider['name']} para ZPID: {zpid_info}")
                    current_provider_index += 1
                    continue

            except Exception as e:
                logger.error(f"Error con {provider['name']} para ZPID: {zpid_info}: {str(e)}")
                current_provider_index += 1
                continue

        logger.error(f"Todos los proveedores fallaron para ZPID: {zpid_info}")
        return "Todos los servicios de IA no están disponibles actualmente."

    except Exception as e:
        logger.error(f"Error inesperado en generate_property_analysis_v2 para ZPID: {data.get('zpid', 'unknown')}: {str(e)}")
        return f"Error al analizar la propiedad: {str(e)}"

def parse_analysis_output(analysis_str):
    """Extrae y parsea la estructura JSON del análisis generado por IA."""
    try:
        # Intento 1: Buscar el bloque JSON delimitado por ---JSON_START--- y ---JSON_END---
        start_tag = "---JSON_START---"
        end_tag = "---JSON_END---"
        start_idx = analysis_str.find(start_tag)
        end_idx = analysis_str.find(end_tag)
        
        if start_idx != -1 and end_idx != -1:
            json_str = analysis_str[start_idx + len(start_tag):end_idx].strip()
            parsed_data = json.loads(json_str)
            logger.info("JSON extraído correctamente usando delimitadores JSON_START/END")
            return parsed_data
            
        # Intento 2: Buscar un bloque de código markdown con lenguaje 'json'
        start_md = "```json"
        end_md = "```"
        start_idx = analysis_str.find(start_md)
        
        if start_idx == -1:
            # Si no se encuentra ```json, intentar con ```
            start_md = "```"
            start_idx = analysis_str.find(start_md)
            if start_idx != -1:
                start_idx += len(start_md)
        else:
            start_idx += len(start_md)
            
        if start_idx != -1:
            # Buscar el final del bloque
            end_idx = analysis_str.find(end_md, start_idx)
            if end_idx != -1:
                json_str = analysis_str[start_idx:end_idx].strip()
                # Eliminar líneas que no sean JSON (como comentarios)
                json_str = '\n'.join([line for line in json_str.split('\n') if not line.strip().startswith('//')])
                parsed_data = json.loads(json_str)
                logger.info("JSON extraído correctamente usando delimitadores de código markdown")
                return parsed_data
        
        # Intento 3: Buscar un objeto JSON en el texto - más agresivo
        import re
        # Buscar patrones que parezcan objetos JSON - esto es más arriesgado
        json_pattern = r'\{[^\{]*\"executive_summary\"[^\}]*\}'
        match = re.search(json_pattern, analysis_str)
        if match:
            try:
                potential_json = match.group(0)
                parsed_data = json.loads(potential_json)
                logger.info("JSON extraído mediante búsqueda de patrones regex")
                return parsed_data
            except json.JSONDecodeError:
                pass
        
        # Si todo falla, devolver vacío
        logger.warning("No se pudo extraer JSON del análisis")
        return {}
        
    except Exception as e:
        logger.error(f"Error parsing analysis output: {str(e)}")
        return {}

def calculate_roi(financials):
    """Calcula métricas de ROI a partir de datos financieros estructurados."""
    try:
        # If financials is None, return empty
        if not financials:
            return {}
            
        purchase_price = financials.get('purchase_price', 0)
        renovation_costs = financials.get('renovation_costs', 0)
        rental_income = financials.get('rental_income', 0)
        annual_expenses = financials.get('annual_expenses', 0)
        
        total_investment = purchase_price + renovation_costs
        annual_income = rental_income * 12 if rental_income else 0
        noi = annual_income - annual_expenses  # Net Operating Income
        
        # Avoid division by zero
        cap_rate = (noi / purchase_price) * 100 if purchase_price else 0
        cash_on_cash = (noi / total_investment) * 100 if total_investment else 0
        
        # Appreciation is already in the financials, so we just use it
        appreciation = financials.get('appreciation', 0)
        
        return {
            'cap_rate': cap_rate,
            'cash_on_cash': cash_on_cash,
            'total_roi': appreciation + cap_rate  # Simplified total ROI
        }
    except Exception as e:
        logger.error(f"Error en calculate_roi: {str(e)}")
        return {}
