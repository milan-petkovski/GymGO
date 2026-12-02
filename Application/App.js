import React, { useState, useEffect, useCallback, useRef, Component } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { View, Text, Platform, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as NavigationBar from 'expo-navigation-bar';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { ShieldAlert, RefreshCw } from 'lucide-react-native';
import MainTabs from './navigation/MainTabs';
import AuthScreen from './screens/AuthScreen';
import AccountSetupScreen from './screens/AccountSetupScreen';
import WorkoutPlayerScreen from './screens/WorkoutPlayerScreen';
import TrainerDetailScreen from './screens/TrainerDetailScreen';
import VideoPlayerScreen from './screens/VideoPlayerScreen';
import CheckoutScreen from './screens/CheckoutScreen';
import PremiumScreen from './screens/PremiumScreen';

import { supabase } from './supabaseClient';
import { initBilling, resetBillingSession } from './services/billingService';
import { registerSmartNotificationResponseListener } from './services/smartNotifications';
import { secureGetItem, secureSetItem, scopeUserKey, STORAGE_KEYS } from './services/secureStorage';

const Stack = createStackNavigator();
const navigationRef = createNavigationContainerRef();

class ErrorBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    if (__DEV__) console.error('Global Error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: '#111111',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 40,
          }}
        >
          <View
            style={{
              backgroundColor: '#FF572220',
              padding: 20,
              borderRadius: 30,
              marginBottom: 20,
            }}
          >
            <ShieldAlert color="#FF5722" size={56} />
          </View>
          <Text style={{ color: 'white', fontSize: 26, fontWeight: '900', textAlign: 'center' }}>
            Application Recovery
          </Text>
          <Text
            style={{
              color: '#94A3B8',
              textAlign: 'center',
              marginTop: 10,
              fontSize: 15,
              lineHeight: 22,
            }}
          >
            An unexpected runtime issue occurred. Your training data in the cloud remains safe.
          </Text>
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => this.setState({ hasError: false })}
            style={{
              backgroundColor: '#FF5722',
              paddingVertical: 16,
              paddingHorizontal: 36,
              borderRadius: 24,
              marginTop: 36,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <RefreshCw color="white" size={18} style={{ marginRight: 10 }} />
            <Text style={{ color: 'white', fontWeight: '900', letterSpacing: 1 }}>
              RELOAD INTERFACE
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);
  const pendingTabRef = useRef(null);
  // Single atomic auth state - prevents onboarding flash and auth lock deadlocks
  const [authState, setAuthState] = useState({
    session: null,
    setupComplete: false,
    resolving: false,
  });

  const resolveProfile = useCallback(async (currentSession) => {
    const uid = currentSession?.user?.id;
    if (!uid) return false;
    const cacheKey = scopeUserKey(STORAGE_KEYS.SETUP_COMPLETE_PREFIX, uid);

    try {
      const cached = await secureGetItem(cacheKey);
      if (cached === '1') {
        return true;
      }
    } catch {
      // Non-fatal
    }

    try {
      const result = await Promise.race([
        supabase
          .from('profiles')
          .select('is_verified')
          .eq('id', uid)
          .maybeSingle(),
        new Promise((resolve) => setTimeout(() => resolve({ data: null }), 6000)),
      ]);
      const verified = Boolean(result?.data?.is_verified);
      if (verified) {
        secureSetItem(cacheKey, '1').catch(() => {});
      }
      return verified;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const safetyTimer = setTimeout(() => {
      if (mounted) {
        setAppIsReady(true);
      }
    }, 10000);

    // Subscribe FIRST so INITIAL_SESSION / TOKEN_REFRESHED events are never missed during cold start.
    // IMPORTANT: Never await supabase.from() inside onAuthStateChange callback (causes auth lock deadlock in supabase-js v2)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;
      if (newSession?.user?.id) {
        setAuthState((prev) => {
          const sameUser = prev.session?.user?.id === newSession.user.id;
          return {
            session: newSession,
            setupComplete: sameUser ? prev.setupComplete : false,
            resolving: sameUser ? prev.resolving : true,
          };
        });
      } else if (event === 'SIGNED_OUT') {
        resetBillingSession().catch(() => {});
        setAuthState({ session: null, setupComplete: false, resolving: false });
      }
    });

    async function prepare() {
      try {
        if (Platform.OS === 'android') {
          NavigationBar.setButtonStyleAsync('dark').catch(() => {});
        }

        const sessionResult = await supabase.auth.getSession();
        const currentSession = sessionResult?.data?.session || null;

        let setupComplete = false;
        if (currentSession?.user?.id) {
          initBilling(currentSession.user.id).catch(() => {});
          setupComplete = await resolveProfile(currentSession);
        }

        if (mounted) {
          setAuthState((prev) => {
            if (currentSession?.user?.id) {
              return { session: currentSession, setupComplete, resolving: false };
            }
            // Never clobber an active session that arrived via onAuthStateChange
            if (prev.session?.user?.id) {
              return prev;
            }
            return { session: null, setupComplete: false, resolving: false };
          });
        }
      } catch (e) {
        if (__DEV__) console.warn('Startup prepare error:', e);
      } finally {
        clearTimeout(safetyTimer);
        if (mounted) {
          setAppIsReady(true);
        }
      }
    }

    prepare();

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, [resolveProfile]);

  // Resolve profile outside of onAuthStateChange lock when a new user signs in
  useEffect(() => {
    let active = true;
    if (!authState.session?.user?.id || !authState.resolving) return undefined;

    initBilling(authState.session.user.id).catch(() => {});
    resolveProfile(authState.session).then((setupComplete) => {
      if (active) {
        setAuthState((prev) => ({
          ...prev,
          setupComplete,
          resolving: false,
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [authState.session?.user?.id, authState.resolving, resolveProfile]);

  useEffect(() => {
    if (appIsReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appIsReady]);

  const navigateToSmartTab = useCallback((tabName) => {
    if (!tabName) return;
    if (navigationRef.isReady()) {
      try {
        navigationRef.navigate('MainTabs', { screen: tabName });
        pendingTabRef.current = null;
        return;
      } catch {
        // Defer until Stack with MainTabs is mounted
      }
    }
    pendingTabRef.current = tabName;
  }, []);

  useEffect(() => {
    return registerSmartNotificationResponseListener(navigateToSmartTab);
  }, [navigateToSmartTab]);

  useEffect(() => {
    if (appIsReady && authState.session && authState.setupComplete && !authState.resolving && pendingTabRef.current) {
      const targetTab = pendingTabRef.current;
      const timer = setTimeout(() => {
        navigateToSmartTab(targetTab);
      }, 250);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [appIsReady, authState.session, authState.setupComplete, authState.resolving, navigateToSmartTab]);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [appIsReady]);

  const { session, setupComplete, resolving } = authState;

  if (!appIsReady) return null;

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <SafeAreaProvider>
          <StatusBar style="dark" backgroundColor="#FFFFFF" translucent />
          <NavigationContainer
            ref={navigationRef}
            onReady={() => {
              if (pendingTabRef.current && authState.session && authState.setupComplete) {
                navigateToSmartTab(pendingTabRef.current);
              }
            }}
          >
            {!session ? (
              <AuthScreen />
            ) : resolving ? (
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 32,
                }}
              >
                <Image
                  source={require('./assets/2.png')}
                  style={{ width: 88, height: 88, resizeMode: 'contain', marginBottom: 20 }}
                />
                <ActivityIndicator size="large" color="#FF5722" />
                <Text
                  style={{
                    marginTop: 14,
                    color: '#64748B',
                    fontSize: 13,
                    fontWeight: '700',
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                  }}
                >
                  Loading Profile
                </Text>
              </View>
            ) : !setupComplete ? (
              <AccountSetupScreen
                onComplete={() =>
                  setAuthState((prev) => ({ ...prev, setupComplete: true }))
                }
              />
            ) : (
              <Stack.Navigator
                detachInactiveScreens
                screenOptions={{
                  headerShown: false,
                  freezeOnBlur: true,
                  cardStyle: { backgroundColor: '#FFFFFF' },
                  ...TransitionPresets.SlideFromRightIOS,
                }}
              >
                <Stack.Screen name="MainTabs" component={MainTabs} />
                <Stack.Screen name="WorkoutPlayer" component={WorkoutPlayerScreen} />
                <Stack.Screen name="TrainerDetail" component={TrainerDetailScreen} />
                <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
                <Stack.Screen name="Checkout" component={CheckoutScreen} />
                <Stack.Screen name="Premium" component={PremiumScreen} />
              </Stack.Navigator>
            )}
          </NavigationContainer>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
