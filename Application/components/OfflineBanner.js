import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react-native';
import { useNetworkStore, checkConnectivityNow } from '../services/networkService';
import { flushOfflineQueue } from '../services/offlineQueue';

/**
 * Returns 0 when the top OfflineBanner is visible (because the banner already
 * consumes insets.top), and insets.top otherwise — preventing double top gap.
 */
export function useTopInset() {
  const insets = useSafeAreaInsets();
  const isOnline = useNetworkStore((s) => s.isOnline);
  const isSyncing = useNetworkStore((s) => s.isSyncing);
  const pendingCount = useNetworkStore((s) => s.pendingCount);
  const bannerOccupyingTop = !isOnline || isSyncing || pendingCount > 0;
  return bannerOccupyingTop ? 0 : insets.top;
}

export default function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const isOnline = useNetworkStore((s) => s.isOnline);
  const isChecking = useNetworkStore((s) => s.isChecking);
  const isSyncing = useNetworkStore((s) => s.isSyncing);
  const pendingCount = useNetworkStore((s) => s.pendingCount);
  const lastSyncedAt = useNetworkStore((s) => s.lastSyncedAt);
  const lastSyncedCount = useNetworkStore((s) => s.lastSyncedCount);

  const [showSyncedToast, setShowSyncedToast] = useState(false);

  useEffect(() => {
    if (!lastSyncedAt || lastSyncedCount <= 0) return undefined;
    setShowSyncedToast(true);
    const timer = setTimeout(() => {
      setShowSyncedToast(false);
    }, 2800);
    return () => clearTimeout(timer);
  }, [lastSyncedAt, lastSyncedCount]);

  const handleManualRetry = async () => {
    const online = await checkConnectivityNow(4000);
    if (online) {
      flushOfflineQueue().catch(() => {});
    }
  };

  const showOffline = !isOnline;
  const showSyncing = isOnline && (isSyncing || pendingCount > 0);
  const showSynced = isOnline && !showSyncing && showSyncedToast;

  if (!showOffline && !showSyncing && !showSynced) {
    return null;
  }

  const topPad = Math.max(insets.top, 8);

  if (showOffline) {
    return (
      <View
        style={{
          paddingTop: topPad,
          paddingBottom: 9,
          paddingHorizontal: 16,
          backgroundColor: '#18181B',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.08)',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
          <View
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.18)',
              padding: 6,
              borderRadius: 10,
              marginRight: 10,
            }}
          >
            <WifiOff color="#F59E0B" size={14} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: '800',
                letterSpacing: 0.2,
              }}
              numberOfLines={1}
            >
              Offline Mode
              {pendingCount > 0 ? ` • ${pendingCount} pending sync` : ''}
            </Text>
            <Text
              style={{
                color: '#A1A1AA',
                fontSize: 10,
                fontWeight: '600',
                marginTop: 1,
              }}
              numberOfLines={1}
            >
              Saved locally • Syncs when online
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleManualRetry}
          disabled={isChecking}
          style={{
            backgroundColor: 'rgba(255,255,255,0.12)',
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {isChecking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <RefreshCw color="#FFFFFF" size={12} />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 10,
                  fontWeight: '800',
                  marginLeft: 5,
                  textTransform: 'uppercase',
                }}
              >
                Retry
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  if (showSyncing) {
    return (
      <View
        style={{
          paddingTop: topPad,
          paddingBottom: 9,
          paddingHorizontal: 16,
          backgroundColor: '#FF5722',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: '800',
              marginLeft: 10,
            }}
            numberOfLines={1}
          >
            {isSyncing
              ? `Syncing ${pendingCount > 0 ? pendingCount : ''} offline ${pendingCount === 1 ? 'change' : 'changes'}...`
              : `${pendingCount} offline ${pendingCount === 1 ? 'change' : 'changes'} waiting to sync`}
          </Text>
        </View>

        {!isSyncing && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => flushOfflineQueue().catch(() => {})}
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
            }}
          >
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 10,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              Sync Now
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View
      style={{
        paddingTop: topPad,
        paddingBottom: 9,
        paddingHorizontal: 16,
        backgroundColor: '#10B981',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <CheckCircle2 color="#FFFFFF" size={14} />
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: 12,
          fontWeight: '800',
          marginLeft: 8,
        }}
      >
        All offline changes synced
      </Text>
    </View>
  );
}
