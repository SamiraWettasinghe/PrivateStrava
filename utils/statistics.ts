import { LocationPoint, WorkoutStats, Workout } from '@/types/workout';

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Calculate elevation gain from location points
 * Returns elevation gain in meters
 */
export function calculateElevationGain(locations: LocationPoint[]): number {
  let gain = 0;

  for (let i = 1; i < locations.length; i++) {
    const prev = locations[i - 1];
    const curr = locations[i];

    if (prev.altitude !== null && curr.altitude !== null) {
      const diff = curr.altitude - prev.altitude;
      if (diff > 0) {
        gain += diff;
      }
    }
  }

  return gain;
}

/**
 * Calculate total distance from location points
 * Returns distance in meters
 */
export function calculateTotalDistance(locations: LocationPoint[]): number {
  let distance = 0;

  for (let i = 1; i < locations.length; i++) {
    const prev = locations[i - 1];
    const curr = locations[i];
    distance += calculateDistance(
      prev.latitude,
      prev.longitude,
      curr.latitude,
      curr.longitude
    );
  }

  return distance;
}

/**
 * Calculate workout statistics
 */
export function calculateWorkoutStats(workout: Workout): WorkoutStats {
  const distance = workout.distance;
  const duration = workout.duration;
  const averageSpeed = workout.averageSpeed;
  const maxSpeed = workout.maxSpeed;
  const elevationGain = workout.elevationGain;

  // Calculate average pace (min/km)
  const averagePace = duration > 0 && distance > 0
    ? (duration / 60) / (distance / 1000)
    : 0;

  return {
    distance,
    duration,
    averageSpeed,
    maxSpeed,
    elevationGain,
    averagePace,
  };
}

/**
 * Format distance for display
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

/**
 * Format duration for display
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format speed for display
 */
export function formatSpeed(metersPerSecond: number): string {
  const kmPerHour = metersPerSecond * 3.6;
  return `${kmPerHour.toFixed(1)} km/h`;
}

/**
 * Format pace for display
 */
export function formatPace(minutesPerKm: number): string {
  if (!isFinite(minutesPerKm) || minutesPerKm === 0) {
    return '--:--';
  }
  const minutes = Math.floor(minutesPerKm);
  const seconds = Math.floor((minutesPerKm - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')} min/km`;
}

/**
 * Format elevation for display
 */
export function formatElevation(meters: number): string {
  return `${meters.toFixed(0)} m`;
}
