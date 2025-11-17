import * as Location from 'expo-location';
import { LocationPoint, Workout, WorkoutType } from '@/types/workout';
import { calculateDistance, calculateElevationGain } from '@/utils/statistics';

const MOVEMENT_THRESHOLD = 50; // meters
const INACTIVITY_TIMEOUT = 30000; // 30 seconds in milliseconds
const UPDATE_INTERVAL = 1000; // 1 second
const UPDATE_DISTANCE = 5; // 5 meters

export class LocationTrackingService {
  private subscription: Location.LocationSubscription | null = null;
  private locations: LocationPoint[] = [];
  private startTime: number = 0;
  private totalDistance: number = 0;
  private lastMovementTime: number = 0;
  private inactivityTimer: NodeJS.Timeout | null = null;
  private hasMovedEnough: boolean = false;
  private workoutId: string = '';
  private workoutType: WorkoutType = 'running';
  private isPaused: boolean = false;

  private onLocationUpdate?: (location: LocationPoint) => void;
  private onDistanceUpdate?: (distance: number) => void;
  private onAutoPause?: () => void;

  async requestPermissions(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

      if (foregroundStatus !== 'granted') {
        return false;
      }

      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();

      return backgroundStatus === 'granted';
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  async startTracking(
    workoutType: WorkoutType,
    onLocationUpdate?: (location: LocationPoint) => void,
    onDistanceUpdate?: (distance: number) => void,
    onAutoPause?: () => void
  ): Promise<string> {
    this.workoutType = workoutType;
    this.onLocationUpdate = onLocationUpdate;
    this.onDistanceUpdate = onDistanceUpdate;
    this.onAutoPause = onAutoPause;

    this.workoutId = `workout_${Date.now()}`;
    this.startTime = Date.now();
    this.locations = [];
    this.totalDistance = 0;
    this.hasMovedEnough = false;
    this.isPaused = false;
    this.lastMovementTime = Date.now();

    try {
      this.subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: UPDATE_INTERVAL,
          distanceInterval: UPDATE_DISTANCE,
        },
        (location) => {
          this.handleLocationUpdate(location);
        }
      );

      return this.workoutId;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      throw error;
    }
  }

  private handleLocationUpdate(location: Location.LocationObject) {
    if (this.isPaused) return;

    const point: LocationPoint = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      altitude: location.coords.altitude,
      timestamp: location.timestamp,
      heading: location.coords.heading,
      speed: location.coords.speed,
    };

    // Add location to array
    this.locations.push(point);

    // Calculate distance from start if we haven't moved enough yet
    if (!this.hasMovedEnough && this.locations.length > 0) {
      const distanceFromStart = calculateDistance(
        this.locations[0].latitude,
        this.locations[0].longitude,
        point.latitude,
        point.longitude
      );

      if (distanceFromStart >= MOVEMENT_THRESHOLD) {
        this.hasMovedEnough = true;
      }
    }

    // Calculate distance if we have moved enough
    if (this.hasMovedEnough && this.locations.length > 1) {
      const prevLocation = this.locations[this.locations.length - 2];
      const distance = calculateDistance(
        prevLocation.latitude,
        prevLocation.longitude,
        point.latitude,
        point.longitude
      );

      this.totalDistance += distance;

      if (this.onDistanceUpdate) {
        this.onDistanceUpdate(this.totalDistance);
      }

      // Check for movement
      if (distance > 1) { // More than 1 meter
        this.lastMovementTime = Date.now();
        this.resetInactivityTimer();
      }
    }

    // Call location update callback
    if (this.onLocationUpdate) {
      this.onLocationUpdate(point);
    }

    // Start inactivity timer if we've moved enough
    if (this.hasMovedEnough && !this.inactivityTimer) {
      this.resetInactivityTimer();
    }
  }

  private resetInactivityTimer() {
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
    }

    this.inactivityTimer = setTimeout(() => {
      if (!this.isPaused && this.hasMovedEnough) {
        this.isPaused = true;
        if (this.onAutoPause) {
          this.onAutoPause();
        }
      }
    }, INACTIVITY_TIMEOUT);
  }

  async stopTracking(): Promise<Workout | null> {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }

    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }

    if (!this.hasMovedEnough) {
      return null;
    }

    const endTime = Date.now();
    const duration = Math.floor((endTime - this.startTime) / 1000); // in seconds

    // Calculate statistics
    const speeds = this.locations
      .map(loc => loc.speed)
      .filter((speed): speed is number => speed !== null && speed > 0);

    const averageSpeed = speeds.length > 0
      ? speeds.reduce((a, b) => a + b, 0) / speeds.length
      : 0;

    const maxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;

    const elevationGain = calculateElevationGain(this.locations);

    const workout: Workout = {
      id: this.workoutId,
      type: this.workoutType,
      startTime: this.startTime,
      endTime: endTime,
      locations: this.locations,
      status: 'finished',
      distance: this.totalDistance,
      duration: duration,
      averageSpeed: averageSpeed,
      maxSpeed: maxSpeed,
      elevationGain: elevationGain,
    };

    return workout;
  }

  getHasMovedEnough(): boolean {
    return this.hasMovedEnough;
  }

  getCurrentDistance(): number {
    return this.totalDistance;
  }

  getCurrentLocations(): LocationPoint[] {
    return this.locations;
  }

  isPausedState(): boolean {
    return this.isPaused;
  }
}
