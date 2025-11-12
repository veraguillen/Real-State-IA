import axios from "axios";

// URL base del API (backend)
const API_BASE_URL = "http://localhost:5000/api";

const propertyService = {
  // Obtener la lista de propiedades
  getProperties: async (params) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/properties`,
        { params }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Obtener los detalles de una propiedad específica
  getPropertyDetails: async (zpid, city, state) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/properties/details`,
        { params: { zpid, city, state } }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Función para el análisis de IA de propiedades
  analyzeProperty: async (propertyData) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/properties/analyze`,
        propertyData
      );
      console.log('Respuesta del servidor para análisis:', response.data);
      return response.data;
    } catch (error) {
      console.error("Error en el análisis de IA:", error);
      throw error;
    }
  },

  // Obtener historia de terremotos
  getEarthquakeHistory: async (lat, lon) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/properties/earquake`,
        { params: { lat, lon } }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  // Obtener lugares cercanos
  getNearbyPlaces: async (lat, lon, radius = 1000, limit = 30) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/properties/places`,
        { params: { lat, lon, radius } }
      );

      // Procesar la respuesta para obtener solo nombre y distancia
      return response.data.map((place) => ({
        name: place.name,
        distance: place.distance,
      }));
    } catch (error) {
      throw error;
    }
  },
};

export default propertyService;