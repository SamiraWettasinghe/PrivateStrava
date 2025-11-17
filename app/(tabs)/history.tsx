import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { StorageService } from '@/services/storage';
import { Workout } from '@/types/workout';
import { formatDistance, formatDuration, formatPace } from '@/utils/statistics';
import { Ionicons } from '@expo/vector-icons';

export default function HistoryScreen() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadWorkouts = async () => {
    try {
      const allWorkouts = await StorageService.getAllWorkouts();
      // Sort by date, newest first
      const sorted = allWorkouts
        .filter(w => w.status === 'finished')
        .sort((a, b) => b.startTime - a.startTime);
      setWorkouts(sorted);
    } catch (error) {
      console.error('Error loading workouts:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadWorkouts();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkouts();
    setRefreshing(false);
  };

  const handleDeleteWorkout = (workout: Workout) => {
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
              await StorageService.deleteWorkout(workout.id);
              await loadWorkouts();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete workout');
            }
          },
        },
      ]
    );
  };

  const renderWorkoutItem = ({ item }: { item: Workout }) => {
    const date = new Date(item.startTime);
    const dateStr = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timeStr = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const pace = item.duration > 0 && item.distance > 0
      ? (item.duration / 60) / (item.distance / 1000)
      : 0;

    return (
      <TouchableOpacity
        style={styles.workoutCard}
        onPress={() => router.push(`/workout/${item.id}`)}
      >
        <View style={styles.workoutHeader}>
          <View style={styles.workoutTypeContainer}>
            <Ionicons
              name={item.type === 'running' ? 'walk' : 'bicycle'}
              size={24}
              color={item.type === 'running' ? '#FF6B6B' : '#4ECDC4'}
            />
            <View style={styles.workoutInfo}>
              <Text style={styles.workoutType}>
                {item.type === 'running' ? 'Running' : 'Biking'}
              </Text>
              <Text style={styles.workoutDate}>{dateStr} at {timeStr}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => handleDeleteWorkout(item)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash-outline" size={20} color="#FF5252" />
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Distance</Text>
            <Text style={styles.statValue}>{formatDistance(item.distance)}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Duration</Text>
            <Text style={styles.statValue}>{formatDuration(item.duration)}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Pace</Text>
            <Text style={styles.statValue}>{formatPace(pace)}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Elevation</Text>
            <Text style={styles.statValue}>
              {item.elevationGain.toFixed(0)}m
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="fitness-outline" size={80} color="#ccc" />
      <Text style={styles.emptyTitle}>No Workouts Yet</Text>
      <Text style={styles.emptyText}>
        Start tracking your activities to see them here
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={workouts}
        renderItem={renderWorkoutItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          workouts.length === 0 ? styles.emptyList : styles.list
        }
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  list: {
    padding: 15,
  },
  emptyList: {
    flex: 1,
  },
  workoutCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  workoutTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  workoutInfo: {
    marginLeft: 12,
    flex: 1,
  },
  workoutType: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  deleteButton: {
    padding: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
