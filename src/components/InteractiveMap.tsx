import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { HazardReport, HazardCategory } from '../types';

interface InteractiveMapProps {
  reports: HazardReport[];
  selectedReport?: HazardReport | null;
  onSelectReport?: (report: HazardReport) => void;
  onLocationSelect?: (lat: number, lng: number, addressHint?: string) => void;
  selectableLocation?: boolean;
  center?: [number, number];
  zoom?: number;
  height?: string;
}

const CATEGORY_COLORS: Record<HazardCategory, { bg: string; border: string; text: string }> = {
  ROAD_HAZARD: { bg: '#E8EFF6', border: '#163A5F', text: '#163A5F' },
  FLOODING: { bg: '#E6F2F2', border: '#0F7375', text: '#0F7375' },
  ELECTRICAL_HAZARD: { bg: '#FDF5E6', border: '#D99516', text: '#D99516' },
  STREETLIGHT_DEFECT: { bg: '#F7F1E5', border: '#805500', text: '#805500' },
  WATER_LEAK: { bg: '#E6F2F2', border: '#0F7375', text: '#0B5A5C' },
  FALLEN_DEBRIS: { bg: '#FDECEC', border: '#C62828', text: '#C62828' },
  OTHER: { bg: '#F4F7FA', border: '#64748B', text: '#64748B' },
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  reports,
  selectedReport,
  onSelectReport,
  onLocationSelect,
  selectableLocation = false,
  center = [14.7176, 121.1444], // Default near Montalban Town Center / Rodriguez Municipal Hall
  zoom = 14,
  height = '460px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const tempPinRef = useRef<L.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return; // already initialized

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView(center, zoom);

    // OpenStreetMap standard tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    // Handle click to drop pin if selectableLocation is enabled
    if (selectableLocation && onLocationSelect) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        if (tempPinRef.current) {
          tempPinRef.current.setLatLng(e.latlng);
        } else {
          const pinIcon = L.divIcon({
            className: 'custom-pin',
            html: `
              <div style="background-color: #C62828; width: 28px; height: 28px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 2px solid #ffffff;">
                <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
              </div>
            `,
            iconSize: [28, 28],
            iconAnchor: [14, 28],
          });
          tempPinRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
        }
        onLocationSelect(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Sync markers when reports change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const escapeHtml = (value: string): string =>
      value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    reports.forEach((rep) => {
      const colors = CATEGORY_COLORS[rep.category] || CATEGORY_COLORS.OTHER;
      const isResolved = rep.status === 'Resolved' || rep.status === 'RESOLVED';
      const isInProgress = rep.status === 'In Progress' || rep.status === 'IN_PROGRESS';
      const isUnderReview =
        rep.status === 'Under Review' || rep.status === 'TRIAGED' || rep.status === 'ASSIGNED';

      const statusBadge = isResolved
        ? 'Fixed'
        : isInProgress
        ? 'Working'
        : isUnderReview
        ? 'Review'
        : 'Pending';

      const statusColor = isResolved
        ? '#21865B'
        : isInProgress
        ? '#0F7375'
        : isUnderReview
        ? '#805500'
        : '#D99516';

      const safeTicketShort = escapeHtml(rep.ticketNumber.split('-')[2] || rep.ticketNumber);
      const safeTicket = escapeHtml(rep.ticketNumber);
      const safeCategory = escapeHtml(rep.category.replace(/_/g, ' '));
      const safeTitle = escapeHtml(rep.title);
      const safeLocation = escapeHtml(rep.location.streetOrLandmark);
      const safeStatus = escapeHtml(rep.status.replace(/_/g, ' '));
      const safeSeverity = escapeHtml(rep.severity);

      const icon = L.divIcon({
        className: 'hazard-marker',
        html: `
          <div style="
            background: ${colors.border};
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            padding: 4px 8px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.25);
            border: 2px solid #ffffff;
            white-space: nowrap;
            display: flex;
            align-items: center;
            gap: 4px;
            transform: translate(-50%, -100%);
            cursor: pointer;
          ">
            <span>${safeTicketShort}</span>
            <span style="font-size: 9px; opacity: 0.9; text-transform: uppercase;">· ${statusBadge}</span>
          </div>
        `,
        iconSize: [0, 0],
      });

      const marker = L.marker([rep.location.lat, rep.location.lng], { icon }).addTo(map);

      // Popup Content
      const popupHtml = `
        <div style="font-family: inherit; width: 220px; padding: 12px;">
          <div style="font-size: 10px; font-weight: 700; color: ${colors.text}; text-transform: uppercase; margin-bottom: 2px;">
            ${safeCategory} · ${safeTicket}
          </div>
          <div style="font-size: 13px; font-weight: 600; color: #172B3A; margin-bottom: 4px;">
            ${safeTitle}
          </div>
          <div style="font-size: 11px; color: #64748B; margin-bottom: 8px;">
            📍 ${safeLocation}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #D7E0E8; padding-top: 6px; font-size: 11px;">
            <span style="font-weight: 700; color: ${statusColor}">
              ${safeStatus}
            </span>
            <span style="color: #64748B; font-size: 10px;">${safeSeverity}</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('click', () => {
        if (onSelectReport) {
          onSelectReport(rep);
        }
      });

      markersRef.current.push(marker);
    });
  }, [reports, onSelectReport]);

  // Pan to selected report if updated
  useEffect(() => {
    if (!selectedReport || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo(
      [selectedReport.location.lat, selectedReport.location.lng],
      16,
      { duration: 1.2 }
    );
  }, [selectedReport]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-[#D7E0E8] shadow-xs bg-[#F4F7FA]">
      <div ref={mapContainerRef} style={{ width: '100%', height }} />
      {selectableLocation && (
        <div className="absolute bottom-3 left-3 z-[1000] bg-[#FFFFFF]/95 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-[#D7E0E8] text-xs text-[#172B3A] shadow-sm pointer-events-none">
          Click anywhere on the map to set incident GPS pin
        </div>
      )}
    </div>
  );
};
