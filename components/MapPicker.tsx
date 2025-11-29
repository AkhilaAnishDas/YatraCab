import React, { useEffect, useRef } from 'react';
import { Location } from '../types';

declare global {
  interface Window {
    L: any;
  }
}

interface MapPickerProps {
  pickup: Location | null;
  dropoff: Location | null;
}

const MapPicker: React.FC<MapPickerProps> = ({ pickup, dropoff }) => {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

  useEffect(() => {
    if (!window.L || !mapContainerRef.current) return;

    if (!mapRef.current) {
      // Initialize map centered on India
      mapRef.current = window.L.map(mapContainerRef.current, {
        zoomControl: false // Cleaner look
      }).setView([20.5937, 78.9629], 5);

      // Dark Matter Tiles
      window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(mapRef.current);
    }

    // Clear existing markers
    markersRef.current.forEach(marker => mapRef.current.removeLayer(marker));
    markersRef.current = [];

    // Clear existing polyline
    if (polylineRef.current) {
      mapRef.current.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }

    const bounds: any[] = [];

    // Add Pickup Marker
    if (pickup) {
      const icon = window.L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #22c55e; width: 14px; height: 14px; border-radius: 50%; box-shadow: 0 0 15px #22c55e; border: 2px solid white;"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      const marker = window.L.marker([pickup.x, pickup.y], { icon }).addTo(mapRef.current)
        .bindPopup(`<b>Pickup:</b> ${pickup.name}`);
      markersRef.current.push(marker);
      bounds.push([pickup.x, pickup.y]);
    }

    // Add Dropoff Marker
    if (dropoff) {
      const icon = window.L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #ef4444; width: 14px; height: 14px; border-radius: 50%; box-shadow: 0 0 15px #ef4444; border: 2px solid white;"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      const marker = window.L.marker([dropoff.x, dropoff.y], { icon }).addTo(mapRef.current)
        .bindPopup(`<b>Dropoff:</b> ${dropoff.name}`);
      markersRef.current.push(marker);
      bounds.push([dropoff.x, dropoff.y]);
    }

    // Fetch and Draw Real Driving Route if both points exist
    if (pickup && dropoff) {
      const fetchRoute = async () => {
        try {
          // OSRM Public Routing API (Driving profile)
          const response = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${pickup.y},${pickup.x};${dropoff.y},${dropoff.x}?overview=full&geometries=geojson`
          );
          const data = await response.json();

          if (data.routes && data.routes.length > 0) {
            const routeCoordinates = data.routes[0].geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]]);
            
            // Draw real road path
            polylineRef.current = window.L.polyline(routeCoordinates, {
              color: '#f59e0b', // Yellow
              weight: 4,
              opacity: 0.9,
              lineJoin: 'round'
            }).addTo(mapRef.current);

            // Fit bounds to show entire route
            mapRef.current.fitBounds(polylineRef.current.getBounds(), { padding: [50, 50] });
          } else {
            // Fallback to straight line if OSRM fails
            drawStraightLine();
          }
        } catch (error) {
          console.error("Routing failed, falling back to straight line", error);
          drawStraightLine();
        }
      };

      const drawStraightLine = () => {
        polylineRef.current = window.L.polyline([
          [pickup.x, pickup.y],
          [dropoff.x, dropoff.y]
        ], {
          color: '#f59e0b',
          weight: 3,
          opacity: 0.6,
          dashArray: '10, 10'
        }).addTo(mapRef.current);
        
        const group = new window.L.featureGroup(markersRef.current);
        mapRef.current.fitBounds(group.getBounds(), { padding: [50, 50] });
      };

      fetchRoute();
    } else if (bounds.length > 0) {
      // Just fit bounds to the single marker if only one exists
      const group = new window.L.featureGroup(markersRef.current);
      mapRef.current.fitBounds(group.getBounds(), { padding: [100, 100], maxZoom: 12 });
    } else {
       // Reset to India view if empty
       mapRef.current.flyTo([20.5937, 78.9629], 5, { duration: 1.5 });
    }

  }, [pickup, dropoff]);

  return (
    <div className="w-full h-72 md:h-96 rounded-xl overflow-hidden silver-border shadow-2xl relative z-0 mt-6">
      <div ref={mapContainerRef} className="w-full h-full bg-slate-900" />
      <div className="absolute bottom-2 right-2 text-[10px] text-gray-400 bg-black/70 px-2 py-1 rounded z-[400] backdrop-blur-sm border border-gray-700">
        Live Traffic & Routes
      </div>
    </div>
  );
};

export default MapPicker;