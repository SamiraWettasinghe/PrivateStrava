# PrivateStrava

A privacy-focused alternative to Strava built with Expo and React Native. Track your running and biking activities with GPS, view detailed statistics, and manage your workout history - all stored locally on your device.

## Features

### Core Functionality
- **Activity Tracking**: Real-time GPS tracking for running and biking workouts
- **Smart Start/Stop**:
  - Tracking begins after 50m of movement is detected
  - Auto-pause after 30 seconds of inactivity
  - Manual finish button to complete workouts
- **Local Storage**: All workout data is stored locally on your device using AsyncStorage
- **Interactive Maps**: View your routes on maps with start and end markers
- **Detailed Statistics**:
  - Distance
  - Duration
  - Average and max speed
  - Elevation gain
  - Average pace
- **Workout History**: Browse all your past workouts with quick statistics
- **Calendar View**: See your daily activity and workout summaries by date
- **Delete Workouts**: Remove unwanted workouts from your history

### Technical Features
- File-based routing using Expo Router
- TypeScript for type safety
- Responsive UI with React Native
- Location tracking with expo-location
- Maps integration with react-native-maps
- Calendar interface with react-native-calendar-strip

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- For Android: Android Studio and an Android device/emulator
- For iOS: Xcode and an iOS device/simulator (macOS only)

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd PrivateStrava
```

2. Install dependencies:
```bash
npm install
```

3. (Android only) Configure Google Maps API:
   - Get a Google Maps API key from the Google Cloud Console
   - Replace `YOUR_GOOGLE_MAPS_API_KEY` in `app.json` with your actual API key

4. Start the development server:
```bash
npm start
```

5. Run on your device:
```bash
# For Android
npm run android

# For iOS (macOS only)
npm run ios

# For web
npm run web
```

## Project Structure

```
PrivateStrava/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx          # Main tracking screen
│   │   ├── history.tsx        # Workout history list
│   │   ├── calendar.tsx       # Calendar view
│   │   └── _layout.tsx        # Tab navigation layout
│   ├── workout/
│   │   └── [id].tsx          # Individual workout detail screen
│   └── _layout.tsx           # Root layout
├── services/
│   ├── locationTracking.ts   # GPS tracking service
│   └── storage.ts            # Local storage service
├── types/
│   └── workout.ts            # TypeScript type definitions
├── utils/
│   └── statistics.ts         # Statistical calculations
├── app.json                  # Expo configuration
└── package.json             # Dependencies
```

## Usage

### Starting a Workout

1. Open the app and navigate to the "Track" tab
2. Select your workout type (Running or Biking)
3. Press "Start Workout"
4. Grant location permissions when prompted
5. Begin moving - the app will start tracking after you've moved 50 meters
6. Your route will appear on the map in real-time

### Finishing a Workout

The app will automatically detect when you've stopped moving for 30 seconds and show a "Finish" button. Press "Finish" to save your workout, or "Discard" to delete it.

### Viewing History

Navigate to the "History" tab to see all your completed workouts. Tap any workout to view detailed statistics and the route map. Swipe or use the delete button to remove workouts.

### Calendar View

The "Calendar" tab shows your workout activity by day. Tap any date to see all workouts from that day with summary statistics.

## Permissions

The app requires the following permissions:

- **Location (Foreground)**: To track your position during workouts
- **Location (Background)**: To continue tracking even when the app is minimized (iOS)

All data is stored locally and never transmitted to any server.

## Configuration

### Tracking Parameters

You can modify tracking behavior by editing constants in `services/locationTracking.ts`:

```typescript
const MOVEMENT_THRESHOLD = 50;      // meters before tracking starts
const INACTIVITY_TIMEOUT = 30000;   // milliseconds before auto-pause
const UPDATE_INTERVAL = 1000;       // GPS update frequency (ms)
const UPDATE_DISTANCE = 5;          // Minimum distance for updates (meters)
```

### Storage

Workout data is stored using AsyncStorage with the key `@workouts`. To clear all data, you can use the storage service:

```typescript
import { StorageService } from '@/services/storage';
await StorageService.clearAllWorkouts();
```

## Development

### Running in Development

```bash
npm start
```

This will start the Expo development server. You can then:
- Press `a` for Android
- Press `i` for iOS
- Press `w` for web
- Scan the QR code with Expo Go app

### Building for Production

```bash
# Build for Android
eas build --platform android

# Build for iOS
eas build --platform ios
```

Note: You'll need to set up EAS (Expo Application Services) first.

## Troubleshooting

### Location not updating
- Ensure location permissions are granted
- Check that location services are enabled on your device
- For iOS, make sure background location is enabled

### Maps not showing
- For Android: Verify Google Maps API key is correctly configured
- Check internet connection for map tiles

### App crashes on startup
- Clear the app cache and reinstall
- Ensure all dependencies are properly installed

## Future Enhancements

Potential features for future versions:
- Export workouts to GPX/TCX formats
- Import existing workout data
- More workout types (walking, hiking, etc.)
- Custom workout goals and achievements
- Dark mode support
- Route planning
- Split times and lap tracking

## License

MIT License - See LICENSE file for details

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
