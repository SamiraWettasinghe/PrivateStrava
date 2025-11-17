import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { StorageService } from '@/services/storage';
import { Workout } from '@/types/workout';
import {
  formatDistance,
  formatDuration,
  formatSpeed,
  formatPace,
  formatElevation,
} from '@/utils/statistics';
import { Ionicons } from '@expo/vector-icons';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [workout, setWorkout] = useState<Workout | null>(null);

  useEffect(() => {
    loadWorkout();
  }, [id]);

  const loadWorkout = async () => {
    if (!id) return;

    try {
      const data = await StorageService.getWorkout(id);
      setWorkout(data);
    } catch (error) {
      console.error('Error loading workout:', error);
      Alert.alert('Error', 'Failed to load workout details');
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Workout',
      'Are you sure you want to delete this workout? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (workout) {
                await StorageService.deleteWorkout(workout.id);
                router.back();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete workout');
            }
          },
        },
      ]
    );
  };

  if (!workout) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const date = new Date(workout.startTime);
  const dateStr = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const pace = workout.duration > 0 && workout.distance > 0
    ? (workout.duration / 60) / (workout.distance / 1000)
    : 0;

  const coordinates = workout.locations.map(loc => ({
    latitude: loc.latitude,
    longitude: loc.longitude,
  }));

  const startPoint = workout.locations[0];
  const endPoint = workout.locations[workout.locations.length - 1];

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons
              name={workout.type === 'running' ? 'walk' : 'bicycle'}
              size={32}
              color={workout.type === 'running' ? '#FF6B6B' : '#4ECDC4'}
            />
            <View style={styles.headerInfo}>
              <Text style={styles.workoutType}>
                {workout.type === 'running' ? 'Running' : 'Biking'}
              </Text>
              <Text style={styles.workoutDate}>{dateStr}</Text>
              <Text style={styles.workoutTime}>{timeStr}</Text>
            </View>
          </View>

          <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
            <Ionicons name="trash-outline" size={24} color="#FF5252" />
          </TouchableOpacity>
        </View>

        <View style={styles.mapContainer}>
          {coordinates.length > 0 && (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: startPoint.latitude,
                longitude: startPoint.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
            >
              <Polyline
                coordinates={coordinates}
                strokeColor={workout.type === 'running' ? '#FF6B6B' : '#4ECDC4'}
                strokeWidth={4}
              />
              <Marker
                coordinate={{
                  latitude: startPoint.latitude,
                  longitude: startPoint.longitude,
                }}
                title="Start"
                pinColor="green"
              />
              <Marker
                coordinate={{
                  latitude: endPoint.latitude,
                  longitude: endPoint.longitude,
                }}
                title="End"
                pinColor="red"
              />
            </MapView>
          )}
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Summary</Text>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="navigate-outline" size={24} color="#4CAF50" />
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>
                {formatDistance(workout.distance)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="time-outline" size={24} color="#2196F3" />
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>
                {formatDuration(workout.duration)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="speedometer-outline" size={24} color="#FF9800" />
              <Text style={styles.statLabel}>Avg Speed</Text>
              <Text style={styles.statValue}>
                {formatSpeed(workout.averageSpeed)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="flash-outline" size={24} color="#E91E63" />
              <Text style={styles.statLabel}>Max Speed</Text>
              <Text style={styles.statValue}>
                {formatSpeed(workout.maxSpeed)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="timer-outline" size={24} color="#9C27B0" />
              <Text style={styles.statLabel}>Avg Pace</Text>
              <Text style={styles.statValue}>{formatPace(pace)}</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="trending-up-outline" size={24} color="#607D8B" />
              <Text style={styles.statLabel}>Elevation</Text>
              <Text style={styles.statValue}>
                {formatElevation(workout.elevationGain)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <Text style={styles.sectionTitle}>Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Points:</Text>
            <Text style={styles.detailValue}>{workout.locations.length}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Workout ID:</Text>
            <Text style={styles.detailValue}>{workout.id}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerInfo: {
    marginLeft: 15,
    flex: 1,
  },
  workoutType: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  workoutTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  deleteButton: {
    padding: 8,
  },
  mapContainer: {
    height: 300,
    backgroundColor: '#fff',
  },
  map: {
    flex: 1,
  },
  statsContainer: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  statCard: {
    width: '33.333%',
    padding: 15,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 8,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  detailsContainer: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
});
