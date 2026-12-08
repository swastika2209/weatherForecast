const API_KEY = '1d6a8857c843480280994330260806';
const BASE_URL = 'https://api.weatherapi.com/v1/forecast.json';

const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const loadingOverlay = document.getElementById('loadingOverlay');
const cityName = document.getElementById('cityName');
const currentDate = document.getElementById('currentDate');
const weatherIcon = document.getElementById('weatherIcon');
const currentTemp = document.getElementById('currentTemp');
const weatherDesc = document.getElementById('weatherDesc');
const feelsLikeTemp = document.getElementById('feelsLikeTemp');
const humidityVal = document.getElementById('humidityVal');
const windVal = document.getElementById('windVal');
const uvVal = document.getElementById('uvVal');
const pressureVal = document.getElementById('pressureVal');
const forecastGrid = document.getElementById('forecastGrid');


let tempChartInstance = null;

function toggleLoadingState(isActiveSpinner) {
    if (loadingOverlay) {
        loadingOverlay.classList.toggle('hidden', !isActiveSpinner);
    }
}

function renderCurrentCoreMetrics(payload) {
    const activeLocation = payload.location;
    const activeCurrent = payload.current;

    cityName.textContent = `${activeLocation.name}, ${activeLocation.country}`;
    currentDate.textContent = new Date(activeLocation.localtime).toLocaleDateString('en-US', { 
        month: 'short', day: 'numeric', year: 'numeric' 
    });

    currentTemp.textContent = `${Math.round(activeCurrent.temp_c)}°C`;
    weatherDesc.textContent = activeCurrent.condition.text;
    feelsLikeTemp.textContent = `${Math.round(activeCurrent.feelslike_c)}°C`;
    humidityVal.textContent = `${activeCurrent.humidity}%`;
    windVal.textContent = `${activeCurrent.wind_kph} km/h`;
    uvVal.textContent = activeCurrent.uv;
    pressureVal.textContent = `${activeCurrent.pressure_mb} hPa`;

    const rawIconPath = activeCurrent.condition.icon;
    const cleanPath = rawIconPath.replace(/^\/\/|^http:\/\/|^https:\/\//, '');
    
    weatherIcon.src = `https://${cleanPath}`;
    weatherIcon.classList.remove('hidden');
}

function renderExtendedForecastGrid(forecastDaysList) {
    forecastGrid.innerHTML = '';

    forecastDaysList.forEach((dayData) => {
        const structuralDate = new Date(dayData.date);
        const relativeDayString = structuralDate.toLocaleDateString('en-US', { weekday: 'short' });
        
        const rawIconPath = dayData.day.condition.icon;
        const cleanPath = rawIconPath.replace(/^\/\/|^http:\/\/|^https:\/\//, '');
        const cleanForecastIconUrl = `https://${cleanPath}`;

        const itemCardElement = document.createElement('div');
        itemCardElement.className = "forecast-item-card rounded-2xl p-3 flex flex-col items-center justify-between text-center shadow-md";
        
        const dayLabel = document.createElement('p');
        dayLabel.className = "day-label text-xs font-semibold uppercase tracking-wider text-[#84BABF]";
        dayLabel.textContent = relativeDayString;

        const forecastIconImg = document.createElement('img');
        forecastIconImg.src = cleanForecastIconUrl; 
        forecastIconImg.alt = "Outlook";
        forecastIconImg.className = "forecast-icon w-12 h-12 my-2 drop-shadow";

        const tempGroup = document.createElement('div');
        tempGroup.className = "temperature-range-group";
        tempGroup.innerHTML = `
            <p class="max-temp text-sm font-bold text-[#E0EDE9]">${Math.round(dayData.day.maxtemp_c)}°</p>
            <p class="min-temp text-xs text-[#84BABF]/50">${Math.round(dayData.day.mintemp_c)}°</p>
        `;

        itemCardElement.appendChild(dayLabel);
        itemCardElement.appendChild(forecastIconImg);
        itemCardElement.appendChild(tempGroup);
        
        forecastGrid.appendChild(itemCardElement);
    });
}


function renderTemperatureChart(forecastDaysList) {
    const chartCanvasElement = document.getElementById('tempChart');
    if (!chartCanvasElement) return;
    
    const ctx = chartCanvasElement.getContext('2d');

    const labels = forecastDaysList.map(day => {
        return new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' });
    });
    const maxTemps = forecastDaysList.map(day => Math.round(day.day.maxtemp_c));
    const minTemps = forecastDaysList.map(day => Math.round(day.day.mintemp_c));

    if (tempChartInstance) {
        tempChartInstance.destroy();
    }

    tempChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Max Temp',
                    data: maxTemps,
                    borderColor: '#84BABF',
                    backgroundColor: 'rgba(132, 186, 191, 0.04)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#E0EDE9',
                    pointHoverRadius: 6,
                    pointRadius: 2
                },
                {
                    label: 'Min Temp',
                    data: minTemps,
                    borderColor: 'rgba(132, 186, 191, 0.4)',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [6, 6],
                    tension: 0.4,
                    pointBackgroundColor: '#0D6F73',
                    pointHoverRadius: 5,
                    pointRadius: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#84BABF', font: { family: 'Poppins', size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(132, 186, 191, 0.05)', drawBorder: false },
                    ticks: { color: 'rgba(132, 186, 191, 0.6)', font: { family: 'Poppins', size: 11 } }
                }
            }
        }
    });
}


async function fetchAtmosphericData(locationQuery) {
    toggleLoadingState(true);
    try {
        const networkUrl = `${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(locationQuery)}&days=5&aqi=yes`;
        const apiResponse = await fetch(networkUrl);
        
        if (!apiResponse.ok) {
            throw new Error(`Execution error. Status profile code: ${apiResponse.status}`);
        }

        const systemPayload = await apiResponse.json();
        localStorage.setItem('skyflow_last_city', systemPayload.location.name);
        
        renderCurrentCoreMetrics(systemPayload);
        renderExtendedForecastGrid(systemPayload.forecast.forecastday);
        renderTemperatureChart(systemPayload.forecast.forecastday);

    } catch (runtimeError) {
        console.error('Atmosphere Diagnostic Layer Failure:', runtimeError);
        alert(`⚠️ System Note: ${runtimeError.message}`);
    } finally {
        toggleLoadingState(false);
    }
}


window.addEventListener('DOMContentLoaded', () => {
    const lastSearchedCity = localStorage.getItem('skyflow_last_city');
    fetchAtmosphericData(lastSearchedCity || 'Raipur');
});

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const targetedLocation = searchInput.value.trim();
    if (targetedLocation) {
        fetchAtmosphericData(targetedLocation);
        searchInput.value = '';
    }
});