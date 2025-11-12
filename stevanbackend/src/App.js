import React, { useState, useCallback, useEffect } from 'react';
import PropertyList from './components/PropertyList';
import PropertyDetails from './components/PropertyDetails';
import SearchForm from './components/SearchForm';
import MapComponent from './components/MapComponent'; // Importa MapComponent
import propertyService from './services/propertyService';
import './App.css';

function App() {
    const [selectedLocation, setSelectedLocation] = useState({ latitude: 40.7128, longitude: -74.0060 }); // Ubicación por defecto (Nueva York)
    const [properties, setProperties] = useState([]); // Lista de propiedades
    const [loading, setLoading] = useState(false); // Estado de carga
    const [error, setError] = useState(null); // Mensaje de error
    const [selectedProperty, setSelectedProperty] = useState(null); // Propiedad seleccionada

    const handleSearch = useCallback(async (location, searchType, propertyType) => {
        setLoading(true);
        setError(null);
        try {
            const data = await propertyService.getProperties({
                location,
                search_type: searchType,
                property_type: propertyType
            });
            if (Array.isArray(data)) {
                console.log("Properties:", data); // Verificar los datos
                setProperties(data); // Actualiza la lista de propiedades
                if (data.length > 0) {
                    // Actualiza la ubicación del mapa con la primera propiedad
                    setSelectedLocation({ latitude: data[0].latitude, longitude: data[0].longitude });
                }
            } else {
                setError("Failed to load properties. Unexpected API response format.");
                setProperties([]); // Limpia la lista de propiedades
            }
        } catch (err) {
            setError("Failed to load properties. Please try again later.");
        } finally {
            setLoading(false); // Finaliza el estado de carga
        }
    }, []);

    // Función para manejar la selección de una propiedad
    const handleSelectProperty = useCallback(async (property) => {
        setLoading(true); // Activar el estado de carga
        setError(null); // Limpiar errores previos
        try {
            // Obtener los detalles completos de la propiedad desde el backend
            const propertyDetails = await propertyService.getPropertyDetails(
                property.zipCode, // Usar el zipCode para obtener los detalles
                property.city,    // Pasar la ciudad
                property.state    // Pasar el estado
            );
            console.log("Property Details:", propertyDetails); // Verificar los datos
            setSelectedProperty(propertyDetails); // Actualiza la propiedad seleccionada con los detalles completos
             if (propertyDetails && propertyDetails.latitude && propertyDetails.longitude) {
                setSelectedLocation({
                    latitude: propertyDetails.latitude,
                    longitude: propertyDetails.longitude
                });
            }
        } catch (error) {
            console.error("Error fetching property details:", error);
            setError("Failed to load property details. Please try again later.");
        } finally {
            setLoading(false); // Desactivar el estado de carga
        }
    }, []);

    // Función para regresar a la lista de propiedades
    const handleBack = () => {
        setSelectedProperty(null); // Restablece la propiedad seleccionada
    };

    // Limitar la lista de propiedades a solo 5
    const limitedProperties = properties.slice(0, 5);

     const handleMapPropertySelect = useCallback((property) => {
        setSelectedProperty(property);
    }, []);

    return (
        <div className="app-container">
            <div className="search-panel">
                {/* Formulario de búsqueda */}
                <SearchForm onSearch={handleSearch} />

                {/* Mensajes de carga y error */}
                {loading && <div className="loading-message">Cargando...</div>}
                {error && <div className="error-message">{error}</div>}

                {/* Mostrar la lista de propiedades o los detalles de la propiedad seleccionada */}
                {!selectedProperty ? (
                    <PropertyList properties={limitedProperties} onSelectProperty={handleSelectProperty} />
                ) : (
                    <PropertyDetails property={selectedProperty} onBack={handleBack} />
                )}
            </div>

            {/* Panel del mapa */}
            <div className="map-panel">
                <MapComponent
                    latitude={selectedLocation.latitude}
                    longitude={selectedLocation.longitude}
                    properties={properties}
                    selectedProperty={selectedProperty} // Pasar la propiedad seleccionada
                    onPropertySelect={handleMapPropertySelect}
                />
            </div>
        </div>
    );
}

export default App;