import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix para el ícono de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
    iconUrl: require('leaflet/dist/images/marker-icon.png'),
    shadowUrl: require('leaflet/dist/images/marker-shadow.png')
});

const MapComponent = ({ latitude, longitude, properties, selectedProperty, selectedRadius }) => {
    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markersRef = useRef([]);
    const circleLayerRef = useRef(null);
    const [mapInitialized, setMapInitialized] = useState(false);

    // Crear el icono personalizado de la chincheta roja con SVG inline
    const redPinIcon = L.divIcon({
        className: 'custom-pin-icon',
        html: `
            <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
                <path d="M12.5,41 C12.5,41 24,27 24,15.5 C24,8 18.5,2.5 12.5,2.5 C6.5,2.5 1,8 1,15.5 C1,27 12.5,41 12.5,41 Z" fill="red" stroke="black" stroke-width="0.5"/>
                <circle cx="12.5" cy="15" r="4" fill="white"/>
            </svg>
        `,
        iconSize: [25, 41],
        iconAnchor: [12.5, 41],
        popupAnchor: [0, -41]
    });

    // Inicializar el mapa solo una vez cuando el componente se monta
    useEffect(() => {
        // Asegurarnos de que el componente esté montado y tengamos coordenadas válidas
        if (!mapRef.current || !latitude || !longitude || isNaN(latitude) || isNaN(longitude)) {
            console.warn("No se puede inicializar el mapa: contenedor no disponible o coordenadas inválidas");
            return;
        }
        
        // Si ya hay un mapa, no hacemos nada
        if (mapInstanceRef.current) {
            return;
        }

        // Usamos un pequeño timeout para asegurar que el DOM esté completamente listo
        const timer = setTimeout(() => {
            try {
                console.log("Inicializando mapa en coordenadas:", latitude, longitude);
                const map = L.map(mapRef.current, {
                    center: [latitude, longitude],
                    zoom: 13,
                    zoomControl: true
                });

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors',
                }).addTo(map);

                // Guardamos la instancia del mapa
                mapInstanceRef.current = map;
                setMapInitialized(true);
                console.log("Mapa inicializado correctamente");
            } catch (error) {
                console.error("Error al inicializar el mapa:", error);
            }
        }, 300);  // Pequeño delay para asegurar que el DOM esté listo

        return () => {
            clearTimeout(timer);
        };
    }, []);  // Dependencias vacías para que solo se ejecute al montar

    // Efecto para actualizar los marcadores y círculos cuando cambian las propiedades o el radio seleccionado
    useEffect(() => {
        // Si el mapa no está inicializado o las coordenadas no son válidas, no hacemos nada
        if (!mapInitialized || !mapInstanceRef.current || !latitude || !longitude || isNaN(latitude) || isNaN(longitude)) {
            return;
        }

        // Actualizar la vista del mapa con las nuevas coordenadas
        mapInstanceRef.current.setView([latitude, longitude], 13);

        // Limpiar marcadores anteriores
        markersRef.current.forEach(marker => {
            if (marker && mapInstanceRef.current.hasLayer(marker)) {
                mapInstanceRef.current.removeLayer(marker);
            }
        });
        markersRef.current = [];

        // Añadir marcadores para las propiedades
        if (properties && Array.isArray(properties)) {
            properties.forEach(property => {
                if (property && property.latitude && property.longitude && 
                    !isNaN(property.latitude) && !isNaN(property.longitude)) {
                    try {
                        const marker = L.marker([property.latitude, property.longitude], { icon: redPinIcon })
                            .addTo(mapInstanceRef.current)
                            .bindPopup(`<b>${property.address || 'Propiedad'}</b><br>${property.price || 'Precio no disponible'}`);

                        markersRef.current.push(marker);
                    } catch (error) {
                        console.error("Error al añadir marcador:", error);
                    }
                }
            });
        }

        // Remover círculo existente si hay uno
        if (circleLayerRef.current && mapInstanceRef.current.hasLayer(circleLayerRef.current)) {
            mapInstanceRef.current.removeLayer(circleLayerRef.current);
            circleLayerRef.current = null;
        }

        // Añadir un círculo de radio si hay una propiedad seleccionada y un radio seleccionado
        if (selectedProperty && selectedProperty.latitude && selectedProperty.longitude && 
            !isNaN(selectedProperty.latitude) && !isNaN(selectedProperty.longitude) && 
            selectedRadius) {
            
            try {
                console.log("Dibujando círculo con radio:", selectedRadius);
                const circle = L.circle([selectedProperty.latitude, selectedProperty.longitude], {
                    radius: selectedRadius,
                    color: getColorForRadius(selectedRadius),
                    fillColor: getColorForRadius(selectedRadius),
                    fillOpacity: 0.2
                }).addTo(mapInstanceRef.current);
                
                circleLayerRef.current = circle;
                mapInstanceRef.current.flyTo([selectedProperty.latitude, selectedProperty.longitude], 13);
            } catch (error) {
                console.error("Error al dibujar círculo:", error);
            }
        }
    }, [latitude, longitude, properties, selectedProperty, selectedRadius, mapInitialized]);

    // Funcion para convertir km a metros
    const kmToMeters = (km) => km * 1000;

    // Funcion para obtener el color segun el radio
    const getColorForRadius = (radius) => {
        if (radius === kmToMeters(10)) return 'green';
        if (radius === kmToMeters(5)) return 'yellow';
        if (radius === kmToMeters(1.5)) return 'red';
        return '#3388ff'; // Color predeterminado de Leaflet
    };

    // Efecto para limpiar cuando el componente se desmonta
    useEffect(() => {
        return () => {
            if (mapInstanceRef.current) {
                // Limpiar los marcadores
                markersRef.current.forEach(marker => {
                    if (marker && mapInstanceRef.current.hasLayer(marker)) {
                        mapInstanceRef.current.removeLayer(marker);
                    }
                });
                
                // Limpiar el círculo
                if (circleLayerRef.current && mapInstanceRef.current.hasLayer(circleLayerRef.current)) {
                    mapInstanceRef.current.removeLayer(circleLayerRef.current);
                }
                
                // Destruir el mapa
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, []);

    return (
        <div style={{ height: '100%', width: '100%' }}>
            <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
};

export default MapComponent;