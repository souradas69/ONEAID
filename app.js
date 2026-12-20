(() => {
  const $ = (selector) => document.querySelector(selector);
  const resultsList = $("#resultsList");
  const locationStatus = $("#locationStatus");
  const resultCount = $("#resultCount");
  const titles = {
    hospital: ["Nearby hospitals", "Hospitals and medical facilities"],
    police: ["Nearby police stations", "Police stations and police facilities"],
    fire: ["Nearby fire services", "Fire stations and fire services"],
    ambulance: ["Ambulance information", "Emergency ambulance access"]
  };
  const queries = {
    hospital: '[amenity~"^(hospital|clinic|doctors)$"]',
    police: '[amenity=police]',
    fire: '[amenity=fire_station]',
    ambulance: '[emergency=ambulance_station]'
  };
  let selectedKind = "hospital";
  let userLocation = null;
  let map = null;
  let userMarker = null;
  let serviceLayer = null;
  let lastResults = [];

  $("#year").textContent = new Date().getFullYear();

  function setStatus(message, state = "") {
    locationStatus.innerHTML = '<span class="status-icon">⌖</span><span></span>';
    locationStatus.querySelector("span:last-child").textContent = message;
    locationStatus.dataset.state = state;
  }

  function initMap(lat = 22.5726, lon = 88.3639, zoom = 11) {
    if (!window.L) return;
    if (!map) {
      map = L.map("serviceMap", { scrollWheelZoom: false }).setView([lat, lon], zoom);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);
      serviceLayer = L.layerGroup().addTo(map);
    } else {
      map.setView([lat, lon], zoom);
    }
  }

  function showEmpty(title, message, buttonText = "Use my location") {
    resultsList.innerHTML = "";
    const wrapper = document.createElement("div");
    wrapper.className = "empty-state";
    const symbol = document.createElement("span");
    symbol.className = "empty-symbol";
    symbol.textContent = "⌖";
    const heading = document.createElement("b");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    const button = document.createElement("button");
    button.className = "text-button";
    button.type = "button";
    button.textContent = buttonText + " →";
    button.addEventListener("click", requestLocation);
    wrapper.append(symbol, heading, paragraph, button);
    resultsList.append(wrapper);
  }

  function distanceKm(a, b, c, d) {
    const rad = (v) => v * Math.PI / 180;
    const x = rad(c - a), y = rad(d - b);
    const h = Math.sin(x / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(y / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function safeText(value, fallback) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  }

  function makeResultCard(item) {
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    const name = safeText(item.tags?.name, "Unnamed " + selectedKind.replace(/^w/, c => c.toUpperCase()));
    const address = [item.tags?.["addr:street"], item.tags?.["addr:city"] || item.tags?.["addr:suburb"]].filter(Boolean).join(", ") || "Address not listed";
    const distance = userLocation ? distanceKm(userLocation.lat, userLocation.lon, lat, lon) : null;
    const article = document.createElement("article");
    article.className = "service-result";
    const head = document.createElement("div");
    head.className = "service-result-head";
    const title = document.createElement("strong");
    title.textContent = name;
    const dist = document.createElement("span");
    dist.className = "service-distance";
    dist.textContent = distance === null ? "Nearby" : distance.toFixed(1) + " km";
    head.append(title, dist);
    const addressNode = document.createElement("p");
    addressNode.className = "service-address";
    addressNode.textContent = address;
    const actions = document.createElement("div");
    actions.className = "service-actions";
    const directions = document.createElement("a");
    directions.href = "https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=" + encodeURIComponent(userLocation ? userLocation.lat + "," + userLocation.lon + ";" + lat + "," + lon : lat + "," + lon);
    directions.target = "_blank";
    directions.rel = "noopener noreferrer";
    directions.textContent = "Directions ↗";
    actions.append(directions);
    const phone = item.tags?.phone || item.tags?.["contact:phone"];
    if (phone) {
      const call = document.createElement("a");
      call.className = "call-link";
      call.href = "tel:" + String(phone).replace(/[^d+]/g, "");
      call.textContent = "Call facility";
      actions.append(call);
    }
    article.append(head, addressNode, actions);
    return article;
  }

  function markerFor(item) {
    if (!window.L || !item.lat || !item.lon) return;
    const colors = { hospital: "#1877d2", police: "#d94c50", fire: "#d77a35", ambulance: "#27876c" };
    const marker = L.circleMarker([Number(item.lat), Number(item.lon)], {
      radius: 7, color: "#fff", weight: 2, fillColor: colors[selectedKind], fillOpacity: 1
    });
    const name = safeText(item.tags?.name, "Unnamed service");
    marker.bindPopup(document.createTextNode(name));
    marker.addTo(serviceLayer);
  }

  async function searchServices() {
    if (!userLocation) return;
    const [lat, lon] = [userLocation.lat, userLocation.lon];
    const query = '[out:json][timeout:20];(node' + queries[selectedKind] + '(around:10000,' + lat + ',' + lon + ');way' + queries[selectedKind] + '(around:10000,' + lat + ',' + lon + ');relation' + queries[selectedKind] + '(around:10000,' + lat + ',' + lon + '););out center tags;';
    setStatus("Searching community map data nearby…", "loading");
    resultsList.innerHTML = "";
    resultCount.textContent = "…";
    try {
      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: "data=" + encodeURIComponent(query)
      });
      if (!response.ok) throw new Error("The map service is temporarily unavailable.");
      const data = await response.json();
      const items = (data.elements || []).map((item) => {
        if (item.type !== "node" && item.center) {
          item.lat = item.center.lat;
          item.lon = item.center.lon;
        }
        return item;
      }).filter(item => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)));
      items.sort((a, b) => distanceKm(lat, lon, a.lat, a.lon) - distanceKm(lat, lon, b.lat, b.lon));
      lastResults = items;
      serviceLayer?.clearLayers();
      items.forEach(markerFor);
      resultCount.textContent = String(items.length);
      setStatus("Showing community-mapped places within approximately 10 km.", "success");
      if (!items.length) {
        showEmpty("No mapped listings found", "There may still be services nearby. Try another category or contact the official emergency helpline if urgent.", "Search again");
        return;
      }
      items.slice(0, 30).forEach(item => resultsList.append(makeResultCard(item)));
    } catch (error) {
      resultCount.textContent = "—";
      setStatus("Nearby search could not be completed.", "error");
      showEmpty("Map data is temporarily unavailable", "Please try again later. For immediate danger or a medical emergency in India, call 112.", "Try again");
    }
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setStatus("Location is not supported by this browser.", "error");
      showEmpty("Location unavailable", "Use a browser with location support, or call 112 for urgent emergency assistance.");
      return;
    }
    setStatus("Waiting for your permission to use location…", "loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userLocation = { lat: position.coords.latitude, lon: position.coords.longitude };
        initMap(userLocation.lat, userLocation.lon, 13);
        if (userMarker) userMarker.remove();
        userMarker = L ? L.circleMarker([userLocation.lat, userLocation.lon], {
          radius: 9, color: "#fff", weight: 3, fillColor: "#1877d2", fillOpacity: 1
        }).addTo(map).bindPopup("Your shared location") : null;
        searchServices();
      },
      (error) => {
        const message = error.code === 1 ? "Location permission was not granted." : "Your location could not be determined.";
        setStatus(message + " You can still call 112 for emergencies.", "error");
        showEmpty("Location not available", message + " Your browser keeps location permission under your control.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  document.querySelectorAll(".service-tab").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".service-tab").forEach(tab => tab.classList.remove("active"));
      button.classList.add("active");
      selectedKind = button.dataset.kind;
      $("#resultsTitle").textContent = titles[selectedKind][0];
      $("#resultsSubtitle").textContent = titles[selectedKind][1];
      if (selectedKind === "ambulance") {
        resultCount.textContent = "112";
        setStatus("For an urgent ambulance or medical emergency, call India's unified emergency number 112.", "info");
        showEmpty("Call emergency services", "ONEAID does not dispatch ambulances or verify live vehicle availability yet. Do not wait for a private booking during an emergency.", "Call 112");
        const callButton = resultsList.querySelector("button");
        callButton?.addEventListener("click", () => { window.location.href = "tel:112"; }, { once: true });
        serviceLayer?.clearLayers();
        return;
      }
      if (userLocation) searchServices();
      else {
        resultCount.textContent = "—";
        setStatus("Share your location to search nearby.", "");
        showEmpty("Find " + titles[selectedKind][0].toLowerCase(), "Allow location access to explore nearby places. Your location is not displayed publicly.");
      }
    });
  });

  $("#locateBtn").addEventListener("click", requestLocation);
  $("#emptyLocateBtn").addEventListener("click", requestLocation);
  $("#recenterBtn").addEventListener("click", () => {
    if (userLocation && map) map.setView([userLocation.lat, userLocation.lon], 14);
    else requestLocation();
  });
  initMap();
})();