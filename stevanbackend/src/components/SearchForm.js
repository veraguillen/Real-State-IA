import React, { useState } from 'react';

function SearchForm({ onSearch }) {
    const [location, setLocation] = useState('');
    const [searchType, setSearchType] = useState('En Venta');
    const [propertyType, setPropertyType] = useState('Todos');

    const handleSubmit = (e) => {
        e.preventDefault();
        onSearch(location, searchType, propertyType); // Llama a la función onSearch con los datos del formulario
    };

    return (
        <form onSubmit={handleSubmit}>
            <input
                type="text"
                placeholder="Ciudad, Estado"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
            />
            <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
                <option value="En Venta">En Venta</option>
                <option value="En Alquiler">En Alquiler</option>
                <option value="Recientemente Vendidas">Recientemente Vendidas</option>
            </select>
            <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                <option value="Todos">Todos</option>
                <option value="Casa Familiar">Casa Familiar</option>
                <option value="Condominio">Condominio</option>
                <option value="Terreno">Terreno</option>
            </select>
            <button type="submit">Buscar</button>
        </form>
    );
}

export default SearchForm;