export type WorkoutType = 'running' | 'biking';

export interface LocationPoint {
  latitude: number;
  longitude: number;
  altitude: number | null;
  timestamp: number;
  heading: number | null;
  speed: number | null;
}

export interface Workout {
  id: string;
  type: WorkoutType;
  startTime: number;
  endTime: number | null;
  locations: LocationPoint[];
  status: 'active' | 'paused' | 'finished';
  distance: number; // in meters
  duration: number; // in seconds
  averageSpeed: number; // in m/s
  maxSpeed: number; // in m/s
  elevationGain: number; // in meters
}

export interface WorkoutStats {
  distance: number;
  duration: number;
  averageSpeed: number;
  maxSpeed: number;
  elevationGain: number;
  averagePace: number; // min/km
}
