import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import CalendarStrip from 'react-native-calendar-strip';
import { StorageService } from '@/services/storage';
import { Workout } from '@/types/workout';
import { formatDistance, formatDuration } from '@/utils/statistics';
import { Ionicons } from '@expo/vector-icons';

interface DailyActivity {
  date: string;
  workouts: Workout[];
  totalDistance: number;
  totalDuration: number;
  runningCount: number;
  bikingCount: number;
}

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [dailyActivities, setDailyActivities] = useState<Map<string, DailyActivity>>(new Map());
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadWorkouts = async () => {
    try {
      const allWorkouts = await StorageService.getAllWorkouts();
      const finished = allWorkouts.filter(w => w.status === 'finished');
      setWorkouts(finished);

      // Group workouts by day
      const activities = new Map<string, DailyActivity>();

      finished.forEach(workout => {
        const date = new Date(workout.startTime);
        const dateKey = date.toISOString().split('T')[0];

        if (!activities.has(dateKey)) {
          activities.set(dateKey, {
            date: dateKey,
            workouts: [],
            totalDistance: 0,
            totalDuration: 0,
            runningCount: 0,
            bikingCount: 0,
          });
        }

        const activity = activities.get(dateKey)!;
        activity.workouts.push(workout);
        activity.totalDistance += workout.distance;
        activity.totalDuration += workout.duration;

        if (workout.type === 'running') {
          activity.runningCount++;
        } else {
          activity.bikingCount++;
        }
      });

      setDailyActivities(activities);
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

  const getSelectedDateActivity = (): DailyActivity | null => {
    const dateKey = selectedDate.toISOString().split('T')[0];
    return dailyActivities.get(dateKey) || null;
  };

  const getMarkedDates = () => {
    const marked: any[] = [];

    dailyActivities.forEach((activity, dateKey) => {
      marked.push({
        date: new Date(dateKey),
        dots: [
          {
            color: '#4CAF50',
            selectedColor: '#4CAF50',
          },
        ],
      });
    });

    return marked;
  };

  const renderWorkoutItem = (workout: Workout) => {
    const date = new Date(workout.startTime);
    const timeStr = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const pace = workout.duration > 0 && workout.distance > 0
      ? (workout.duration / 60) / (workout.distance / 1000)
      : 0;

    return (
      <TouchableOpacity
        key={workout.id}
        style={styles.workoutCard}
        onPress={() => router.push(`/workout/${workout.id}`)}
      >
        <View style={styles.workoutHeader}>
          <Ionicons
            name={workout.type === 'running' ? 'walk' : 'bicycle'}
            size={24}
            color={workout.type === 'running' ? '#FF6B6B' : '#4ECDC4'}
          />
          <View style={styles.workoutInfo}>
            <Text style={styles.workoutType}>
              {workout.type === 'running' ? 'Running' : 'Biking'}
            </Text>
            <Text style={styles.workoutTime}>{timeStr}</Text>
          </View>
        </View>

        <View style={styles.workoutStats}>
          <View style={styles.miniStat}>
            <Text style={styles.miniStatLabel}>Distance</Text>
            <Text style={styles.miniStatValue}>
              {formatDistance(workout.distance)}
            </Text>
          </View>

          <View style={styles.miniStat}>
            <Text style={styles.miniStatLabel}>Duration</Text>
            <Text style={styles.miniStatValue}>
              {formatDuration(workout.duration)}
            </Text>
          </View>

          <View style={styles.miniStat}>
            <Text style={styles.miniStatLabel}>Elevation</Text>
            <Text style={styles.miniStatValue}>
              {workout.elevationGain.toFixed(0)}m
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderDayActivity = () => {
    const activity = getSelectedDateActivity();

    if (!activity) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={60} color="#ccc" />
          <Text style={styles.emptyText}>No workouts on this day</Text>
        </View>
      );
    }

    return (
      <View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Daily Summary</Text>

          <View style={styles.summaryStats}>
            <View style={styles.summaryStatItem}>
              <Ionicons name="fitness-outline" size={20} color="#666" />
              <Text style={styles.summaryStatValue}>
                {activity.workouts.length} workout{activity.workouts.length !== 1 ? 's' : ''}
              </Text>
            </View>

            <View style={styles.summaryStatItem}>
              <Ionicons name="navigate-outline" size={20} color="#666" />
              <Text style={styles.summaryStatValue}>
                {formatDistance(activity.totalDistance)}
              </Text>
            </View>

            <View style={styles.summaryStatItem}>
              <Ionicons name="time-outline" size={20} color="#666" />
              <Text style={styles.summaryStatValue}>
                {formatDuration(activity.totalDuration)}
              </Text>
            </View>
          </View>

          {activity.runningCount > 0 && (
            <View style={styles.activityTypeRow}>
              <Ionicons name="walk" size={18} color="#FF6B6B" />
              <Text style={styles.activityTypeText}>
                {activity.runningCount} run{activity.runningCount !== 1 ? 's' : ''}
              </Text>
            </View>
          )}

          {activity.bikingCount > 0 && (
            <View style={styles.activityTypeRow}>
              <Ionicons name="bicycle" size={18} color="#4ECDC4" />
              <Text style={styles.activityTypeText}>
                {activity.bikingCount} ride{activity.bikingCount !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.workoutsTitle}>Workouts</Text>
        {activity.workouts.map(workout => renderWorkoutItem(workout))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.calendarContainer}>
        <CalendarStrip
          scrollable
          calendarAnimation={{ type: 'sequence', duration: 30 }}
          daySelectionAnimation={{
            type: 'border',
            duration: 200,
            borderWidth: 1,
            borderHighlightColor: '#007AFF',
          }}
          style={styles.calendar}
          calendarHeaderStyle={styles.calendarHeader}
          calendarColor="#fff"
          dateNumberStyle={styles.dateNumber}
          dateNameStyle={styles.dateName}
          highlightDateNumberStyle={styles.highlightDateNumber}
          highlightDateNameStyle={styles.highlightDateName}
          disabledDateNameStyle={styles.disabledDateName}
          disabledDateNumberStyle={styles.disabledDateNumber}
          iconContainer={{ flex: 0.1 }}
          selectedDate={selectedDate}
          onDateSelected={(date) => setSelectedDate(date.toDate())}
          markedDates={getMarkedDates()}
        />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderDayActivity()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  calendarContainer: {
    backgroundColor: '#fff',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  calendar: {
    height: 100,
    paddingTop: 10,
  },
  calendarHeader: {
    color: '#333',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dateNumber: {
    color: '#333',
    fontSize: 14,
  },
  dateName: {
    color: '#666',
    fontSize: 12,
  },
  highlightDateNumber: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  highlightDateName: {
    color: '#007AFF',
    fontSize: 12,
  },
  disabledDateName: {
    color: '#ccc',
  },
  disabledDateNumber: {
    color: '#ccc',
  },
  content: {
    flex: 1,
    padding: 15,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  summaryStatItem: {
    alignItems: 'center',
  },
  summaryStatValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 5,
  },
  activityTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 4,
  },
  activityTypeText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  workoutsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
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
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutInfo: {
    marginLeft: 12,
    flex: 1,
  },
  workoutType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutTime: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  workoutStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  miniStat: {
    alignItems: 'center',
  },
  miniStatLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
  },
  miniStatValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 15,
  },
});
