export function getAQICategory(aqi) {
  if (aqi <= 50) return { label: 'Good', color: 'text-green-400', bg: 'bg-green-500/20' };
  if (aqi <= 100) return { label: 'Moderate', color: 'text-yellow-400', bg: 'bg-yellow-500/20' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive Groups', color: 'text-orange-400', bg: 'bg-orange-500/20' };
  if (aqi <= 200) return { label: 'Unhealthy', color: 'text-red-400', bg: 'bg-red-500/20' };
  if (aqi <= 300) return { label: 'Very Unhealthy', color: 'text-purple-400', bg: 'bg-purple-500/20' };
  return { label: 'Hazardous', color: 'text-rose-500', bg: 'bg-rose-500/20' };
}

export function getDominantPollutant(pollutants) {
  const pollutantList = [
    { name: 'PM2.5', value: pollutants?.pm25, limit: 25 },
    { name: 'PM10', value: pollutants?.pm10, limit: 50 },
    { name: 'NO2', value: pollutants?.no2, limit: 40 },
    { name: 'SO2', value: pollutants?.so2, limit: 20 },
    { name: 'CO', value: pollutants?.co, limit: 1 },
    { name: 'O3', value: pollutants?.o3, limit: 50 }
  ];
  
  let maxRatio = 0;
  let dominant = 'PM2.5';
  
  pollutantList.forEach(p => {
    if (p.value && p.limit) {
      const ratio = parseFloat(p.value) / p.limit;
      if (ratio > maxRatio) {
        maxRatio = ratio;
        dominant = p.name;
      }
    }
  });
  
  return dominant;
}

export function getTopSources(sourcesData) {
  if (!sourcesData?.sources) return [];
  return [...sourcesData.sources]
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 3);
}

export function getForecastDirection(forecastData) {
  if (!forecastData?.forecasts || forecastData.forecasts.length < 2) return 'Stable';
  const first = forecastData.forecasts[0].aqi;
  const last = forecastData.forecasts[forecastData.forecasts.length - 1].aqi;
  const diff = last - first;
  if (diff > 10) return 'Worsening';
  if (diff < -10) return 'Improving';
  return 'Stable';
}

export function generateCitySummary(aqiData, city) {
  if (!aqiData) return '';
  const aqi = aqiData.aqi;
  const level = aqiData.level?.label || 'Unknown';
  const dominant = getDominantPollutant(aqiData.pollutants);
  return `${city} currently has ${level.toLowerCase()} air quality driven primarily by ${dominant}. Outdoor exposure should be minimized, especially for sensitive groups.`;
}

export function generateSatelliteSummary(satelliteData) {
  if (!satelliteData?.satellite) return '';
  const data = satelliteData.satellite;
  let summary = '';
  if (data.ndvi < 0.3) {
    summary = 'Low vegetation density combined with elevated surface temperature suggests urban heat stress and weaker natural air-quality buffering.';
  } else if (data.ndvi < 0.5) {
    summary = 'Moderate vegetation coverage and typical urban environment with some natural air purification capacity.';
  } else {
    summary = 'Healthy vegetation coverage indicates strong natural air purification and cooler temperatures.';
  }
  if (data.heatIslandIndex > 6) {
    summary += ' Significant urban heat island effect detected, which may contribute to pollution stagnation.';
  }
  if (data.windSpeed < 2) {
    summary += ' Low wind speeds may lead to pollutant accumulation.';
  }
  return summary;
}

export function generateForecastSummary(forecastData) {
  if (!forecastData?.forecasts) return '';
  const direction = getForecastDirection(forecastData);
  const lastForecast = forecastData.forecasts[forecastData.forecasts.length - 1];
  let summary = `AQI is expected to remain in the `;
  if (direction === 'Improving') summary += 'improving ';
  else if (direction === 'Worsening') summary += 'worsening ';
  else summary += 'stable ';
  summary += `range over the next ${lastForecast.hours} hours.`;
  return summary;
}

export function getInterventionRecommendations(sourcesData, aqiData) {
  const recommendations = [];
  const topSources = getTopSources(sourcesData);
  
  topSources.forEach(source => {
    if (source.name === 'Traffic') {
      recommendations.push({
        title: 'Traffic Diversion',
        explanation: 'Traffic contributes significantly to local pollution',
        why: `${source.name} contributes ${source.percentage}% of local pollution. Reduces congestion-related emissions in dense corridors.`,
        relatedSources: ['Traffic'],
        priority: aqiData?.aqi > 150 ? 'High' : 'Medium',
        impactType: 'PM/NOx reduction'
      });
    } else if (source.name === 'Industry') {
      recommendations.push({
        title: 'Industrial Emission Controls',
        explanation: 'Industrial emissions are a key contributor',
        why: `${source.name} contributes ${source.percentage}% of local pollution. Temporarily reduce industrial activity in affected regions.`,
        relatedSources: ['Industry'],
        priority: aqiData?.aqi > 150 ? 'High' : 'Medium',
        impactType: 'PM/SO2 reduction'
      });
    } else if (source.name === 'Construction') {
      recommendations.push({
        title: 'Restrict Construction',
        explanation: 'Dust from construction sites',
        why: `${source.name} contributes ${source.percentage}% of local pollution. Implements dust suppression measures.`,
        relatedSources: ['Construction'],
        priority: aqiData?.aqi > 100 ? 'High' : 'Medium',
        impactType: 'PM reduction'
      });
    } else if (source.name === 'Biomass Burning') {
      recommendations.push({
        title: 'Biomass Burning Control',
        explanation: 'Open burning contributes to smoke pollution',
        why: `${source.name} contributes ${source.percentage}% of local pollution. Issues public alerts about fire bans and provides alternative waste management solutions.`,
        relatedSources: ['Biomass Burning'],
        priority: aqiData?.aqi > 100 ? 'High' : 'Medium',
        impactType: 'PM/Smoke reduction'
      });
    }
  });
  return recommendations;
}

export function getEnvironmentalRiskFactors(satelliteData) {
  const factors = [];
  if (satelliteData?.satellite) {
    const data = satelliteData.satellite;
    if (data.heatIslandIndex > 7) {
      factors.push({ label: 'High Heat Island', severity: 'High' });
    } else if (data.heatIslandIndex > 4) {
      factors.push({ label: 'Moderate Heat Island', severity: 'Medium' });
    }
    if (data.ndvi < 0.3) {
      factors.push({ label: 'Low Vegetation', severity: 'High' });
    } else if (data.ndvi < 0.5) {
      factors.push({ label: 'Moderate Vegetation', severity: 'Medium' });
    }
    if (data.windSpeed < 2) {
      factors.push({ label: 'Low Wind Speed', severity: 'High' });
    }
  }
  return factors;
}

export function getBestWorstPollutants(pollutants) {
  const pollutantList = Object.entries(pollutants || {})
    .filter(([key]) => key !== 'uv_index')
    .map(([key, value]) => ({ name: key, value: parseFloat(value) }));
  pollutantList.sort((a, b) => a.value - b.value);
  return {
    best: pollutantList[0],
    worst: pollutantList[pollutantList.length - 1]
  };
}
