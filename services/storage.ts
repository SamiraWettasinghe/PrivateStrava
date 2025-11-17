import AsyncStorage from '@react-native-async-storage/async-storage';
import { Workout } from '@/types/workout';

const WORKOUTS_KEY = '@workouts';

export const StorageService = {
  async saveWorkout(workout: Workout): Promise<void> {
    try {
      const workouts = await this.getAllWorkouts();
      const existingIndex = workouts.findIndex(w => w.id === workout.id);

      if (existingIndex >= 0) {
        workouts[existingIndex] = workout;
      } else {
        workouts.push(workout);
      }

      await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(workouts));
    } catch (error) {
      console.error('Error saving workout:', error);
      throw error;
    }
  },

  async getAllWorkouts(): Promise<Workout[]> {
    try {
      const data = await AsyncStorage.getItem(WORKOUTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting workouts:', error);
      return [];
    }
  },

  async getWorkout(id: string): Promise<Workout | null> {
    try {
      const workouts = await this.getAllWorkouts();
      return workouts.find(w => w.id === id) || null;
    } catch (error) {
      console.error('Error getting workout:', error);
      return null;
    }
  },

  async deleteWorkout(id: string): Promise<void> {
    try {
      const workouts = await this.getAllWorkouts();
      const filtered = workouts.filter(w => w.id !== id);
      await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error deleting workout:', error);
      throw error;
    }
  },

  async getWorkoutsByDateRange(startDate: Date, endDate: Date): Promise<Workout[]> {
    try {
      const workouts = await this.getAllWorkouts();
      return workouts.filter(w => {
        const workoutDate = new Date(w.startTime);
        return workoutDate >= startDate && workoutDate <= endDate;
      });
    } catch (error) {
      console.error('Error getting workouts by date range:', error);
      return [];
    }
  },

  async clearAllWorkouts(): Promise<void> {
    try {
      await AsyncStorage.removeItem(WORKOUTS_KEY);
    } catch (error) {
      console.error('Error clearing workouts:', error);
      throw error;
    }
  }
};
