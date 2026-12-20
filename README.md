# ONEAID

**One Platform. Help Within Reach.**

ONEAID is an emergency-service discovery experience designed to help people find nearby hospitals, police stations and fire services, while keeping India's unified emergency number (112) immediately accessible.

## Current foundation

- Responsive public website and service directory interface.
- Direct emergency call link to **112**.
- Optional browser geolocation; location is requested only after the visitor chooses to use it.
- Nearby hospital, police-station and fire-station discovery using OpenStreetMap community data via the Overpass API.
- Map display using Leaflet and OpenStreetMap tiles.
- Directions links and phone links when a listing contains a phone number.
- Explicit notice that listings may be incomplete or outdated.
- Ambulance category currently directs urgent cases to 112; it does not claim to dispatch or confirm live vehicles.

## Run locally

This first milestone is a static frontend and requires no build step.

1. Clone the repository.
2. Open the project folder in a terminal.
3. Start any local static web server, for example:

   \`\`\`bash
   python -m http.server 8000
   \`\`\`

4. Visit \`http://localhost:8000\`.

Geolocation generally requires HTTPS or localhost. The map uses external OpenStreetMap services and Leaflet from a CDN, so an internet connection is required.

## Data and safety notes

- **112** is India's unified emergency response number. The emergency call link is available without login.
- OpenStreetMap data is community-maintained. It is not a government dispatch feed, and a map result is not proof that a facility is open, staffed or available.
- Call a facility to confirm details before travelling.
- If someone is in immediate danger or needs urgent medical assistance, call **112** first. Do not wait for this directory or an online booking.
- ONEAID does not currently dispatch ambulances, connect to police/fire control rooms, provide verified real-time vehicle tracking, or process payments.
- Do not add real patient information, medical records, identity documents or payment credentials to this static frontend.

## Next engineering milestones

1. Establish a production application framework and secure backend.
2. Create provider onboarding and manual verification workflows.
3. Add an admin-managed, source-attributed facility directory with review dates.
4. Build ambulance partner availability and booking only after operator agreements and operational verification.
5. Integrate an eligible payment provider after legal, tax and settlement review.
6. Add authentication, audit logging, abuse prevention, privacy controls, monitoring and backups.
7. Pilot in a limited geography, validate every operational claim, then expand region by region.

## External services

- [112 India](https://112.gov.in/)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [Overpass API](https://overpass-api.de/)
- [Leaflet](https://leafletjs.com/)

## Status

This branch is the initial public-facing frontend foundation, not a production emergency dispatch system. Backend, provider verification, payments, and dispatch integrations are not implemented.
