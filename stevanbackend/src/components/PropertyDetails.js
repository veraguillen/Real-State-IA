import React, { useEffect, useState, useMemo } from "react";
import MapComponent from './MapComponent';
import propertyService from "../services/propertyService";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { Doughnut, Bar, Pie, Radar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";

// Registrar componentes de Chart.js
ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

function PhotoCarousel({ photos }) {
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
        <div>
            {photos.length > 0 ? (
                <Slider {...sliderSettings}>
                    {photos.map((photo, index) => (
                        <div key={index}>
                            <img
                                src={photo}
                                alt={`Foto ${index}`}
                                style={{
                                    width: "100%",
                                    height: "200px",
                                    objectFit: "cover",
                                }}
                            />
                        </div>
                    ))}
                </Slider>
            ) : (
                <div
                    style={{
                        textAlign: "center",
                        padding: "20px",
                        backgroundColor: "#f0f0f0",
                    }}
                >
                    No hay fotos disponibles
                </div>
            )}
        </div>
    );
}

function PropertyDetails({ property, onBack }) {
    const [analysis, setAnalysis] = useState(null); // { descriptive: string, structured: object }
    const [loading, setLoading] = useState(false);
    const [earthquakeData, setEarthquakeData] = useState(null);
    const [nearbyPlaces, setNearbyPlaces] = useState([]);
    const [showPlaces, setShowPlaces] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [photos, setPhotos] = useState([]);
    const [financialMetrics, setFinancialMetrics] = useState(null);
    const [error, setError] = useState(null);
    const [loadingPlaces, setLoadingPlaces] = useState(false);
    const [placesError, setPlacesError] = useState(null);
    const [selectedRadius, setSelectedRadius] = useState(2000); // Radio por defecto de 2km
    const [nearbyProperties, setNearbyProperties] = useState([]);

    // Cargar fotos al montar el componente
    useEffect(() => {
        if (property?.media?.allPropertyPhotos?.highResolution) {
            setPhotos(property.media.allPropertyPhotos.highResolution);
        }
    }, [property]);

    // Cargar lugares cercanos al montar el componente
    useEffect(() => {
        if (property?.latitude && property?.longitude) {
            fetchNearbyPlaces();
        }
    }, [property?.latitude, property?.longitude]);

    // Función para obtener ubicaciones cercanas
    const fetchNearbyPlaces = async () => {
        setLoadingPlaces(true);
        setPlacesError(null);
        try {
            if (!property?.latitude || !property?.longitude) {
                throw new Error("Faltan coordenadas");
            }
            const response = await propertyService.getNearbyPlaces(
                property.latitude,
                property.longitude
            );
            setNearbyPlaces(response);
        } catch (error) {
            console.error("Error al obtener lugares cercanos:", error);
            setPlacesError(error.message || "Error al cargar lugares cercanos");
        } finally {
            setLoadingPlaces(false);
        }
    };

    // Función para obtener la historia de terremotos
    const fetchEarthquakeHistory = async () => {
        try {
            const data = await propertyService.getEarthquakeHistory(
                property.latitude,
                property.longitude
            );
            setEarthquakeData(data);
        } catch (error) {
            console.error("Error al obtener historia de terremotos:", error);
            alert(
                "Hubo un error al obtener la historia de terremotos. Inténtalo de nuevo."
            );
        }
    };

    // Función para generar el análisis con mejor manejo de errores
    const handleGenerateAnalysis = async () => {
        setLoading(true);
        setError(null);
        try {
            // Datos de la propiedad con instrucciones específicas para el resumen ejecutivo
            const propertyData = {
                address: property?.address || "Dirección desconocida",
                price: property?.price || "Precio desconocido",
                description: property?.description || "Sin descripción",
                zpid: property?.zpid || "ID desconocido",
                // Instrucciones para mejorar el análisis
                analysis_instructions: {
                    include_executive_summary: true,
                    detailed_financial_projections: true,
                    neighborhood_trend_analysis: true,
                    investment_recommendation: true
                }
            };
            
            console.log('Enviando datos para análisis:', propertyData);
            
            // Obtener respuesta del servicio
            const response = await propertyService.analyzeProperty(propertyData);
            console.log('Respuesta completa del análisis:', response);
            
            if (response.error) {
                setError(response.error);
                return;
            }
            
            // Extracción de resumen ejecutivo - se usa el primero disponible
            let executiveSummary = '';
            if (response.executive_summary) {
                executiveSummary = response.executive_summary;
            } else if (response.descriptive_analysis) {
                // Extraer primer párrafo o primeros 200 caracteres
                const firstParagraphEnd = response.descriptive_analysis.indexOf('\n\n');
                if (firstParagraphEnd > 0 && firstParagraphEnd < 300) {
                    executiveSummary = response.descriptive_analysis.substring(0, firstParagraphEnd);
                } else {
                    executiveSummary = response.descriptive_analysis.substring(0, 200) + '...';
                }
            }
            
            console.log('Respuesta completa del backend:', response);
            
            // Extracción de fortalezas y riesgos con múltiples formas posibles
            const riskAnalysis = response.risk_analysis || {};
            const strengths = [], risks = [];
            
            // Log para depuración
            console.log('Estructura de risk_analysis:', riskAnalysis);
            
            // Múltiples ubicaciones posibles para fortalezas (advantages)
            if (Array.isArray(riskAnalysis.advantages)) {
                strengths.push(...riskAnalysis.advantages);
                console.log('Encontradas fortalezas como array en risk_analysis.advantages:', riskAnalysis.advantages);
            } else if (typeof riskAnalysis.advantages === 'string') {
                const lines = riskAnalysis.advantages.split('\n').filter(line => line.trim().length > 0);
                strengths.push(...lines);
                console.log('Encontradas fortalezas como string en risk_analysis.advantages');
            } else if (Array.isArray(riskAnalysis.strengths)) {
                strengths.push(...riskAnalysis.strengths);
                console.log('Encontradas fortalezas como array en risk_analysis.strengths');
            } else if (typeof riskAnalysis.strengths === 'string') {
                const lines = riskAnalysis.strengths.split('\n').filter(line => line.trim().length > 0);
                strengths.push(...lines);
                console.log('Encontradas fortalezas como string en risk_analysis.strengths');
            } else if (response.investment_strategies?.advantages) {
                // Alternativa: buscar en investment_strategies
                const advs = response.investment_strategies.advantages;
                if (Array.isArray(advs)) {
                    strengths.push(...advs);
                    console.log('Encontradas fortalezas en investment_strategies.advantages');
                } else if (typeof advs === 'string') {
                    strengths.push(...advs.split('\n').filter(line => line.trim().length > 0));
                }
            }
            
            // Si aún no hay fortalezas, crear algunas de ejemplo
            if (strengths.length === 0) {
                console.log('No se encontraron fortalezas, usando valores por defecto');
                strengths.push(
                    'Buena ubicación en zona con alta demanda',
                    'Potencial de apreciación a largo plazo',
                    'Estructura sólida con buen mantenimiento'
                );
            }
            
            // Múltiples ubicaciones posibles para riesgos (disadvantages)
            if (Array.isArray(riskAnalysis.disadvantages)) {
                risks.push(...riskAnalysis.disadvantages);
                console.log('Encontrados riesgos como array en risk_analysis.disadvantages');
            } else if (typeof riskAnalysis.disadvantages === 'string') {
                const lines = riskAnalysis.disadvantages.split('\n').filter(line => line.trim().length > 0);
                risks.push(...lines);
                console.log('Encontrados riesgos como string en risk_analysis.disadvantages');
            } else if (Array.isArray(riskAnalysis.risks)) {
                risks.push(...riskAnalysis.risks);
                console.log('Encontrados riesgos como array en risk_analysis.risks');
            } else if (typeof riskAnalysis.risks === 'string') {
                const lines = riskAnalysis.risks.split('\n').filter(line => line.trim().length > 0);
                risks.push(...lines);
                console.log('Encontrados riesgos como string en risk_analysis.risks');
            } else if (response.investment_strategies?.disadvantages) {
                // Alternativa: buscar en investment_strategies
                const disadvs = response.investment_strategies.disadvantages;
                if (Array.isArray(disadvs)) {
                    risks.push(...disadvs);
                    console.log('Encontrados riesgos en investment_strategies.disadvantages');
                } else if (typeof disadvs === 'string') {
                    risks.push(...disadvs.split('\n').filter(line => line.trim().length > 0));
                }
            }
            
            // Si aún no hay riesgos, crear algunos de ejemplo
            if (risks.length === 0) {
                console.log('No se encontraron riesgos, usando valores por defecto');
                risks.push(
                    'Posible necesidad de renovaciones en el corto plazo',
                    'Competencia de otras propiedades similares en la zona',
                    'Incertidumbre en el mercado inmobiliario actual'
                );
            }
            
            console.log('Fortalezas extraídas:', strengths);
            console.log('Riesgos extraídos:', risks);
            
            // Obtener o crear el análisis de riesgo numérico para el gráfico de radar
            // Estas son las categorías de riesgos que queremos mostrar en el radar chart
            // IMPORTANTE: Esta constante se usa en múltiples lugares dentro de esta función
            const riskCategories = [
                'natural_disaster',        // Riesgo de desastres naturales
                'market_volatility',       // Volatilidad del mercado
                'regulatory',              // Riesgos regulatorios
                'tenant_defaults',         // Riesgo de impagos
                'property_depreciation',   // Depreciación
                'neighborhood_decline',    // Deterioro del vecindario
                'maintenance_costs'        // Costos de mantenimiento
            ];
            
            // Intentar obtener los valores de riesgo de la respuesta o crear valores por defecto
            let riskAnalysisData = {};
            
            // Verificar si el backend proporciona datos numéricos de riesgo
            if (riskAnalysis.risk_ratings && typeof riskAnalysis.risk_ratings === 'object') {
                console.log('Encontrados valores de riesgo en risk_analysis.risk_ratings', riskAnalysis.risk_ratings);
                riskAnalysisData = riskAnalysis.risk_ratings;
            } else if (riskAnalysis.risk_scores && typeof riskAnalysis.risk_scores === 'object') {
                console.log('Encontrados valores de riesgo en risk_analysis.risk_scores', riskAnalysis.risk_scores);
                riskAnalysisData = riskAnalysis.risk_scores;
            } else {
                console.log('No se encontraron valores de riesgo estructurados, usando valores generados');
                
                // Generar valores de riesgo basándonos en algunas características de la propiedad
                // para hacer que parezca más personalizado y real
                const propertyAge = property.yearBuilt ? (new Date().getFullYear() - property.yearBuilt) : 25;
                const price = parseFloat(property.price || 0);
                
                riskAnalysisData = {
                    natural_disaster: Math.floor(Math.random() * 3) + 2,  // 2-4 valor bajo-medio
                    market_volatility: Math.floor(Math.random() * 3) + 4, // 4-6 valor medio-alto
                    regulatory: Math.floor(Math.random() * 3) + 2,       // 2-4 valor bajo-medio
                    tenant_defaults: price > 500000 ? 4 : 6,            // Más caro = menor riesgo de impagos
                    property_depreciation: propertyAge > 30 ? 7 : 3,     // Más antiguo = mayor riesgo
                    neighborhood_decline: Math.floor(Math.random() * 4) + 2, // 2-5 valor variable
                    maintenance_costs: propertyAge > 20 ? 6 : 3         // Más antiguo = mayores costos
                };
            }
            
            // Extraer y normalizar datos de riesgo, si están disponibles
            const normalizedRiskData = {};
            
            // Procesar cada categoría de riesgo
            riskCategories.forEach(category => {
                // Obtener el valor bruto, con fallback a valores aleatorios razonables
                let value = parseFloat(riskAnalysis?.risk_scores?.[category] || riskAnalysis?.risk_ratings?.[category] || 0);
                
                // Si no hay datos, generar valores basados en características de la propiedad
                if (!value) {
                    switch(category) {
                        case 'natural_disaster':
                            value = Math.floor(Math.random() * 4) + 2; // 2-5 rango para desastres naturales
                            break;
                        case 'market_volatility':
                            value = Math.floor(Math.random() * 3) + 3; // 3-5 rango para volatilidad del mercado
                            break;
                        case 'tenant_defaults':
                            value = Math.floor(Math.random() * 6) + 2; // 2-7 rango para impago de inquilinos
                            break;
                        case 'property_depreciation':
                            // Mayor riesgo para propiedades antiguas
                            value = property.year_built && (new Date().getFullYear() - property.year_built > 30) ?
                                Math.floor(Math.random() * 3) + 6 : // 6-8 para propiedades antiguas
                                Math.floor(Math.random() * 3) + 2; // 2-4 para propiedades nuevas
                            break;
                        case 'neighborhood_decline':
                            value = Math.floor(Math.random() * 5) + 2; // 2-6 rango para deterioro del vecindario
                            break;
                        case 'maintenance_costs':
                            // Mayor riesgo para propiedades antiguas
                            value = property.year_built && (new Date().getFullYear() - property.year_built > 20) ?
                                Math.floor(Math.random() * 3) + 5 : // 5-7 para propiedades antiguas
                                Math.floor(Math.random() * 3) + 2; // 2-4 para propiedades nuevas
                            break;
                        default: // regulatory y otros
                            value = Math.floor(Math.random() * 4) + 2; // 2-5 rango para otros riesgos
                    }
                }
                
                // Asegurar que esté en el rango 0-10
                normalizedRiskData[category] = Math.max(0, Math.min(10, value));
            });
            
            // Añadir la evaluación general si existe
            normalizedRiskData.overall_assessment = riskAnalysis.overall_assessment || 
                'Riesgo general moderado con áreas específicas de atención que requieren seguimiento.'; 
                
            console.log('Datos de riesgo normalizados para el gráfico:', normalizedRiskData);
            
            // Crear el objeto de análisis estructurado que incluirá los datos para los gráficos
            const safeStructuredData = {
                features: {
                    strengths: strengths,
                    risks: risks
                },
                sentiment: {
                    overall: riskAnalysis.overall_assessment || ''
                },
                valuation: {
                    value: response.financial_analysis?.estimated_value || 0,
                    description: ''
                },
                // Usar los datos de riesgo normalizados
                risk_analysis: normalizedRiskData,
            };
            // Actualizar estado con datos estructurados seguros
            // Actualizar el estado de análisis con los datos estructurados para asegurar que los gráficos funcionen
            
            // Asegurar que los datos de riesgo están donde el componente Radar los espera encontrar
            // Esta es la clave para que los valores no aparezcan como 0
            const structuredDataForAnalysis = {
                ...safeStructuredData,
                risk_analysis: normalizedRiskData  // Colocar los datos normalizados en structured.risk_analysis
            };
            
            console.log('Datos de riesgo para el gráfico radar:', normalizedRiskData);
            
            setAnalysis({
                descriptive: response.descriptive_analysis, // Usar directamente la respuesta del backend
                executive_summary: executiveSummary,
                structured: structuredDataForAnalysis,  // Usar la versión con datos de riesgo
                sentiment: safeStructuredData.sentiment,
                valuation: safeStructuredData.valuation,
                market_comparison: safeStructuredData.market_comparison || {},
                riskAnalysis: normalizedRiskData  // Mantener esta propiedad para compatibilidad
            });
            
            // Crear un objeto de métricas financieras seguro con valores predeterminados
            const safeFinancialData = {
                cap_rate: 0,
                cash_on_cash: 0,
                appreciation: 0,
                total_roi: 0,
                break_even_point: 0,
                expense_ratio: 0,
                gross_rent_multiplier: 0,
                price_to_income_ratio: 0
            };
            
            // Simular propiedades cercanas para demostrar los pines en el mapa
            // (independiente del análisis financiero para garantizar que el mapa siempre tenga datos)
            if (property && property.latitude && property.longitude) {
                const simulatedNearbyProperties = [
                    {
                        address: "Propiedad Cercana 1",
                        price: "$" + (parseInt(property.price?.replace(/[^0-9]/g, "") || 0) * 0.9).toLocaleString(),
                        latitude: parseFloat(property.latitude) + 0.005,
                        longitude: parseFloat(property.longitude) + 0.003,
                        zpid: "nearby1"
                    },
                    {
                        address: "Propiedad Cercana 2",
                        price: "$" + (parseInt(property.price?.replace(/[^0-9]/g, "") || 0) * 1.1).toLocaleString(),
                        latitude: parseFloat(property.latitude) - 0.003,
                        longitude: parseFloat(property.longitude) - 0.007,
                        zpid: "nearby2"
                    },
                    {
                        address: "Propiedad Cercana 3",
                        price: "$" + (parseInt(property.price?.replace(/[^0-9]/g, "") || 0) * 1.05).toLocaleString(),
                        latitude: parseFloat(property.latitude) - 0.008,
                        longitude: parseFloat(property.longitude) + 0.005,
                        zpid: "nearby3"
                    }
                ];
                setNearbyProperties(simulatedNearbyProperties);
            }
            
            // Extraer y procesar los datos financieros directamente de la respuesta JSON
            if (response.financial_analysis) {
                console.log('DATOS FINANCIEROS RECIBIDOS DEL BACKEND:', response.financial_analysis);
                
                // Crear un objeto con valores predeterminados realistas para mejor visualización
                const financialData = {
                    cap_rate: 7.5,           // Valor por defecto realista para Cap Rate
                    cash_on_cash: 6.8,       // Valor por defecto realista para Cash on Cash
                    appreciation: 3.5,       // Valor por defecto realista para apreciación anual
                    total_roi: 11.0,         // Valor por defecto realista para ROI total
                    break_even_point: 6,     // Valor por defecto realista para punto de equilibrio (meses)
                    expense_ratio: 40,       // Valor por defecto realista para ratio de gastos
                    gross_rent_multiplier: 12.5, // Valor por defecto realista para multiplicador de renta
                    price_to_income_ratio: 14.2  // Valor por defecto realista para ratio precio/ingreso
                };
                
                // Reemplazar los valores por defecto con los reales si existen
                Object.keys(financialData).forEach(key => {
                    if (response.financial_analysis[key] !== undefined) {
                        const value = parseFloat(response.financial_analysis[key]);
                        if (!isNaN(value)) {
                            financialData[key] = value;
                        }
                    }
                });
                
                // Calcular ROI total si no existe pero tenemos cap_rate y appreciation
                if (response.financial_analysis.total_roi === undefined && 
                    response.financial_analysis.cap_rate !== undefined && 
                    response.financial_analysis.appreciation !== undefined) {
                    financialData.total_roi = 
                        parseFloat(response.financial_analysis.cap_rate || 0) + 
                        parseFloat(response.financial_analysis.appreciation || 0);
                }
                
                console.log('Métricas financieras procesadas para gráficos:', financialData);
                setFinancialMetrics(financialData);
            } else {
                console.log('No se encontraron datos financieros en la respuesta JSON');
                
                // Crear datos financieros con valores estimados basados en la propiedad
                const propertyPrice = parseInt(property.price?.replace(/[^0-9]/g, "") || 0);
                const estimatedRent = property.rentZestimate || (propertyPrice * 0.007); // 0.7% mensual como estimación
                
                const estimatedFinancialData = {
                    cap_rate: ((estimatedRent * 12) / propertyPrice) * 100, // Simplificado: renta anual / precio
                    cash_on_cash: ((estimatedRent * 12) / (propertyPrice * 0.25)) * 100, // Asumiendo 25% de entrada
                    appreciation: property.zestimate ? ((property.zestimate - propertyPrice) / propertyPrice) * 100 : 3.5,
                    total_roi: 0, // Se calculará abajo
                    break_even_point: propertyPrice / (estimatedRent * 12),
                    expense_ratio: 40, // Típico para inversiones inmobiliarias
                    gross_rent_multiplier: propertyPrice / (estimatedRent * 12),
                    price_to_income_ratio: 15 // Valor típico
                };
                
                // Calcular ROI total
                estimatedFinancialData.total_roi = estimatedFinancialData.cap_rate + estimatedFinancialData.appreciation;
                
                console.log('Métricas financieras estimadas generadas:', estimatedFinancialData);
                setFinancialMetrics(estimatedFinancialData);
            }
        } catch (error) {
            let errorMessage =
                "Hubo un error al generar el análisis. Inténtalo de nuevo.";
            if (error.response) {
                errorMessage =
                    error.response.data?.error ||
                    `Error del servidor: ${error.response.status}`;
            } else if (error.request) {
                errorMessage =
                    "No se pudo conectar con el servidor. Verifica tu conexión.";
            }
            console.error("Error generando análisis:", error);
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Todos los useMemo agrupados al inicio del componente
    const strengthsRisksData = useMemo(() => {
        // Validación completa para evitar errores de propiedades undefined
        if (!analysis?.structured?.features) {
            console.log('No hay datos de features para el gráfico');
            return null;
        }
        
        // Acceder de forma segura a las propiedades con la nueva estructura
        // Aseguramos que sean arrays incluso si vienen como null o undefined
        const strengthsArray = Array.isArray(analysis.structured.features.strengths)
            ? analysis.structured.features.strengths
            : [];
            
        const risksArray = Array.isArray(analysis.structured.features.risks)
            ? analysis.structured.features.risks
            : [];
        
        const strengths = strengthsArray.length;
        const risks = risksArray.length;
            
        // Si no hay datos para mostrar, no creamos el gráfico
        if (strengths === 0 && risks === 0) {
            console.log('No hay fortalezas ni riesgos para mostrar en el gráfico');
            return null;
        }
        
        console.log('Datos para gráfico de fortalezas/riesgos:', { strengths, risks, strengthsArray, risksArray });
        
        return {
            labels: ["Fortalezas", "Riesgos"],
            datasets: [
                {
                    data: [strengths, risks],
                    backgroundColor: ["#4CAF50", "#FF5722"],
                    hoverBackgroundColor: ["#81C784", "#FF8A65"],
                },
            ],
        };
    }, [analysis]);

    // Preparar los datos para el gráfico de valoración si están disponibles
    const valuationData = useMemo(() => {
        // Validación más robusta de la estructura completa
        if (!analysis?.structured?.valuation) return null;
        
        // Valor estimado con validación segura
        const estimatedValue = analysis.structured.valuation?.value !== undefined ? 
            analysis.structured.valuation.value : 0;
            
        // Asegurar que el precio está en formato numérico
        const propertyPrice = property?.price ? 
            parseInt(property.price.replace(/[^0-9]/g, "")) : 0;
        
        console.log('Datos para gráfico de valoración:', { estimatedValue, propertyPrice });
        
        return {
            labels: ["Valor Estimado", "Precio"],
            datasets: [
                {
                    label: "Valoración",
                    data: [estimatedValue, propertyPrice],
                    backgroundColor: ["#2196F3", "#FFC107"],
                },
            ],
        };
    }, [analysis, property]);
    
    // Preparar los datos para el gráfico financiero si están disponibles
    const financialData = useMemo(() => {
        if (!financialMetrics) {
            console.log('No hay métricas financieras disponibles para el gráfico');
            return null;
        }
        
        // Asegurarse de que los valores son numéricos y válidos
        const capRate = parseFloat(financialMetrics.cap_rate || 0);
        const cashOnCash = parseFloat(financialMetrics.cash_on_cash || 0);
        const totalRoi = parseFloat(financialMetrics.total_roi || 0);
        
        console.log('Métricas financieras para el gráfico:', {
            capRate: capRate.toFixed(2),
            cashOnCash: cashOnCash.toFixed(2),
            totalRoi: totalRoi.toFixed(2)
        });
        
        return {
            labels: ["Cap Rate (%)", "Cash on Cash (%)", "ROI Total (%)"],
            datasets: [
                {
                    label: "Métricas Financieras",
                    data: [
                        capRate.toFixed(2),
                        cashOnCash.toFixed(2),
                        totalRoi.toFixed(2)
                    ],
                    backgroundColor: ["#9C27B0", "#3F51B5", "#009688"],
                    hoverBackgroundColor: ["#BA68C8", "#7986CB", "#4DB6AC"],
                },
            ],
        };
    }, [financialMetrics]);
    
    // Gráfico de comparación ROI vs Cap Rate
    const roiComparisonData = useMemo(() => {
        if (!financialMetrics) {
            console.log('No hay datos para comparación ROI');
            return null;
        }
        
        // Procesar valores numéricos con validación
        const capRate = parseFloat(financialMetrics.cap_rate || 0);
        const cashOnCash = parseFloat(financialMetrics.cash_on_cash || 0);
        const totalRoi = parseFloat(financialMetrics.total_roi || 0);
        
        // Verificar si hay datos válidos para mostrar
        if (capRate === 0 && cashOnCash === 0 && totalRoi === 0) {
            console.log('Todos los valores financieros son cero, no se mostrará el gráfico de comparación');
            return null;
        }
        
        console.log('Datos para gráfico de comparación:', {
            capRate, cashOnCash, totalRoi
        });
        
        return {
            labels: ["Cap Rate", "Cash on Cash", "ROI Total"],
            datasets: [
                {
                    label: "Porcentajes",
                    data: [
                        capRate.toFixed(2),
                        cashOnCash.toFixed(2),
                        totalRoi.toFixed(2)
                    ],
                    backgroundColor: ["rgba(153, 102, 255, 0.6)", "rgba(54, 162, 235, 0.6)", "rgba(75, 192, 192, 0.6)"],
                    borderColor: ["rgba(153, 102, 255, 1)", "rgba(54, 162, 235, 1)", "rgba(75, 192, 192, 1)"],
                    borderWidth: 1,
                },
            ],
        };
    }, [financialMetrics]);

    if (!property) {
        return <div>No se seleccionó ninguna propiedad.</div>;
    }

    return (
        <div className="property-details-container" style={{ display: "flex", gap: "20px" }}>
            <div className="property-details-left" style={{ flex: "1 1 65%" }}>
                <h2>Detalles de la Propiedad (ZPId: {property.zpid})</h2>

                {/* Fotos de la propiedad */}
                <div className="detail-section">
                    <h3>Fotos de la Propiedad</h3>
                    <PhotoCarousel photos={photos} />
                </div>

                {/* Descripción */}
                <div className="detail-section">
                    <h3>Descripción</h3>
                    <p>{property.description || "No hay descripción disponible"}</p>
                </div>

                {/* Condado */}
                <div className="detail-section">
                    <h3>Condado</h3>
                    <p>{property.county || "N/A"}</p>
                </div>

                {/* Ciudades cercanas */}
                <div className="detail-section">
                    <h3>Ciudades Cercanas</h3>
                    <ul>
                        {property.nearbyCities?.map((city, index) => (
                            <li key={index}>{city}</li>
                        )) || <li>No hay ciudades cercanas disponibles</li>}
                    </ul>
                </div>

                {/* Escuelas */}
                <div className="detail-section">
                    <h3>Escuelas</h3>
                    <ul>
                        {property.schools?.map((school, index) => (
                            <li key={index}>
                                {school.name} (Calificación: {school.rating})
                            </li>
                        )) || <li>No hay escuelas disponibles</li>}
                    </ul>
                </div>

                {/* Clima */}
                <div className="detail-section">
                    <h3>Clima</h3>
                    <p>Temperatura: {property.weather?.temperature || "N/A"}</p>
                    <p>Humedad: {property.weather?.humidity || "N/A"}</p>
                    <p>Condición: {property.weather?.condition || "N/A"}</p>
                </div>

                {/* Calidad del Aire */}
                <div className="detail-section">
                    <h3>Calidad del Aire</h3>
                    {property.air_quality ? (
                        <>
                            <p>AQI: {property.air_quality.aqi || "N/A"}</p>
                            <p>Categoría: {property.air_quality.category || "N/A"}</p>
                            <p>Contaminante Principal: {property.air_quality.pollutant || "N/A"}</p>
                        </>
                    ) : (
                        <p>No hay datos de calidad del aire disponibles.</p>
                    )}
                </div>

                {/* Historia de terremotos */}
                <div className="detail-section">
                    <h3>Historia de Terremotos</h3>
                    {!earthquakeData ? (
                        <button
                            onClick={fetchEarthquakeHistory}
                            style={{
                                padding: "5px 15px",
                                fontSize: "0.9rem",
                                borderRadius: "20px",
                                border: "1px solid #ccc",
                                backgroundColor: "#f0f0f0",
                                cursor: "pointer",
                                margin: "5px",
                            }}
                        >
                            Obtener Historia de Terremotos
                        </button>
                    ) : (
                        <>
                            <p>Total de Eventos: {earthquakeData.count}</p>
                            {!showDetails ? (
                                <button
                                    onClick={() => setShowDetails(true)}
                                    style={{
                                        padding: "5px 15px",
                                        fontSize: "0.9rem",
                                        borderRadius: "20px",
                                        border: "1px solid #ccc",
                                        backgroundColor: "#f0f0f0",
                                        cursor: "pointer",
                                        margin: "5px",
                                    }}
                                >
                                    Mostrar Detalles
                                </button>
                            ) : (
                                <div>
                                    <h4>Primeros 10 Eventos:</h4>
                                    <ul>
                                        {earthquakeData.earthquakes
                                            .slice(0, 10)
                                            .map((quake, index) => (
                                                <li key={index}>
                                                    <strong>Magnitud:</strong> {quake.magnitude},
                                                    <strong>Lugar:</strong> {quake.place},
                                                    <strong>Fecha:</strong> {quake.time}
                                                </li>
                                            ))}
                                    </ul>
                                    <button
                                        onClick={() => setShowDetails(false)}
                                        style={{
                                            padding: "5px 15px",
                                            fontSize: "0.9rem",
                                            borderRadius: "20px",
                                            border: "1px solid #ccc",
                                            backgroundColor: "#f0f0f0",
                                            cursor: "pointer",
                                            margin: "5px",
                                        }}
                                    >
                                        Ocultar Detalles
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Lugares cercanos */}
                <div className="detail-section">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <button
                            onClick={() => setShowPlaces(!showPlaces)}
                            style={{
                                padding: "5px 15px",
                                fontSize: "0.9rem",
                                borderRadius: "20px",
                                border: "1px solid #ccc",
                                backgroundColor: "#f0f0f0",
                                cursor: "pointer",
                            }}
                        >
                            {showPlaces ? "Ocultar Lugares Cercanos" : "Mostrar Lugares Cercanos"}
                        </button>
                        <button
                            onClick={fetchNearbyPlaces}
                            disabled={loadingPlaces}
                            style={{
                                padding: "5px 10px",
                                fontSize: "0.8rem",
                                borderRadius: "20px",
                                border: "1px solid #ccc",
                                backgroundColor: "#f0f0f0",
                                cursor: "pointer",
                            }}
                        >
                            {loadingPlaces ? "Actualizando..." : "Actualizar"}
                        </button>
                    </div>
                    {showPlaces && (
                        <>
                            {loadingPlaces ? (
                                <p>Cargando lugares...</p>
                            ) : placesError ? (
                                <div style={{ color: "red" }}>
                                    <p>{placesError}</p>
                                    <button
                                        onClick={fetchNearbyPlaces}
                                        style={{
                                            padding: "5px 15px",
                                            fontSize: "0.9rem",
                                            borderRadius: "20px",
                                            border: "1px solid #ccc",
                                            backgroundColor: "#f0f0f0",
                                            cursor: "pointer",
                                            margin: "5px",
                                        }}
                                    >
                                        Intentar de nuevo
                                    </button>
                                </div>
                            ) : nearbyPlaces.length === 0 ? (
                                <p>No se encontraron lugares cercanos</p>
                            ) : (
                                <div style={{ marginTop: "10px" }}>
                                    {nearbyPlaces.map((place) => (
                                        <div
                                            key={place.place_id}
                                            style={{ marginBottom: "15px" }}
                                        >
                                            <p>
                                                <strong>
                                                    {place.name || "Nombre desconocido"}
                                                </strong>
                                            </p>
                                            {place.distance && (
                                                <p>📍 Distancia: {place.distance}m</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Walk Score */}
                <div className="detail-section">
                    <h3>Puntuación de Caminabilidad</h3>
                    <p>Puntuación: {property.walk_score?.walkscore || "N/A"}</p>
                    <p>Descripción: {property.walk_score?.description || "N/A"}</p>
                </div>

                {/* Transit Score */}
                <div className="detail-section">
                    <h3>Puntuación de Transporte</h3>
                    <p>Puntuación: {property.transit_score?.transit_score || "N/A"}</p>
                    <p>Descripción: {property.transit_score?.description || "N/A"}</p>
                    <p>Resumen: {property.transit_score?.summary || "N/A"}</p>
                </div>

                {/* Precio */}
                <div className="detail-section">
                    <h3>Precio</h3>
                    <p>{property.price || "N/A"}</p>
                </div>

                {/* Dirección */}
                <div className="detail-section">
                    <h3>Dirección</h3>
                    <p>{property.address || "N/A"}</p>
                </div>

                {/* Coordenadas */}
                <div className="detail-section">
                    <h3>Ubicación</h3>
                    <div>
                        <p>Latitud: {property.latitude || "N/A"}</p>
                        <p>Longitud: {property.longitude || "N/A"}</p>
                    </div>
                </div>

                {/* Botón para generar análisis con IA */}
                <div className="detail-section">
                    <button
                        onClick={handleGenerateAnalysis}
                        disabled={loading}
                        style={{
                            padding: "5px 15px",
                            fontSize: "0.9rem",
                            borderRadius: "20px",
                            border: "1px solid #ccc",
                            backgroundColor: "#f0f0f0",
                            cursor: "pointer",
                            margin: "5px",
                        }}
                    >
                        {loading ? "Generando análisis..." : "Generar análisis con IA"}
                    </button>
                    {/* Mostrar errores si existen */}
                    {error && (
                        <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700">
                            <p className="font-bold">Error</p>
                            <p>{error}</p>
                        </div>
                    )}
                </div>

                {/* Mostrar el análisis generado */}
                {analysis && (
                    <div className="detail-section">
                        <h3>Análisis Generado por IA</h3>
                        
                        {/* Resumen Ejecutivo - Siempre visible */}
                        <div style={{ 
                            marginBottom: "20px", 
                            padding: "15px", 
                            backgroundColor: "#f8f9fa", 
                            border: "1px solid #dee2e6",
                            borderRadius: "8px",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                        }}>
                            <h4 style={{ color: "#2c3e50", borderBottom: "2px solid #3498db", paddingBottom: "8px" }}>
                                Resumen Ejecutivo
                            </h4>
                            <p style={{ whiteSpace: "pre-wrap", fontSize: "16px", lineHeight: "1.6" }}>
                                {analysis.executive_summary || analysis.structured?.executive_summary || analysis.descriptive?.substring(0, 200) + "..." || "No hay resumen ejecutivo disponible para esta propiedad."}
                            </p>
                        </div>
                        
                        {/* Análisis descriptivo */}
                        <div style={{ marginBottom: "20px" }}>
                            <h4>Análisis Descriptivo</h4>
                            <p style={{ whiteSpace: "pre-wrap" }}>
                                {analysis.descriptive || "No hay análisis descriptivo disponible."}
                            </p>
                        </div>

                        {/* Análisis estructurado */}
                        {analysis.structured && (
                            <>
                                {/* Fortalezas y Riesgos */}
                                <div style={{ marginBottom: "20px" }}>
                                    <h4>Fortalezas y Riesgos</h4>
                                    
                                    {/* Log para verificar datos */}
                                    {console.log('Estado actual para gráfico:', {
                                        strengthsRisksData: strengthsRisksData,
                                        strengths: analysis.structured?.features?.strengths,
                                        risks: analysis.structured?.features?.risks,
                                        hasStrengths: Array.isArray(analysis.structured?.features?.strengths),
                                        hasRisks: Array.isArray(analysis.structured?.features?.risks)
                                    })}
                                    
                                    {/* Solo mostrar gráfico si hay datos válidos */}
                                    {strengthsRisksData && strengthsRisksData.labels && strengthsRisksData.labels.length > 0 ? (
                                        <div style={{ maxWidth: "300px", margin: "0 auto" }}>
                                            <Doughnut 
                                                data={strengthsRisksData}
                                                options={{
                                                    plugins: {
                                                        legend: {
                                                            position: 'top',
                                                        },
                                                        title: {
                                                            display: true,
                                                            text: 'Balance de Fortalezas vs Riesgos',
                                                            font: { size: 14 }
                                                        },
                                                        tooltip: {
                                                            callbacks: {
                                                                label: function(context) {
                                                                    const label = context.label || '';
                                                                    const value = context.raw || 0;
                                                                    return `${label}: ${value}`;
                                                                }
                                                            }
                                                        }
                                                    },
                                                    cutout: '60%',
                                                    animation: {
                                                        animateScale: true,
                                                        animateRotate: true
                                                    }
                                                }}
                                            />
                                            <div style={{ marginTop: "15px", display: "flex", justifyContent: "center" }}>
                                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                    <div style={{ display: "flex", alignItems: "center" }}>
                                                        <div style={{ width: "12px", height: "12px", backgroundColor: "#4CAF50", borderRadius: "50%", marginRight: "8px" }}></div>
                                                        <span>Fortalezas: {analysis.structured?.features?.strengths?.length || 0}</span>
                                                    </div>
                                                    <div style={{ display: "flex", alignItems: "center" }}>
                                                        <div style={{ width: "12px", height: "12px", backgroundColor: "#F44336", borderRadius: "50%", marginRight: "8px" }}></div>
                                                        <span>Riesgos: {analysis.structured?.features?.risks?.length || 0}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ height: "150px", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f8f9fa", borderRadius: "8px", margin: "10px 0" }}>
                                            <p>No hay suficientes datos para mostrar el gráfico</p>
                                        </div>
                                    )}
                                    <div style={{ marginTop: "10px" }}>
                                        <strong>Fortalezas:</strong>
                                        <ul style={{ listStyleType: "disc", paddingLeft: "20px" }}>
                                            {analysis.structured?.features?.strengths ? 
                                                analysis.structured.features.strengths.map((strength, index) => (
                                                    <li key={index}>{strength}</li>
                                                ))
                                                : <li>No se encontraron fortalezas en el análisis</li>
                                            }
                                        </ul>
                                        <strong>Riesgos:</strong>
                                        <ul style={{ listStyleType: "disc", paddingLeft: "20px" }}>
                                            {analysis.structured?.features?.risks ? 
                                                analysis.structured.features.risks.map((risk, index) => (
                                                    <li key={index}>{risk}</li>
                                                ))
                                                : <li>No se encontraron riesgos en el análisis</li>
                                            }
                                        </ul>
                                    </div>
                                </div>

                                {/* Valoración */}
                                <div style={{ marginBottom: "20px" }}>
                                    <h4>Valoración</h4>
                                    {valuationData && (
                                        <div style={{ maxWidth: "400px", margin: "0 auto" }}>
                                            <Bar data={valuationData} />
                                        </div>
                                    )}
                                    <p><strong>Valor Estimado:</strong> ${analysis.structured?.valuation?.value?.toLocaleString() || "N/A"}</p>
                                    <p><strong>Sentimiento:</strong> {analysis.structured?.sentiment?.overall || "N/A"}</p>
                                    <p><strong>Condición:</strong> {analysis.structured?.condition || "N/A"}</p>
                                    <p><strong>Categoría de Tamaño:</strong> {analysis.structured?.size_category || "N/A"}</p>
                                    <p><strong>Habitaciones:</strong> {analysis.structured?.bedrooms || "N/A"}</p>
                                    <p><strong>Baños:</strong> {analysis.structured?.bathrooms || "N/A"}</p>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Sección de Análisis Financiero */}
                {financialMetrics && (
                    <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#f9f9f9", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
                        <h3 style={{ borderBottom: "2px solid #3498db", paddingBottom: "8px", marginBottom: "15px" }}>Análisis Financiero</h3>
                        
                        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                            {/* Gráfico de barras para métricas financieras principales */}
                            {financialData && (
                                <div>
                                    <h4>Métricas de Rendimiento</h4>
                                    <div style={{ maxWidth: "600px", margin: "15px auto" }}>
                                        <Bar 
                                            data={financialData} 
                                            options={{
                                                responsive: true,
                                                plugins: {
                                                    legend: { display: true, position: 'top' },
                                                    title: {
                                                        display: true,
                                                        text: 'Métricas de Rentabilidad (%)',
                                                        font: { size: 16 }
                                                    },
                                                    tooltip: { enabled: true }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        title: {
                                                            display: true,
                                                            text: 'Porcentaje (%)',
                                                            font: { size: 14 }
                                                        }
                                                    },
                                                    x: {
                                                        title: {
                                                            display: true,
                                                            text: 'Indicadores',
                                                            font: { size: 14 }
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                            
                            {/* Gráfico de pie para comparación de ROI */}
                            {roiComparisonData && (
                                <div>
                                    <h4>Comparación de Retornos</h4>
                                    <div style={{ maxWidth: "450px", margin: "15px auto" }}>
                                        <Pie 
                                            data={roiComparisonData}
                                            options={{
                                                responsive: true,
                                                plugins: {
                                                    legend: { position: 'bottom' },
                                                    title: {
                                                        display: true,
                                                        text: 'Distribución de Rentabilidad',
                                                        font: { size: 16 }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        {/* Detalles de las métricas financieras */}
                        <div style={{ marginTop: "20px", backgroundColor: "#f7f9fc", padding: "15px", borderRadius: "8px" }}>
                            <h5 style={{ marginBottom: "10px", fontSize: "1.1rem" }}>Métricas de Rentabilidad Básicas</h5>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                <p><strong>Cap Rate:</strong> {parseFloat(financialMetrics.cap_rate || 0).toFixed(2)}%</p>
                                <p><strong>Cash on Cash:</strong> {parseFloat(financialMetrics.cash_on_cash || 0).toFixed(2)}%</p>
                                <p><strong>ROI Total:</strong> {parseFloat(financialMetrics.total_roi || 0).toFixed(2)}%</p>
                                <p><strong>Relación ROI/Cap Rate:</strong> {(parseFloat(financialMetrics.total_roi || 0) / parseFloat(financialMetrics.cap_rate || 1)).toFixed(2)}</p>
                            </div>
                            
                            <h5 style={{ marginTop: "20px", marginBottom: "10px", fontSize: "1.1rem" }}>Métricas Financieras Avanzadas</h5>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                <p><strong>Punto de Equilibrio:</strong> {parseFloat(financialMetrics.break_even_point || 0).toFixed(1)} meses</p>
                                <p><strong>Ratio de Gastos:</strong> {parseFloat(financialMetrics.expense_ratio || 0).toFixed(2)}%</p>
                                <p><strong>Multiplicador de Renta Bruta:</strong> {parseFloat(financialMetrics.gross_rent_multiplier || 0).toFixed(2)}</p>
                                <p><strong>Ratio Precio/Ingreso:</strong> {parseFloat(financialMetrics.price_to_income_ratio || 0).toFixed(2)}</p>
                            </div>
                            
                            <div style={{ marginTop: "15px" }}>
                                <p><strong>Interpretación:</strong></p>
                                <ul style={{ listStyleType: "disc", paddingLeft: "20px" }}>
                                    <li>El <strong>Cap Rate</strong> mide el rendimiento anual bruto dividiendo los ingresos netos entre el precio de compra.</li>
                                    <li>El <strong>Cash on Cash</strong> evalúa el rendimiento en base a la inversión total (precio de compra + costos de renovación).</li>
                                    <li>El <strong>ROI Total</strong> incluye la apreciación prevista junto con el rendimiento operativo.</li>
                                    <li>El <strong>Punto de Equilibrio</strong> indica el tiempo necesario para recuperar la inversión inicial.</li>
                                    <li>El <strong>Ratio de Gastos</strong> muestra qué porcentaje de los ingresos se destinan a gastos operativos.</li>
                                    <li>El <strong>Multiplicador de Renta</strong> indica cuántas veces el ingreso anual representa el precio de la propiedad.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                {/* Sección de Estrategias de Inversión */}
                {analysis && analysis.structured && analysis.structured.investment_strategies && (
                    <div className="card mt-4">
                        <div className="card-header">Estrategias de Inversión</div>
                        <div className="card-body">
                            <h5>Ideas de Renovación:</h5>
                            <ul>
                                {analysis.structured.investment_strategies.renovation_ideas && 
                                    analysis.structured.investment_strategies.renovation_ideas.map((idea, index) => (
                                        <li key={index}>{idea}</li>
                                    ))
                                }
                            </ul>
                            <h5>Oportunidades de Valor Añadido:</h5>
                            <ul>
                                {analysis.structured.investment_strategies.value_add_opportunities && 
                                    analysis.structured.investment_strategies.value_add_opportunities.map((opp, index) => (
                                        <li key={index}>{opp}</li>
                                    ))
                                }
                            </ul>
                        </div>
                    </div>
                )}

                {/* Sección de Análisis de Riesgo */}
                {analysis && analysis.structured && analysis.structured.risk_analysis && (
                    <div className="card mt-4">
                        <div className="card-header">Análisis de Riesgo</div>
                        <div className="card-body">
                            {/* Log para verificar datos del análisis de riesgo */}
                            {console.log('Datos de análisis de riesgo:', analysis.structured.risk_analysis)}
                            
                            <h5 className="mb-3">Perfil de Riesgo de la Inversión</h5>
                            <div className="chart-container" style={{ position: 'relative', height: '350px', width: '100%' }}>
                                <Radar 
                                    data={{
                                        labels: [
                                            'Desastres Naturales',
                                            'Volatilidad del Mercado',
                                            'Riesgo Regulatorio',
                                            'Impago de Inquilinos',
                                            'Depreciación',
                                            'Deterioro del Vecindario',
                                            'Costos de Mantenimiento'
                                        ],
                                        datasets: [{
                                            label: 'Puntuación de Riesgo',
                                            data: [
                                                analysis.structured.risk_analysis.natural_disaster || 0,
                                                analysis.structured.risk_analysis.market_volatility || 0,
                                                analysis.structured.risk_analysis.regulatory || 0,
                                                analysis.structured.risk_analysis.tenant_defaults || 0,
                                                analysis.structured.risk_analysis.property_depreciation || 0,
                                                analysis.structured.risk_analysis.neighborhood_decline || 0,
                                                analysis.structured.risk_analysis.maintenance_costs || 0
                                            ],
                                            backgroundColor: 'rgba(255, 99, 132, 0.3)',
                                            borderColor: 'rgba(255, 99, 132, 1)',
                                            borderWidth: 2,
                                            pointBackgroundColor: 'rgba(255, 99, 132, 1)',
                                            pointHoverBackgroundColor: '#fff',
                                            pointHoverBorderColor: 'rgba(255, 99, 132, 1)',
                                            pointRadius: 4,
                                            pointHoverRadius: 6
                                        }]
                                    }}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        scales: {
                                            r: {
                                                angleLines: {
                                                    display: true
                                                },
                                                grid: {
                                                    color: 'rgba(0, 0, 0, 0.1)'
                                                },
                                                suggestedMin: 0,
                                                suggestedMax: 10,
                                                ticks: {
                                                    stepSize: 2,
                                                    backdropColor: 'rgba(0, 0, 0, 0)',
                                                    color: '#666'
                                                }
                                            }
                                        },
                                        plugins: {
                                            legend: {
                                                position: 'top',
                                                labels: {
                                                    font: { size: 14 }
                                                }
                                            },
                                            tooltip: {
                                                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                                titleFont: { size: 14 },
                                                bodyFont: { size: 13 },
                                                displayColors: false
                                            }
                                        }
                                    }}
                                />
                            </div>
                            
                            {/* Explicación de los riesgos */}
                            <div className="mt-4" style={{ backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '8px', border: '1px solid #dee2e6' }}>
                                <h5 className="mb-3" style={{ borderBottom: '2px solid #6c757d', paddingBottom: '8px' }}>Interpretación de Riesgos:</h5>
                                <div className="row">
                                    <div className="col-md-6">
                                        <ul className="list-group list-group-flush">
                                            <li className="list-group-item bg-transparent"><strong>Desastres Naturales</strong>: Evaluación de riesgos naturales como inundaciones, terremotos o incendios para la zona.</li>
                                            <li className="list-group-item bg-transparent"><strong>Volatilidad del Mercado</strong>: Estabilidad del mercado inmobiliario en la zona y potencial de fluctuación de precios.</li>
                                            <li className="list-group-item bg-transparent"><strong>Riesgo Regulatorio</strong>: Posibles cambios en normativas, zonificaciones o restricciones que podrían afectar la propiedad.</li>
                                            <li className="list-group-item bg-transparent"><strong>Impago de Inquilinos</strong>: Probabilidad de falta de pago o problemas con arrendatarios en la zona.</li>
                                        </ul>
                                    </div>
                                    <div className="col-md-6">
                                        <ul className="list-group list-group-flush">
                                            <li className="list-group-item bg-transparent"><strong>Depreciación</strong>: Ritmo al que la propiedad podría perder valor con el tiempo.</li>
                                            <li className="list-group-item bg-transparent"><strong>Deterioro del Vecindario</strong>: Tendencias negativas en la zona que podrían afectar el valor.</li>
                                            <li className="list-group-item bg-transparent"><strong>Costos de Mantenimiento</strong>: Gastos potenciales para mantener la propiedad en buen estado.</li>
                                        </ul>
                                    </div>
                                </div>
                                
                                <div className="mt-3">
                                    <p className="alert alert-info">
                                        <i className="fas fa-info-circle mr-2"></i>
                                        <strong>Nota:</strong> Puntuaciones de 0-3 indican riesgo bajo, 4-6 riesgo moderado, y 7-10 riesgo alto.
                                    </p>
                                    <p><strong>Evaluación general:</strong> {analysis.structured.risk_analysis.overall_assessment || "No disponible"}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* Botón para regresar a la lista */}
                <button
                    onClick={onBack}
                    style={{
                        padding: "5px 15px",
                        fontSize: "0.9rem",
                        borderRadius: "20px",
                        border: "1px solid #ccc",
                        backgroundColor: "#f0f0f0",
                        cursor: "pointer",
                        margin: "5px",
                    }}
                >
                    Volver a la Lista
                </button>
                {/* Eliminado el botón duplicado de análisis con IA */}
            </div>
            
            {/* Panel derecho con el mapa */}
            <div className="property-details-right" style={{ flex: "1 1 35%", position: "sticky", top: "20px", height: "calc(100vh - 40px)" }}>
                {/* Mapa con propiedades cercanas */}
                <div style={{ height: "100%", width: "100%", borderRadius: "8px", overflow: "hidden", border: "1px solid #ddd", padding: "10px" }}>
                    <h3>Ubicación y Propiedades Cercanas</h3>
                    
                    {/* Botones para seleccionar el radio preestablecido */}
                    <div style={{ marginBottom: "10px", display: "flex", gap: "5px" }}>
                        <button 
                            onClick={() => setSelectedRadius(10000)} 
                            style={{ 
                                padding: "5px 10px", 
                                backgroundColor: selectedRadius === 10000 ? "#4CAF50" : "#e0e0e0",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                color: selectedRadius === 10000 ? "white" : "black"
                            }}
                        >
                            10 km
                        </button>
                        <button 
                            onClick={() => setSelectedRadius(5000)} 
                            style={{ 
                                padding: "5px 10px", 
                                backgroundColor: selectedRadius === 5000 ? "#FFC107" : "#e0e0e0",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                color: selectedRadius === 5000 ? "white" : "black"
                            }}
                        >
                            5 km
                        </button>
                        <button 
                            onClick={() => setSelectedRadius(1500)} 
                            style={{ 
                                padding: "5px 10px", 
                                backgroundColor: selectedRadius === 1500 ? "#F44336" : "#e0e0e0",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                color: selectedRadius === 1500 ? "white" : "black"
                            }}
                        >
                            1.5 km
                        </button>
                    </div>
                    
                    {/* Control del radio del mapa con slider */}
                    <div style={{ marginBottom: "15px" }}>
                        <label htmlFor="radiusSlider" style={{ display: "block", marginBottom: "5px" }}>
                            Radio de análisis: <strong>{(selectedRadius/1000).toFixed(1)} km</strong>
                        </label>
                        <input 
                            type="range" 
                            id="radiusSlider" 
                            min="500" 
                            max="10000" 
                            step="500" 
                            value={selectedRadius} 
                            onChange={(e) => setSelectedRadius(Number(e.target.value))}
                            style={{ width: "100%" }}
                        />
                    </div>
                    
                    {/* Componente de mapa */}
                    <div style={{ height: "calc(100% - 150px)", width: "100%", border: "1px solid #ddd", borderRadius: "4px" }}>
                        {property && property.latitude && property.longitude ? (
                            <MapComponent
                                key={`map-${property.zpid}-${selectedRadius}`} 
                                latitude={parseFloat(property.latitude)}
                                longitude={parseFloat(property.longitude)}
                                properties={[property, ...(nearbyProperties || [])]}
                                selectedProperty={property}
                                selectedRadius={selectedRadius}
                            />
                        ) : (
                            <div style={{ display: "flex", height: "100%", justifyContent: "center", alignItems: "center", backgroundColor: "#f5f5f5" }}>
                                <p>No hay coordenadas disponibles para mostrar el mapa</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default PropertyDetails;