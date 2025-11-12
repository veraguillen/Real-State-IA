class Property:
    def __init__(
        self,
        zpid,
        price,
        pricePerSqFt,
        estimates,
        rentZestimate,
        taxAssessment,
        taxAssessmentYear,
        street,
        zipCode,
        city,
        state,
        beds,
        baths,
        livingArea,
        yearBuilt,
        lotSize,
        lotSizeUnit,
        propertyType,
        latitude,
        longitude,
        address,
        media=None  # Agregar el campo media con un valor predeterminado
    ):
        self.zpid = zpid
        self.price = price
        self.pricePerSqFt = pricePerSqFt
        self.estimates = estimates
        self.rentZestimate = rentZestimate
        self.taxAssessment = taxAssessment
        self.taxAssessmentYear = taxAssessmentYear
        self.street = street
        self.zipCode = zipCode
        self.city = city
        self.state = state
        self.beds = beds
        self.baths = baths
        self.livingArea = livingArea
        self.yearBuilt = yearBuilt
        self.lotSize = lotSize
        self.lotSizeUnit = lotSizeUnit
        self.propertyType = propertyType
        self.latitude = latitude
        self.longitude = longitude
        self.address = address
        self.media = media or {}  # Valor predeterminado si no se proporciona
        self.status = None  # Inicialmente sin estado definido

    def __repr__(self):  # Para debug
        return f"<Property(zpid={self.zpid}, address={self.address})>"

class LocationSuggestion:
    def __init__(self, address, lat, lng, place_id):
        self.address = address
        self.lat = lat
        self.lng = lng
        self.place_id = place_id

    def __repr__(self): #para debug
        return f"<LocationSuggestion(address={self.address}, lat={self.lat}, lng={self.lng})>"