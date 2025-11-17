import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import MapView, { Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { LocationTrackingService } from '@/services/locationTracking';
import { StorageService } from '@/services/storage';
import { LocationPoint, WorkoutType } from '@/types/workout';
import { formatDistance, formatDuration, formatSpeed } from '@/utils/statistics';

type TrackingState = 'idle' | 'tracking' | 'paused' | 'finished';

export default function TrackingScreen() {
  const [trackingState, setTrackingState] = useState<TrackingState>('idle');
  const [workoutType, setWorkoutType] = useState<WorkoutType>('running');
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [locations, setLocations] = useState<LocationPoint[]>([]);
  const [hasMovedEnough, setHasMovedEnough] = useState(false);

  const trackingService = useRef(new LocationTrackingService());
  const durationInterval = useRef<NodeJS.Timeout | null>(null);
  const startTime = useRef(0);

  useEffect(() => {
    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, []);

  const startTracking = async () => {
    const hasPermission = await trackingService.current.requestPermissions();

    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Location permission is required to track your workout.'
      );
      return;
    }

    try {
      startTime.current = Date.now();
      setTrackingState('tracking');
      setDistance(0);
      setDuration(0);
      setLocations([]);
      setHasMovedEnough(false);

      await trackingService.current.startTracking(
        workoutType,
        (location) => {
          setLocations(prev => [...prev, location]);
          setHasMovedEnough(trackingService.current.getHasMovedEnough());
        },
        (dist) => {
          setDistance(dist);
        },
        () => {
          setTrackingState('paused');
        }
      );

      // Start duration timer
      durationInterval.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime.current) / 1000);
        setDuration(elapsed);
      }, 1000);
    } catch (error) {
      Alert.alert('Error', 'Failed to start tracking');
      setTrackingState('idle');
    }
  };

  const finishWorkout = async () => {
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
      durationInterval.current = null;
    }

    try {
      const workout = await trackingService.current.stopTracking();

      if (workout) {
        await StorageService.saveWorkout(workout);
        Alert.alert('Success', 'Workout saved successfully!');
      } else {
        Alert.alert(
          'Workout Not Saved',
          'You need to move at least 50 meters to save a workout.'
        );
      }

      setTrackingState('idle');
      setDistance(0);
      setDuration(0);
      setLocations([]);
      setHasMovedEnough(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to save workout');
    }
  };

  const discardWorkout = () => {
    Alert.alert(
      'Discard Workout',
      'Are you sure you want to discard this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            if (durationInterval.current) {
              clearInterval(durationInterval.current);
              durationInterval.current = null;
            }
            await trackingService.current.stopTracking();
            setTrackingState('idle');
            setDistance(0);
            setDuration(0);
            setLocations([]);
            setHasMovedEnough(false);
          },
        },
      ]
    );
  };

  const renderMap = () => {
    if (locations.length === 0) {
      return (
        <View style={styles.mapPlaceholder}>
          <Text style={styles.placeholderText}>Map will appear here</Text>
        </View>
      );
    }

    const coordinates = locations.map(loc => ({
      latitude: loc.latitude,
      longitude: loc.longitude,
    }));

    return (
      <MapView
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        initialRegion={{
          latitude: locations[0].latitude,
          longitude: locations[0].longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation
        followsUserLocation
      >
        {coordinates.length > 1 && (
          <Polyline
            coordinates={coordinates}
            strokeColor={workoutType === 'running' ? '#FF6B6B' : '#4ECDC4'}
            strokeWidth={4}
          />
        )}
      </MapView>
    );
  };

  const renderIdleState = () => (
    <View style={styles.container}>
      <View style={styles.mapContainer}>{renderMap()}</View>

      <View style={styles.controlsContainer}>
        <Text style={styles.title}>Choose Workout Type</Text>

        <View style={styles.workoutTypeContainer}>
          <TouchableOpacity
            style={[
              styles.workoutTypeButton,
              workoutType === 'running' && styles.workoutTypeButtonActive,
            ]}
            onPress={() => setWorkoutType('running')}
          >
            <Text
              style={[
                styles.workoutTypeText,
                workoutType === 'running' && styles.workoutTypeTextActive,
              ]}
            >
              Running
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.workoutTypeButton,
              workoutType === 'biking' && styles.workoutTypeButtonActive,
            ]}
            onPress={() => setWorkoutType('biking')}
          >
            <Text
              style={[
                styles.workoutTypeText,
                workoutType === 'biking' && styles.workoutTypeTextActive,
              ]}
            >
              Biking
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.startButton} onPress={startTracking}>
          <Text style={styles.startButtonText}>Start Workout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTrackingState = () => (
    <View style={styles.container}>
      <View style={styles.mapContainer}>{renderMap()}</View>

      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Distance</Text>
          <Text style={styles.statValue}>{formatDistance(distance)}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Duration</Text>
          <Text style={styles.statValue}>{formatDuration(duration)}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Type</Text>
          <Text style={styles.statValue}>
            {workoutType === 'running' ? 'Running' : 'Biking'}
          </Text>
        </View>
      </View>

      {!hasMovedEnough && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            Move at least 50m to start tracking
          </Text>
        </View>
      )}

      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={styles.discardButton}
          onPress={discardWorkout}
        >
          <Text style={styles.discardButtonText}>Discard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPausedState = () => (
    <View style={styles.container}>
      <View style={styles.mapContainer}>{renderMap()}</View>

      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Distance</Text>
          <Text style={styles.statValue}>{formatDistance(distance)}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Duration</Text>
          <Text style={styles.statValue}>{formatDuration(duration)}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Type</Text>
          <Text style={styles.statValue}>
            {workoutType === 'running' ? 'Running' : 'Biking'}
          </Text>
        </View>
      </View>

      <View style={styles.pausedContainer}>
        <Text style={styles.pausedText}>
          Activity paused - no movement detected for 30s
        </Text>
        <Text style={styles.pausedSubtext}>
          Press Finish to save your workout
        </Text>
      </View>

      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={styles.discardButton}
          onPress={discardWorkout}
        >
          <Text style={styles.discardButtonText}>Discard</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.finishButton} onPress={finishWorkout}>
          <Text style={styles.finishButtonText}>Finish</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (trackingState === 'idle') {
    return renderIdleState();
  } else if (trackingState === 'tracking') {
    return renderTrackingState();
  } else if (trackingState === 'paused') {
    return renderPausedState();
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
  },
  controlsContainer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  workoutTypeContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  workoutTypeButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  workoutTypeButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  workoutTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  workoutTypeTextActive: {
    color: '#fff',
  },
  startButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  warningContainer: {
    padding: 15,
    backgroundColor: '#FFF3CD',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE69C',
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
  },
  pausedContainer: {
    padding: 20,
    backgroundColor: '#E3F2FD',
    borderBottomWidth: 1,
    borderBottomColor: '#90CAF9',
  },
  pausedText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1565C0',
    textAlign: 'center',
    marginBottom: 5,
  },
  pausedSubtext: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
  },
  discardButton: {
    backgroundColor: '#FF5252',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  discardButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  finishButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
