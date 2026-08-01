import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, MapPin, ArrowLeft, Clock, Compass, Trash2, Flag, Navigation } from 'lucide-react';
import { LocationRecord } from '../types';

interface LocationHistoryProps {
  records: LocationRecord[];
  onDelete: (id: string) => Promise<void>;
  onBack: () => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

// Haversine straight-line distance fallback formula
function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // distance in km
}

interface RouteSegmentProps {
  lat1: number;
  lon1: number;
  lat2: number;
  lon2: number;
  distance: string;
  duration: string | null;
  loading: boolean;
}

function RouteSegment({ lat1, lon1, lat2, lon2, distance, duration, loading }: RouteSegmentProps) {
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat1},${lon1}&destination=${lat2},${lon2}`;

  return (
    <div className="relative pl-3 my-4 py-1.5 -ml-1 border-l-2 border-indigo-200/50 dark:border-indigo-900/40">
      <div className="inline-flex items-center gap-2.5 flex-wrap bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/40 rounded-xl px-3 py-1.5 text-xs text-indigo-700 dark:text-indigo-350 font-bold shadow-xs">
        {loading ? (
          <span className="flex items-center gap-1.5 animate-pulse text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
            Calculating best route distance...
          </span>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-indigo-500 rotate-90" />
              <span>Route: {distance}</span>
            </span>
            {duration && (
              <>
                <span className="text-indigo-300 dark:text-indigo-800">•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Est. Drive: {duration}</span>
                </span>
              </>
            )}
            <span className="text-indigo-300 dark:text-indigo-800">•</span>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-200 underline font-black flex items-center gap-0.5 ml-0.5"
            >
              Directions
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export default function LocationHistory({ records, onDelete, onBack, showToast }: LocationHistoryProps) {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Segment route details (distance in meters, duration in seconds)
  const [segmentDetails, setSegmentDetails] = useState<Record<string, { distance: number; duration: number }>>({});
  const [loadingDistances, setLoadingDistances] = useState(false);

  // Filter logs for selected date (chronological: start point to end point)
  const filteredLogs = React.useMemo(() => {
    return records
      .filter((log) => {
        const logDateStr = new Date(log.timestamp).toISOString().split('T')[0];
        return logDateStr === selectedDate;
      })
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [records, selectedDate]);

  useEffect(() => {
    if (filteredLogs.length < 2) {
      setSegmentDetails({});
      return;
    }

    let active = true;
    const fetchAllRoutes = async () => {
      setLoadingDistances(true);
      const newDetails: Record<string, { distance: number; duration: number }> = {};

      const promises = [];
      for (let i = 1; i < filteredLogs.length; i++) {
        const p1 = filteredLogs[i - 1];
        const p2 = filteredLogs[i];
        const key = `${p1.id}-${p2.id}`;

        promises.push(
          (async () => {
            try {
              const response = await fetch(
                `https://router.project-osrm.org/route/v1/driving/${p1.longitude},${p1.latitude};${p2.longitude},${p2.latitude}?overview=false`
              );
              if (!response.ok) throw new Error('OSRM query failed');
              const data = await response.json();
              if (data.routes && data.routes.length > 0) {
                newDetails[key] = {
                  distance: data.routes[0].distance, // meters
                  duration: data.routes[0].duration, // seconds
                };
              } else {
                throw new Error('No routes returned');
              }
            } catch (err) {
              // Local Haversine fallback (meters)
              const dist = calculateHaversineDistance(p1.latitude, p1.longitude, p2.latitude, p2.longitude) * 1000;
              // Assume 30 km/h average speed in urban driving (8.33 m/s)
              const dur = dist / 8.33;
              newDetails[key] = {
                distance: dist,
                duration: dur,
              };
            }
          })()
        );
      }

      await Promise.all(promises);

      if (active) {
        setSegmentDetails(newDetails);
        setLoadingDistances(false);
      }
    };

    fetchAllRoutes();

    return () => {
      active = false;
    };
  }, [filteredLogs]);

  // Sum all segment distances
  const totalDistanceMeters = React.useMemo(() => {
    return Object.values(segmentDetails).reduce((sum, item) => sum + item.distance, 0);
  }, [segmentDetails]);

  // Sum all segment travel times
  const totalDurationSeconds = React.useMemo(() => {
    return Object.values(segmentDetails).reduce((sum, item) => sum + item.duration, 0);
  }, [segmentDetails]);

  const handlePrevDay = () => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() - 1);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + 1);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleDeleteLog = async (id: string) => {
    if (window.confirm('Delete this location check-in record?')) {
      try {
        await onDelete(id);
        showToast('Check-in record deleted', 'success');
      } catch (err) {
        showToast('Failed to delete check-in record', 'error');
      }
    }
  };

  const formatTotalDistance = () => {
    const km = totalDistanceMeters / 1000;
    return km < 1 ? `${Math.round(totalDistanceMeters)} m` : `${km.toFixed(2)} km`;
  };

  const formatTotalDuration = () => {
    const mins = Math.round(totalDurationSeconds / 60);
    return mins < 60 ? `${mins} mins` : `${Math.floor(mins / 60)} hr ${mins % 60} mins`;
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-slate-100">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-100 dark:border-gray-800 shadow-sm">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title="Go to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">GPS Route Tracking</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Chronological checklist of tracked stops for the day.</p>
          </div>
        </div>

        {/* Date Selector Navigation */}
        <div className="flex items-center space-x-1">
          <button
            onClick={handlePrevDay}
            className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-gray-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="relative">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold bg-white dark:bg-gray-900 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-600"
            />
          </div>
          <button
            onClick={handleNextDay}
            className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-gray-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summed Kilometers / Distance Panel (Active only when there are segments) */}
      {filteredLogs.length >= 2 && (
        <div className="bg-indigo-600 dark:bg-indigo-950 text-white rounded-3xl p-6 shadow-md shadow-indigo-600/10 border border-indigo-500/25 dark:border-indigo-900/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-black tracking-wider text-indigo-200 dark:text-indigo-300">
              Total Route Distance (Today)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black tracking-tight">
                {loadingDistances ? 'Calculating...' : formatTotalDistance()}
              </span>
            </div>
            <p className="text-xs text-indigo-100/80 dark:text-indigo-200/80 font-medium">
              Sum of shortest driving distances from start to end waypoints.
            </p>
          </div>
          {!loadingDistances && totalDurationSeconds > 0 && (
            <div className="sm:text-right space-y-1">
              <span className="text-[10px] uppercase font-black tracking-wider text-indigo-200 dark:text-indigo-300 block">
                Total Est. Drive Time
              </span>
              <span className="text-2xl font-black tracking-tight">
                {formatTotalDuration()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Main timeline tracker */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-100 dark:border-gray-800 shadow-md p-6 sm:p-8">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-16 text-slate-400 dark:text-slate-500 space-y-3 bg-white dark:bg-gray-900">
            <div className="w-16 h-16 bg-slate-50 dark:bg-gray-950 border border-slate-100 dark:border-gray-800/80 text-slate-300 dark:text-slate-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <MapPin className="w-8 h-8" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No route check-ins filed on this date.</p>
              <p className="text-xs max-w-xs mx-auto mt-1 text-slate-400">
                Select another date or use the "Get Current Location" or "Search" button on the Dashboard.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-8 border-l border-slate-200/80 dark:border-gray-800 py-2 ml-3">
            {filteredLogs.map((log, index) => {
              const isFirst = index === 0;
              const isLast = index === filteredLogs.length - 1;
              const formattedTime = new Date(log.timestamp).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              });

              return (
                <React.Fragment key={log.id}>
                  {index > 0 && (() => {
                    const p1 = filteredLogs[index - 1];
                    const p2 = log;
                    const key = `${p1.id}-${p2.id}`;
                    const details = segmentDetails[key];
                    const distanceStr = details
                      ? details.distance / 1000 < 1
                        ? `${Math.round(details.distance)} m`
                        : `${(details.distance / 1000).toFixed(2)} km`
                      : '';
                    const durationStr = details
                      ? Math.round(details.duration / 60) < 65
                        ? `${Math.round(details.duration / 60)} mins`
                        : `${Math.floor(details.duration / 3600)} hr ${Math.round((details.duration % 3600) / 60)} mins`
                      : null;

                    return (
                      <RouteSegment
                        lat1={p1.latitude}
                        lon1={p1.longitude}
                        lat2={p2.latitude}
                        lon2={p2.longitude}
                        distance={distanceStr}
                        duration={durationStr}
                        loading={loadingDistances || !details}
                      />
                    );
                  })()}
                  <div className="relative">
                    {/* Timeline indicator node */}
                    <span className="absolute -left-[35px] sm:-left-[43px] top-1 z-10 flex items-center justify-center">
                      {isFirst ? (
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md ring-4 ring-emerald-100 dark:ring-emerald-950/40">
                          <MapPin className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                      ) : isLast ? (
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md ring-4 ring-rose-100 dark:ring-rose-950/40">
                          <Flag className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white dark:bg-gray-900 border-4 border-indigo-600 dark:border-indigo-500 shadow-sm"></div>
                      )}
                    </span>

                    {/* Card Container */}
                    <div className="bg-slate-50/50 dark:bg-gray-950/40 border border-slate-100 dark:border-gray-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-sm dark:hover:shadow-black/20 transition-all duration-200 mb-2">
                      <div className="space-y-1.5 min-w-0">
                        {/* Badge indicator */}
                        <div className="flex items-center space-x-2">
                          <span
                            className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${isFirst
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-350 border border-emerald-100 dark:border-emerald-900/30'
                              : isLast
                                ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-350 border border-rose-100 dark:border-rose-900/30'
                                : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-350 border border-indigo-100 dark:border-indigo-900/30'
                              }`}
                          >
                            {isFirst
                              ? 'Start Point'
                              : isLast
                                ? 'Final Destination'
                                : `Waypoint #${index}`}
                          </span>
                          <div className="flex items-center space-x-1 text-[10px] text-slate-400 dark:text-slate-500 font-bold">
                            <Clock className="w-3 h-3" />
                            <span>{formattedTime}</span>
                          </div>
                        </div>

                        {/* Area Address details */}
                        <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white leading-snug">
                          {log.areaName}
                        </h4>

                        {/* Coordinate string details */}
                        <div className="flex items-center space-x-1.5 text-xs text-slate-400 dark:text-slate-500 font-bold">
                          <Compass className="w-3.5 h-3.5 text-slate-350 dark:text-slate-600" />
                          <span>Lat: {log.latitude.toFixed(6)}</span>
                          <span>•</span>
                          <span>Lon: {log.longitude.toFixed(6)}</span>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="flex items-center space-x-2 self-end sm:self-auto shrink-0">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${log.latitude},${log.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 transition-all border border-indigo-100/50 dark:border-indigo-900/30 shadow-sm"
                          title="Open coordinates in Google Maps"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Maps</span>
                        </a>
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-2 text-slate-300 hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400 rounded-xl hover:bg-white dark:hover:bg-gray-800 hover:border-rose-100 hover:shadow-xs border border-transparent transition-all"
                          title="Remove check-in"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
