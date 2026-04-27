# Eco App - Permissions Documentation

This document explains all permissions requested by the Eco App and their justification for app store review.

## Android Permissions

### Required Permissions

#### INTERNET
- **Purpose**: Required for connecting to Supabase backend, loading climate data, and syncing user progress
- **User Benefit**: Enables real-time data synchronization and cloud features
- **Store Justification**: Core functionality - app cannot operate without network access

#### ACCESS_NETWORK_STATE
- **Purpose**: Check network connectivity status before making API calls
- **User Benefit**: Better user experience with offline detection and appropriate messaging
- **Store Justification**: Prevents unnecessary API calls and improves app reliability

#### POST_NOTIFICATIONS (Android 13+)
- **Purpose**: Send notifications for mining rewards, streak reminders, and climate challenges
- **User Benefit**: Keeps users engaged with timely reminders and reward notifications
- **Store Justification**: User-requested feature for engagement and retention
- **User Control**: Can be disabled in system settings

### Optional Permissions

#### CAMERA (if implemented)
- **Purpose**: Capture proof-of-action photos for climate gigs verification
- **User Benefit**: Allows users to earn rewards by completing verified climate actions
- **Store Justification**: Required for gig verification feature
- **User Control**: Requested only when user attempts to submit gig proof

#### ACCESS_FINE_LOCATION / ACCESS_COARSE_LOCATION (if implemented)
- **Purpose**: Verify user location for location-based climate gigs
- **User Benefit**: Ensures gig completion at correct locations
- **Store Justification**: Prevents fraud in location-based reward system
- **User Control**: Requested only when user starts a location-based gig

## iOS Permissions

> **Note:** This project ships through Median.co, not Capacitor. The strings below
> must be pasted into the **Median Dashboard → iOS → Info.plist Permissions**
> (or set in `Info.plist` if you ever switch to a native build).

### NSCameraUsageDescription
"Eco App uses your camera to photograph trees you plant. Your photo and GPS location verify the planting and calculate your ECOIN reward."

### NSLocationWhenInUseUsageDescription
"Eco App uses your location to verify green actions such as walking and public transport journeys. For example, your GPS route confirms you walked or took a bus, which determines your ECOIN reward."

### NSPhotoLibraryUsageDescription
"Eco App needs photo library access to let you select images for climate action verification."

## Privacy Policy

All permissions are detailed in our privacy policy at:
https://ecoapp.com/privacy

## Data Handling

- **User Data**: Stored securely in Supabase with row-level security
- **Location Data**: Used only during active gig sessions, not stored permanently
- **Photos**: Uploaded only when user submits gig proof, can be deleted by user
- **Analytics**: No third-party analytics, only essential error logging

## Compliance

- **GDPR**: Users can request data deletion through app settings
- **COPPA**: App is rated 13+ and does not target children
- **CCPA**: California users can opt-out of data collection through settings
