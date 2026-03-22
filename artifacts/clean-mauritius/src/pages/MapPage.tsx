import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useListTrashSpots } from "@workspace/api-client-react";
import { Link } from "wouter";
import { PlusCircle, Navigation } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

// Setup custom Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;

const getMarkerIcon = (severity: string, status: string) => {
  let color = '#f59e0b'; // Medium - Orange
  let scale = 1;
  let pulse = false;
  
  if (status === 'cleaned') {
    color = '#10b981'; // Green
    scale = 0.8;
  } else if (severity === 'high') {
    color = '#ef4444'; // Red
    scale = 1.2;
    pulse = true;
  }

  const html = `
    <div style="
      background-color: ${color}; 
      width: ${24 * scale}px; 
      height: ${24 * scale}px; 
      border-radius: 50%; 
      border: 3px solid white; 
      box-shadow: 0 4px 10px rgba(0,0,0,0.4);
      transform: translate(-50%, -50%);
      ${pulse ? 'animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;' : ''}
    "></div>
  `;

  return L.divIcon({
    className: 'custom-leaflet-marker bg-transparent border-0',
    html,
    iconSize: [0, 0], // CSS handles positioning
  });
};

export default function MapPage() {
  const { data: spots, isLoading } = useListTrashSpots();
  // Mauritius rough center bounds
  const center: [number, number] = [-20.25, 57.55];

  return (
    <div className="relative w-full h-full bg-slate-100 flex flex-col">
      {/* Floating Header */}
      <div className="absolute top-4 left-4 right-4 z-[400] md:left-8 md:top-8 md:max-w-md pointer-events-none">
        <div className="bg-card/90 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-white/50 flex items-center justify-between pointer-events-auto">
          <div>
            <h2 className="font-bold text-lg">Active Zones</h2>
            <p className="text-sm text-muted-foreground">
              {isLoading ? "Loading spots..." : `${spots?.filter(s => s.status !== 'cleaned').length || 0} spots need cleaning`}
            </p>
          </div>
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
            <Navigation size={20} />
          </div>
        </div>
      </div>

      {/* Main Map */}
      <div className="flex-1 w-full relative z-0">
        <MapContainer 
          center={center} 
          zoom={10.5} 
          className="w-full h-full" 
          zoomControl={false}
          maxBounds={[[-19.8, 57.1], [-20.6, 58.0]]}
          minZoom={10}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <ZoomControl position="bottomleft" />
          
          {spots?.map(spot => (
            <Marker 
              key={spot.id} 
              position={[spot.latitude, spot.longitude]} 
              icon={getMarkerIcon(spot.severity, spot.status)}
            >
              <Popup>
                <div className="p-0 -m-1">
                  <div className="relative h-40 w-full rounded-t-xl overflow-hidden">
                    <img 
                      src={getImageUrl(spot.imageBeforeUrl)} 
                      className="w-full h-full object-cover" 
                      alt="Trash spot"
                    />
                    <div className="absolute top-2 right-2 bg-black/60 backdrop-blur text-white text-xs font-bold px-2 py-1 rounded-lg uppercase tracking-wider">
                      {spot.severity}
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display font-bold text-lg mb-1">{spot.title || "Reported Trash"}</h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {spot.description || "Help keep our island beautiful by cleaning this up!"}
                    </p>
                    
                    {spot.status !== 'cleaned' ? (
                      <Link href={`/cleanup/${spot.id}`}>
                        <Button className="w-full shadow-none" size="sm">
                          Clean This Up! (+{spot.xpReward || 150} XP)
                        </Button>
                      </Link>
                    ) : (
                      <div className="w-full py-2 bg-green-100 text-green-800 text-center font-bold text-sm rounded-xl border border-green-200">
                        ✨ Already Cleaned!
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Floating Action Button */}
      <div className="absolute bottom-6 right-6 z-[400] md:bottom-10 md:right-10 pointer-events-auto">
        <Link href="/report">
          <button className="group flex items-center justify-center w-16 h-16 bg-primary text-primary-foreground rounded-full shadow-[0_10px_25px_rgba(34,197,94,0.6)] hover:scale-105 active:scale-95 transition-all duration-300">
            <PlusCircle size={32} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </Link>
      </div>
    </div>
  );
}
