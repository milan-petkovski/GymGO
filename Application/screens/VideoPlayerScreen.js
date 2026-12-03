import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  Animated,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as ScreenCapture from 'expo-screen-capture';
import {
  X,
  ShieldCheck,
  ListMusic,
  Play,
  Trophy,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  WifiOff,
} from 'lucide-react-native';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  isNetworkError,
  useNetworkStore,
  checkConnectivityNow,
} from '../services/networkService';
import { trackAppEvent } from '../services/analyticsService';

function getDirectLink(url) {
  if (!url) return null;
  if (url.includes('drive.google.com')) {
    const fileId = url.split('/d/')[1]?.split('/')[0] || url.split('id=')[1]?.split('&')[0];
    if (fileId) return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }
  return url;
}

function formatSeconds(secs) {
  const total = Math.max(0, Math.floor(Number(secs) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function VideoPlayerScreen({ navigation, route }) {
  const { program } = route.params || {};
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [playlist, setPlaylist] = useState([]);
  const [loadingPlaylist, setLoadingPlaylist] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showEpisodes, setShowEpisodes] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerStatus, setPlayerStatus] = useState('loading');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [offlineError, setOfflineError] = useState(false);

  const countdownTimer = useRef(null);
  const durationRef = useRef(0);
  const currentTimeRef = useRef(0);
  const hasPlaybackStartedRef = useRef(false);
  const loadingPlaylistRef = useRef(true);
  const videoUriRef = useRef(null);
  const showSuccessRef = useRef(false);
  const countdownRef = useRef(null);
  const successAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.85)).current;

  loadingPlaylistRef.current = loadingPlaylist;
  showSuccessRef.current = showSuccess;
  countdownRef.current = countdown;

  useEffect(() => {
    trackAppEvent('video_course_opened', {
      program_id: program?.id || 'unknown',
      is_premium: Boolean(program?.is_premium),
    }).catch(() => {});
    fetchPlaylist();

    const enableProtection = async () => {
      try {
        await ScreenCapture.preventScreenCaptureAsync();
      } catch {}
    };
    enableProtection();

    return () => {
      if (countdownTimer.current) clearInterval(countdownTimer.current);
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
    };
  }, [program?.id]);

  const fetchPlaylist = async () => {
    setLoadingPlaylist(true);
    setOfflineError(false);

    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3500);
      if (!online) {
        setPlaylist([]);
        setOfflineError(true);
        setLoadingPlaylist(false);
        return;
      }
    }

    try {
      if (program?.id) {
        // Verify server-side entitlement for paid/premium programs before loading video streams
        const isPaidProgram = Boolean(program.is_premium) || Number(program.price) > 0;
        if (isPaidProgram) {
          const user = await getAuthenticatedUser();
          if (!user) {
            setPlaylist([]);
            navigation.replace('Premium');
            return;
          }

          const [profileRes, purchaseRes] = await Promise.all([
            supabase.from('profiles').select('is_premium, role').eq('id', user.id).maybeSingle(),
            supabase
              .from('user_purchases')
              .select('id')
              .eq('user_id', user.id)
              .eq('program_id', program.id)
              .maybeSingle(),
          ]);

          if (
            (profileRes?.error && isNetworkError(profileRes.error)) ||
            (purchaseRes?.error && isNetworkError(purchaseRes.error))
          ) {
            setPlaylist([]);
            setOfflineError(true);
            return;
          }

          const entitled = Boolean(
            purchaseRes?.data?.id ||
              profileRes?.data?.is_premium ||
              profileRes?.data?.role === 'admin' ||
              profileRes?.data?.role === 'staff' ||
              profileRes?.data?.role === 'trainer'
          );

          if (!entitled) {
            setPlaylist([]);
            navigation.replace('Checkout', { program });
            return;
          }
        }

        const { data, error } = await supabase
          .from('program_videos')
          .select('*')
          .eq('program_id', program.id)
          .order('order_index', { ascending: true });

        if (error && isNetworkError(error)) {
          setPlaylist([]);
          setOfflineError(true);
          return;
        }

        if (!error && data && data.length > 0) {
          setPlaylist(data);
          setLoadingPlaylist(false);
          return;
        }
      }

      const isPaidProgram = Boolean(program?.is_premium) || Number(program?.price) > 0;
      if (!isPaidProgram && program?.video_url) {
        setPlaylist([
          {
            id: program.id || 'single',
            title: program.title || program.name || 'Course Session',
            video_url: program.video_url,
          },
        ]);
      } else {
        setPlaylist([]);
      }
    } catch (err) {
      setPlaylist([]);
      if (isNetworkError(err) || !useNetworkStore.getState().isOnline) {
        setOfflineError(true);
      }
    } finally {
      setLoadingPlaylist(false);
    }
  };

  const currentVideo = playlist[currentIndex] || null;
  const videoUri = loadingPlaylist
    ? null
    : getDirectLink(currentVideo?.video_url || program?.video_url);
  videoUriRef.current = videoUri;

  useEffect(() => {
    setShowSuccess(false);
    setCountdown(null);
    setCurrentTime(0);
    setDuration(0);
    currentTimeRef.current = 0;
    durationRef.current = 0;
    hasPlaybackStartedRef.current = false;
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }
  }, [videoUri, currentIndex]);

  const player = useVideoPlayer(videoUri || null, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.5;
    if (videoUri) {
      p.play();
    }
  });

  useEffect(() => {
    if (!player) return;

    const statusSub = player.addListener('statusChange', ({ status }) => {
      setPlayerStatus(status);
      if (player.duration > 0 && Math.abs(player.duration - durationRef.current) > 0.1) {
        durationRef.current = player.duration;
        setDuration(player.duration);
      }
      if (
        status === 'readyToPlay' &&
        videoUriRef.current &&
        !loadingPlaylistRef.current &&
        !hasPlaybackStartedRef.current &&
        !showSuccessRef.current &&
        countdownRef.current === null
      ) {
        try {
          player.play();
        } catch {}
      }
    });

    const playingSub = player.addListener('playingChange', ({ isPlaying: nowPlaying }) => {
      setIsPlaying(nowPlaying);
      if (nowPlaying && videoUriRef.current && !loadingPlaylistRef.current) {
        hasPlaybackStartedRef.current = true;
      }
    });

    const timeSub = player.addListener('timeUpdate', ({ currentTime: ct }) => {
      const safeCt = Number(ct) || 0;
      currentTimeRef.current = safeCt;
      setCurrentTime(safeCt);
      if (safeCt > 0.25 && videoUriRef.current && !loadingPlaylistRef.current) {
        hasPlaybackStartedRef.current = true;
      }
      if (player.duration > 0 && Math.abs(player.duration - durationRef.current) > 0.1) {
        durationRef.current = player.duration;
        setDuration(player.duration);
      }
    });

    const endSub = player.addListener('playToEnd', () => {
      // Ignore spurious Android ExoPlayer playToEnd events emitted on empty/initial source swaps
      if (loadingPlaylistRef.current || !videoUriRef.current || !hasPlaybackStartedRef.current) {
        return;
      }
      const dur = durationRef.current || player.duration || 0;
      const ct = currentTimeRef.current || player.currentTime || 0;
      if (dur > 2 && ct < dur * 0.8) {
        return;
      }
      try {
        player.pause();
      } catch {}
      if (currentIndex < playlist.length - 1) {
        startCountdown();
      } else {
        setShowSuccess(true);
      }
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        try {
          player.pause();
        } catch {
          // Non-fatal
        }
      }
    });

    return () => {
      statusSub.remove();
      playingSub.remove();
      timeSub.remove();
      endSub.remove();
      appStateSub?.remove?.();
    };
  }, [player, currentIndex, playlist.length]);

  useEffect(() => {
    if (showSuccess) {
      Animated.parallel([
        Animated.timing(successAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(successScale, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showSuccess, successAnim, successScale]);

  const startCountdown = () => {
    setCountdown(5);
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    countdownTimer.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimer.current);
          countdownTimer.current = null;
          setCurrentIndex((idx) => Math.min(idx + 1, playlist.length - 1));
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const playNext = () => {
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }
    if (currentIndex < playlist.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setCountdown(null);
    }
  };

  const selectVideo = (index) => {
    try {
      player?.pause();
    } catch {}
    setCurrentTime(0);
    durationRef.current = 0;
    setDuration(0);
    setCurrentIndex(index);
    setShowEpisodes(false);
    setCountdown(null);
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }
  };

  const togglePlayPause = () => {
    if (!player) return;
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  if (!loadingPlaylist && (offlineError || playerStatus === 'error')) {
    return (
      <View className="flex-1 bg-[#0A0A0A] items-center justify-center px-8">
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <View className="bg-amber-500/15 p-6 rounded-full mb-6 border border-amber-500/30">
          <WifiOff color="#F59E0B" size={44} />
        </View>
        <Text className="text-white text-2xl font-black text-center mb-2">
          Offline Mode
        </Text>
        <Text className="text-white/60 text-center font-medium leading-6 mb-10">
          Video streaming requires an active internet connection. Connect to Wi-Fi or mobile data and try again.
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={fetchPlaylist}
          className="bg-[#FF5722] px-10 py-4 rounded-[24px] flex-row items-center mb-3"
        >
          <RotateCcw color="white" size={16} />
          <Text className="text-white font-black uppercase tracking-widest text-xs ml-2">
            Retry Stream
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          className="px-8 py-3 rounded-[20px]"
        >
          <Text className="text-white/60 font-bold uppercase tracking-widest text-xs">
            Return to Course
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!loadingPlaylist && !videoUri) {
    return (
      <View className="flex-1 bg-[#0A0A0A] items-center justify-center px-8">
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <View className="bg-[#FF5722]/10 p-6 rounded-full mb-6 border border-[#FF5722]/20">
          <AlertCircle color="#FF5722" size={48} />
        </View>
        <Text className="text-white text-2xl font-black text-center mb-2">
          Course Video Pending Upload
        </Text>
        <Text className="text-white/50 text-center font-medium leading-6 mb-10">
          The coach is currently finalizing HD video episodes for {program?.title || 'this course'}. Check back shortly or explore another module.
        </Text>
        <TouchableOpacity activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          className="bg-[#FF5722] px-10 py-4 rounded-[24px]"
        >
          <Text className="text-white font-black uppercase tracking-widest text-xs">
            Return to Course
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#000',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {(loadingPlaylist || playerStatus === 'loading') && (
          <View
            style={{
              position: 'absolute',
              zIndex: 5,
              width: '100%',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(0,0,0,0.6)',
            }}
          >
            <ActivityIndicator color="#FF5722" size="large" />
          </View>
        )}

        {!loadingPlaylist && playerStatus === 'error' && (
          <View
            style={{
              position: 'absolute',
              zIndex: 15,
              width: '100%',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(10,10,10,0.92)',
              paddingHorizontal: 32,
            }}
          >
            <View className="bg-rose-500/15 p-5 rounded-full mb-5 border border-rose-500/30">
              <AlertCircle color="#F43F5E" size={42} />
            </View>
            <Text className="text-white text-xl font-black text-center mb-2">
              Video Stream Unavailable
            </Text>
            <Text className="text-white/60 text-center font-medium text-xs leading-5 mb-7">
              Could not load this episode. Check your internet connection and retry.
            </Text>
            <View className="flex-row items-center">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (player && videoUri) {
                    setPlayerStatus('loading');
                    Promise.resolve(player.replaceAsync ? player.replaceAsync(videoUri) : player.replace(videoUri))
                      .then(() => player.play())
                      .catch(() => setPlayerStatus('error'));
                  }
                }}
                className="bg-[#FF5722] px-6 py-3.5 rounded-2xl flex-row items-center mr-3"
              >
                <RotateCcw color="white" size={15} />
                <Text className="text-white font-black uppercase tracking-widest text-xs ml-2">
                  Retry
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigation.goBack()}
                className="bg-white/10 px-6 py-3.5 rounded-2xl border border-white/15"
              >
                <Text className="text-white font-black uppercase tracking-widest text-xs">
                  Back
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {videoUri && (
          <VideoView
            player={player}
            style={{ width, height }}
            nativeControls={false}
            contentFit="cover"
            surfaceType="textureView"
          />
        )}
      </View>

      {showSuccess && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 200,
            backgroundColor: '#0A0A0A',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Animated.View
            style={{
              opacity: successAnim,
              transform: [{ scale: successScale }],
              alignItems: 'center',
              paddingHorizontal: 32,
              width: '100%',
            }}
          >
            <View className="bg-[#FF5722]/15 h-28 w-28 rounded-full items-center justify-center mb-7 border border-[#FF5722]/30">
              <Trophy color="#FF5722" size={56} />
            </View>

            <View className="flex-row items-center mb-3">
              <CheckCircle2 color="#22C55E" size={18} />
              <Text className="text-green-400 font-black text-xs uppercase tracking-[3px] ml-2">
                Course Module Complete
              </Text>
            </View>

            <Text className="text-white text-4xl font-black text-center tracking-tighter mb-3">
              Session Finished!
            </Text>
            <Text className="text-white/55 text-center font-medium leading-6 mb-9 px-2">
              You have completed all episodes in {program?.title || 'this program'}. Great discipline!
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setShowSuccess(false);
                currentTimeRef.current = 0;
                setCurrentTime(0);
                hasPlaybackStartedRef.current = true;
                if (player) {
                  player.currentTime = 0;
                  player.play();
                }
              }}
              className="bg-white/10 border border-white/15 px-6 py-4 rounded-[22px] w-full flex-row items-center justify-center mb-3"
            >
              <RotateCcw color="white" size={16} />
              <Text className="text-white font-black uppercase tracking-[2px] text-xs text-center ml-2.5">
                Watch Again
              </Text>
            </TouchableOpacity>

            {playlist.length > 1 && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setShowSuccess(false);
                  setCountdown(null);
                  currentTimeRef.current = 0;
                  setCurrentTime(0);
                  if (currentIndex === 0) {
                    hasPlaybackStartedRef.current = true;
                    if (player) {
                      player.currentTime = 0;
                      player.play();
                    }
                  } else {
                    setCurrentIndex(0);
                  }
                }}
                className="bg-white/5 border border-white/10 px-6 py-4 rounded-[22px] w-full flex-row items-center justify-center mb-3"
              >
                <Play color="#FF5722" size={15} fill="#FF5722" />
                <Text className="text-white/90 font-black uppercase tracking-[2px] text-xs text-center ml-2.5">
                  Restart From Episode 1
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.goBack()}
              className="bg-[#FF5722] px-6 py-5 rounded-[22px] w-full items-center justify-center"
            >
              <Text className="text-white font-black uppercase tracking-[2.5px] text-xs text-center">
                Back to Course
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {!showEpisodes && countdown === null && !showSuccess && (
        <View
          style={{ paddingTop: insets.top + 10, zIndex: 50 }}
          className="absolute top-0 left-0 right-0 px-6 flex-row items-center justify-between"
        >
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => navigation.goBack()}
            className="bg-black/60 h-11 w-11 rounded-2xl items-center justify-center border border-white/10"
          >
            <X color="white" size={20} />
          </TouchableOpacity>

          <View className="flex-row items-center bg-black/60 h-11 px-4 rounded-2xl border border-white/10">
            <ShieldCheck color="#22C55E" size={14} />
            <Text className="text-white font-black text-[9px] ml-2 uppercase tracking-[1.5px]">
              Protected Stream
            </Text>
          </View>
        </View>
      )}

      {!showEpisodes && countdown === null && !showSuccess && (
        <TouchableOpacity activeOpacity={1}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}
          onPress={togglePlayPause}
        >
          {!isPlaying && playerStatus === 'readyToPlay' && (
            <View className="flex-1 items-center justify-center">
              <View className="bg-black/50 h-24 w-24 rounded-full items-center justify-center border border-white/15">
                <Play color="white" size={44} fill="white" />
              </View>
            </View>
          )}
        </TouchableOpacity>
      )}

      {countdown !== null && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 100,
            backgroundColor: '#000',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text className="text-white/40 font-black text-xs uppercase tracking-[5px] mb-5">
            Next Episode In
          </Text>
          <Text className="text-white text-[110px] font-black mb-8 leading-[115px]">{countdown}</Text>
          <Text
            className="text-white font-black text-2xl mb-14 px-10 text-center tracking-tight"
            numberOfLines={2}
          >
            {playlist[currentIndex + 1]?.title}
          </Text>
          <TouchableOpacity activeOpacity={0.85}
            onPress={playNext}
            className="bg-[#FF5722] px-12 py-5 rounded-[28px]"
          >
            <Text className="text-white font-black uppercase tracking-[3px] text-xs">Play Now</Text>
          </TouchableOpacity>
        </View>
      )}

      {showEpisodes && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 150,
            backgroundColor: '#0A0A0A',
          }}
        >
          <View
            style={{ paddingTop: insets.top + 20 }}
            className="px-6 flex-row items-center justify-between mb-6"
          >
            <View className="flex-row items-center flex-1 mr-2">
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowEpisodes(false)}
                className="bg-white/10 h-11 w-11 rounded-2xl border border-white/10 items-center justify-center shrink-0"
              >
                <X color="white" size={18} />
              </TouchableOpacity>
              <Text className="text-white font-black text-xl ml-4 tracking-tight flex-1" numberOfLines={1}>
                Course Episodes
              </Text>
            </View>
            <View className="bg-white/5 h-10 px-4 rounded-xl border border-white/10 flex-row items-center shrink-0">
              <ShieldCheck color="#22C55E" size={14} />
              <Text className="text-white font-black text-[9px] ml-2 uppercase tracking-[1.5px]">
                {playlist.length} Modules
              </Text>
            </View>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {playlist.map((item, index) => (
              <TouchableOpacity activeOpacity={0.85}
                key={item.id || index}
                onPress={() => selectVideo(index)}
                style={{
                  width: '100%',
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.05)',
                }}
                className={`flex-row items-center p-6 ${
                  index === currentIndex ? 'bg-white/[0.05]' : 'bg-transparent'
                }`}
              >
                {index === currentIndex && (
                  <View className="absolute left-0 top-0 bottom-0 w-1 bg-[#FF5722]" />
                )}
                <View
                  className={`w-10 h-10 rounded-full items-center justify-center mr-4 ${
                    index === currentIndex ? 'bg-[#FF5722]' : 'bg-white/10'
                  }`}
                >
                  {index === currentIndex ? (
                    <Play color="white" size={18} fill="white" />
                  ) : (
                    <Text className="text-white/50 font-black text-sm">{index + 1}</Text>
                  )}
                </View>
                <View className="flex-1">
                  <Text
                    className={`font-black text-base leading-tight ${
                      index === currentIndex ? 'text-[#FF5722]' : 'text-white'
                    }`}
                    numberOfLines={2}
                  >
                    {item.title}
                  </Text>
                  <Text className="text-white/30 text-[10px] uppercase font-bold tracking-[2px] mt-1">
                    Episode {index + 1}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
            <View style={{ height: 120 }} />
          </ScrollView>
        </View>
      )}

      <View
        className="absolute bottom-0 left-0 right-0"
        style={{ paddingBottom: Math.max(insets.bottom, 16) + 12, zIndex: 40, alignItems: 'center' }}
      >
        <View style={{ width: width - 48 }}>
          {!showEpisodes && countdown === null && !showSuccess && (
            <View className="mb-5">
              <View className="flex-row justify-between items-center mb-2 px-1">
                <Text className="text-white/60 text-[10px] font-black uppercase tracking-widest">
                  {formatSeconds(currentTime)}
                </Text>
                <Text className="text-white/60 text-[10px] font-black uppercase tracking-widest">
                  {formatSeconds(duration)}
                </Text>
              </View>
              <TouchableOpacity activeOpacity={0.85}
                
                onPress={(event) => {
                  const { locationX } = event.nativeEvent;
                  const barWidth = width - 48;
                  const seekPercentage = Math.max(0, Math.min(1, locationX / barWidth));
                  if (player && duration > 0) {
                    player.currentTime = seekPercentage * duration;
                  }
                }}
                className="h-12 justify-center -my-4"
              >
                <View className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <View style={{ width: `${progress * 100}%` }} className="h-full bg-[#FF5722]" />
                </View>
              </TouchableOpacity>
            </View>
          )}

          <View className="flex-row items-center justify-between bg-black/60 px-4 py-3 rounded-[28px] border border-white/10">
            <View className="flex-1 mr-3">
              <Text
                className="text-white text-xs font-black tracking-wider uppercase"
                numberOfLines={1}
              >
                {currentVideo?.title || program?.title || 'Course Session'}
              </Text>
              <View className="flex-row items-center mt-1">
                <View className="w-1.5 h-1.5 rounded-full bg-[#FF5722] mr-2" />
                <Text className="text-white/50 font-bold text-[9px] uppercase tracking-widest">
                  {playlist.length > 1
                    ? `EPISODE ${currentIndex + 1} OF ${playlist.length}`
                    : 'FULL COURSE MODULE'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (player) {
                    player.currentTime = 0;
                    player.play();
                  }
                }}
                className="bg-white/10 border border-white/15 w-11 h-11 rounded-full items-center justify-center mr-2"
              >
                <RotateCcw color="white" size={17} />
              </TouchableOpacity>

              {playlist.length > 1 && (
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => setShowEpisodes(true)}
                  className="bg-[#FF5722] w-11 h-11 rounded-full items-center justify-center"
                >
                  <ListMusic color="white" size={18} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
