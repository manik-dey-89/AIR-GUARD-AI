import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { 
  Wind, 
  Map as MapIcon, 
  Satellite, 
  TrendingUp, 
  Activity, 
  Shield, 
  Lightbulb, 
  MessageSquare, 
  BarChart3, 
  FileText, 
  Menu, 
  X, 
  Search, 
  Layers, 
  MapPin, 
  ChevronDown, 
  ChevronUp,
  Clock,
  AlertTriangle,
  Leaf,
  Thermometer,
  Droplets,
  Zap,
  Factory,
  Car,
  HardHat,
  Flame,
  Globe,
  Download,
  Locate,
  Sparkles,
  Target
} from 'lucide-react';
import { 
  generateCitySummary, 
  generateSatelliteSummary, 
  generateForecastSummary, 
  getInterventionRecommendations, 
  getAQICategory, 
  getDominantPollutant, 
  getTopSources, 
  getForecastDirection, 
  getEnvironmentalRiskFactors, 
  getBestWorstPollutants 
} from './utils/airGuardUtils';

import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie, 
  Legend 
} from 'recharts';
import axios from 'axios';
import { jsPDF } from 'jspdf';

function App() {
  const [activeModule, setActiveModule] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [city, setCity] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [aqiData, setAqiData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [sourcesData, setSourcesData] = useState(null);
  const [healthData, setHealthData] = useState(null);
  const [interventionsData, setInterventionsData] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLanguage, setChatLanguage] = useState('English');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [activeMapLayer, setActiveMapLayer] = useState('osm');
  const [expandedCards, setExpandedCards] = useState({});
  const [mapLocation, setMapLocation] = useState({ lat: null, lng: null });
  const [loading, setLoading] = useState(false);
  const [satelliteData, setSatelliteData] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const loadCityData = async (lat, lng, cityName) => {
    setLoading(true);
    try {
      console.log('Loading city data for:', cityName, 'at', lat, lng);

      const [aqiRes, forecastRes, satelliteRes] = await Promise.all([
        axios.get('/api/aqi', { params: { lat, lon: lng, city: cityName } }),
        axios.get('/api/forecast', { params: { lat, lon: lng, city: cityName } }),
        axios.get('/api/satellite', { params: { lat, lon: lng, city: cityName } })
      ]);

      console.log('AQI Data:', aqiRes.data);
      console.log('Forecast Data:', forecastRes.data);
      console.log('Satellite Data:', satelliteRes.data);

      setAqiData(aqiRes.data);
      setForecastData(forecastRes.data);
      setSatelliteData(satelliteRes.data);

      // Fetch health and interventions with actual AQI value
      const [healthRes, interventionsRes] = await Promise.all([
        axios.get('/api/health-advisory', { params: { aqi: aqiRes.data.aqi, city: cityName } }),
        axios.get('/api/interventions', { params: { aqi: aqiRes.data.aqi, city: cityName } })
      ]);

      console.log('Health Data:', healthRes.data);
      console.log('Interventions Data:', interventionsRes.data);

      setHealthData(healthRes.data);
      setInterventionsData(interventionsRes.data);

      // Fetch sources with enhanced data
      const sourcesRes = await axios.get('/api/sources', {
        params: {
          lat,
          lon: lng,
          city: cityName,
          aqi: aqiRes.data.aqi,
          pm25: aqiRes.data.pollutants?.pm25,
          pm10: aqiRes.data.pollutants?.pm10,
          no2: aqiRes.data.pollutants?.no2,
          so2: aqiRes.data.pollutants?.so2,
          co: aqiRes.data.pollutants?.co,
          o3: aqiRes.data.pollutants?.o3,
          temperature: satelliteRes.data.satellite?.surfaceTemperature,
          humidity: satelliteRes.data.satellite?.humidity,
          windSpeed: satelliteRes.data.satellite?.windSpeed,
          ndvi: satelliteRes.data.satellite?.ndvi,
          landCover: satelliteRes.data.satellite?.landCover
        }
      });
      console.log('Sources Data:', sourcesRes.data);
      setSourcesData(sourcesRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
      console.error('Error details:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchError('Please enter a city name');
      return;
    }
    
    setIsSearching(true);
    setSearchError(null);
    
    try {
      const response = await axios.get(`/api/geocode/${searchQuery}`);
      if (response.data && response.data.length > 0) {
        setSearchResults(response.data);
        setShowSearchResults(true);
        // Auto-select first result when pressing Enter
        await selectLocation(response.data[0]);
      } else {
        setSearchError('City not found. Please try a different search term.');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchError('Failed to search for city. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const selectLocation = async (location) => {
    setSearchQuery('');
    setShowSearchResults(false);
    setSearchError(null);
    const cityName = location.name.split(',')[0];
    setCity(cityName);
    setMapLocation({ lat: location.lat, lng: location.lon });
    setChatMessages([]);
    await loadCityData(location.lat, location.lon, cityName);
  };

  const toggleCard = (cardId) => {
    setExpandedCards(prev => ({
      ...prev,
      [cardId]: !prev[cardId]
    }));
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage = { role: 'user', content: chatInput };
    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await axios.post('/api/chat', {
        message: chatInput,
        language: chatLanguage,
        city: city,
        aqiData: aqiData,
        forecastData: forecastData,
        sourcesData: sourcesData
      });

      const aiMessage = { role: 'assistant', content: response.data.response };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      const errorMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateReport = async () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);
    let yPos = margin + 20;

    // Draw page border
    doc.setDrawColor(59, 130, 246); // Blue border
    doc.setLineWidth(0.5);
    doc.rect(margin - 3, margin - 3, pageWidth - (margin - 3) * 2, pageHeight - (margin - 3) * 2);

    // Header
    doc.setFontSize(28);
    doc.setTextColor(59, 130, 246);
    doc.setFont('helvetica', 'bold');
    doc.text('AirGuard AI', pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.text('Air Quality Intelligence Report', pageWidth / 2, yPos, { align: 'center' });
    yPos += 20;

    // AQI Badge
    if (aqiData) {
      const badgeX = margin;
      const badgeY = yPos;
      const badgeWidth = 60;
      const badgeHeight = 50;
      
      // Badge background
      const aqiColor = (() => {
        if (aqiData.aqi <= 50) return [34, 197, 94]; // Green
        if (aqiData.aqi <= 100) return [234, 179, 8]; // Yellow
        if (aqiData.aqi <= 150) return [249, 115, 22]; // Orange
        if (aqiData.aqi <= 200) return [239, 68, 68]; // Red
        if (aqiData.aqi <= 300) return [168, 85, 247]; // Purple
        return [220, 38, 38]; // Hazardous
      })();
      
      doc.setFillColor(...aqiColor);
      doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 5, 5, 'F');
      
      // Badge text
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text(String(aqiData.aqi), badgeX + badgeWidth / 2, badgeY + 20, { align: 'center' });
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(aqiData.level?.label || '', badgeX + badgeWidth / 2, badgeY + 30, { align: 'center' });
      
      // Report details next to badge
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(`City: ${city}`, badgeX + badgeWidth + 15, yPos + 10);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, badgeX + badgeWidth + 15, yPos + 20);
      doc.text(`Generated: ${new Date().toLocaleString()}`, badgeX + badgeWidth + 15, yPos + 30);
      yPos += badgeHeight + 20;
    } else {
      // Fallback report details without badge
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.text(`City: ${city}`, margin, yPos);
      yPos += 8;
      doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, yPos);
      yPos += 8;
      doc.text(`Generated: ${new Date().toLocaleString()}`, margin, yPos);
      yPos += 20;
    }

    const addSection = (title, color, contentFn) => {
      // Check if we need a new page
      if (yPos > pageHeight - margin - 50) {
        doc.addPage();
        yPos = margin + 20;
        // Redraw border on new page
        doc.setDrawColor(59, 130, 246);
        doc.setLineWidth(0.5);
        doc.rect(margin - 3, margin - 3, pageWidth - (margin - 3) * 2, pageHeight - (margin - 3) * 2);
      }

      // Section header
      doc.setFillColor(...color);
      doc.roundedRect(margin, yPos - 6, contentWidth, 12, 3, 3, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin + 8, yPos + 2);
      yPos += 22;

      // Section content
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      contentFn();
      yPos += 15;
    };

    // Section 1: AQI Summary
    if (aqiData) {
      addSection('1. AQI Summary', [59, 130, 246], () => {
        const dominantPoll = getDominantPollutant(aqiData.pollutants);
        doc.text(`Current AQI: ${aqiData.aqi} - ${aqiData.level?.label}`, margin, yPos);
        yPos += 8;
        doc.text(`Dominant Pollutant: ${dominantPoll}`, margin, yPos);
        yPos += 12;
        
        doc.setFont('helvetica', 'bold');
        doc.text('Pollutant Levels:', margin, yPos);
        yPos += 8;
        doc.setFont('helvetica', 'normal');
        
        const pollutants = [
          { name: 'PM2.5', value: aqiData.pollutants?.pm25, unit: 'μg/m³' },
          { name: 'PM10', value: aqiData.pollutants?.pm10, unit: 'μg/m³' },
          { name: 'NO2', value: aqiData.pollutants?.no2, unit: 'μg/m³' },
          { name: 'SO2', value: aqiData.pollutants?.so2, unit: 'μg/m³' },
          { name: 'CO', value: aqiData.pollutants?.co, unit: 'mg/m³' },
          { name: 'O3', value: aqiData.pollutants?.o3, unit: 'μg/m³' }
        ];
        
        pollutants.forEach(p => {
          doc.text(`  • ${p.name}: ${p.value} ${p.unit}`, margin, yPos);
          yPos += 7;
        });
      });
    }

    // Section 2: City Summary Insight
    const citySummary = generateCitySummary(aqiData, city);
    if (citySummary) {
      addSection('2. City Summary Insight', [16, 185, 129], () => {
        const splitSummary = doc.splitTextToSize(citySummary, contentWidth);
        doc.text(splitSummary, margin, yPos);
        yPos += splitSummary.length * 7;
      });
    }

    // Section 3: Top Pollution Sources
    const topSources = getTopSources(sourcesData);
    if (topSources.length > 0) {
      addSection('3. Top Pollution Sources', [245, 158, 11], () => {
        topSources.forEach((s, i) => {
          const text = `${i + 1}. ${s.name} - ${s.percentage}% (Confidence: ${(s.confidence * 100).toFixed(0)}%)`;
          const splitText = doc.splitTextToSize(text, contentWidth - 10);
          doc.text(splitText, margin, yPos);
          yPos += splitText.length * 7;
        });
      });
    }

    // Section 4: Forecast Summary
    if (forecastData?.forecasts) {
      addSection('4. Forecast Summary', [139, 92, 246], () => {
        const forecastSummary = generateForecastSummary(forecastData);
        const splitForecast = doc.splitTextToSize(forecastSummary, contentWidth);
        doc.text(splitForecast, margin, yPos);
        yPos += splitForecast.length * 7 + 8;
        
        doc.setFont('helvetica', 'bold');
        doc.text('Forecast Data:', margin, yPos);
        yPos += 8;
        doc.setFont('helvetica', 'normal');
        
        forecastData.forecasts.forEach(f => {
          doc.text(`  • ${f.hours}h: AQI ${f.aqi}${f.temperature ? `, Temp: ${f.temperature}°C` : ''}`, margin, yPos);
          yPos += 7;
        });
      });
    }

    // Section 5: Health Advisory
    if (healthData) {
      addSection('5. Health Advisory', [239, 68, 68], () => {
        const splitAdvisory = doc.splitTextToSize(healthData.advisory, contentWidth);
        doc.text(splitAdvisory, margin, yPos);
        yPos += splitAdvisory.length * 7 + 10;
        
        doc.setFont('helvetica', 'bold');
        doc.text('Recommendations:', margin, yPos);
        yPos += 8;
        doc.setFont('helvetica', 'normal');
        
        healthData.recommendations?.forEach((rec, i) => {
          const splitRec = doc.splitTextToSize(`  ${i + 1}. ${rec}`, contentWidth - 10);
          doc.text(splitRec, margin, yPos);
          yPos += splitRec.length * 7;
        });
        yPos += 10;
        
        doc.setFont('helvetica', 'bold');
        doc.text('Vulnerable Groups:', margin, yPos);
        yPos += 8;
        doc.setFont('helvetica', 'normal');
        const splitVulnerable = doc.splitTextToSize(healthData.vulnerable, contentWidth);
        doc.text(splitVulnerable, margin, yPos);
        yPos += splitVulnerable.length * 7;
      });
    }

    // Section 6: Recommended Interventions
    const recInterventions = getInterventionRecommendations(sourcesData, aqiData);
    if (recInterventions.length > 0) {
      addSection('6. Recommended Interventions', [6, 182, 212], () => {
        recInterventions.forEach((int, i) => {
          // Priority badge
          const priorityColors = {
            High: [239, 68, 68],
            Medium: [245, 158, 11],
            Low: [16, 185, 129]
          };
          const priorityColor = priorityColors[int.priority] || [100, 100, 100];
          
          doc.setFillColor(...priorityColor);
          doc.roundedRect(margin, yPos - 5, 20, 12, 3, 3, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(9);
          doc.setFont('helvetica', 'bold');
          doc.text(int.priority, margin + 10, yPos + 3, { align: 'center' });
          
          // Title
          doc.setTextColor(0, 0, 0);
          doc.setFontSize(12);
          doc.text(`${i + 1}. ${int.title}`, margin + 25, yPos + 3);
          yPos += 12;
          
          // Why
          doc.setFontSize(11);
          doc.setFont('helvetica', 'normal');
          const splitWhy = doc.splitTextToSize(int.why, contentWidth - 15);
          doc.text(splitWhy, margin + 5, yPos);
          yPos += splitWhy.length * 7 + 5;
          
          // Impact and sources
          if (int.impactType || int.relatedSources?.length) {
            doc.setFontSize(10);
            doc.setTextColor(100, 100, 100);
            const metaParts = [];
            if (int.impactType) metaParts.push(`Impact: ${int.impactType}`);
            if (int.relatedSources?.length) metaParts.push(`Related Sources: ${int.relatedSources.join(', ')}`);
            if (metaParts.length) {
              doc.text(metaParts.join(' • '), margin + 5, yPos);
              yPos += 8;
            }
          }
          yPos += 5;
        });
      });
    }

    // Footer
    const footerY = pageHeight - margin;
    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);
    doc.text('Generated by AirGuard AI - Urban Air Quality Intelligence Platform', pageWidth / 2, footerY, { align: 'center' });
    doc.text(`Page ${doc.getNumberOfPages()}`, pageWidth - margin, footerY, { align: 'right' });

    doc.save(`AirGuard_Report_${city}_${new Date().toISOString().split('T')[0]}.pdf`);

    // Save report data to Supabase
    try {
      const reportData = {
        aqi: aqiData,
        forecast: forecastData,
        satellite: satelliteData,
        sources: sourcesData,
        health: healthData,
        interventions: interventionsData,
        generatedAt: new Date().toISOString()
      };
      await axios.post('/api/db/report', { city, reportData });
      console.log('Report saved to database');
    } catch (error) {
      console.error('Failed to save report to database:', error);
    }
  };

  const modules = [
    { id: 'dashboard', label: 'Command Center', icon: Wind },
    { id: 'map', label: 'Geospatial Map', icon: MapIcon },
    { id: 'satellite', label: 'Satellite Intel', icon: Satellite },
    { id: 'sources', label: 'Source Attribution', icon: TrendingUp },
    { id: 'forecast', label: 'AQI Forecast', icon: Activity },
    { id: 'health', label: 'Health Protection', icon: Shield },
    { id: 'interventions', label: 'Smart Interventions', icon: Lightbulb },
    { id: 'chat', label: 'AI Assistant', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'reports', label: 'Reports', icon: FileText },
  ];

  const mapLayers = [
    { id: 'osm', label: 'OpenStreetMap', color: '#3b82f6' },
    { id: 'satellite', label: 'Satellite', color: '#10b981' },
    { id: 'dark', label: 'Dark Mode', color: '#6366f1' }
  ];

  const COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981'];

  const getAQIColor = (aqi) => {
    if (aqi <= 50) return '#22c55e';
    if (aqi <= 100) return '#eab308';
    if (aqi <= 150) return '#f97316';
    if (aqi <= 200) return '#ef4444';
    if (aqi <= 300) return '#a855f7';
    return '#dc2626';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="flex">
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.aside 
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed lg:static z-40 w-72 h-screen glass border-r border-slate-700/50"
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                    <Wind className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                      AirGuard AI
                    </h1>
                    <p className="text-xs text-slate-400">Urban Intelligence</p>
                  </div>
                </div>

                <nav className="space-y-2">
                  {modules.map((module) => {
                    const Icon = module.icon;
                    return (
                      <button
                        key={module.id}
                        onClick={() => setActiveModule(module.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                          activeModule === module.id
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{module.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        <main className="flex-1 min-h-screen">
          <header className="sticky top-0 z-30 glass border-b border-slate-700/50 px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="p-2 rounded-lg hover:bg-slate-800/50 transition-colors"
                >
                  {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
                <div className="hidden sm:block">
                  <h2 className="text-xl font-bold">
                    {modules.find(m => m.id === activeModule)?.label}
                  </h2>
                  <p className="text-sm text-slate-400">{city}</p>
                </div>
              </div>

              <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
                    placeholder="Search city or location..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/50 border border-slate-700/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>
                {searchError && (
                  <div className="absolute top-full left-0 right-0 mt-2 glass rounded-xl p-3 z-50">
                    <p className="text-sm text-red-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      {searchError}
                    </p>
                  </div>
                )}
                {showSearchResults && searchResults.length > 0 && !searchError && (
                  <div className="absolute top-full left-0 right-0 mt-2 glass rounded-xl p-2 max-h-80 overflow-y-auto z-50">
                    {searchResults.map((location, idx) => (
                      <button
                        key={idx}
                        onClick={() => selectLocation(location)}
                        className="w-full text-left px-4 py-3 rounded-lg hover:bg-slate-800/50 flex items-center gap-3"
                      >
                        <MapPin className="w-4 h-4 text-blue-400 flex-shrink-0" />
                        <span className="text-sm truncate">{location.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </form>
            </div>
          </header>

          <div className="p-6">
            {!city && !loading && (
              <EmptyState 
                icon={Search} 
                title="Search for a city to view air quality data" 
                description="Enter a city name in the search bar above to get started with real-time air quality monitoring, forecasts, and health advisories." 
              />
            )}

            {loading && city && (
              <LoadingState 
                icon={Wind} 
                message="Loading air quality data..." 
                subMessage="Fetching real-time data for your selected city" 
              />
            )}
            
            {!loading && city && (
              <AnimatePresence mode="wait">
                {activeModule === 'dashboard' && (
                  <Dashboard 
                    key="dashboard"
                    aqiData={aqiData}
                    city={city}
                    toggleCard={toggleCard}
                    expandedCards={expandedCards}
                    loading={loading}
                  />
                )}

                {activeModule === 'map' && (
          <MapModule 
            key="map"
            activeMapLayer={activeMapLayer}
            setActiveMapLayer={setActiveMapLayer}
            city={city}
            aqiData={aqiData}
            mapLocation={mapLocation}
            mapLayers={mapLayers}
            getAQIColor={getAQIColor}
            sourcesData={sourcesData}
          />
        )}

                {activeModule === 'satellite' && (
                  <SatelliteModule key="satellite" city={city} satelliteData={satelliteData} loading={loading} />
                )}

                {activeModule === 'sources' && (
          <SourcesModule key="sources" sourcesData={sourcesData} COLORS={COLORS} aqiData={aqiData} loading={loading} />
        )}

                {activeModule === 'forecast' && (
                  <ForecastModule key="forecast" forecastData={forecastData} COLORS={COLORS} loading={loading} />
                )}

                {activeModule === 'health' && (
                  <HealthModule key="health" healthData={healthData} aqiData={aqiData} loading={loading} />
                )}

                {activeModule === 'interventions' && (
          <InterventionsModule 
            key="interventions" 
            interventionsData={interventionsData} 
            sourcesData={sourcesData}
            aqiData={aqiData}
            loading={loading}
          />
        )}

                {activeModule === 'chat' && (
          <ChatModule 
            key="chat"
            chatMessages={chatMessages}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleSendMessage={handleSendMessage}
            isChatLoading={isChatLoading}
            chatLanguage={chatLanguage}
            setChatLanguage={setChatLanguage}
            city={city}
            aqiData={aqiData}
          />
        )}

                {activeModule === 'analytics' && (
                  <AnalyticsModule 
                    key="analytics"
                    aqiData={aqiData}
                    forecastData={forecastData}
                    sourcesData={sourcesData}
                    COLORS={COLORS}
                    loading={loading}
                  />
                )}

                {activeModule === 'reports' && (
                  <ReportsModule 
                    key="reports"
                    generateReport={generateReport}
                    city={city}
                    aqiData={aqiData}
                    healthData={healthData}
                    loading={loading}
                  />
                )}
              </AnimatePresence>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function Dashboard({ aqiData, city, toggleCard, expandedCards, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={Wind} 
        message="Loading dashboard data..." 
        subMessage="Fetching real-time air quality information" 
      />
    );
  }

  if (!aqiData) {
    return (
      <EmptyState 
        icon={Activity} 
        title="Search for a city to view dashboard" 
        description="Enter a city name in the search bar to view the air quality dashboard with real-time data." 
      />
    );
  }

  const summary = generateCitySummary(aqiData, city);
  const dominantPollutant = getDominantPollutant(aqiData.pollutants);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* City Summary Insight */}
      <GlassCard title="City Summary Insight" icon={Sparkles}>
        <div className="p-4 rounded-xl bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30">
          <p className="text-lg leading-relaxed">{summary}</p>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>Last Updated: {new Date(aqiData.lastUpdated).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            <span>City: {city}</span>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AQICard aqiData={aqiData} />
        <PollutantCard 
          icon={Wind} 
          label="PM2.5" 
          value={aqiData?.pollutants?.pm25} 
          unit="μg/m³" 
          color="text-blue-400"
        />
        <PollutantCard 
          icon={Activity} 
          label="PM10" 
          value={aqiData?.pollutants?.pm10} 
          unit="μg/m³" 
          color="text-orange-400"
        />
        <PollutantCard 
          icon={Zap} 
          label="O3" 
          value={aqiData?.pollutants?.o3} 
          unit="μg/m³" 
          color="text-yellow-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard 
          title="Pollutant Breakdown"
          icon={BarChart3}
          expandable
          isExpanded={expandedCards.pollutants}
          onToggle={() => toggleCard('pollutants')}
        >
          <div className="mb-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <p className="text-sm text-slate-400">Dominant Pollutant</p>
            <p className="text-lg font-semibold text-yellow-400">{dominantPollutant}</p>
          </div>
          <div className="space-y-4">
            {Object.entries(aqiData.pollutants).map(([key, value]) => (
              key !== 'uv_index' && (
                <div key={key} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400 uppercase">{key}</span>
                    <span className="font-semibold">{value} {key === 'co' ? 'mg/m³' : 'μg/m³'}</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((parseFloat(value) / 200) * 100, 100)}%` }}
                      transition={{ duration: 1, delay: 0.2 }}
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    />
                  </div>
                </div>
              )
            ))}
          </div>
        </GlassCard>

        <GlassCard 
          title="24-Hour Trend"
          icon={TrendingUp}
          expandable
          isExpanded={expandedCards.trend}
          onToggle={() => toggleCard('trend')}
        >
          <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={aqiData.historical}>
                  <defs>
                    <linearGradient id="colorAqi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={12} label={{ value: 'Hours ago', position: 'insideBottom', offset: -5 }} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      border: '1px solid #334155',
                      borderRadius: '8px' 
                    }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="aqi" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    fill="url(#colorAqi)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
        </GlassCard>
      </div>
    </motion.div>
  );
}

function MapModule({ activeMapLayer, setActiveMapLayer, city, aqiData, mapLocation, mapLayers, getAQIColor, sourcesData }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markerRef = useRef(null);

  const getMapStyle = (layerId) => {
    switch (layerId) {
      case 'osm':
        return {
          version: 8,
          sources: {
            'osm': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors'
            }
          },
          layers: [{
            id: 'osm-layer',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19
          }]
        };
      case 'satellite':
        return {
          version: 8,
          sources: {
            'satellite': {
              type: 'raster',
              tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
              tileSize: 256,
              attribution: '© Esri'
            }
          },
          layers: [{
            id: 'satellite-layer',
            type: 'raster',
            source: 'satellite',
            minzoom: 0,
            maxzoom: 19
          }]
        };
      case 'dark':
        return {
          version: 8,
          sources: {
            'dark': {
              type: 'raster',
              tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],
              tileSize: 256,
              attribution: '© CartoDB'
            }
          },
          layers: [{
            id: 'dark-layer',
            type: 'raster',
            source: 'dark',
            minzoom: 0,
            maxzoom: 19
          }]
        };
      default:
        return {
          version: 8,
          sources: {
            'osm': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors'
            }
          },
          layers: [{
            id: 'osm-layer',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19
          }]
        };
    }
  };

  useEffect(() => {
    if (!mapContainer.current || !mapLocation.lat || !mapLocation.lng) return;
    
    if (!map.current) {
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: getMapStyle(activeMapLayer),
        center: [mapLocation.lng, mapLocation.lat],
        zoom: 10
      });
      
      map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
      map.current.addControl(new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true
      }), 'top-right');
    } else {
      map.current.setStyle(getMapStyle(activeMapLayer));
      map.current.setCenter([mapLocation.lng, mapLocation.lat]);
    }

    // Remove existing marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Add AQI marker
    if (aqiData && map.current) {
      markerRef.current = new maplibregl.Marker({ color: getAQIColor(aqiData.aqi) })
        .setLngLat([mapLocation.lng, mapLocation.lat])
        .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 10px;">
            <h3 style="margin: 0 0 5px 0;">${city}</h3>
            <p style="margin: 0;">AQI: <strong>${aqiData.aqi}</strong> (${aqiData.level?.label})</p>
            <p style="margin: 5px 0 0 0; font-size: 12px;">PM2.5: ${aqiData.pollutants?.pm25} μg/m³</p>
          </div>
        `))
        .addTo(map.current);
    }

    return () => {
      if (markerRef.current) {
        markerRef.current.remove();
      }
    };
  }, [mapLocation, aqiData, city, activeMapLayer]);

  const dominantPollutant = aqiData ? getDominantPollutant(aqiData.pollutants) : null;
  const topSource = sourcesData?.sources ? getTopSources(sourcesData)[0] : null;

  const aqiLegend = [
    { range: '0-50', label: 'Good', color: '#22c55e' },
    { range: '51-100', label: 'Moderate', color: '#eab308' },
    { range: '101-150', label: 'Unhealthy for Sensitive', color: '#f97316' },
    { range: '151-200', label: 'Unhealthy', color: '#ef4444' },
    { range: '201-300', label: 'Very Unhealthy', color: '#a855f7' },
    { range: '300+', label: 'Hazardous', color: '#dc2626' }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <div className="glass rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <Layers className="w-5 h-5 text-slate-400" />
        {mapLayers.map((layer) => (
          <button
            key={layer.id}
            onClick={() => setActiveMapLayer(layer.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeMapLayer === layer.id
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50'
            }`}
          >
            {layer.label}
          </button>
        ))}
      </div>

      <div className="glass rounded-2xl overflow-hidden relative">
        {city && mapLocation.lat && mapLocation.lng ? (
          <>
            <div ref={mapContainer} style={{ height: '600px' }} />
            
            {/* AQI Info Overlay */}
            {aqiData && (
              <div className="absolute top-4 left-4 glass rounded-xl p-4 max-w-xs z-10">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-12 h-12 rounded-xl ${aqiData.level?.bg} flex items-center justify-center`}>
                    <Wind className={`w-6 h-6 ${aqiData.level?.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">{city}</p>
                    <p className={`text-3xl font-bold ${aqiData.level?.color}`}>{aqiData.aqi}</p>
                    <p className={`text-sm ${aqiData.level?.color}`}>{aqiData.level?.label}</p>
                  </div>
                </div>
                {dominantPollutant && (
                  <div className="text-sm mb-2">
                    <span className="text-slate-400">Dominant Pollutant:</span>
                    <span className="ml-2 font-semibold">{dominantPollutant}</span>
                  </div>
                )}
                {topSource && (
                  <div className="text-sm">
                    <span className="text-slate-400">Top Source:</span>
                    <span className="ml-2 font-semibold">{topSource.name} ({topSource.percentage}%)</span>
                  </div>
                )}
              </div>
            )}
            
            {/* AQI Legend */}
            <div className="absolute bottom-4 right-4 glass rounded-xl p-4 z-10">
              <h4 className="text-sm font-semibold mb-3">AQI Severity</h4>
              <div className="space-y-2">
                {aqiLegend.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs text-slate-300">{item.range} - {item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-700/50">
              {aqiData && (
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-sm text-slate-400 mb-2">Current {city} AQI</p>
                    <p className={`text-4xl font-bold ${aqiData.level?.color}`}>{aqiData.aqi}</p>
                    <p className={`text-sm mt-1 ${aqiData.level?.color}`}>{aqiData.level?.label}</p>
                  </div>
                  <div className="flex-1" />
                  <div className="text-right">
                    <p className="text-sm text-slate-400">Location</p>
                    <p className="font-semibold">{mapLocation.lat.toFixed(4)}, {mapLocation.lng.toFixed(4)}</p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-96">
            <MapIcon className="w-16 h-16 text-slate-500 mb-4" />
            <h3 className="text-xl font-semibold text-slate-300 mb-2">Search for a city to view the map</h3>
            <p className="text-slate-500 text-center max-w-md">
              Enter a city name in the search bar to view the geospatial map with air quality data.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SatelliteModule({ city, satelliteData, loading }) {
  const data = satelliteData?.satellite;
  
  if (loading) {
    return (
      <LoadingState 
        icon={Satellite} 
        message="Fetching satellite data..." 
        subMessage="Retrieving NASA MODIS satellite imagery and environmental metrics" 
      />
    );
  }

  if (!city) {
    return (
      <EmptyState 
        icon={Satellite} 
        title="Search for a city to view satellite data" 
        description="Enter a city name in the search bar to view satellite intelligence and environmental data." 
      />
    );
  }

  const summary = generateSatelliteSummary(satelliteData);
  const riskFactors = getEnvironmentalRiskFactors(satelliteData);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Satellite Insight Summary */}
      <GlassCard title="Satellite Insight Summary" icon={Sparkles}>
        <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/30">
          <p className="text-lg leading-relaxed">{summary}</p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard title="Satellite Intelligence" icon={Satellite}>
          {data ? (
            <div className="h-80 bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 rounded-xl flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-30">
                <div className="absolute top-4 left-4 w-32 h-32 border border-green-400/30 rounded-full animate-pulse" />
                <div className="absolute bottom-4 right-4 w-48 h-48 border border-blue-400/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
              </div>
              <div className="text-center relative z-10">
                <Satellite className="w-16 h-16 text-indigo-300 mx-auto mb-4" />
                <p className="text-indigo-200 mb-2 font-semibold">NASA MODIS Data</p>
                <p className="text-sm text-slate-400">Real-time satellite analysis</p>
                <div className="mt-4 text-xs text-slate-500">
                  Source: {data.dataSource}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-80 bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 rounded-xl flex items-center justify-center">
              <div className="text-center">
                <Satellite className="w-16 h-16 text-indigo-300 mx-auto mb-4 animate-pulse" />
                <p className="text-indigo-200 mb-2 font-semibold">Loading satellite data...</p>
                <p className="text-sm text-slate-400">Please wait</p>
              </div>
            </div>
          )}
        </GlassCard>
        
        <div className="space-y-6">
          {data ? (
            <>
              <SatelliteMetric 
                icon={Leaf} 
                label="NDVI Index" 
                value={data.ndvi.toFixed(2)} 
                trend={data.ndviTrend}
                color="text-green-400"
              />
              <SatelliteMetric 
                icon={Thermometer} 
                label="Surface Temp" 
                value={`${data.surfaceTemperature}°C`} 
                trend={`Range: ${data.temperatureRange.min}°C - ${data.temperatureRange.max}°C`}
                color="text-orange-400"
              />
              <SatelliteMetric 
                icon={Droplets} 
                label="Humidity" 
                value={`${data.humidity}%`} 
                trend={`Precip: ${data.precipitation}mm`}
                color="text-blue-400"
              />
              <SatelliteMetric 
                icon={AlertTriangle} 
                label="Risk Score" 
                value={data.riskScore.toFixed(1)} 
                trend={data.riskScore > 7 ? 'High' : data.riskScore > 4 ? 'Moderate' : 'Low'}
                color={data.riskScore > 7 ? 'text-red-400' : data.riskScore > 4 ? 'text-yellow-400' : 'text-green-400'}
              />
            </>
          ) : (
            <div className="text-center py-12 text-slate-400">
              Loading satellite data...
            </div>
          )}
        </div>
      </div>

      {/* Environmental Risk Factors */}
      {data && (
        <GlassCard title="Environmental Risk Factors" icon={AlertTriangle}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {riskFactors.length > 0 ? riskFactors.map((factor, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-4 rounded-xl glass-light"
              >
                <p className="font-semibold">{factor.label}</p>
                <p className={`text-sm mt-1 ${
                  factor.severity === 'High' ? 'text-red-400' :
                  factor.severity === 'Medium' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {factor.severity} Risk
                </p>
              </motion.div>
            )) : (
              <div className="col-span-3 text-center p-4 text-green-400">
                No significant environmental risk factors detected
              </div>
            )}
          </div>
        </GlassCard>
      )}

      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard title="Land Cover" icon={Globe}>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-400 mb-2">{data.landCover}</p>
              <p className="text-sm text-slate-400">Confidence: {(data.landCoverConfidence * 100).toFixed(0)}%</p>
            </div>
          </GlassCard>
          
          <GlassCard title="Heat Island Index" icon={Thermometer}>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-400 mb-2">{data.heatIslandIndex.toFixed(1)}/10</p>
              <p className="text-sm text-slate-400">Urban heat intensity</p>
            </div>
          </GlassCard>
          
          <GlassCard title="Wind Speed" icon={Wind}>
            <div className="text-center">
              <p className="text-2xl font-bold text-cyan-400 mb-2">{data.windSpeed.toFixed(1)} m/s</p>
              <p className="text-sm text-slate-400">Max wind speed</p>
            </div>
          </GlassCard>
        </div>
      )}
    </motion.div>
  );
}

function SourcesModule({ sourcesData, COLORS, aqiData, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={TrendingUp} 
        message="Analyzing pollution sources..." 
        subMessage="Detecting primary sources of air pollution in your area" 
      />
    );
  }

  if (!sourcesData) {
    return (
      <EmptyState 
        icon={TrendingUp} 
        title="Search for a city to view pollution sources" 
        description="Enter a city name in the search bar to view pollution source attribution data." 
      />
    );
  }

  const topSources = getTopSources({ sources: sourcesData.sources });
  const recommendations = getInterventionRecommendations({ sources: sourcesData.sources }, aqiData);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Primary Pollution Drivers */}
      <GlassCard title="Primary Pollution Drivers" icon={Target}>
        <div className="p-4 rounded-xl bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/30 mb-4">
          <p className="text-lg">
            The top contributors are {topSources[0]?.name} ({topSources[0]?.percentage}%), {topSources[1]?.name} ({topSources[1]?.percentage}%), and {topSources[2]?.name} ({topSources[2]?.percentage}%).
          </p>
          <p className="text-sm text-slate-400 mt-2">
            Confidence range: {Math.min(...sourcesData.sources.map(s => s.confidence * 100)).toFixed(0)}% - {Math.max(...sourcesData.sources.map(s => s.confidence * 100)).toFixed(0)}%
          </p>
        </div>
      </GlassCard>

      {/* Source Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard title="Pollution Source Attribution" icon={TrendingUp}>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourcesData.sources}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="percentage"
                >
                  {sourcesData.sources?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    border: '1px solid #334155',
                    borderRadius: '8px' 
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <div className="space-y-6">
          {sourcesData?.sources?.map((source, index) => (
            <SourceCard 
              key={source.name}
              source={source}
              color={COLORS[index % COLORS.length]}
              icon={getSourceIcon(source.name)}
            />
          ))}
        </div>
      </div>

      {/* Recommended Interventions */}
      <GlassCard title="Recommended Actions Based on Source Profile" icon={Lightbulb}>
        <div className="space-y-4">
          {recommendations.map((rec, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-5 rounded-xl glass-light border border-slate-700/50"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-lg font-semibold">{rec.title}</h4>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      rec.priority === 'High' ? 'bg-red-500/20 text-red-400' :
                      rec.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {rec.priority}
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">{rec.why}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    Impact: {rec.impactType} | Related Sources: {rec.relatedSources.join(', ')}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </GlassCard>
    </motion.div>
  );
}

function ForecastModule({ forecastData, COLORS, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={TrendingUp} 
        message="Loading forecast data..." 
        subMessage="Generating AQI forecast for your city" 
      />
    );
  }

  if (!forecastData) {
    return (
      <EmptyState 
        icon={Activity} 
        title="Search for a city to view AQI forecast" 
        description="Enter a city name in the search bar to view air quality forecast data." 
      />
    );
  }

  const summary = generateForecastSummary(forecastData);
  const direction = getForecastDirection(forecastData);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Forecast Summary */}
      <GlassCard title="Forecast Summary" icon={Sparkles}>
        <div className="flex items-center gap-4">
          <div className="p-4 rounded-xl bg-gradient-to-r from-green-500/20 to-cyan-500/20 border border-green-500/30 flex-1">
            <p className="text-lg">{summary}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-slate-400">Trend</p>
            <p className={`text-2xl font-bold ${
              direction === 'Improving' ? 'text-green-400' :
              direction === 'Worsening' ? 'text-red-400' :
              'text-yellow-400'
            }`}>
              {direction}
            </p>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {forecastData?.forecasts?.map((forecast, index) => (
          <ForecastCard 
            key={forecast.hours}
            forecast={forecast}
            color={COLORS[index % COLORS.length]}
          />
        ))}
      </div>

      <GlassCard title="Forecast Trend" icon={TrendingUp}>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={forecastData.forecasts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="hours" stroke="#64748b" fontSize={12} tickFormatter={(h) => `${h}h`} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#0f172a', 
                  border: '1px solid #334155',
                  borderRadius: '8px' 
                }} 
              />
              <Bar dataKey="aqi" radius={[8, 8, 0, 0]}>
                {forecastData.forecasts?.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function HealthModule({ healthData, aqiData, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={Shield} 
        message="Loading health advisory..." 
        subMessage="Generating personalized health recommendations" 
      />
    );
  }

  if (!healthData) {
    return (
      <EmptyState 
        icon={Shield} 
        title="Search for a city to view health advisory" 
        description="Enter a city name in the search bar to view health protection recommendations." 
      />
    );
  }

  const healthGroups = [
    {
      title: 'General Public',
      icon: Activity,
      color: 'blue',
      description: 'Most people can continue normal outdoor activities but should monitor air quality.',
      recommendations: healthData.recommendations?.slice(0, 2) || []
    },
    {
      title: 'Sensitive Groups',
      icon: AlertTriangle,
      color: 'orange',
      description: 'People with respiratory conditions should take extra precautions.',
      recommendations: healthData.recommendations?.slice(1, 3) || []
    },
    {
      title: 'Children & Elderly',
      icon: Shield,
      color: 'purple',
      description: 'Children and older adults are more vulnerable to air pollution effects.',
      recommendations: healthData.recommendations?.slice(2, 4) || []
    },
    {
      title: 'Outdoor Workers',
      icon: HardHat,
      color: 'yellow',
      description: 'People who work outdoors for extended periods need special protection.',
      recommendations: healthData.recommendations?.slice(0, 3) || []
    }
  ];

  const colorClasses = {
    blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400' },
    orange: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400' },
    purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400' },
    yellow: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400' }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <GlassCard title="Health Advisory" icon={Shield}>
        <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 mb-6">
          <p className="text-lg">{healthData.advisory}</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {healthGroups.map((group, i) => {
            const Icon = group.icon;
            const colors = colorClasses[group.color];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-xl p-6 ${colors.bg} ${colors.border} border`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${colors.text}`} />
                  </div>
                  <h4 className={`text-lg font-semibold ${colors.text}`}>{group.title}</h4>
                </div>
                <p className="text-slate-400 mb-4">{group.description}</p>
                <div className="space-y-2">
                  {group.recommendations.map((rec, j) => (
                    <div key={j} className="flex items-start gap-2">
                      <AlertTriangle className={`w-4 h-4 ${colors.text} mt-0.5 flex-shrink-0`} />
                      <p className="text-sm text-slate-300">{rec}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 p-6 rounded-xl bg-purple-500/10 border border-purple-500/30">
          <h5 className="font-semibold text-purple-400 mb-2">Vulnerable Population Alert</h5>
          <p className="text-slate-300">{healthData.vulnerable}</p>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function InterventionsModule({ interventionsData, sourcesData, aqiData, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={Lightbulb} 
        message="Generating smart interventions..." 
        subMessage="Analyzing pollution sources to create targeted recommendations" 
      />
    );
  }

  if (!interventionsData && !sourcesData) {
    return (
      <EmptyState 
        icon={Lightbulb} 
        title="Search for a city to view smart interventions" 
        description="Enter a city name in the search bar to view smart intervention recommendations." 
      />
    );
  }

  const smartInterventions = getInterventionRecommendations(sourcesData, aqiData);
  const allInterventions = interventionsData?.interventions || [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {smartInterventions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Source-Linked Interventions</h3>
          {smartInterventions.map((intervention, index) => (
            <SmartInterventionCard key={index} intervention={intervention} index={index} />
          ))}
        </div>
      )}
      
      {allInterventions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">General Recommendations</h3>
          <div className="grid gap-6">
            {allInterventions.map((intervention, index) => (
              <InterventionCard key={index} intervention={intervention} index={index} />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function SmartInterventionCard({ intervention, index }) {
  const Icon = Lightbulb;
  
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
            intervention.priority === 'High' ? 'bg-red-500/20' : 
            intervention.priority === 'Medium' ? 'bg-yellow-500/20' : 'bg-green-500/20'
          }`}>
            <Icon className={`w-6 h-6 ${
              intervention.priority === 'High' ? 'text-red-400' : 
              intervention.priority === 'Medium' ? 'text-yellow-400' : 'text-green-400'
            }`} />
          </div>
          <div className="flex-1">
            <h4 className="text-xl font-semibold mb-2">{intervention.title}</h4>
            <p className="text-slate-400 mb-4">{intervention.why}</p>
            <div className="flex flex-wrap gap-4 text-sm">
              {intervention.relatedSources && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Related Source:</span>
                  <span className="text-blue-400 font-semibold">{intervention.relatedSources.join(', ')}</span>
                </div>
              )}
              {intervention.impactType && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Impact:</span>
                  <span className="text-green-400 font-semibold">{intervention.impactType}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <span className={`px-4 py-2 rounded-lg text-sm font-semibold flex-shrink-0 ${
          intervention.priority === 'High' ? 'bg-red-500/20 text-red-400' : 
          intervention.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' : 
          'bg-green-500/20 text-green-400'
        }`}>
          {intervention.priority}
        </span>
      </div>
    </motion.div>
  );
}

function ChatModule({ chatMessages, chatInput, setChatInput, handleSendMessage, isChatLoading, chatLanguage, setChatLanguage, city, aqiData }) {
  const languages = ['English', 'Bengali', 'Hindi'];
  
  const quickPrompts = [
    "Why is AQI high today?",
    "How can I stay safe?",
    "Main pollution sources",
    "Forecast for next 24 hours",
    "Explain in Bengali",
    "Explain in Hindi"
  ];

  const handleQuickPrompt = (prompt) => {
    setChatInput(prompt);
  };

  // Get the default first message
  const getDefaultFirstMessage = () => {
    if (city && aqiData) {
      return `Hello! I'm AirGuard AI. Current AQI in ${city} is ${aqiData.aqi} (${aqiData.level?.label}). Ask me about pollution sources, health advice, forecast, or recommendations in English, Bengali, or Hindi.`;
    }
    return "Hello! I'm AirGuard AI. Search for a city first, then ask me about air quality, pollution sources, or recommendations in English, Bengali, or Hindi.";
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="h-[calc(100vh-180px)] flex flex-col"
    >
      <div className="glass rounded-2xl flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold">AirGuard AI Assistant</h3>
              <p className="text-sm text-slate-400">AQI-Focused • Multilingual</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Ask in:</span>
            <select
              value={chatLanguage}
              onChange={(e) => setChatLanguage(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50 text-sm outline-none"
            >
              {languages.map(lang => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatMessages.length === 0 && (
            <>
              <div className="text-center py-6">
                <MessageSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">{getDefaultFirstMessage()}</p>
                <p className="text-xs text-slate-500 mt-2">Ask in English, Bengali, or Hindi</p>
              </div>
              
              {/* Quick Prompt Chips */}
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                {quickPrompts.map((prompt, index) => (
                  <motion.button
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleQuickPrompt(prompt)}
                    className="px-4 py-2 text-sm glass hover:bg-slate-700/30 rounded-full transition-colors"
                  >
                    {prompt}
                  </motion.button>
                ))}
              </div>
            </>
          )}
          
          {chatMessages.map((msg, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] p-4 rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-blue-500 text-white rounded-tr-sm'
                  : 'glass rounded-tl-sm'
              }`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </motion.div>
          ))}
          
          {isChatLoading && (
            <div className="flex justify-start">
              <div className="glass p-4 rounded-2xl rounded-tl-sm">
                <div className="flex gap-2">
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-700/50">
          <div className="flex gap-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about air quality, sources, health advice..."
              className="flex-1 px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-700/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            />
            <button
              onClick={handleSendMessage}
              disabled={isChatLoading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function AnalyticsModule({ aqiData, forecastData, sourcesData, COLORS, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={BarChart3} 
        message="Analyzing air quality data..." 
        subMessage="Generating comprehensive analytics and trend insights" 
      />
    );
  }

  if (!aqiData) {
    return (
      <EmptyState 
        icon={BarChart3} 
        title="Search for a city to view analytics" 
        description="Enter a city name in the search bar to view air quality analytics and trends." 
      />
    );
  }

  const dominantPollutant = getDominantPollutant(aqiData.pollutants);
  const topSources = getTopSources(sourcesData);
  const forecastDirection = getForecastDirection(forecastData);
  const bestWorstPollutants = getBestWorstPollutants(aqiData.pollutants);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Insight Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <GlassCard title="Dominant Pollutant" icon={Activity}>
          <div className="p-4 rounded-xl bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30">
            <p className="text-2xl font-bold text-yellow-400">{dominantPollutant}</p>
            <p className="text-sm text-slate-400 mt-2">Primary pollutant affecting air quality</p>
          </div>
        </GlassCard>

        <GlassCard title="Top Pollution Source" icon={TrendingUp}>
          {topSources.length > 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30">
              <p className="text-2xl font-bold text-orange-400">{topSources[0].name}</p>
              <p className="text-sm text-slate-400 mt-2">Contributing {topSources[0].percentage}% of pollution</p>
            </div>
          )}
        </GlassCard>

        <GlassCard title="Trend Direction" icon={TrendingUp}>
          <div className={`p-4 rounded-xl border ${
            forecastDirection === 'Improving' 
              ? 'bg-gradient-to-r from-green-500/20 to-cyan-500/20 border-green-500/30' 
              : forecastDirection === 'Worsening'
                ? 'bg-gradient-to-r from-red-500/20 to-orange-500/20 border-red-500/30'
                : 'bg-gradient-to-r from-yellow-500/20 to-blue-500/20 border-yellow-500/30'
          }`}>
            <p className={`text-2xl font-bold ${
              forecastDirection === 'Improving' 
                ? 'text-green-400' 
                : forecastDirection === 'Worsening'
                  ? 'text-red-400'
                  : 'text-yellow-400'
            }`}>{forecastDirection}</p>
            <p className="text-sm text-slate-400 mt-2">Forecasted AQI direction</p>
          </div>
        </GlassCard>

        <GlassCard title="Best/Worst Pollutant" icon={Sparkles}>
          <div className="p-4 rounded-xl bg-gradient-to-r from-green-500/20 to-purple-500/20 border border-green-500/30">
            <p className="text-lg font-semibold text-green-400">Best: {bestWorstPollutants.best?.name}</p>
            <p className="text-lg font-semibold text-red-400 mt-2">Worst: {bestWorstPollutants.worst?.name}</p>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard title="AQI Historical Trend" icon={TrendingUp}>
          {aqiData && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={aqiData.historical}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      border: '1px solid #334155',
                      borderRadius: '8px' 
                    }} 
                  />
                  <Line type="monotone" dataKey="aqi" stroke="#3b82f6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard title="Source Distribution" icon={PieChart}>
          {sourcesData && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourcesData.sources}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="percentage"
                  >
                    {sourcesData.sources?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      border: '1px solid #334155',
                      borderRadius: '8px' 
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard title="Forecast Projection" icon={BarChart3}>
          {forecastData && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecastData.forecasts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="hours" stroke="#64748b" fontSize={12} tickFormatter={(h) => `${h}h`} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      border: '1px solid #334155',
                      borderRadius: '8px' 
                    }} 
                  />
                  <Bar dataKey="aqi" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard title="Pollutant Levels" icon={Activity}>
          {aqiData && (
            <div className="space-y-4">
              {Object.entries(aqiData.pollutants).map(([key, value]) => (
                key !== 'uv_index' && (
                  <div key={key} className="flex items-center gap-4">
                    <span className="w-16 text-sm text-slate-400 uppercase">{key}</span>
                    <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((parseFloat(value) / 200) * 100, 100)}%` }}
                        transition={{ duration: 1 }}
                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                      />
                    </div>
                    <span className="w-20 text-right font-semibold">
                      {value} {key === 'co' ? 'mg/m³' : 'μg/m³'}
                    </span>
                  </div>
                )
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </motion.div>
  );
}

function ReportsModule({ generateReport, city, aqiData, healthData, loading }) {
  if (loading) {
    return (
      <LoadingState 
        icon={FileText} 
        message="Preparing report generator..." 
        subMessage="Generating a comprehensive air quality report ready for download" 
      />
    );
  }

  if (!city) {
    return (
      <EmptyState 
        icon={FileText} 
        title="Search for a city to generate reports" 
        description="Enter a city name in the search bar to generate comprehensive air quality reports." 
      />
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <GlassCard title="Generate Report" icon={FileText}>
        <div className="space-y-6">
          <div className="p-6 rounded-xl glass-light">
            <h4 className="font-semibold mb-4">Report Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-400">City</p>
                <p className="text-lg font-semibold">{city}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Date</p>
                <p className="text-lg font-semibold">{new Date().toLocaleDateString()}</p>
              </div>
              {aqiData && (
                <>
                  <div>
                    <p className="text-sm text-slate-400">Current AQI</p>
                    <p className={`text-lg font-semibold ${aqiData.level?.color}`}>{aqiData.aqi} - {aqiData.level?.label}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">PM2.5</p>
                    <p className="text-lg font-semibold">{aqiData.pollutants?.pm25} μg/m³</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            onClick={generateReport}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold text-lg hover:shadow-lg hover:shadow-blue-500/25 transition-all flex items-center justify-center gap-3"
          >
            <Download className="w-6 h-6" />
            Download PDF Report
          </button>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function GlassCard({ title, icon: Icon, children, expandable, isExpanded, onToggle }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-6"
    >
      {(title || Icon) && (
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {Icon && <Icon className="w-6 h-6 text-blue-400" />}
            {title && <h3 className="text-xl font-semibold">{title}</h3>}
          </div>
          {expandable && (
            <button onClick={onToggle} className="p-2 hover:bg-slate-800/50 rounded-lg transition-colors">
              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          )}
        </div>
      )}
      {children}
    </motion.div>
  );
}

function LoadingState({ icon: Icon, message = "Loading data...", subMessage }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-96 glass rounded-2xl"
    >
      <div className="relative">
        {Icon && <Icon className="w-16 h-16 text-blue-400 mb-4 animate-pulse" />}
      </div>
      <h3 className="text-xl font-semibold text-slate-300 mb-2">{message}</h3>
      {subMessage && (
        <p className="text-slate-500 text-center max-w-md">
          {subMessage}
        </p>
      )}
    </motion.div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-96 glass rounded-2xl"
    >
      <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
        {Icon && <Icon className="w-10 h-10 text-slate-500" />}
      </div>
      <h3 className="text-xl font-semibold text-slate-300 mb-2">{title}</h3>
      <p className="text-slate-500 text-center max-w-md">
        {description}
      </p>
    </motion.div>
  );
}

function AQICard({ aqiData }) {
  if (!aqiData) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${aqiData.level?.bg} flex items-center justify-center`}>
            <Wind className={`w-6 h-6 ${aqiData.level?.color}`} />
          </div>
          <div>
            <p className="text-sm text-slate-400">AQI</p>
            <p className={`text-3xl font-bold ${aqiData.level?.color}`}>{aqiData.aqi}</p>
          </div>
        </div>
      </div>
      <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${aqiData.level?.bg} ${aqiData.level?.color}`}>
        {aqiData.level?.label}
      </div>
    </motion.div>
  );
}

function PollutantCard({ icon: Icon, label, value, unit, color }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.1 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-center gap-3 mb-2">
        <Icon className={`w-6 h-6 ${color}`} />
        <p className="text-sm text-slate-400">{label}</p>
      </div>
      <p className="text-3xl font-bold">
        {value !== undefined ? value : '--'} <span className="text-sm font-normal text-slate-400">{unit}</span>
      </p>
    </motion.div>
  );
}

function QuickStat({ icon: Icon, label, value }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-6 text-center"
    >
      <Icon className="w-8 h-8 text-slate-400 mx-auto mb-3" />
      <p className="text-sm text-slate-400 mb-1">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </motion.div>
  );
}

function SatelliteMetric({ icon: Icon, label, value, trend, color }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-center gap-3 mb-4">
        <Icon className={`w-6 h-6 ${color}`} />
        <p className="text-sm text-slate-400">{label}</p>
      </div>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-sm text-slate-400 mt-1">{trend}</p>
    </motion.div>
  );
}

function SourceCard({ source, color, icon: Icon }) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
          <div>
            <p className="font-semibold">{source.name}</p>
            <p className="text-sm text-slate-400">Confidence: {(source.confidence * 100).toFixed(0)}%</p>
          </div>
        </div>
        <p className="text-3xl font-bold" style={{ color }}>{source.percentage}%</p>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${source.percentage}%` }}
          transition={{ duration: 1 }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </motion.div>
  );
}

function ForecastCard({ forecast, color }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass rounded-2xl p-6 text-center"
    >
      <p className="text-sm text-slate-400 mb-2">{forecast.hours} Hours</p>
      <p className="text-4xl font-bold mb-2" style={{ color }}>{forecast.aqi}</p>
      {forecast.temperature && (
        <p className="text-sm text-slate-400">Temp: {forecast.temperature}°C</p>
      )}
      <div className="flex items-center justify-center gap-2 text-sm mt-2">
        <span className="text-slate-400">Confidence:</span>
        <span className="font-semibold text-green-400">{(forecast.confidence * 100).toFixed(0)}%</span>
      </div>
    </motion.div>
  );
}

function InterventionCard({ intervention, index }) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="glass rounded-2xl p-6"
    >
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
            intervention.priority === 'High' ? 'bg-red-500/20' : 
            intervention.priority === 'Medium' ? 'bg-yellow-500/20' : 'bg-green-500/20'
          }`}>
            <Lightbulb className={`w-6 h-6 ${
              intervention.priority === 'High' ? 'text-red-400' : 
              intervention.priority === 'Medium' ? 'text-yellow-400' : 'text-green-400'
            }`} />
          </div>
          <div>
            <h4 className="text-xl font-semibold mb-2">{intervention.action}</h4>
            <p className="text-slate-400">{intervention.rationale}</p>
          </div>
        </div>
        <span className={`px-4 py-2 rounded-lg text-sm font-semibold flex-shrink-0 ${
          intervention.priority === 'High' ? 'bg-red-500/20 text-red-400' : 
          intervention.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' : 
          'bg-green-500/20 text-green-400'
        }`}>
          {intervention.priority}
        </span>
      </div>
    </motion.div>
  );
}

function getSourceIcon(name) {
  const icons = {
    'Traffic': Car,
    'Industry': Factory,
    'Construction': HardHat,
    'Biomass Burning': Flame
  };
  return icons[name] || Activity;
}

export default App;
