import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import React, { useEffect, useRef } from 'react';
import type { InfrastructureIssue } from '../types';
import { CATEGORY_META, STATUS_META } from '../utils/formatters';

interface CityMapWidgetProps {
  centerLat: number;
  centerLng: number;
  zoom?: number;
  issues: InfrastructureIssue[];
  selectedIssueId?: string | null;
  onSelectIssue?: (issue: InfrastructureIssue) => void;
  pickLocationMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
  heightClass?: string;
}

export const CityMapWidget: React.FC<CityMapWidgetProps> = ({
  centerLat,
  centerLng,
  zoom = 12,
  issues,
  selectedIssueId,
  onSelectIssue,
  pickLocationMode = false,
  pickedCoords,
  onPickCoords,
  heightClass = 'h-[480px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    const osmTiles = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }
    );

    osmTiles.addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      pickMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([centerLat, centerLng], zoom, { animate: true });
  }, [centerLat, centerLng, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (pickLocationMode && onPickCoords) {
        onPickCoords({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickLocationMode, onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
    if (pickLocationMode && pickedCoords) {
      pickMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 10,
        color: '#22D3EE',
        weight: 3,
        fillColor: '#06B6D4',
        fillOpacity: 0.45,
      })
        .bindTooltip('Selected report location', { direction: 'top' })
        .addTo(map);
    }
  }, [pickLocationMode, pickedCoords]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const issue of issues) {
      const meta = CATEGORY_META[issue.category];
      const statusMeta = STATUS_META[issue.status];
      const isSelected = issue.id === selectedIssueId;
      const color =
        issue.severity >= 5
          ? '#EF4444'
          : issue.severity === 4
          ? '#F59E0B'
          : meta.accentColor;

      const marker = L.circleMarker([issue.lat, issue.lng], {
        radius: isSelected ? 12 : 7 + issue.severity,
        color: isSelected ? '#FFFFFF' : color,
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: issue.status === 'resolved' ? 0.35 : 0.78,
      });

      const popupHtml = `
        <div style="min-width:210px;font-family:Plus Jakarta Sans,sans-serif;">
          <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">${meta.label} · ${statusMeta.label}</div>
          <div style="font-size:13px;font-weight:600;color:#f8fafc;line-height:1.35;margin-bottom:6px;">${issue.title.replace(/</g, '&lt;')}</div>
          <div style="font-size:11px;color:#cbd5e1;">${issue.wardOrDistrict.replace(/</g, '&lt;')}</div>
          <div style="font-size:11px;color:#22d3ee;margin-top:6px;">Severity ${issue.severity}/5 · Tap marker for Domino</div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onSelectIssue) onSelectIssue(issue);
      });
      marker.addTo(group);
    }
  }, [issues, selectedIssueId, onSelectIssue]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#070B14] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full z-0" />
      {pickLocationMode && (
        <div className="pointer-events-none absolute top-3 right-3 z-[400] rounded-lg border border-cyan-500/40 bg-[#050810]/90 px-3 py-1.5 text-xs font-medium text-cyan-300 backdrop-blur-md">
          Tap anywhere on map to drop report pin
        </div>
      )}
    </div>
  );
};
