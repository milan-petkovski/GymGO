import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Animated,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Music, X, ExternalLink, Trash2, Radio, Disc, Flame } from 'lucide-react-native';

const STORAGE_KEY = 'gymgo_music_links';

const PLATFORMS = [
  { id: 'spotify', label: 'Spotify', accent: '#22C55E', textClass: 'text-green-600', bgClass: 'bg-green-500', defaultSearch: 'https://open.spotify.com/genre/0JQ5DAqbMKFAXlCG6QvYQ4' },
  { id: 'youtube', label: 'YouTube', accent: '#EF4444', textClass: 'text-red-600', bgClass: 'bg-red-500', defaultSearch: 'https://music.youtube.com/moods_and_genres' },
  { id: 'apple', label: 'Apple Music', accent: '#F43F5E', textClass: 'text-rose-600', bgClass: 'bg-rose-500', defaultSearch: 'https://music.apple.com/us/curator/apple-music-fitness/1538252145' },
];

const CURATED_MIXES = [
  { title: 'Heavy Compound Focus', subtitle: '130-145 BPM Power Mix', url: 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP', icon: Flame },
  { title: 'High-Tempo Conditioning', subtitle: '150+ BPM Metabolic Pace', url: 'https://open.spotify.com/playlist/37i9dQZF1DX70RN3TfWWJh', icon: Radio },
  { title: 'Mobility & Decompression', subtitle: 'Low-BPM Recovery Flow', url: 'https://open.spotify.com/playlist/37i9dQZF1DWZqd5JICZI0u', icon: Disc },
];

export default function SoundtrackModal({ visible, onClose }) {
  const [musicLinks, setMusicLinks] = useState({ spotify: '', youtube: '', apple: '' });
  const [activePlatform, setActivePlatform] = useState('spotify');
  const [tempUrl, setTempUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const slideAnim = useRef(new Animated.Value(600)).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved) {
          const parsed = JSON.parse(saved);
          setMusicLinks({ spotify: '', youtube: '', apple: '', ...parsed });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (visible) {
      setErrorMsg('');
      slideAnim.setValue(600);
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 9,
        tension: 38,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  const currentPlatform = PLATFORMS.find((p) => p.id === activePlatform) || PLATFORMS[0];
  const savedUrl = musicLinks[activePlatform];

  const normalizeUrl = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(https?:\/\/|spotify:|music:)/i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const handleSaveLink = async () => {
    const normalized = normalizeUrl(tempUrl);
    if (!normalized || normalized.length < 10) {
      setErrorMsg('Enter a valid playlist or station URL.');
      return;
    }
    try {
      const updated = { ...musicLinks, [activePlatform]: normalized };
      setMusicLinks(updated);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setTempUrl('');
      setErrorMsg('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setErrorMsg('Could not save link locally.');
    }
  };

  const handleRemoveLink = async () => {
    try {
      const updated = { ...musicLinks, [activePlatform]: '' };
      setMusicLinks(updated);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  };

  const handleOpenExternal = async (url) => {
    if (!url) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await Linking.openURL(url);
    } catch {
      setErrorMsg('Unable to open music app on this device.');
    }
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/50 justify-end"
      >
        <TouchableOpacity activeOpacity={1} className="absolute inset-0" onPress={onClose} />
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
            opacity: slideAnim.interpolate({ inputRange: [0, 600], outputRange: [1, 0] }),
          }}
          className="bg-white rounded-t-[44px] p-7 pb-10 shadow-2xl"
        >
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

              <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[3px] mb-3 ml-1">
                Curated Training Stations
              </Text>
              {CURATED_MIXES.map((mix, idx) => {
                const IconComp = mix.icon;
                return (
                  <TouchableOpacity activeOpacity={0.85}
                    key={idx}
                    onPress={() => handleOpenExternal(mix.url)}
                    className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl p-3.5 mb-2.5"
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
              <View className="bg-[#1A1C1E] rounded-[32px] p-6 mb-5">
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
                      Launch Playlist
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
