import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, OpenWith } from 'react-native';
import * as Updates from 'expo-updates';
import * as Linking from 'expo-linking';
import { useNavigation } from '@react-navigation/native';
import { useSupabase } from '@supabase/react-native-utils';

export default function App() {
  const [isCheckingForUpdate, setIsCheckingForUpdate] = useState(true);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string>('');
  const navigation = useNavigation();

  useEffect(() => {
    // Check for updates when the app launches
    async function checkForUpdate() {
      try {
        setIsCheckingForUpdate(true);
        
        // Check the current update status
        const update = await Updates.checkForUpdate();
        
        if (update.isAvailable) {
          setIsUpdateAvailable(true);
          setUpdateMessage('New update available! Downloading...');
          
          // Wait for the update to be downloaded
          await new Promise(resolve => {
            const subscription = Updates.addListener(
              'UPDATE_DOWNLOADED',
              () => {
                resolve(true);
                subscription.unsubscribe();
              }
            );
          });
          
          // Show a button to reload
          setUpdateMessage('Update downloaded! Restart app to apply?');
        } else {
          setUpdateMessage('You are on the latest version.');
          setIsUpdateAvailable(false);
        }
      } catch (error) {
        console.error('Error checking for updates:', error);
        setUpdateMessage('Error checking for updates.');
      } finally {
        setIsCheckingForUpdate(false);
      }
    }

    checkForUpdate();
  }, []);

  useEffect(() => {
    // Listen for link clicks and handle deep linking
    const unsubscribe = Linking.addEventListener('click', ({ url }) => {
      // Handle deep links (e.g., authentication redirects)
      navigation.navigate(url?.pathname || 'box');
    });

    return () => unsubscribe();
  }, [navigation]);

  if (isCheckingForUpdate) {
    return (
      <View style={styles.center}>
        <Text>Loading TheBox...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TheBox</Text>
      <Text style={styles.subtitle}>{updateMessage}</Text>
      {isUpdateAvailable && (
        <View style={styles.updateBox}>
          <Text style={styles.updateText}>{updateMessage}</Text>
          <Text style={styles.updateHint}>Tap R to restart or wait for auto-apply</Text>
        </View>
      </View>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#e8e8f0',
    marginBottom: 10,
    fontFamily: "'IBM Plex Mono', monospace",
  },
  subtitle: {
    fontSize: 16,
    color: '#6e6e81',
    marginBottom: 20,
    fontFamily: "'IBM Plex Mono', monospace",
  },
  updateBox: {
    backgroundColor: '#2a2a3a',
    padding: 20,
    borderRadius: 8,
    marginTop: 20,
  },
  updateText: {
    fontSize: 14,
    color: '#e8e8f0',
    marginBottom: 8,
    fontFamily: "'IBM Plex Mono', monospace",
  },
  updateHint: {
    fontSize: 12,
    color: '#6e6e81',
    textAlign: 'center',
    fontFamily: "'IBM Plex Mono', monospace",
  },
});