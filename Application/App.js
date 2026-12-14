import React, { useState, useEffect, useCallback, useRef, Component } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { View, Text, TextInput, Platform, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as NavigationBar from 'expo-navigation-bar';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { ShieldAlert, RefreshCw, WifiOff, LogOut } from 'lucide-react-native';
import MainTabs from './navigation/MainTabs';
import AuthScreen from './screens/AuthScreen';
import AccountSetupScreen from './screens/AccountSetupScreen';
import WorkoutPlayerScreen from './screens/WorkoutPlayerScreen';
import TrainerDetailScreen from './screens/TrainerDetailScreen';
import VideoPlayerScreen from './screens/VideoPlayerScreen';
import CheckoutScreen from './screens/CheckoutScreen';
import PremiumScreen from './screens/PremiumScreen';
import OfflineBanner from './components/OfflineBanner';

import { supabase } from './supabaseClient';
import { initBilling, resetBillingSession } from './services/billingService';
import { registerSmartNotificationResponseListener } from './services/smartNotifications';
import {
  secureGetItem,
  secureSetItem,
  scopeUserKey,
  STORAGE_KEYS,
  purgeAllUserLocalData,
} from './services/secureStorage';
import {
  startNetworkMonitoring,
  onNetworkReconnect,
  checkConnectivityNow,
  isNetworkError,
} from './services/networkService';
import { flushOfflineQueue, refreshPendingCount } from './services/offlineQueue';
import { initAnalytics, trackScreenView, trackAppException } from './services/analyticsService';

const Stack = createStackNavigator();
const navigationRef = createNavigationContainerRef();

class ErrorBoundary extends Component {
  state = { hasError: false, errorMessage: '' };
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error ? `${error.name || 'Error'}: ${error.message || String(error)}` : '',
    };
  }
  componentDidCatch(error, info) {
    trackAppException(error, true);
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
          {__DEV__ && Boolean(this.state.errorMessage) && (
            <Text
              style={{
                color: '#F87171',
                textAlign: 'center',
                marginTop: 12,
                fontSize: 12,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              }}
            >
              {this.state.errorMessage}
            </Text>
          )}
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

// Prevent extreme OS font scaling (150%-200%) from clipping buttons and compact cards
if (Text.defaultProps == null) Text.defaultProps = {};
Text.defaultProps.maxFontSizeMultiplier = 1.25;
if (TextInput.defaultProps == null) TextInput.defaultProps = {};
TextInput.defaultProps.maxFontSizeMultiplier = 1.25;

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);
  const pendingTabRef = useRef(null);
  const lastTrackedRouteRef = useRef(null);
  // Single atomic auth state - prevents onboarding flash and auth lock deadlocks
  // profileStatus: 'complete' | 'incomplete' | 'offline_unknown'
  const [authState, setAuthState] = useState({
    session: null,
    setupComplete: false,
    profileStatus: 'incomplete',
    resolving: false,
  });

  const resolveProfile = useCallback(async (currentSession) => {
    const uid = currentSession?.user?.id;
    if (!uid) return 'incomplete';
    const cacheKey = scopeUserKey(STORAGE_KEYS.SETUP_COMPLETE_PREFIX, uid);

    try {
      const cached = await secureGetItem(cacheKey);
      if (cached === '1') {
        return 'complete';
      }
    } catch {
      // Non-fatal
    }

    let timeoutId;
    try {
      const result = await Promise.race([
        supabase
          .from('profiles')
          .select('is_verified')
          .eq('id', uid)
          .maybeSingle(),
        new Promise((resolve) => {
          timeoutId = setTimeout(
            () => resolve({ data: null, error: { message: 'timeout', isNetworkError: true } }),
            6000
          );
        }),
      ]);
      clearTimeout(timeoutId);

      if (result?.error && isNetworkError(result.error)) {
        return 'offline_unknown';
      }

      const verified = Boolean(result?.data?.is_verified);
      if (verified) {
        secureSetItem(cacheKey, '1').catch(() => {});
        return 'complete';
      }
      return 'incomplete';
    } catch (err) {
      if (isNetworkError(err)) {
        return 'offline_unknown';
      }
      return 'incomplete';
    }
  }, []);

  useEffect(() => {
    const stopNetwork = startNetworkMonitoring({
      onAppActive: () => {
        supabase.auth.startAutoRefresh();
      },
      onAppBackground: () => {
        supabase.auth.stopAutoRefresh();
      },
    });
    supabase.auth.startAutoRefresh();

    const unsubReconnect = onNetworkReconnect(() => {
      flushOfflineQueue().catch(() => {});
    });
    const stopAnalytics = initAnalytics();

    return () => {
      stopAnalytics();
      unsubReconnect();
      stopNetwork();
    };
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
            profileStatus: sameUser ? prev.profileStatus : 'incomplete',
            resolving: sameUser ? prev.resolving : true,
          };
        });
      } else if (event === 'SIGNED_OUT') {
        useOnboardingStore.getState().reset();
        resetBillingSession().catch(() => {});
        setAuthState({
          session: null,
          setupComplete: false,
          profileStatus: 'incomplete',
          resolving: false,
        });
      }
    });

    async function prepare() {
      try {
        if (Platform.OS === 'android') {
          NavigationBar.setButtonStyleAsync('dark').catch(() => {});
        }

        const sessionResult = await supabase.auth.getSession();
        let currentSession = sessionResult?.data?.session || null;

        if (sessionResult?.error) {
          const errMsg = String(sessionResult.error.message || '').toLowerCase();
          if (errMsg.includes('refresh token') || errMsg.includes('invalid_grant') || errMsg.includes('jwt')) {
            await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
            currentSession = null;
          }
        }

        let profileStatus = 'incomplete';
        if (currentSession?.user?.id) {
          initBilling(currentSession.user.id).catch(() => {});
          refreshPendingCount(currentSession.user.id).catch(() => {});
          profileStatus = await resolveProfile(currentSession);
          if (profileStatus === 'complete') {
            flushOfflineQueue(currentSession.user.id).catch(() => {});
          }
        }

        if (mounted) {
          setAuthState((prev) => {
            if (currentSession?.user?.id) {
              return {
                session: currentSession,
                setupComplete: profileStatus === 'complete',
                profileStatus,
                resolving: false,
              };
            }
            // Never clobber an active session that arrived via onAuthStateChange
            if (prev.session?.user?.id) {
              return prev;
            }
            return {
              session: null,
              setupComplete: false,
              profileStatus: 'incomplete',
              resolving: false,
            };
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

    const uid = authState.session.user.id;
    initBilling(uid).catch(() => {});
    refreshPendingCount(uid).catch(() => {});
    resolveProfile(authState.session).then((profileStatus) => {
      if (active) {
        setAuthState((prev) => ({
          ...prev,
          setupComplete: profileStatus === 'complete',
          profileStatus,
          resolving: false,
        }));
        if (profileStatus === 'complete') {
          flushOfflineQueue(uid).catch(() => {});
        }
      }
    });

    return () => {
      active = false;
    };
  }, [authState.session?.user?.id, authState.resolving, resolveProfile]);

  const handleRetryProfileResolution = useCallback(async () => {
    if (!authState.session?.user?.id) return;
    setAuthState((prev) => ({ ...prev, resolving: true }));
    await checkConnectivityNow(4000);
    const profileStatus = await resolveProfile(authState.session);
    setAuthState((prev) => ({
      ...prev,
      setupComplete: profileStatus === 'complete',
      profileStatus,
      resolving: false,
    }));
  }, [authState.session, resolveProfile]);

  const handleOfflineSignOut = useCallback(async () => {
    const uid = authState.session?.user?.id || null;
    await Promise.allSettled([
      resetBillingSession(),
      purgeAllUserLocalData(uid),
    ]);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Force local reset if signOut throws
      setAuthState({
        session: null,
        setupComplete: false,
        profileStatus: 'incomplete',
        resolving: false,
      });
    }
  }, [authState.session?.user?.id]);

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

  const { session, setupComplete, profileStatus, resolving } = authState;

  if (!appIsReady) return null;

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <SafeAreaProvider>
          <StatusBar style="dark" backgroundColor="transparent" translucent />
          <OfflineBanner />
          <NavigationContainer
            ref={navigationRef}
            onReady={() => {
              const currentRoute = navigationRef.getCurrentRoute()?.name;
              if (currentRoute && currentRoute !== lastTrackedRouteRef.current) {
                lastTrackedRouteRef.current = currentRoute;
                trackScreenView(currentRoute);
              }
              if (pendingTabRef.current && authState.session && authState.setupComplete) {
                navigateToSmartTab(pendingTabRef.current);
              }
            }}
            onStateChange={() => {
              const currentRoute = navigationRef.getCurrentRoute()?.name;
              if (currentRoute && currentRoute !== lastTrackedRouteRef.current) {
                lastTrackedRouteRef.current = currentRoute;
                trackScreenView(currentRoute);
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
            ) : profileStatus === 'offline_unknown' ? (
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 32,
                }}
              >
                <View
                  style={{
                    backgroundColor: '#FFF7ED',
                    padding: 20,
                    borderRadius: 28,
                    marginBottom: 20,
                  }}
                >
                  <WifiOff color="#FF5722" size={44} />
                </View>
                <Text
                  style={{
                    color: '#111827',
                    fontSize: 22,
                    fontWeight: '900',
                    textAlign: 'center',
                  }}
                >
                  No Internet Connection
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    textAlign: 'center',
                    marginTop: 10,
                    fontSize: 14,
                    lineHeight: 21,
                  }}
                >
                  We need a quick connection on first launch to load your profile. Once loaded, GymGO works offline.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleRetryProfileResolution}
                  style={{
                    backgroundColor: '#FF5722',
                    paddingVertical: 15,
                    paddingHorizontal: 32,
                    borderRadius: 20,
                    marginTop: 28,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <RefreshCw color="#FFFFFF" size={16} />
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontWeight: '900',
                      marginLeft: 8,
                      letterSpacing: 0.8,
                      textTransform: 'uppercase',
                      fontSize: 12,
                    }}
                  >
                    Retry Connection
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleOfflineSignOut}
                  style={{
                    marginTop: 16,
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <LogOut color="#94A3B8" size={15} />
                  <Text
                    style={{
                      color: '#94A3B8',
                      fontWeight: '700',
                      marginLeft: 6,
                      fontSize: 13,
                    }}
                  >
                    Sign Out
                  </Text>
                </TouchableOpacity>
              </View>
            ) : !setupComplete ? (
              <AccountSetupScreen
                onComplete={() => {
                  const uid = authState.session?.user?.id;
                  if (uid) {
                    secureSetItem(scopeUserKey(STORAGE_KEYS.SETUP_COMPLETE_PREFIX, uid), '1').catch(() => {});
                  }
                  setAuthState((prev) => ({
                    ...prev,
                    setupComplete: true,
                    profileStatus: 'complete',
                  }));
                }}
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
