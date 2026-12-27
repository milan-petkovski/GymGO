import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ChevronLeft,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { supabase } from '../supabaseClient';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { isNetworkError, useNetworkStore, checkConnectivityNow } from '../services/networkService';
import { safeOpenUrl } from '../utils/linking';
import { trackAppEvent } from '../services/analyticsService';

const PRIVACY_URL = 'https://gymgo.milanwebportal.com/privacy.html';
const TERMS_URL = 'https://gymgo.milanwebportal.com/terms.html';
const AUTH_REDIRECT_URL = 'https://gymgo.milanwebportal.com/reset-password';
const PENDING_VERIFY_KEY = '@gymgo_pending_signup_verify_v1';
const PENDING_VERIFY_MAX_AGE_MS = 60 * 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_COOLDOWN_MS = 60 * 1000;

export default function AuthScreen() {
  const [view, setView] = useState('login'); // 'login', 'signup', 'forgot', 'verify'
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const lastNameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const codeInputRef = useRef(null);
  const alertTimeoutRef = useRef(null);
  const failedLoginCountRef = useRef(0);
  const loginLockedUntilRef = useRef(0);
  const [resendTimer, setResendTimer] = useState(0);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const setBasicInfo = useOnboardingStore((state) => state.setBasicInfo);
  const insets = useSafeAreaInsets();

  const [alert, setAlert] = useState({ visible: false, message: '', type: 'error' });
  const alertAnim = useRef(new Animated.Value(-150)).current;

  const savePendingVerification = async (targetEmail, fName = '', lName = '') => {
    try {
      await AsyncStorage.setItem(
        PENDING_VERIFY_KEY,
        JSON.stringify({
          email: String(targetEmail || '').trim().toLowerCase(),
          firstName: String(fName || '').trim(),
          lastName: String(lName || '').trim(),
          createdAt: Date.now(),
        })
      );
    } catch {
      // Non-fatal
    }
  };

  const clearPendingVerification = async () => {
    try {
      await AsyncStorage.removeItem(PENDING_VERIFY_KEY);
    } catch {
      // Non-fatal
    }
  };

  // Restore pending OTP verification screen if user switched to Gmail/email app and Android recreated the activity
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PENDING_VERIFY_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (
            parsed?.email &&
            parsed?.createdAt &&
            Date.now() - Number(parsed.createdAt) < PENDING_VERIFY_MAX_AGE_MS
          ) {
            setEmail(parsed.email);
            if (parsed.firstName || parsed.lastName) {
              setFirstName(parsed.firstName || '');
              setLastName(parsed.lastName || '');
              setBasicInfo(parsed.firstName || '', parsed.lastName || '', parsed.email);
            }
            setView('verify');
          } else {
            clearPendingVerification();
          }
        } catch {
          clearPendingVerification();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setBasicInfo]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  useEffect(() => {
    return () => {
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    };
  }, []);

  const showAlert = (message, type = 'error') => {
    if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    setAlert({ visible: true, message, type });
    Animated.spring(alertAnim, {
      toValue: insets.top > 0 ? insets.top : 20,
      useNativeDriver: true,
    }).start();

    alertTimeoutRef.current = setTimeout(() => {
      Animated.timing(alertAnim, {
        toValue: -150,
        duration: 400,
        useNativeDriver: true,
      }).start(() => setAlert((prev) => ({ ...prev, visible: false })));
    }, 4500);
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => ({ ...prev, [field]: null }));
  };

  const validateForm = () => {
    const errors = {};

    if (view === 'signup') {
      if (!firstName.trim() || firstName.trim().length > 60) {
        errors.firstName = 'Please enter a valid first name (1-60 chars)';
      }
      if (!lastName.trim() || lastName.trim().length > 60) {
        errors.lastName = 'Please enter a valid last name (1-60 chars)';
      }
      if (!agreedToTerms) {
        errors.terms = 'You must accept the Privacy Policy and Terms of Service';
      }
    }

    if (!email.trim()) {
      errors.email = 'Please enter your email address';
    } else if (
      email.trim().length > 180 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
    ) {
      errors.email = 'Please enter a valid email address';
    }

    if (view !== 'forgot') {
      if (!password) {
        errors.password = 'Please enter your password';
      } else if (password.length > 128) {
        errors.password = 'Password cannot exceed 128 characters';
      } else if (view === 'signup') {
        if (
          password.length < 8 ||
          !/[a-z]/.test(password) ||
          !/[A-Z]/.test(password) ||
          !/\d/.test(password)
        ) {
          errors.password =
            'Use at least 8 characters with uppercase, lowercase, and a number';
        }
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  async function handleAuth() {
    if (!validateForm()) return;

    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3000);
      if (!online) {
        showAlert('No internet connection. Connect to Wi-Fi or mobile data to sign in.');
        return;
      }
    }

    if (view === 'login' && Date.now() < loginLockedUntilRef.current) {
      const waitSec = Math.max(1, Math.ceil((loginLockedUntilRef.current - Date.now()) / 1000));
      showAlert(`Too many failed attempts. Please wait ${waitSec}s before trying again.`);
      return;
    }

    setLoading(true);
    const trimmedEmail = email.trim().toLowerCase();

    try {
      if (view === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (!error) {
          failedLoginCountRef.current = 0;
          loginLockedUntilRef.current = 0;
          clearPendingVerification().catch(() => {});
          trackAppEvent('login', { method: 'email' }).catch(() => {});
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        } else if (String(error.message || '').toLowerCase().includes('email not confirmed')) {
          await savePendingVerification(trimmedEmail);
          setView('verify');
          showAlert('Enter the 6-digit code sent to your email, or tap Resend.', 'info');
        } else {
          failedLoginCountRef.current += 1;
          if (failedLoginCountRef.current >= MAX_FAILED_LOGIN_ATTEMPTS) {
            loginLockedUntilRef.current = Date.now() + LOGIN_COOLDOWN_MS;
            failedLoginCountRef.current = 0;
          }
          showAlert(error.message);
        }
      } else if (view === 'signup') {
        const cleanFirst = firstName.trim().slice(0, 60);
        const cleanLast = lastName.trim().slice(0, 60);
        const {
          data: { user, session },
          error: signUpError,
        } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: AUTH_REDIRECT_URL,
            data: {
              first_name: cleanFirst,
              last_name: cleanLast,
            },
          },
        });

        if (signUpError) {
          showAlert(signUpError.message);
        } else if (session) {
          setBasicInfo(cleanFirst, cleanLast, trimmedEmail);
          trackAppEvent('sign_up', { method: 'email' }).catch(() => {});
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showAlert('Account created successfully!', 'success');
        } else if (user) {
          setBasicInfo(cleanFirst, cleanLast, trimmedEmail);
          await savePendingVerification(trimmedEmail, cleanFirst, cleanLast);
          trackAppEvent('sign_up', { method: 'email_otp' }).catch(() => {});
          setView('verify');
          showAlert('Verification code sent to your email!', 'success');
        }
      }
    } catch (err) {
      showAlert(
        isNetworkError(err)
          ? 'No internet connection. Please check your network and try again.'
          : err?.message || 'Authentication error. Check your internet connection.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(codeOverride) {
    const token = (codeOverride ?? verificationCode).trim();
    if (token.length !== 6) {
      showAlert('Please enter a 6-digit verification code');
      return;
    }

    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3000);
      if (!online) {
        showAlert('No internet connection. Connect to verify your email.');
        return;
      }
    }

    setLoading(true);
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token,
        type: 'signup',
      });

      if (error) {
        showAlert(
          isNetworkError(error)
            ? 'No internet connection. Please try again once online.'
            : error.message
        );
      } else if (session) {
        await clearPendingVerification();
        trackAppEvent('email_verified').catch(() => {});
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showAlert('Email verified successfully!', 'success');
      }
    } catch (err) {
      showAlert(
        isNetworkError(err)
          ? 'No internet connection. Please try again once online.'
          : err?.message || 'Verification failed.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    if (resendTimer > 0 || loading) return;

    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3000);
      if (!online) {
        showAlert('No internet connection. Connect to resend the code.');
        return;
      }
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
      });
      if (error) {
        showAlert(
          isNetworkError(error)
            ? 'No internet connection. Please try again once online.'
            : error.message
        );
      } else {
        showAlert('Verification code resent!', 'success');
        setResendTimer(30);
      }
    } catch (err) {
      showAlert(
        isNetworkError(err)
          ? 'No internet connection. Please try again once online.'
          : err?.message || 'Unable to resend verification code. Check your connection.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    if (loading) return;
    if (!email.trim()) {
      setFieldErrors({ email: 'Please enter your email address' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors({ email: 'Please enter a valid email address' });
      return;
    }

    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3000);
      if (!online) {
        showAlert('No internet connection. Connect to reset your password.');
        return;
      }
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: AUTH_REDIRECT_URL }
      );
      if (error) {
        showAlert(
          isNetworkError(error)
            ? 'No internet connection. Please try again once online.'
            : error.message
        );
      } else {
        showAlert('Password reset link sent to your email!', 'success');
        setView('login');
      }
    } catch (err) {
      showAlert(
        isNetworkError(err)
          ? 'No internet connection. Please try again once online.'
          : err?.message || 'Unable to send reset link. Check your connection.'
      );
    } finally {
      setLoading(false);
    }
  }

  const alertBg =
    alert.type === 'success'
      ? 'bg-emerald-500'
      : alert.type === 'info'
      ? 'bg-blue-600'
      : 'bg-rose-500';

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Animated.View
        style={{ transform: [{ translateY: alertAnim }] }}
        className={`absolute top-0 left-6 right-6 p-4 rounded-2xl flex-row items-center z-50 shadow-lg ${alertBg}`}
      >
        {alert.type === 'success' ? (
          <CheckCircle2 color="white" size={24} />
        ) : alert.type === 'info' ? (
          <CheckCircle2 color="white" size={24} />
        ) : (
          <AlertCircle color="white" size={24} />
        )}
        <Text className="text-white font-bold ml-3 flex-1">{alert.message}</Text>
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="px-6 pt-3"
        >
          {view === 'forgot' && (
            <TouchableOpacity activeOpacity={0.85} onPress={() => setView('login')} className="mb-2 self-start p-2 -ml-2">
              <ChevronLeft color="#111" size={28} />
            </TouchableOpacity>
          )}

          <View className="items-center mt-1 mb-5">
            <Image
              source={require('../assets/2.png')}
              style={{ width: 68, height: 68, resizeMode: 'contain' }}
            />
            <Text
              className="text-2xl font-black text-gray-900 mt-2.5 text-center w-full"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {view === 'login'
                ? 'Welcome Back'
                : view === 'signup'
                ? 'Create Account'
                : view === 'verify'
                ? 'Verify Email'
                : 'Reset Password'}
            </Text>
            <Text className="text-gray-500 mt-1 text-sm font-medium text-center px-2">
              {view === 'login'
                ? 'Continue your training progression with precision'
                : view === 'signup'
                ? 'Build strength, track meals, and follow your plan'
                : view === 'verify'
                ? 'Enter the 6-digit verification code sent to your inbox'
                : 'Enter your email address to receive a password reset link'}
            </Text>
          </View>

          {(view === 'login' || view === 'signup') && (
            <View className="flex-row bg-gray-100 p-1.5 rounded-2xl mb-5 border border-gray-200/70">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (view === 'login') return;
                  Haptics.selectionAsync().catch(() => {});
                  setView('login');
                  setFieldErrors({});
                }}
                className={`flex-1 py-3 rounded-xl items-center justify-center ${
                  view === 'login' ? 'bg-white shadow-sm' : ''
                }`}
              >
                <Text
                  className={`font-black text-sm ${
                    view === 'login' ? 'text-gray-900' : 'text-gray-500'
                  }`}
                  numberOfLines={1}
                >
                  Login
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (view === 'signup') return;
                  Haptics.selectionAsync().catch(() => {});
                  setView('signup');
                  setFieldErrors({});
                  setAgreedToTerms(false);
                }}
                className={`flex-1 py-3 rounded-xl items-center justify-center ${
                  view === 'signup' ? 'bg-white shadow-sm' : ''
                }`}
              >
                <Text
                  className={`font-black text-sm ${
                    view === 'signup' ? 'text-[#FF5722]' : 'text-gray-500'
                  }`}
                  numberOfLines={1}
                >
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View className="space-y-3">
            {view === 'signup' && (
              <View className="flex-row space-x-3 mb-3">
                <View className="flex-1">
                  <Text className="text-xs font-bold text-gray-700 mb-1.5 ml-1">First Name</Text>
                  <View
                    className={`flex-row items-center bg-gray-50 border ${
                      fieldErrors.firstName ? 'border-rose-400' : 'border-gray-200'
                    } rounded-2xl px-3.5 h-14`}
                  >
                    <User size={18} color="#9CA3AF" />
                    <TextInput
                      className="flex-1 ml-2.5 text-gray-900 font-bold text-sm"
                      placeholder="First name"
                      placeholderTextColor="#94A3B8"
                      value={firstName}
                      onChangeText={(v) => {
                        setFirstName(v);
                        clearFieldError('firstName');
                      }}
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => lastNameRef.current?.focus()}
                    />
                  </View>
                  {fieldErrors.firstName && (
                    <Text className="text-rose-500 text-xs font-semibold ml-1 mt-1">
                      {fieldErrors.firstName}
                    </Text>
                  )}
                </View>

                <View className="flex-1">
                  <Text className="text-xs font-bold text-gray-700 mb-1.5 ml-1">Last Name</Text>
                  <View
                    className={`flex-row items-center bg-gray-50 border ${
                      fieldErrors.lastName ? 'border-rose-400' : 'border-gray-200'
                    } rounded-2xl px-3.5 h-14`}
                  >
                    <User size={18} color="#9CA3AF" />
                    <TextInput
                      className="flex-1 ml-2.5 text-gray-900 font-bold text-sm"
                      placeholder="Last name"
                      placeholderTextColor="#94A3B8"
                      value={lastName}
                      onChangeText={(v) => {
                        setLastName(v);
                        clearFieldError('lastName');
                      }}
                      ref={lastNameRef}
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  </View>
                  {fieldErrors.lastName && (
                    <Text className="text-rose-500 text-xs font-semibold ml-1 mt-1">
                      {fieldErrors.lastName}
                    </Text>
                  )}
                </View>
              </View>
            )}

            {view !== 'verify' && (
              <View className="mb-3">
                <Text className="text-xs font-bold text-gray-700 mb-1.5 ml-1">Email Address</Text>
                <View
                  className={`flex-row items-center bg-gray-50 border ${
                    fieldErrors.email ? 'border-rose-400' : 'border-gray-200'
                  } rounded-2xl px-4 h-14`}
                >
                  <Mail size={18} color="#9CA3AF" />
                  <TextInput
                    className="flex-1 ml-3 text-gray-900 font-bold text-sm"
                    placeholder="email@example.com"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    autoComplete="email"
                    importantForAutofill="yes"
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      clearFieldError('email');
                    }}
                    ref={emailRef}
                    returnKeyType={view === 'forgot' ? 'done' : 'next'}
                    blurOnSubmit={view === 'forgot'}
                    onSubmitEditing={() =>
                      view === 'forgot' ? handleResetPassword() : passwordRef.current?.focus()
                    }
                  />
                </View>
                {fieldErrors.email && (
                  <Text className="text-rose-500 text-xs font-semibold ml-1 mt-1">
                    {fieldErrors.email}
                  </Text>
                )}
              </View>
            )}

            {view !== 'forgot' && view !== 'verify' && (
              <View className="mb-2">
                <Text className="text-xs font-bold text-gray-700 mb-1.5 ml-1">Password</Text>
                <View
                  className={`flex-row items-center bg-gray-50 border ${
                    fieldErrors.password ? 'border-rose-400' : 'border-gray-200'
                  } rounded-2xl px-4 h-14`}
                >
                  <Lock size={18} color="#9CA3AF" />
                  <TextInput
                    className="flex-1 ml-3 text-gray-900 font-bold text-sm"
                    placeholder={view === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    textContentType={view === 'signup' ? 'newPassword' : 'password'}
                    autoComplete={view === 'signup' ? 'password-new' : 'password'}
                    importantForAutofill="yes"
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      clearFieldError('password');
                    }}
                    ref={passwordRef}
                    returnKeyType="done"
                    onSubmitEditing={() => handleAuth()}
                  />
                  <TouchableOpacity activeOpacity={0.85} onPress={() => setShowPassword(!showPassword)} className="p-2">
                    {showPassword ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                  </TouchableOpacity>
                </View>
                {fieldErrors.password && (
                  <Text className="text-rose-500 text-xs font-semibold ml-1 mt-1">
                    {fieldErrors.password}
                  </Text>
                )}

                {view === 'login' && (
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setView('forgot');
                    }}
                    className="self-end mt-1.5 mb-2 py-1"
                  >
                    <Text className="text-[#FF5722] font-bold text-xs">Forgot Password?</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {view === 'signup' && (
              <View className="mb-3 mt-1">
                <View className="flex-row items-center">
                  <TouchableOpacity activeOpacity={0.85} 
                    onPress={() => {
                      setAgreedToTerms(!agreedToTerms);
                      clearFieldError('terms');
                    }}
                    className={`w-6 h-6 rounded-lg border-2 items-center justify-center mr-3 ${
                      agreedToTerms
                        ? 'bg-[#FF5722] border-[#FF5722]'
                        : fieldErrors.terms
                        ? 'border-rose-400'
                        : 'border-gray-300'
                    }`}
                  >
                    {agreedToTerms && <Check size={14} color="white" strokeWidth={3} />}
                  </TouchableOpacity>
                  <Text className="text-gray-600 text-[12px] font-medium flex-1 leading-4">
                    I agree to the{' '}
                    <Text
                      onPress={() => safeOpenUrl(PRIVACY_URL)}
                      className="text-[#FF5722] font-black"
                    >
                      Privacy Policy
                    </Text>{' '}
                    and{' '}
                    <Text
                      onPress={() => safeOpenUrl(TERMS_URL)}
                      className="text-[#FF5722] font-black"
                    >
                      Terms of Service
                    </Text>
                    .
                  </Text>
                </View>
                {fieldErrors.terms && (
                  <Text className="text-rose-500 text-xs font-semibold ml-9 mt-1">
                    {fieldErrors.terms}
                  </Text>
                )}
              </View>
            )}

            {view === 'verify' && (
              <View>
                <Text className="text-gray-500 text-center mb-8 font-medium">
                  We sent a 6-digit verification code to{'\n'}
                  <Text className="text-gray-900 font-bold">{email}</Text>
                </Text>

                <View className="mb-8">
                  <Text className="text-sm font-bold text-gray-700 mb-4 text-center">
                    Verification Code
                  </Text>
                  <View className="flex-row justify-between items-center">
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <TouchableOpacity
                        key={index}
                        activeOpacity={1}
                        onPress={() => codeInputRef.current?.focus()}
                        className={`w-12 h-16 rounded-2xl border-2 items-center justify-center bg-gray-50 ${
                          verificationCode.length === index
                            ? 'border-[#FF5722] bg-white shadow-sm'
                            : verificationCode.length > index
                            ? 'border-[#FF5722] bg-[#FF5722]/5'
                            : 'border-gray-100'
                        }`}
                      >
                        <Text className="text-2xl font-black text-gray-900">
                          {verificationCode[index] || ''}
                        </Text>
                        {verificationCode.length === index && (
                          <View className="absolute bottom-3 w-4 h-1 bg-[#FF5722] rounded-full" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TextInput
                    ref={codeInputRef}
                    className="absolute opacity-0 w-full h-full"
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="sms-otp"
                    maxLength={6}
                    value={verificationCode}
                    onChangeText={(v) => {
                      const digits = v.replace(/[^0-9]/g, '');
                      setVerificationCode(digits);
                      if (digits.length === 6 && !loading) {
                        handleVerify(digits);
                      }
                    }}
                    autoFocus={view === 'verify'}
                  />
                </View>

                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => handleVerify()}
                  disabled={loading}
                  className="bg-[#FF5722] h-16 rounded-[24px] items-center justify-center shadow-lg shadow-orange-500/30 mb-6"
                >
                  {loading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-white font-black text-xl">Verify Email</Text>
                  )}
                </TouchableOpacity>

                <View className="flex-row justify-center items-center mb-6">
                  <Text className="text-gray-500 font-bold">Did not receive code? </Text>
                  <TouchableOpacity activeOpacity={0.85}  onPress={handleResendCode} disabled={resendTimer > 0} className="py-2">
                    <Text
                      className={`font-black ${resendTimer > 0 ? 'text-gray-400' : 'text-[#FF5722]'}`}
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    clearPendingVerification();
                    setVerificationCode('');
                    setView('signup');
                  }}
                  className="items-center py-2"
                >
                  <Text className="text-gray-500 font-bold">
                    Wrong email? <Text className="text-[#FF5722]">Go back</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {view !== 'verify' && (
              <TouchableOpacity activeOpacity={0.85} 
                className="bg-[#FF5722] h-14 rounded-[22px] flex-row items-center justify-center shadow-lg shadow-orange-500/40 mt-2"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  if (view === 'forgot') handleResetPassword();
                  else handleAuth();
                }}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Text className="text-white text-lg font-black mr-2">
                      {view === 'login'
                        ? 'Login'
                        : view === 'signup'
                        ? 'Create Account'
                        : 'Send Reset Link'}
                    </Text>
                    <ArrowRight color="white" size={20} />
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          {view !== 'verify' && view !== 'forgot' && (
            <View className="items-center mt-5 mb-4 px-2">
              <View className="flex-row flex-wrap items-center justify-center bg-gray-50 px-5 py-3 rounded-full border border-gray-100 max-w-full">
                <Text className="text-gray-500 font-medium text-sm text-center" style={{ flexShrink: 1 }}>
                  {view === 'login' ? 'Do not have an account? ' : 'Already have an account? '}
                </Text>
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setView(view === 'login' ? 'signup' : 'login');
                    setFieldErrors({});
                    setAgreedToTerms(false);
                  }}
                >
                  <Text className="text-[#FF5722] font-bold text-sm">
                    {view === 'login' ? 'Sign Up' : 'Login'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
