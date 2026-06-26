# AirGuard AI - Urban Air Quality Intelligence Platform

A production-grade, hackathon-winning air quality monitoring and analysis platform powered by AI and geospatial intelligence.

## Features

### Core Modules (Hackathon-Ready)

1. **AI Air Quality Command Center** - Live AQI monitoring with PM2.5, PM10, NO2, SO2, CO, and O3 tracking, city summary insights, 24hr historical charts
2. **Smart Geospatial Map** - Interactive map with OSM/Satellite/Dark layers, compact AQI overlay, legend, and real-time pollution source display
3. **Satellite Intelligence System** - NASA MODIS integration, NDVI, surface temp, humidity, heat island index, risk score, environmental factors
4. **AI Pollution Source Attribution** - Enhanced 6-source analysis with 9 dynamic factors, confidence scores, top source tracking
5. **AI AQI Forecast Engine** - 6,12,24,48hr predictions with confidence, trend direction (improving/worsening/stable), temperature integration
6. **Citizen Health Protection System** - Structured health groups (general public, sensitive, children/elderly, outdoor workers), targeted recommendations, vulnerable alerts
7. **Smart City Intervention Engine** - Enhanced interventions with why triggered, related pollution sources, priority, impact type, dynamic source-attached actions
8. **Multilingual AI Assistant** - English, Bengali, Hindi support, context-aware responses (uses live AQI/forecast/sources/satellite data), chat history
9. **Analytics Dashboard** - Insight summary cards (dominant pollutant, top source, trend direction, best/worst pollutant), data visualizations
10. **Report Generation** - Premium PDF report with page border, AQI badge, clean header/footer, structured sections, page breaks, no overlap issues

## Tech Stack

### Frontend
- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animation library
- **MapLibre GL** - Open-source mapping
- **Recharts** - Data visualization
- **Lucide React** - Icon library
- **Axios** - HTTP client
- **jsPDF** - PDF generation

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **OpenRouter API** - AI integration

### Database & Services
- **Supabase PostgreSQL** (optional) - Database
- **OpenStreetMap** - Base maps
- **Nominatim** - Geocoding
- **Open-Meteo** - Air quality and weather data
- **NASA MODIS via Open-Meteo Archive** - Satellite data

### Hosting
- **Vercel** - Frontend deployment
- **Render** - Backend deployment
- **Supabase** - Database hosting

## Project Structure

```
airguard-ai/
├── backend/
│   ├── server.js         # Express server with API endpoints
│   ├── package.json      # Backend dependencies
│   ├── .env.example      # Environment variables template
│   └── .env              # Local environment variables (gitignored)
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main application component
│   │   ├── main.jsx      # React entry point
│   │   └── index.css     # Global styles with Tailwind
│   ├── index.html        # HTML template
│   ├── vite.config.js    # Vite configuration
│   ├── tailwind.config.js# Tailwind configuration
│   ├── postcss.config.js # PostCSS configuration
│   └── package.json      # Frontend dependencies
├── package.json          # Root package.json with scripts
└── README.md             # This file
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd "AIR GUARD AI"
   ```

2. **Install dependencies for both frontend and backend**
   
   You can either install them separately or use the convenience script:
   
   **Option 1: Using root package.json (recommended)**
   ```bash
   npm install
   ```
   
   **Option 2: Install separately**
   ```bash
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. **Set up environment variables**
   
   Copy the example environment file and add your OpenRouter API key:
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env and add your OPENROUTER_API_KEY
   ```

4. **Start the development servers**
   
   **Option 1: Run both together (from root directory)**
   ```bash
   npm run dev
   ```
   
   **Option 2: Run separately**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to `http://localhost:3001` to see the application running.

## Environment Variables

### Backend (.env in backend/)
```
PORT=5000
OPENROUTER_API_KEY=your_openrouter_api_key_here
SUPABASE_URL=your_supabase_url_here (optional)
SUPABASE_ANON_KEY=your_supabase_anon_key_here (optional)
```

### OpenRouter API Key
1. Go to [OpenRouter](https://openrouter.ai/)
2. Create an account or sign in
3. Generate an API key
4. Add it to your `.env` file

### Supabase (Optional)
1. Go to [Supabase](https://supabase.com/)
2. Create a new project
3. Get your project URL and anon key from settings
4. Add them to your `.env` file

## Usage

### Search for a City
Use the search bar in the header to look up air quality data for any city.

### Explore Modules
Navigate through different modules using the sidebar:
- **Command Center**: View real-time AQI and pollutant levels
- **Geospatial Map**: Explore interactive map layers
- **Satellite Intel**: View satellite-derived metrics
- **Source Attribution**: See pollution source breakdown
- **AQI Forecast**: View prediction models
- **Health Protection**: Get health recommendations
- **Smart Interventions**: See policy suggestions
- **AI Assistant**: Chat with multilingual AI
- **Analytics**: Explore data visualizations
- **Reports**: Generate and download PDF reports

### AI Assistant
Ask questions in English, Bengali, or Hindi about:
- Air quality conditions
- Pollution sources
- Health recommendations
- Government actions

## API Endpoints

### GET /api/health
Health check endpoint

### GET /api/geocode/:city
Get coordinates for a city name

### GET /api/aqi
Get AQI and pollutant data (query params: lat, lon, city)

### GET /api/forecast
Get AQI forecast data (query params: lat, lon, city)

### GET /api/sources
Get pollution source attribution (query params: lat, lon, city, aqi, pollutants, weather, satellite data)

### GET /api/health-advisory
Get health recommendations (query params: aqi, city)

### GET /api/interventions
Get intervention suggestions (query params: aqi, city)

### GET /api/satellite
Get satellite intelligence data (query params: lat, lon, city)

### POST /api/chat
Send message to AI assistant (body: message, language, city, aqiData, forecastData, sourcesData)

## Deployment

### Frontend (Vercel)
1. Push your code to GitHub
2. Connect your repo to Vercel
3. Vercel will auto-deploy

### Backend (Render)
1. Push your code to GitHub
2. Connect to Render and create a new Web Service
3. Set environment variables
4. Deploy

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## License

MIT License - feel free to use this project for your own purposes!
