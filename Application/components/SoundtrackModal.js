import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Animated,
  Easing,
  PanResponder,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Music, X, ExternalLink, Trash2, Radio, Disc, Flame } from 'lucide-react-native';
import { getAuthenticatedUser } from '../supabaseClient';
import { secureGetItem, secureSetItem, scopeUserKey, STORAGE_KEYS } from '../services/secureStorage';

const ALLOWED_MUSIC_HOSTS = new Set([
  'open.spotify.com',
  'spotify.link',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'music.apple.com',
  'itunes.apple.com',
]);

const SPOTIFY_URI_REGEX = /^spotify:(playlist|album|track|artist|show|episode):([a-zA-Z0-9]{8,64})$/i;

function validateAndNormalizeMusicUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 500) return null;

  if (SPOTIFY_URI_REGEX.test(trimmed)) {
    return trimmed;
  }

  // Allow native Apple Music scheme (music://) strictly on Apple Music hosts
  if (/^music:\/\//i.test(trimmed)) {
    try {
      const asHttps = new URL(trimmed.replace(/^music:\/\//i, 'https://'));
      const host = asHttps.hostname.toLowerCase();
      if (
        !asHttps.username &&
        !asHttps.password &&
        (host === 'music.apple.com' || host === 'itunes.apple.com')
      ) {
        return `music://${asHttps.host}${asHttps.pathname}${asHttps.search}`;
      }
    } catch {
      return null;
    }
    return null;
  }

  // Upgrade http:// to https:// and reject arbitrary custom URI schemes
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed.replace(/^http:\/\//i, 'https://')
    : /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
      ? ''
      : `https://${trimmed}`;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_MUSIC_HOSTS.has(host)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

const PLATFORMS = [
  { id: 'spotify', label: 'Spotify', accent: '#22C55E', textClass: 'text-green-600', bgClass: 'bg-green-500', defaultSearch: 'https://open.spotify.com/genre/0JQ5DAqbMKFAXlCG6QvYQ4' },
  { id: 'youtube', label: 'YouTube', accent: '#EF4444', textClass: 'text-red-600', bgClass: 'bg-red-500', defaultSearch: 'https://music.youtube.com/moods_and_genres' },
  { id: 'apple', label: 'Apple Music', accent: '#F43F5E', textClass: 'text-rose-600', bgClass: 'bg-rose-500', defaultSearch: 'https://music.apple.com/us/curator/apple-music-fitness/1538252145' },
];

const CURATED_MIXES_BY_PLATFORM = {
  spotify: [
    { title: 'Heavy Compound Focus', subtitle: 'Spotify • 130-145 BPM Power Mix', url: 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP', icon: Flame },
    { title: 'High-Tempo Conditioning', subtitle: 'Spotify • 150+ BPM Metabolic Pace', url: 'https://open.spotify.com/playlist/37i9dQZF1DX70RN3TfWWJh', icon: Radio },
    { title: 'Mobility & Decompression', subtitle: 'Spotify • Low-BPM Recovery Flow', url: 'https://open.spotify.com/playlist/37i9dQZF1DWZqd5JICZI0u', icon: Disc },
  ],
  youtube: [
    { title: 'Heavy Gym Workout Mix', subtitle: 'YouTube Music • High Energy', url: 'https://music.youtube.com/search?q=gym+workout+motivation+playlist', icon: Flame },
    { title: 'HIIT & Cardio Pace', subtitle: 'YouTube Music • Fast Tempo', url: 'https://music.youtube.com/search?q=hiit+cardio+workout+mix', icon: Radio },
    { title: 'Recovery & Stretching', subtitle: 'YouTube Music • Focus & Cool Down', url: 'https://music.youtube.com/search?q=stretching+recovery+chill+mix', icon: Disc },
  ],
  apple: [
    { title: 'Apple Music Fitness', subtitle: 'Apple Music • Curated Training', url: 'https://music.apple.com/us/curator/apple-music-fitness/1538252145', icon: Flame },
    { title: 'Pure Workout', subtitle: 'Apple Music • High-Tempo Beats', url: 'https://music.apple.com/us/playlist/pure-workout/pl.f4d106fed2bd41149aaacabb233eb5eb', icon: Radio },
    { title: 'Cooldown & Mobility', subtitle: 'Apple Music • Recovery Flow', url: 'https://music.apple.com/us/playlist/pure-yoga/pl.c2800c7a56e4406e9d59c9d2e5c1e0c4', icon: Disc },
  ],
};

export default function SoundtrackModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();
  const [musicLinks, setMusicLinks] = useState({ spotify: '', youtube: '', apple: '' });
  const [activePlatform, setActivePlatform] = useState('spotify');
  const [tempUrl, setTempUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_evt, gesture) => {
        if (gesture.dy > 0) dragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dy > 90 || gesture.vy > 0.7) {
          Animated.timing(dragY, {
            toValue: 480,
            duration: 180,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }).start(() => onCloseRef.current?.());
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            tension: 120,
            friction: 14,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, {
          toValue: 0,
          tension: 120,
          friction: 14,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    let active = true;
    async function loadSavedLinks() {
      try {
        const user = await getAuthenticatedUser();
        const key = scopeUserKey(STORAGE_KEYS.MUSIC_LINKS_PREFIX, user?.id);
        const saved = await secureGetItem(key);
        if (!active || !saved) return;
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setMusicLinks({
            spotify: validateAndNormalizeMusicUrl(parsed.spotify) || '',
            youtube: validateAndNormalizeMusicUrl(parsed.youtube) || '',
            apple: validateAndNormalizeMusicUrl(parsed.apple) || '',
          });
        }
      } catch {
        // Non-fatal
      }
    }
    if (visible) {
      loadSavedLinks();
    }
    return () => {
      active = false;
    };
  }, [visible]);

  useEffect(() => {
    if (visible) {
      setErrorMsg('');
      setRendered(true);
      dragY.setValue(0);
      progress.stopAnimation();
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (rendered) {
      progress.stopAnimation();
      Animated.timing(progress, {
        toValue: 0,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          dragY.setValue(0);
          setRendered(false);
        }
      });
    }
  }, [visible, rendered, progress, dragY]);

  const currentPlatform = PLATFORMS.find((p) => p.id === activePlatform) || PLATFORMS[0];
  const savedUrl = musicLinks[activePlatform];
  const curatedMixes = CURATED_MIXES_BY_PLATFORM[activePlatform] || CURATED_MIXES_BY_PLATFORM.spotify;

  const toWebFallbackUrl = (url) => {
    const spotifyMatch = String(url || '').match(SPOTIFY_URI_REGEX);
    if (spotifyMatch) {
      return `https://open.spotify.com/${spotifyMatch[1].toLowerCase()}/${spotifyMatch[2]}`;
    }
    return null;
  };

  const handleSaveLink = async () => {
    const validated = validateAndNormalizeMusicUrl(tempUrl);
    if (!validated) {
      setErrorMsg('Enter an official HTTPS Spotify, YouTube Music, or Apple Music URL.');
      return;
    }
    try {
      const user = await getAuthenticatedUser();
      const key = scopeUserKey(STORAGE_KEYS.MUSIC_LINKS_PREFIX, user?.id);
      const updated = { ...musicLinks, [activePlatform]: validated };
      setMusicLinks(updated);
      await secureSetItem(key, JSON.stringify(updated));
      setTempUrl('');
      setErrorMsg('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      setErrorMsg('Could not save link locally.');
    }
  };

  const handleRemoveLink = async () => {
    try {
      const user = await getAuthenticatedUser();
      const key = scopeUserKey(STORAGE_KEYS.MUSIC_LINKS_PREFIX, user?.id);
      const updated = { ...musicLinks, [activePlatform]: '' };
      setMusicLinks(updated);
      await secureSetItem(key, JSON.stringify(updated));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } catch {}
  };

  const handleOpenExternal = async (url) => {
    const safeUrl = validateAndNormalizeMusicUrl(url);
    if (!safeUrl) {
      setErrorMsg('Blocked unsafe or unsupported audio link.');
      return;
    }
    setErrorMsg('');
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      await Linking.openURL(safeUrl);
    } catch {
      const fallback = toWebFallbackUrl(safeUrl);
      if (fallback) {
        try {
          await Linking.openURL(fallback);
          return;
        } catch {}
      }
      setErrorMsg(`Unable to open ${currentPlatform.label} on this device.`);
    }
  };

  if (!rendered) return null;

  return (
    <Modal
      visible={rendered}
      animationType="none"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.52)',
            opacity: progress,
          }}
        >
          <TouchableOpacity activeOpacity={1} className="flex-1" onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{
            transform: [
              {
                translateY: Animated.add(
                  progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [480, 0],
                  }),
                  dragY
                ),
              },
            ],
            paddingBottom: Math.max(insets.bottom, 12) + 10,
          }}
          className="bg-white rounded-t-[40px] pt-3.5 px-7 shadow-2xl"
        >
          <View {...panResponder.panHandlers}>
            <View className="w-10 h-1 bg-gray-200 rounded-full self-center mb-4" />
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-gray-900 text-2xl font-black tracking-tight">Soundtrack Hub</Text>
                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-0.5">
                  Quick Launch Training Audio
                </Text>
              </View>
              <TouchableOpacity activeOpacity={0.85} onPress={onClose} className="bg-gray-100 p-3 rounded-2xl">
                <X color="#111" size={20} />
              </TouchableOpacity>
            </View>
          </View>

          <View className="flex-row bg-gray-100 p-1.5 rounded-2xl mb-5">
            {PLATFORMS.map((platform) => {
              const isSelected = activePlatform === platform.id;
              return (
                <TouchableOpacity activeOpacity={0.85} 
                  key={platform.id}
                  onPress={() => {
                    setActivePlatform(platform.id);
                    setErrorMsg('');
                  }}
                  className={`flex-1 py-3 rounded-xl items-center ${isSelected ? 'bg-white shadow-sm' : ''}`}
                >
                  <Text
                    className={`font-black text-[10px] uppercase tracking-widest ${
                      isSelected ? platform.textClass : 'text-gray-400'
                    }`}
                  >
                    {platform.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {!savedUrl ? (
            <View>
              <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-5 mb-4">
                <Text className="text-gray-900 font-black text-xs uppercase tracking-widest mb-3">
                  Pin Your {currentPlatform.label} Playlist
                </Text>
                <TextInput
                  className="bg-white border border-gray-100 rounded-2xl px-4 py-3.5 text-gray-900 font-bold text-sm"
                  placeholder={`Paste ${currentPlatform.label} playlist URL...`}
                  placeholderTextColor="#94A3B8"
                  value={tempUrl}
                  maxLength={500}
                  onChangeText={(val) => {
                    setTempUrl(val);
                    if (errorMsg) setErrorMsg('');
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {errorMsg ? (
                  <Text className="text-rose-500 font-bold text-xs mt-2 ml-1">{errorMsg}</Text>
                ) : null}
              </View>

              <View className="flex-row space-x-3 mb-6">
                <TouchableOpacity activeOpacity={0.85}
                  onPress={handleSaveLink}
                  disabled={!tempUrl.trim()}
                  className={`flex-1 py-4 rounded-2xl items-center ${
                    tempUrl.trim() ? 'bg-[#FF5722]' : 'bg-gray-200'
                  }`}
                >
                  <Text className="text-white font-black text-xs uppercase tracking-widest">Save Playlist</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => handleOpenExternal(currentPlatform.defaultSearch)}
                  className="bg-gray-900 px-5 py-4 rounded-2xl flex-row items-center justify-center"
                >
                  <ExternalLink color="white" size={15} />
                  <Text className="text-white font-black text-[10px] uppercase tracking-widest ml-2">Browse</Text>
                </TouchableOpacity>
              </View>

              <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[2.5px] mb-3 ml-1">
                Curated {currentPlatform.label} Stations
              </Text>
              {curatedMixes.map((mix, idx) => {
                const IconComp = mix.icon;
                return (
                  <TouchableOpacity activeOpacity={0.85}
                    key={idx}
                    onPress={() => handleOpenExternal(mix.url)}
                    className={`flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl p-3.5 ${
                      idx < curatedMixes.length - 1 ? 'mb-2.5' : ''
                    }`}
                  >
                    <View className="bg-orange-500/10 p-2.5 rounded-xl mr-3.5">
                      <IconComp color="#FF5722" size={18} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-gray-900 font-black text-sm">{mix.title}</Text>
                      <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-wider mt-0.5">
                        {mix.subtitle}
                      </Text>
                    </View>
                    <ExternalLink color="#94A3B8" size={16} />
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View>
              <View className="bg-[#1A1C1E] rounded-[32px] p-6 mb-1">
                <View className="flex-row items-center mb-5">
                  <View className={`p-3 rounded-2xl mr-4 ${currentPlatform.bgClass}`}>
                    <Music color="white" size={22} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-black text-lg tracking-tight">
                      {currentPlatform.label} Workout Mix
                    </Text>
                    <Text className="text-white/40 text-[10px] font-bold mt-0.5" numberOfLines={1}>
                      {savedUrl}
                    </Text>
                  </View>
                </View>

                <View className="flex-row space-x-3">
                  <TouchableOpacity activeOpacity={0.85} 
                    onPress={() => handleOpenExternal(savedUrl)}
                    className="flex-1 bg-[#FF5722] py-4 rounded-2xl flex-row items-center justify-center"
                  >
                    <ExternalLink color="white" size={16} />
                    <Text className="text-white font-black text-xs uppercase tracking-widest ml-2">
                      Open in {currentPlatform.label}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={handleRemoveLink}
                    className="bg-white/10 px-4 py-4 rounded-2xl items-center justify-center"
                  >
                    <Trash2 color="#FCA5A5" size={18} />
                  </TouchableOpacity>
                </View>
              </View>
              {errorMsg ? (
                <Text className="text-rose-500 font-bold text-xs text-center mt-1">{errorMsg}</Text>
              ) : null}
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
