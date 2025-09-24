document.addEventListener('DOMContentLoaded', function () {
    // --- CONFIGURATION ---
    const ohioCenter = [40.4173, -82.9071];
    const initialZoom = 7;
    const statesUrl = 'https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json';
    const ohioPopulationUrl = 'ohio_population_final.geojson';

    const spcUrls = {
        categorical: 'https://www.spc.noaa.gov/products/outlook/day1otlk_cat.lyr.geojson',
        tornado: 'https://www.spc.noaa.gov/products/outlook/day1otlk_torn.lyr.geojson',
        sigTornado: 'https://www.spc.noaa.gov/products/outlook/day1otlk_sigtorn.lyr.geojson',
        wind: 'https://www.spc.noaa.gov/products/outlook/day1otlk_wind.lyr.geojson',
        sigWind: 'https://www.spc.noaa.gov/products/outlook/day1otlk_sigwind.lyr.geojson',
        hail: 'https://www.spc.noaa.gov/products/outlook/day1otlk_hail.lyr.geojson',
        sigHail: 'https://www.spc.noaa.gov/products/outlook/day1otlk_sighail.lyr.geojson'
    };
    
    // --- MAP INITIALIZATION ---
    const map = L.map('map', { preferCanvas: true }).setView(ohioCenter, initialZoom);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd', maxZoom: 19
    }).addTo(map);

    map.createPane('statePane');
    map.getPane('statePane').style.zIndex = 650;
    map.getPane('statePane').style.pointerEvents = 'none';

    let currentOutlookLayer = L.layerGroup().addTo(map);
    let currentSigOutlookLayer = L.layerGroup().addTo(map);
    
    let ohioBoundary = null;
    let ohioPopulationData = null;

    // --- UI ELEMENTS ---
    const mapContainer = document.getElementById('map');
    const header = document.querySelector('.map-header');
    const dateSpan = document.getElementById('outlook-date');
    const legendDiv = document.getElementById('legend');
    const outlookTypeSpan = document.getElementById('outlook-type');
    const footer = document.querySelector('.map-footer');
    const statsContainer = document.getElementById('stats-container');
    const buttons = {
        cat: document.getElementById('btn-cat'), torn: document.getElementById('btn-torn'),
        wind: document.getElementById('btn-wind'), hail: document.getElementById('btn-hail'),
        export: document.getElementById('btn-export')
    };
    
    dateSpan.textContent = new Date().toLocaleString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    // --- FUNCTIONS ---
    async function fetchGeoJson(url) {
        try {
            const response = await fetch(url.startsWith('http') ? `${url}?t=${new Date().getTime()}` : url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return await response.json();
        } catch (error) { console.error("Could not fetch GeoJSON:", error); return null; }
    }
    
    async function initializeBaseData() {
        const statesData = await fetchGeoJson(statesUrl);
        if (statesData) {
            L.geoJSON(statesData, { style: { fillOpacity: 0, color: "#404040", weight: 1.5 }, pane: 'statePane' }).addTo(map);
            ohioBoundary = statesData.features.find(feature => feature.properties.name === 'Ohio');
        }

        // --- PASTE THE NEW CODE HERE ---
        const ohioCities = [
            { name: 'Toledo', coords: [41.6528, -83.5379] },
            { name: 'Cleveland', coords: [41.4993, -81.6944] },
            { name: 'Dayton', coords: [39.7589, -84.1916] },
            { name: 'Columbus', coords: [39.9612, -82.9988] },
            { name: 'Cincinnati', coords: [39.1031, -84.5120] },
            { name: 'Athens', coords: [39.3292, -82.1013] },
            { name: 'Marietta', coords: [39.4156, -81.4557] },
            {name: 'Canton', coords: [40.797682, -81.379147]},
            {name: 'Lima', coords: [40.743600, -84.103757]},
        ];

        // Create a pane for city labels to ensure they appear on top
        map.createPane('cityLabelPane');
        map.getPane('cityLabelPane').style.zIndex = 660; // Higher z-index to be on top
        map.getPane('cityLabelPane').style.pointerEvents = 'none';

        ohioCities.forEach(city => {
            L.marker(city.coords, {
                pane: 'cityLabelPane', // Add markers to the custom pane
                icon: L.divIcon({
                    className: 'city-label',
                    html: `<div>${city.name}</div>`,
                    iconSize: [100, 20], // Size of the label area
                    iconAnchor: [50, 10]  // Center the label on the coordinate
                })
            }).addTo(map);
        });
        ohioPopulationData = await fetchGeoJson(ohioPopulationUrl);
    }

    function forceTextReflow(element) {
    if (!element) return;
    const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );
    let node;
    while ((node = walker.nextNode())) {
        if (node.nodeValue.trim().length > 0) {
            const originalText = node.nodeValue;
            node.nodeValue = ''; // Temporarily empty to force re-render
            node.nodeValue = originalText; // Restore
        }
    }
}

       async function exportMapImage() {
        const elementsToHide = [
            document.querySelector('.map-controls'),
            document.querySelector('.leaflet-control-zoom'),
        ];
        const body = document.body;
        
        const originalBodyStyle = { width: body.style.width, height: body.style.height };
        const originalMapContainerStyle = { height: mapContainer.style.height };

        const cleanup = () => {
            elementsToHide.forEach(el => { if(el) el.style.visibility = 'visible'; });
            body.classList.remove('html2canvas-capture');
            body.style.width = originalBodyStyle.width;
            body.style.height = originalBodyStyle.height;
            mapContainer.style.height = originalMapContainerStyle.height;
            map.invalidateSize();
            map.setView(ohioCenter, initialZoom);
        };

        try {
            body.classList.add('html2canvas-capture');
            elementsToHide.forEach(el => { if(el) el.style.visibility = 'hidden'; });
            
            body.style.width = '1080px';
            body.style.height = '1080px';
            
            const headerHeight = header.offsetHeight;
            const footerHeight = footer.style.display === 'none' ? 0 : footer.offsetHeight;
            mapContainer.style.height = `${1080 - headerHeight - footerHeight}px`;
            
            map.invalidateSize();
            if (ohioBoundary) {
                const ohioLayer = L.geoJSON(ohioBoundary);
                map.fitBounds(ohioLayer.getBounds(), { padding: [20, 20] });
            }

            // --- NEW MODIFIED PART ---
            // Forcing a simple, long wait of 5 seconds to ensure all elements,
            // especially network-dependent map tiles, have fully rendered.
            console.log("Starting 5-second wait before capture...");
            await new Promise(resolve => setTimeout(resolve, 5000)); // 5000ms = 5 seconds
            console.log("Wait finished. Capturing image now.");
            // --- END NEW MODIFIED PART ---

            const canvas = await html2canvas(body, { 
                width: 1080,
                height: 1080,
                useCORS: true,
                logging: true // Temporarily enable logging to see if html2canvas reports anything
            });
            
            const link = document.createElement('a');
            link.download = 'onw_outlook.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
            
        } catch (err) {
            console.error("html2canvas failed:", err);
            alert("Sorry, the image could not be created.");
        } finally {
            cleanup();
        }
    }
    
    function calculateOhioPopulationStats(categoricalData) {
        footer.style.display = 'flex';
        statsContainer.innerHTML = `<h3>Ohio Population at Risk</h3><div>Calculating...</div>`;
        if (!ohioBoundary || !ohioPopulationData || !categoricalData) {
            statsContainer.innerHTML = `<h3>Ohio Population at Risk</h3><div>Population data unavailable.</div>`;
            return;
        }
        const riskLevels = {
            3: { label: 'Marginal', color: '#66c566', population: 0, totalPopInPolygon: 0 },
            4: { label: 'Slight', color: '#FFFF00', population: 0, totalPopInPolygon: 0 },
            5: { label: 'Enhanced', color: '#ffa500', population: 0, totalPopInPolygon: 0 },
            6: { label: 'Moderate', color: '#FF0000', population: 0, totalPopInPolygon: 0 },
            7: { label: 'High', color: '#FF00FF', population: 0, totalPopInPolygon: 0 },
        };
        categoricalData.features.forEach(riskFeature => {
            const dn = riskFeature.properties.DN;
            if (riskLevels[dn]) {
                try {
                    const ohioRiskArea = turf.intersect(ohioBoundary, riskFeature);
                    if (ohioRiskArea) {
                        const pointsInArea = turf.pointsWithinPolygon(ohioPopulationData, ohioRiskArea);
                        let population = 0;
                        pointsInArea.features.forEach(point => { population += point.properties.population; });
                        riskLevels[dn].totalPopInPolygon = population;
                    }
                } catch (e) { console.error(`Turf.js operation failed for DN ${dn}:`, e); }
            }
        });
        riskLevels[7].population = riskLevels[7].totalPopInPolygon;
        riskLevels[6].population = riskLevels[6].totalPopInPolygon - riskLevels[7].totalPopInPolygon;
        riskLevels[5].population = riskLevels[5].totalPopInPolygon - riskLevels[6].totalPopInPolygon;
        riskLevels[4].population = riskLevels[4].totalPopInPolygon - riskLevels[5].totalPopInPolygon;
        riskLevels[3].population = riskLevels[3].totalPopInPolygon - riskLevels[4].totalPopInPolygon;
        let statsHtml = `<h3>Ohio Population at Risk</h3>`;
        let hasRisks = false;
        Object.values(riskLevels).forEach(level => {
            if (level.population > 0) {
                hasRisks = true;
                statsHtml += `<div class="stats-item"><span class="stats-label" style="color:${level.color};">${level.label}:</span><span class="stats-value">${level.population.toLocaleString()}</span></div>`;
            }
        });
        if (!hasRisks) {
            statsHtml += `<span>No population under a Marginal or greater risk in Ohio.</span>`;
        }
        statsContainer.innerHTML = statsHtml;
    }
    
    function getStyle(feature, outlookType) {
        let fillColor;
        if (outlookType === 'cat') {
            const dn = feature.properties.DN;
            switch (dn) {
                case 2: fillColor = '#c1e9c1'; break;
                case 3: fillColor = '#66c566'; break;
                case 4: fillColor = '#FFFF00'; break;
                case 5: fillColor = '#ffa500'; break;
                case 6: fillColor = '#FF0000'; break;
                case 7: fillColor = '#FF00FF'; break;
            }
        } else {
            const numericValue = parseFloat(feature.properties.LABEL);
            if (!isNaN(numericValue)) {
                const probKey = numericValue.toFixed(2);
                const palettes = {
                    torn: { '0.02': '#66A366', '0.05': '#9d4e15', '0.10': '#FFE066', '0.15': '#FF0000', '0.30': '#FF00FF', '0.45': '#9932CC', '0.60': '#8A2BE2' },
                    wind: { '0.05': '#9d4e15', '0.15': '#FFFF00', '0.30': '#FF0000', '0.45': '#FF00FF', '0.60': '#9932CC' },
                    hail: { '0.05': '#9d4e15', '0.15': '#FFE066', '0.30': '#FF0000', '0.45': '#FF00FF', '0.60': '#9932CC' }
                };
                fillColor = palettes[outlookType][probKey];
            }
        }
        if (fillColor) { return { color: '#333333', weight: 1, opacity: 0.7, fillColor: fillColor, fillOpacity: 0.8 }; }
        return { fillOpacity: 0, stroke: false };
    }

    function addSortedGeoJsonToMap(geojsonData, outlookType, layerGroup) {
        if (!geojsonData || !geojsonData.features) return;
        const sortedFeatures = [...geojsonData.features].sort((a, b) => {
            if (outlookType === 'cat') { return a.properties.DN - b.properties.DN; } 
            else {
                const valA = parseFloat(a.properties.LABEL);
                const valB = parseFloat(b.properties.LABEL);
                if (isNaN(valA)) return 1;
                if (isNaN(valB)) return -1;
                return valA - valB;
            }
        });
        sortedFeatures.forEach(feature => {
            L.geoJSON(feature, { style: (f) => getStyle(f, outlookType) }).addTo(layerGroup);
        });
    }
    
    function updateLegend(outlookType) {
        legendDiv.innerHTML = '';
        const palettes = {
            cat: { 'Categorical Outlook': { 'High': '#FF00FF', 'Moderate': '#FF0000', 'Enhanced': '#ffa500', 'Slight': '#FFFF00', 'Marginal': '#66c566' }},
            torn: { 'Tornado Probability': { '60%': '#8A2BE2', '45%': '#9932CC', '30%': '#FF00FF', '15%': '#FF0000', '10%': '#FFA500', '5%': '#A52A2A', '2%': '#008B00'} },
            wind: { 'Wind Probability': { '60%': '#9932CC', '45%': '#FF00FF', '30%': '#FF0000', '15%': '#FFFF00', '5%': '#A52A2A'} },
            hail: { 'Hail Probability': { '60%': '#9932CC', '45%': '#FF00FF', '30%': '#FF0000', '15%': '#FFFF00', '5%': '#A52A2A'} }
        };
        const currentPalette = palettes[outlookType];
        const legendTitle = Object.keys(currentPalette)[0];
        const legendData = currentPalette[legendTitle];
        const titleElement = document.createElement('div');
        titleElement.className = 'legend-title';
        titleElement.innerText = legendTitle;
        legendDiv.appendChild(titleElement);
        for (const [label, color] of Object.entries(legendData)) {
            const item = document.createElement('div');
            item.className = 'legend-item';
            item.innerHTML = `<div class="legend-color-box" style="background-color: ${color};"></div><span>${label}</span>`;
            legendDiv.appendChild(item);
        }
        if (outlookType === 'torn') {
            const item = document.createElement('div');
            item.className = 'legend-item';
            item.innerHTML = `<div class="legend-color-box legend-hatch"></div><span>10% Sig. Severe</span>`;
            legendDiv.appendChild(item);
        }
    }

    async function displayOutlook(outlookType) {
        const outlookTitles = { cat: 'Categorical', torn: 'Tornado', wind: 'Wind', hail: 'Hail' };
        outlookTypeSpan.textContent = outlookTitles[outlookType] || 'Categorical';
        if (outlookType !== 'cat') {
            footer.style.display = 'none';
        } else {
            footer.style.display = 'flex';
            calculateOhioPopulationStats(null);
        }
        currentOutlookLayer.clearLayers();
        currentSigOutlookLayer.clearLayers();
        let primaryUrl = '', sigUrl = '';
        switch(outlookType) {
            case 'torn': primaryUrl = spcUrls.tornado; sigUrl = spcUrls.sigTornado; break;
            case 'wind': primaryUrl = spcUrls.wind; sigUrl = spcUrls.sigWind; break;
            case 'hail': primaryUrl = spcUrls.hail; sigUrl = spcUrls.sigHail; break;
            case 'cat': default: primaryUrl = spcUrls.categorical; break;
        }
        const primaryData = await fetchGeoJson(primaryUrl);
        if (primaryData) {
            addSortedGeoJsonToMap(primaryData, outlookType, currentOutlookLayer);
            if (outlookType === 'cat') {
                calculateOhioPopulationStats(primaryData);
            }
        }
        if (sigUrl) {
            const sigData = await fetchGeoJson(sigUrl);
            if (sigData && sigData.features.length > 0) {
                const stripePattern = new L.StripePattern({ angle: 45, weight: 1.5, spaceWeight: 5, color: '#000000', opacity: 0.8 });
                stripePattern.addTo(map);
                L.geoJSON(sigData, { style: { stroke: false, fill: true, fillPattern: stripePattern, fillOpacity: 1 } }).addTo(currentSigOutlookLayer);
            }
        }
        updateLegend(outlookType);
        updateActiveButton(outlookType);
    }
    
    function updateActiveButton(activeType) {
        Object.values(buttons).forEach(button => button.classList.remove('active'));
        if (buttons[activeType]) { buttons[activeType].classList.add('active'); }
    }

    // --- EVENT LISTENERS ---
    buttons.cat.addEventListener('click', () => displayOutlook('cat'));
    buttons.torn.addEventListener('click', () => displayOutlook('torn'));
    buttons.wind.addEventListener('click', () => displayOutlook('wind'));
    buttons.hail.addEventListener('click', () => displayOutlook('hail'));
    buttons.export.addEventListener('click', exportMapImage);

    // --- INITIAL LOAD ---
    async function initialLoad() {
        await initializeBaseData();
        displayOutlook('cat');
    }

    initialLoad();
});