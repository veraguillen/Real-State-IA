import os
from dotenv import load_dotenv

load_dotenv()

# Cambia AIRNOW_API_KEY a AIR_NOW_API para coincidir con las importaciones
WEATHER_API_KEY = os.getenv("WEATHER_API_KEY", "f90867141a0124126621b696457af244")
ZILLOW_API_KEY = os.getenv("ZILLOW_API_KEY", "8420a02cfemshf6508791aa7eb61p1f89cajsne0f4d8ee723b")
AIR_NOW_API = os.getenv("AIR_NOW_API", "E212717F-7745-4389-ABD1-F43CB98021C7")
WALK_API = os.getenv("WALK_API", "811c8b375a3729e13394a6dbbe6ad470")
OPENAI_KEY = os.getenv("OPENAI_KEY", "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")
API_GEMI = "AIzaSyD5sQpCKZH0IFnN5AEmAWiO_MxNYJqILoI"
DEEP_API_FREE = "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"
DEEP_API_KEY = "sk-5ba42ed482f145a08f49eb6adf9ab661"
QWEN_API = "sk-fe1aaa00c2c9431eb946be8ee49c8390"
API_GEO = "695e3bdee04f420491367403979a4b40"

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_HEADERS = {
    "User-Agent": "RealEstateAnalysisApp/1.0",
    "Accept-Language": "es"
}