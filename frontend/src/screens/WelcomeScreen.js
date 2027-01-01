import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ClayButton,
  ClayCard,
  MintBackdropDecor,
} from '../components/ClayUI';
import { CLAY, clayShadow } from '../theme/clay';

const HERO_IMAGES = [
  require('../../assets/welcome-hero.jpg'),
  require('../../assets/welcome-hero-2.jpg'),
  require('../../assets/welcome-hero-3.jpg'),
];

const SIMPLE_STEPS = [
  { num: '1', text: 'Post a task with your amount.', tint: '#E0F5EE' },
  { num: '2', text: 'Nearby people send requests.', tint: '#FEF5DC' },
  { num: '3', text: 'Accept, chat and get it done.', tint: '#E6F0FE' },
];

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function getSlotTargets(slot) {
  if (slot === 0) {
    return { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 };
  }
  if (slot === 1) {
    return { x: 64, y: 12, scale: 0.78, opacity: 0.78, rotate: 7 };
  }
  return { x: -64, y: 12, scale: 0.78, opacity: 0.78, rotate: -7 };
}

export default function WelcomeScreen({ onCreateAccount, onLogin }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const enterOpacity = useRef(new Animated.Value(0)).current;
  const enterSlide = useRef(new Animated.Value(20)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const cardAnims = useRef(
    HERO_IMAGES.map((_, idx) => {
      const target = getSlotTargets(idx);
      return {
        x: new Animated.Value(target.x),
        y: new Animated.Value(target.y),
        scale: new Animated.Value(target.scale),
        opacity: new Animated.Value(target.opacity),
        rotate: new Animated.Value(target.rotate),
      };
    })
  ).current;

  function restartAutoScroll() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 2600);
  }

  function stepDeck(delta) {
    setActiveIndex(
      (prev) => (prev + delta + HERO_IMAGES.length) % HERO_IMAGES.length
    );
    restartAutoScroll();
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => {
        dragX.setValue(Math.max(-90, Math.min(90, gesture.dx)));
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -35) {
          stepDeck(1);
        } else if (gesture.dx > 35) {
          stepDeck(-1);
        }
        Animated.spring(dragX, {
          toValue: 0,
          friction: 7,
          tension: 60,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragX, {
          toValue: 0,
          friction: 7,
          tension: 60,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 480,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(enterSlide, {
        toValue: 0,
        friction: 7,
        tension: 60,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    floatLoop.start();
    restartAutoScroll();

    return () => {
      floatLoop.stop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enterOpacity, enterSlide, floatAnim]);

  useEffect(() => {
    const animations = HERO_IMAGES.flatMap((_, idx) => {
      const slot = (idx - activeIndex + HERO_IMAGES.length) % HERO_IMAGES.length;
      const target = getSlotTargets(slot);
      const anim = cardAnims[idx];
      return [
        Animated.spring(anim.x, {
          toValue: target.x,
          friction: 7,
          tension: 52,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(anim.y, {
          toValue: target.y,
          friction: 7,
          tension: 52,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(anim.scale, {
          toValue: target.scale,
          friction: 7,
          tension: 52,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(anim.opacity, {
          toValue: target.opacity,
          duration: 360,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(anim.rotate, {
          toValue: target.rotate,
          friction: 7,
          tension: 52,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ];
    });

    Animated.parallel(animations).start();
  }, [activeIndex, cardAnims]);

  const floatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.container}>
        <View style={styles.deckStage} {...panResponder.panHandlers}>
          <MintBackdropDecor scale={1} />
          {HERO_IMAGES.map((imgSource, idx) => {
            const slot = (idx - activeIndex + HERO_IMAGES.length) % HERO_IMAGES.length;
            const isFront = slot === 0;
            const anim = cardAnims[idx];
            const rotateDeg = anim.rotate.interpolate({
              inputRange: [-10, 10],
              outputRange: ['-10deg', '10deg'],
            });

            return (
              <Animated.View
                key={idx}
                style={[
                  styles.deckCard,
                  clayShadow(isFront ? 12 : 4),
                  {
                    zIndex: isFront ? 3 : slot === 1 ? 2 : 1,
                    elevation: isFront ? 12 : slot === 1 ? 5 : 2,
                    opacity: anim.opacity,
                    transform: [
                      {
                        translateX: isFront
                          ? Animated.add(anim.x, dragX)
                          : anim.x,
                      },
                      {
                        translateY: isFront
                          ? Animated.add(anim.y, floatY)
                          : anim.y,
                      },
                      { scale: anim.scale },
                      { rotate: rotateDeg },
                    ],
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    setActiveIndex(idx);
                    restartAutoScroll();
                  }}
                  style={styles.deckPress}
                >
                  <Image
                    source={imgSource}
                    style={styles.heroImage}
                    resizeMode="cover"
                  />
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        <Animated.View
          style={[
            styles.bodyWrap,
            {
              opacity: enterOpacity,
              transform: [{ translateY: enterSlide }],
            },
          ]}
        >
          <Text style={styles.title}>HelpCircle</Text>
          <Text style={styles.tagline}>Help Neighbours. Earn Together.</Text>
          <Text style={styles.subtitle}>
            Post a task, set your amount, and connect with people nearby who are
            ready to help.
          </Text>

          <ClayCard style={styles.howCard}>
            <Text style={styles.howTitle}>How it works</Text>
            {SIMPLE_STEPS.map((step, index) => (
              <View
                key={step.num}
                style={[
                  styles.stepRow,
                  index === SIMPLE_STEPS.length - 1 && { marginBottom: 0 },
                ]}
              >
                <View
                  style={[
                    styles.stepBubble,
                    clayShadow(3),
                    { backgroundColor: step.tint },
                  ]}
                >
                  <Text style={styles.stepNum}>{step.num}</Text>
                </View>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </ClayCard>

          <View style={[styles.promisePill, clayShadow(3)]}>
            <Text style={styles.promiseBold}>
              No commission. No extra charges.
            </Text>
            <Text style={styles.promiseSub}>Just people helping people! ❤️</Text>
          </View>

          <ClayButton
            title="Login"
            onPress={onLogin}
            style={styles.primaryBtn}
          />

          <ClayButton
            title="Don't have an account? Sign Up"
            variant="secondary"
            onPress={onCreateAccount}
            style={styles.secondaryBtn}
          />
        </Animated.View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  deckStage: {
    width: 310,
    height: 224,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  deckCard: {
    position: 'absolute',
    width: 206,
    height: 206,
    borderRadius: 34,
    padding: 6,
    backgroundColor: CLAY.surface,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  deckPress: {
    width: '100%',
    height: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
  },
  bodyWrap: {
    width: '100%',
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 2,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '800',
    color: CLAY.primaryLip,
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: CLAY.textMuted,
    textAlign: 'center',
    marginBottom: 12,
  },
  howCard: {
    width: '100%',
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  howTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 9,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  stepBubble: {
    width: 28,
    height: 28,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 2.5,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '900',
    color: CLAY.text,
  },
  stepText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: CLAY.text,
  },
  promisePill: {
    width: '100%',
    backgroundColor: '#E0F5EE',
    borderRadius: 18,
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: 'center',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: '#B8D8CD',
    borderRightColor: '#C4E0D6',
    marginBottom: 12,
  },
  promiseBold: {
    fontSize: 13,
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  promiseSub: {
    fontSize: 12.5,
    fontWeight: '700',
    color: CLAY.text,
    marginTop: 2,
  },
  primaryBtn: {
    width: '100%',
    marginBottom: 10,
  },
  secondaryBtn: {
    width: '100%',
  },
});
