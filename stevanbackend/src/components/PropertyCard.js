import React from 'react';
import PropTypes from 'prop-types';

function PropertyCard({ property, onPropertySelect }) {
    if (!property) {
        return <div>No hay datos de la propiedad disponibles.</div>;
    }

    const handleClick = () => {
        if (typeof onPropertySelect === 'function') {
            onPropertySelect(property); // Llamar a la función si es válida
        } else {
            console.warn("onPropertySelect no es una función");
        }
    };

    return (
        <div className="property-card" onClick={handleClick}>
            {/* Mostrar la imagen principal */}
            {property.media?.highResolutionLink ? (
                <img
                    src={property.media.highResolutionLink}
                    alt={`${property.address}`}
                    style={{ width: "100%", height: "200px", objectFit: "cover" }}
                />
            ) : (
                <div style={{ width: "100%", height: "200px", backgroundColor: "#f0f0f0", display: "flex", justifyContent: "center", alignItems: "center" }}>
                    Sin imagen disponible
                </div>
            )}
            <h3>{property.address || "Dirección Desconocida"}</h3>
            <p>Precio: {property.price || "N/A"}</p>
            <p>Habitaciones: {property.beds || "N/A"}</p>
            <p>Baños: {property.baths || "N/A"}</p>
            <p>Área: {property.livingArea || "N/A"} sq ft</p>
            <button onClick={(e) => { e.stopPropagation(); }}>
                Ver Detalles
            </button>
        </div>
    );
}

PropertyCard.propTypes = {
    property: PropTypes.object.isRequired, // Asegurar que la propiedad sea un objeto
    onPropertySelect: PropTypes.func.isRequired, // Asegurar que onPropertySelect sea una función
};

PropertyCard.defaultProps = {
    onPropertySelect: () => {}, // Función por defecto para evitar errores
};

export default PropertyCard;