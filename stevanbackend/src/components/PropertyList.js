import React from 'react';
import PropTypes from 'prop-types'; // Importa PropTypes
import PropertyCard from './PropertyCard'; // Ajusta la ruta según tu estructura
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import Slider from 'react-slick';

function PropertyList({ properties, onSelectProperty }) {
    const sliderSettings = {
        dots: true,
        infinite: true,
        speed: 500,
        slidesToShow: 3,
        slidesToScroll: 1,
        responsive: [
            { breakpoint: 768, settings: { slidesToShow: 1 } },
            { breakpoint: 1024, settings: { slidesToShow: 2 } },
        ],
    };

    return (
        <div className="results-overlay">
            {properties.length === 0 ? (
                <div>No properties found.</div>
            ) : (
                <Slider {...sliderSettings}>
                    {properties.map((property) => (
                        <div key={property.zpid} onClick={() => onSelectProperty(property)}>
                            <PropertyCard property={property} onPropertySelect={onSelectProperty} />
                        </div>
                    ))}
                </Slider>
            )}
        </div>
    );
}

PropertyList.propTypes = {
    properties: PropTypes.array.isRequired, // Asegurar que properties sea un array
    onSelectProperty: PropTypes.func.isRequired, // Asegurar que onSelectProperty sea una función
};

export default PropertyList;