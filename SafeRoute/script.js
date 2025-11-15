// Initialize Map
var map = L.map("map").setView([20.2961, 85.8245], 5); // zoomed out to see India

// Tile Layer (OpenStreetMap)
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
}).addTo(map);

// Hazard Data
const hazards = [
    { lat: 32.7266, lng: 74.8570, type: "Fire", color: "orange" },          // Jammu
    { lat: 8.5241, lng: 76.9366, type: "Flood", color: "blue" },         // Kerala
    { lat: 23.0225, lng: 72.5714, type: "Earthquake", color: "brown" }, // Gujarat
    { lat: 31.3656, lng: 75.2946, type: "Flood", color: "blue" },        // Punjab
    { lat: 32.1024, lng: 77.5619, type: "Landslide", color: "yellow" },   // HP
    { lat: 12.9715, lng: 77.5945, type: "Safezone", color: "green" },   // Bangalore
    { lat: 17.3871, lng: 78.4916, type: "Safezone", color: "green" },  // Hyderabad
    { lat: 30.7414, lng: 76.7680, type: "Safezone", color: "green" }  // Chandigarh
];

// Add hazard markers and circles
hazards.forEach((h) => {
    L.circleMarker([h.lat, h.lng], {
        radius: 20,
        color: h.color,
        fillColor: h.color,
        fillOpacity: 0.3
    }).addTo(map).bindPopup("Hazard: " + h.type);

    L.circle([h.lat, h.lng], {
        radius: 500,
        color: h.color,
        fillOpacity: 0.2
    }).addTo(map);
});

// Function to check if a line intersects a hazard circle
function intersectsHazard(start, end, hazard) {
    const R = 6371000; // Earth radius in meters
    function toRad(x) { return x * Math.PI / 180; }

    const lat1 = toRad(start.lat), lng1 = toRad(start.lng);
    const lat2 = toRad(end.lat), lng2 = toRad(end.lng);
    const latC = toRad(hazard.lat), lngC = toRad(hazard.lng);

    const dx = (lng2 - lng1) * Math.cos((lat1 + lat2) / 2);
    const dy = lat2 - lat1;
    const t = ((lngC - lng1) * dx + (latC - lat1) * dy) / (dx*dx + dy*dy);
    const closestX = lng1 + t * dx;
    const closestY = lat1 + t * dy;
    const dLat = latC - closestY;
    const dLng = lngC - closestX;
    const distance = Math.sqrt(dLat*dLat + dLng*dLng) * R;

    return distance < (hazard.radius || 500);
}

// Calculate Safe Route to destination
function calculateRoute(userLocation, destination) {
    const waypoints = [L.latLng(userLocation.lat, userLocation.lng)];

    hazards.forEach((h) => {
        if (intersectsHazard(userLocation, destination, h)) {
            const offset = 0.5; // offset to avoid hazard
            waypoints.push(L.latLng(h.lat + offset, h.lng + offset));
        }
    });

    waypoints.push(L.latLng(destination.lat, destination.lng));

    if (map._routingControl) {
        map.removeControl(map._routingControl);
    }

    map._routingControl = L.Routing.control({
        waypoints: waypoints,
        routeWhileDragging: false,
        draggableWaypoints: false,
        addWaypoints: false
    }).addTo(map);
}

// Get User Location
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const userLocation = {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude
            };

            L.marker([userLocation.lat, userLocation.lng])
                .addTo(map)
                .bindPopup("You are here")
                .openPopup();

            // Route to Punjab Flood hazard
            const punjabFlood = hazards[3]; // Punjab
            calculateRoute(userLocation, punjabFlood);
        },
        () => { alert("Geolocation failed."); }
    );
} else {
    alert("Geolocation not supported.");
}

