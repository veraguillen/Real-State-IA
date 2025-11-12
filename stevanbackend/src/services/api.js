import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000'; // Asegúrate de que esta URL coincida con tu backend
// URL base del API (backend)
const API_BASE_URL = "http://localhost:5000/api";

export const getLocationSuggestions = async (query) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/suggestions`, {
      params: { query }
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching location suggestions:", error);
    throw error;
  }
};

export const searchProperties = async (location, searchType) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/properties`, {
      params: { location, search_type: searchType }
    });
    return response.data;
  } catch (error) {
    console.error("Error searching properties:", error);
    throw error;
  }
};

export const getPropertyDetails = async (zpid, city, state) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/property-details`, {
      params: { zpid, city, state }
    const response = await axios.get(`${API_BASE_URL}/properties/details`, {
      params: { zpid, city, state },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching property details:", error);
    throw error;
  }
};

export const getPropertyMap = async (lat, lng, address, price) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/map`, {
      latitude: lat,
      longitude: lng,
      address,
      price
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching property map:", error);
    throw error;
  }
};