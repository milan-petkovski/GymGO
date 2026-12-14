import React, { useRef, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

const FadeInView = React.memo(function FadeInView({
  delay = 0,
  children,
  style,
  ready = true,
  trigger: _trigger,
  ...props
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(6)).current;
  const scale = useRef(new Animated.Value(0.99)).current;

  const hasAnimated = useRef(false);
  const effectiveDelay = Math.min(Math.max(0, delay), 110);

  useEffect(() => {
    if (!ready) {
      if (!hasAnimated.current) {
        opacity.setValue(0);
        translateY.setValue(6);
        scale.setValue(0.99);
      }
      return undefined;
    }

    if (hasAnimated.current) {
      return undefined;
    }

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        delay: effectiveDelay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        delay: effectiveDelay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 9,
        tension: 80,
        delay: effectiveDelay,
        useNativeDriver: true,
      }),
    ]);

    hasAnimated.current = true;
    anim.start(({ finished }) => {
      if (!finished) {
        opacity.setValue(1);
        translateY.setValue(0);
        scale.setValue(1);
      }
    });

    return () => {
      anim.stop();
    };
  }, [ready, effectiveDelay, opacity, translateY, scale]);

  return (
    <Animated.View
      {...props}
      renderToHardwareTextureAndroid
      style={[{ opacity, transform: [{ translateY }, { scale }] }, style]}
    >
      {children}
    </Animated.View>
  );
});

export default FadeInView;
