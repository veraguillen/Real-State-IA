from flask import Blueprint, request, jsonify
import requests
import time
import json
from openai import OpenAIError

from backend.config import ZILLOW_API_KEY, NOMINATIM_URL, NOMINATIM_HEADERS
from backend.models import Property, LocationSuggestion
from backend.utils import (
    add_weather_data, add_air_quality_data, get_walk_score, 
    get_transit_score, generate_property_analysis_v2, 
    earthquake_history_details, get_nearby_places, process_places_data,
    normalize_ai_output, parse_analysis_output, calculate_roi
)
from backend.logging_config import get_logger

# Configuración del logger
logger = get_logger('routes')

# Creación de Blueprints
property_bp = Blueprint('property', __name__, url_prefix='/properties')
suggestion_bp = Blueprint('suggestion', __name__, url_prefix='/suggestions')

@suggestion_bp.route("", methods=["GET"])
def get_location_suggestions():
    query = request.args.get("query", "")
    if len(query) < 3:
        logger.debug(f"Consulta de sugerencia demasiado corta: '{query}'")
        return jsonify([])

    params = {"q": query, "format": "json", "addressdetails": 1, "limit": 5}
    try:
        logger.info(f"Solicitando sugerencias a Nominatim con query: {query}")
        response = requests.get(NOMINATIM_URL, params=params, headers=NOMINATIM_HEADERS)
        time.sleep(1) 
        if response.status_code != 200:
            error_msg = f"Error en Nominatim: Código {response.status_code}, Detalle: {response.text}"
            logger.error(error_msg)
            return jsonify({"error": error_msg}), 500

        results = response.json()
        suggestions = [
            LocationSuggestion(
                address=result.get("display_name", "Dirección desconocida"),
                lat=float(result.get("lat")),
                lng=float(result.get("lon")),
                place_id=result.get("place_id", "")
            ).__dict__
            for result in results
        ]
        logger.info(f"Sugerencias obtenidas para '{query}': {len(suggestions)} resultados.")
        return jsonify(suggestions)
    except requests.RequestException as e:
        error_msg = f"Error de red al obtener sugerencias para '{query}': {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de red al obtener sugerencias"}), 500
    except ValueError as e:
        error_msg = f"Error al parsear respuesta de Nominatim para '{query}': {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error al procesar respuesta del servicio de sugerencias"}), 500
    except Exception as e:
        error_msg = f"Error inesperado al obtener sugerencias para '{query}': {str(e)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Error inesperado al obtener sugerencias"}), 500

@property_bp.route("", methods=["GET"])
def search_properties():
    location = request.args.get("location", "").strip()
    search_type = request.args.get("search_type", "En Venta")
    property_type = request.args.get("property_type", "Todos")

    if not location or "," not in location:
        logger.warning(f"Intento de búsqueda con formato de ubicación inválido: '{location}'")
        return jsonify({"error": "Formato inválido. Usa 'Ciudad, Estado'."}), 400

    status_map = {"En Venta": "forSale", "En Alquiler": "forRent", "Recientemente Vendidas": "sold"}
    status = status_map.get(search_type)

    if not status:
        logger.warning(f"Intento de búsqueda con tipo de búsqueda inválido: '{search_type}'")
        return jsonify({"error": "Tipo de búsqueda inválido"}), 400

    url = "https://zillow-com4.p.rapidapi.com/properties/search"
    params = {"location": location, "status": status, "sort": "relevance", "sortType": "asc"}
    headers = {"X-RapidAPI-Key": ZILLOW_API_KEY, "X-RapidAPI-Host": "zillow-com4.p.rapidapi.com"}

    try:
        logger.info(f"Solicitando propiedades a Zillow. Ubicación: '{location}', Tipo: '{search_type}', Tipo Prop.: '{property_type}'")
        response = requests.get(url, headers=headers, params=params, timeout=10)

        if response.status_code != 200:
            error_msg = f"Error de Zillow (búsqueda): Código {response.status_code}, Detalle: {response.text}"
            logger.error(error_msg)
            return jsonify({"error": "No se pudo conectar con el servicio de propiedades"}), 500

        data = response.json()
        if "data" not in data or not data["data"]:
            logger.info(f"No se encontraron propiedades para Ubicación: '{location}', Tipo: '{search_type}'")
            return jsonify([])

        propiedades_raw = data["data"][:5]
        
        property_type_map = {
            "Casa Familiar": "singleFamily", "Condominio": "condo", "Terreno": "land",
            "Manufactured": "manufactured", "Multi Familiar": "multiFamily"
        }
        
        propiedades_filtradas = []
        if property_type == "Todos":
            propiedades_filtradas = propiedades_raw
        else:
            mapped_target_type = property_type_map.get(property_type)
            if mapped_target_type:
                propiedades_filtradas = [
                    prop for prop in propiedades_raw 
                    if prop.get("propertyType") == mapped_target_type
                ]
            else:
                logger.warning(f"Tipo de propiedad no mapeado recibido: '{property_type}'. Devolviendo todos los tipos.")
                propiedades_filtradas = propiedades_raw

        propiedades_transformadas = [
            Property(
                zpid=prop.get("zpid"), price=f"${prop.get('price', {}).get('value', 'N/A')}",
                pricePerSqFt=f"${prop.get('price', {}).get('pricePerSquareFoot', 'N/A')}",
                estimates=f"${prop.get('estimates', {}).get('zestimate', 'N/A')}",
                rentZestimate=f"${prop.get('estimates', {}).get('rentZestimate', 'N/A')}",
                taxAssessment=prop.get('taxAssessment', {}).get('taxAssessedValue', 'N/A'),
                taxAssessmentYear=prop.get('taxAssessment', {}).get('taxAssessmentYear', 'N/A'),
                street=prop.get("address", {}).get("streetAddress", "N/A"),
                zipCode=prop.get("address", {}).get("zipcode", "N/A"),
                city=prop.get("address", {}).get("city", "N/A"),
                state=prop.get("address", {}).get("state", "N/A"),
                beds=prop.get("bedrooms", "N/A"), baths=prop.get("bathrooms", "N/A"),
                livingArea=prop.get("livingArea", "N/A"), yearBuilt=prop.get("yearBuilt", "N/A"),
                lotSize=prop.get("lotSize", "N/A"), lotSizeUnit="sq ft",
                propertyType=prop.get("propertyType", "N/A"),
                latitude=prop.get("location", {}).get("latitude"),
                longitude=prop.get("location", {}).get("longitude"),
                address=f"{prop.get('address', {}).get('streetAddress', 'N/A')}, {prop.get('address', {}).get('city', 'N/A')}",
                media={
                    "highResolutionLink": prop.get("media", {}).get("propertyPhotoLinks", {}).get("highResolutionLink", ""),
                    "thirdPartyPhotoLinks": {
                        "streetViewLink": prop.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("streetViewLink", ""),
                        "satelliteLink": prop.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("satelliteLink", ""),
                        "streetViewMetadataLink": prop.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("streetViewMetadataLink", "")
                    },
                    "allPropertyPhotos": {"highResolution": prop.get("media", {}).get("propertyPhotoLinks", {}).get("allPropertyPhotos", {}).get("highResolution", [])[:10]},
                    "hasVRModel": prop.get("media", {}).get("hasVRModel", False),
                    "hasVideos": prop.get("media", {}).get("hasVideos", False),
                    "hasApprovedThirdPartyVirtualTour": prop.get("media", {}).get("hasApprovedThirdPartyVirtualTour", False)
                }
            ).__dict__ for prop in propiedades_filtradas
        ]
        logger.info(f"Propiedades transformadas y listas para enviar: {len(propiedades_transformadas)} resultados.")
        return jsonify(propiedades_transformadas)

    except requests.RequestException as e:
        error_msg = f"Error de red al buscar propiedades para '{location}': {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de red al buscar propiedades"}), 500
    except ValueError as e:
        error_msg = f"Error al parsear respuesta de Zillow para '{location}': {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error al procesar respuesta del servicio de propiedades"}), 500
    except Exception as e:
        error_msg = f"Error inesperado al buscar propiedades para '{location}': {str(e)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Error inesperado al buscar propiedades"}), 500

@property_bp.route("/details", methods=["GET"])
def get_property_details():
    zpid = request.args.get("zpid")
    city_param = request.args.get("city")
    state_param = request.args.get("state")

    if not zpid:
        logger.warning("Solicitud de detalles de propiedad sin zpid.")
        return jsonify({"error": "Se requiere el parámetro zpid"}), 400

    url = "https://zillow-com4.p.rapidapi.com/properties/others"
    params = {"zpid": zpid}
    headers = {"X-RapidAPI-Key": ZILLOW_API_KEY, "X-RapidAPI-Host": "zillow-com4.p.rapidapi.com"}

    try:
        logger.info(f"Solicitando detalles de propiedad a Zillow con zpid: {zpid}")
        response = requests.get(url, headers=headers, params=params, timeout=20)
        if response.status_code != 200:
            error_msg = f"Error de Zillow (detalles): Código {response.status_code}, Detalle: {response.text}, ZPID: {zpid}"
            logger.error(error_msg)
            return jsonify({"error": "No se pudieron obtener detalles de la propiedad"}), 500

        detalles_raw = response.json().get("data", {})
        if not detalles_raw:
            logger.warning(f"No se encontraron datos en Zillow (detalles) para ZPID: {zpid}")
            return jsonify({"error": "No se encontraron detalles para esta propiedad"}), 404

        nearby_cities_raw = detalles_raw.get("nearbyCities", [])
        nearby_cities = [city.get("name", "") for city in nearby_cities_raw if city and city.get("name")] if nearby_cities_raw else []

        detalles_response = {
            "zpid": zpid,
            "description": detalles_raw.get("description", "N/A"),
            "county": detalles_raw.get("county", "N/A"),
            "nearbyCities": nearby_cities,
            "latitude": detalles_raw.get("latitude"),
            "longitude": detalles_raw.get("longitude"),
            "price": f"${detalles_raw.get('price', 'N/A')}",
            "address": detalles_raw.get("abbreviatedAddress", "N/A"),
            "zipCode": detalles_raw.get("address", {}).get("zipcode", "N/A"),
            "schools": [
                {"name": school.get("name", "N/A"), "rating": school.get("rating", "N/A")}
                for school in detalles_raw.get("schools", []) if detalles_raw.get("schools")
            ] if detalles_raw.get("schools") else [],
        }

        city_for_extras = city_param or detalles_raw.get("address", {}).get("city")
        state_for_extras = state_param or detalles_raw.get("address", {}).get("state")

        if city_for_extras and state_for_extras:
            logger.debug(f"Añadiendo datos de clima para {city_for_extras}, {state_for_extras} (ZPID: {zpid})")
            add_weather_data(detalles_response, city_for_extras, state_for_extras)
        else:
            logger.warning(f"No se pudo determinar ciudad/estado para datos de clima (ZPID: {zpid})")

        if detalles_response.get("latitude") and detalles_response.get("longitude"):
            lat, lon = detalles_response["latitude"], detalles_response["longitude"]
            logger.debug(f"Añadiendo datos de calidad de aire para ({lat}, {lon}) (ZPID: {zpid})")
            add_air_quality_data(detalles_response, lat, lon, extension=1.0)
            
            logger.debug(f"Obteniendo Walk Score para ({lat}, {lon}) (ZPID: {zpid})")
            detalles_response["walk_score"] = get_walk_score(lat, lon)
            
            logger.debug(f"Obteniendo Transit Score para ({lat}, {lon}) (ZPID: {zpid})")
            detalles_response["transit_score"] = get_transit_score(lat, lon)
        else:
            logger.warning(f"No hay coordenadas lat/lon para calidad de aire, walk/transit score (ZPID: {zpid})")
            detalles_response["walk_score"] = {"score": "N/A", "description": "Información de ubicación no disponible"}
            detalles_response["transit_score"] = {"score": "N/A", "description": "Información de ubicación no disponible"}

        if city_for_extras and state_for_extras:
            search_url_media = "https://zillow-com4.p.rapidapi.com/properties/search"
            search_params_media = {"location": f"{city_for_extras}, {state_for_extras}", "status": "forSale", "sort": "relevance", "sortType": "asc"}
            logger.debug(f"Buscando media para ZPID: {zpid} en {city_for_extras}, {state_for_extras}")
            search_response_media = requests.get(search_url_media, headers=headers, params=search_params_media, timeout=10)
            if search_response_media.status_code == 200:
                search_data_media = search_response_media.json()
                properties_media = search_data_media.get("data", [])
                property_match_media = next((prop for prop in properties_media if str(prop.get("zpid")) == str(zpid)), None)
                if property_match_media:
                    logger.info(f"Media encontrada para ZPID: {zpid}")
                    detalles_response["media"] = {
                        "highResolutionLink": property_match_media.get("media", {}).get("propertyPhotoLinks", {}).get("highResolutionLink", ""),
                        "thirdPartyPhotoLinks": {
                            "streetViewLink": property_match_media.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("streetViewLink", ""),
                            "satelliteLink": property_match_media.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("satelliteLink", ""),
                            "streetViewMetadataLink": property_match_media.get("media", {}).get("propertyPhotoLinks", {}).get("thirdPartyPhotoLinks", {}).get("streetViewMetadataLink", "")
                        },
                        "allPropertyPhotos": {"highResolution": property_match_media.get("media", {}).get("propertyPhotoLinks", {}).get("allPropertyPhotos", {}).get("highResolution", [])[:10]},
                        "hasVRModel": property_match_media.get("media", {}).get("hasVRModel", False),
                        "hasVideos": property_match_media.get("media", {}).get("hasVideos", False),
                        "hasApprovedThirdPartyVirtualTour": property_match_media.get("media", {}).get("hasApprovedThirdPartyVirtualTour", False)
                    }
                else:
                    logger.warning(f"No se encontró match de media para ZPID: {zpid} en la búsqueda de la zona.")
                    detalles_response["media"] = {}
            else:
                logger.error(f"Error al buscar media para ZPID: {zpid}. Código: {search_response_media.status_code}")
                detalles_response["media"] = {}
        else:
            logger.warning(f"No se pudo buscar media para ZPID: {zpid} por falta de ciudad/estado.")
            detalles_response["media"] = {}

        logger.info(f"Detalles de propiedad (ZPID: {zpid}) obtenidos y enriquecidos exitosamente.")
        return jsonify(detalles_response)

    except requests.RequestException as e:
        error_msg = f"Error de red al obtener detalles para ZPID {zpid}: {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de red al obtener detalles de la propiedad"}), 500
    except ValueError as e:
        error_msg = f"Error al parsear respuesta de Zillow (detalles) para ZPID {zpid}: {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error al procesar detalles de la propiedad"}), 500
    except Exception as e:
        error_msg = f"Error inesperado al obtener detalles para ZPID {zpid}: {str(e)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Error inesperado al obtener detalles de la propiedad"}), 500

@property_bp.route("/analyze", methods=["POST"])    
def analyze_property():
    try:
        data = request.json
        if not data:
            logger.warning("Solicitud de análisis sin datos en el cuerpo.")
            return jsonify({"error": "Se requieren datos de la propiedad"}), 400

        required_fields = ["address", "price", "description", "zpid"] 
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        if missing_fields:
            error_msg = f"Faltan campos obligatorios para análisis: {', '.join(missing_fields)}"
            logger.warning(error_msg + f". Datos recibidos: {data}")
            return jsonify({"error": error_msg}), 400

        zpid_for_log = data.get('zpid', 'ZPID_DESCONOCIDO')
        logger.info(f"Iniciando análisis de propiedad para ZPID: {zpid_for_log}")
        logger.debug(f"Datos recibidos para análisis (ZPID: {zpid_for_log}): {data}")

        analysis_str = generate_property_analysis_v2(data)
        analysis_data = parse_analysis_output(analysis_str)
        logger.debug(f"Datos estructurados del análisis: {json.dumps(analysis_data, indent=2)}")
        financial_metrics = analysis_data.get('financial_metrics', {})
        roi_metrics = calculate_roi(financial_metrics)
        risk_analysis = analysis_data.get('risk_analysis', {})
        investment_strategies = analysis_data.get('investment_strategies', {})
        response = {
            "descriptive_analysis": analysis_str,
            "financial_analysis": roi_metrics,
            "risk_analysis": risk_analysis,
            "investment_strategies": investment_strategies
        }
        logger.debug(f"Respuesta del análisis para la propiedad: {json.dumps(response, indent=2)}")
        return jsonify(response)
    
    except OpenAIError as e_openai: 
        zpid_for_log_openai_err = request.json.get('zpid', 'ZPID_DESCONOCIDO_OpenAIError') if request.json else 'ZPID_DESCONOCIDO_OpenAIError_NoJSON'
        error_msg = f"Error específico de OpenAI al analizar la propiedad (ZPID: {zpid_for_log_openai_err}): {str(e_openai)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de comunicación con el servicio de IA"}), 503 
    except Exception as e_general: 
        zpid_for_log_general_err = request.json.get('zpid', 'ZPID_DESCONOCIDO_GeneralError') if request.json else 'ZPID_DESCONOCIDO_GeneralError_NoJSON'
        error_msg = f"Error general inesperado al analizar la propiedad (ZPID: {zpid_for_log_general_err}): {str(e_general)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Ocurrió un error interno al procesar el análisis"}), 500

@property_bp.route("/earthquake", methods=["GET"])
def earthquake_history():
    lat_str = request.args.get("lat")
    lon_str = request.args.get("lon")

    if not lat_str or not lon_str:
        logger.warning("Solicitud de historial de terremotos sin coordenadas lat/lon.")
        return jsonify({"error": "Se requieren las coordenadas latitud y longitud"}), 400

    try:
        lat = float(lat_str)
        lon = float(lon_str)
    except ValueError:
        logger.warning(f"Coordenadas inválidas para historial de terremotos: lat='{lat_str}', lon='{lon_str}'")
        return jsonify({"error": "Las coordenadas deben ser números decimales"}), 400

    try:
        logger.info(f"Solicitando historial de terremotos en ({lat}, {lon})")
        api_response_obj = earthquake_history_details(lat, lon) 
        
        if hasattr(api_response_obj, 'url'):
            logger.debug(f"URL de la solicitud de terremotos: {api_response_obj.url}")
        
        api_response_json = api_response_obj.json()
        logger.debug(f"Respuesta de la API de terremotos (primeros 200 chars): {str(api_response_json)[:200]}...")
        return jsonify(api_response_json)
    except requests.RequestException as e:
        error_msg = f"Error de red al obtener historial de terremotos para ({lat}, {lon}): {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de red al obtener historial de terremotos"}), 500
    except json.JSONDecodeError as e:
        error_msg = f"Error al parsear JSON de respuesta de terremotos para ({lat}, {lon}): {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error al procesar respuesta del servicio de terremotos"}), 500
    except Exception as e:
        error_msg = f"Error inesperado al obtener historial de terremotos para ({lat}, {lon}): {str(e)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Error inesperado al obtener historial de terremotos"}), 500

@property_bp.route("/places", methods=["GET"])
def get_places():
    lat_str = request.args.get("lat")
    lon_str = request.args.get("lon")
    
    if not lat_str or not lon_str:
        logger.warning("Solicitud de lugares cercanos sin coordenadas lat/lon.")
        return jsonify({"error": "Se requieren latitud y longitud"}), 400

    try:
        lat = float(lat_str)
        lon = float(lon_str)
        radius = request.args.get("radius", type=int, default=1000)
        if radius <= 0 or radius > 50000:
            logger.warning(f"Radio inválido ({radius}m) para lugares cercanos. Usando valor por defecto 1000m.")
            radius = 1000
            
        logger.info(f"Solicitando lugares cercanos para ({lat}, {lon}) con radio {radius}m")
        
        places_data = get_nearby_places(latitude=lat, longitude=lon, radius=radius)
        logger.info(f"Lugares cercanos obtenidos para ({lat}, {lon}), radio {radius}m: {len(places_data) if isinstance(places_data, list) else 'Tipo no esperado'} resultados.")
        return jsonify(places_data)
        
    except ValueError:
        logger.warning(f"Parámetros inválidos para lugares cercanos: lat='{lat_str}', lon='{lon_str}', radius='{request.args.get('radius')}'")
        return jsonify({"error": "Parámetros inválidos (lat, lon deben ser números, radius un entero)"}), 400
    except requests.RequestException as e:
        error_msg = f"Error de red al obtener lugares cercanos para ({lat_str}, {lon_str}): {str(e)}"
        logger.error(error_msg)
        return jsonify({"error": "Error de red al obtener lugares cercanos"}), 500
    except Exception as e:
        error_msg = f"Error inesperado al obtener lugares cercanos para ({lat_str}, {lon_str}): {str(e)}"
        logger.error(error_msg, exc_info=True)
        return jsonify({"error": "Error inesperado al procesar la solicitud de lugares cercanos"}), 500
