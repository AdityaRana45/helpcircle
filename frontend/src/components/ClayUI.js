import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CLAY, STATUS_COLORS, clayShadow } from '../theme/clay';

export function ClayCard({ children, style, tint }) {
  return (
    <View
      style={[
        styles.card,
        clayShadow(7),
        tint ? { backgroundColor: tint } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ClayButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const palette = {
    primary: {
      bg: CLAY.primary,
      top: CLAY.primaryLight,
      lip: CLAY.primaryLip,
      text: '#FFFFFF',
    },
    secondary: {
      bg: CLAY.surface,
      top: '#FFFFFF',
      lip: CLAY.bevelBottom,
      text: CLAY.text,
    },
    danger: {
      bg: CLAY.coral,
      top: '#F37A7A',
      lip: CLAY.coralLip,
      text: '#FFFFFF',
    },
    soft: {
      bg: CLAY.surfaceSoft,
      top: '#FFFFFF',
      lip: CLAY.bevelBottom,
      text: CLAY.primaryLip,
    },
  }[variant] || {
    bg: CLAY.primary,
    top: CLAY.primaryLight,
    lip: CLAY.primaryLip,
    text: '#FFFFFF',
  };

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        clayShadow(pressed ? 2 : 6),
        {
          backgroundColor: palette.bg,
          borderTopColor: palette.top,
          borderLeftColor: palette.top,
          borderRightColor: palette.lip,
          borderBottomColor: palette.lip,
          borderBottomWidth: pressed ? 2 : 5,
          transform: [{ translateY: pressed ? 2 : 0 }],
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={palette.text}
              style={{ marginRight: 7 }}
            />
          ) : null}
          <Text style={[styles.buttonText, { color: palette.text }, textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function ClayInput({ label, icon, style, secureTextEntry, ...props }) {
  const [hidden, setHidden] = useState(true);

  return (
    <View style={[styles.inputGroup, style]}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View style={[styles.inputWrap, props.multiline && styles.inputWrapMultiline]}>
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color="#5C746D"
            style={[styles.inputIcon, props.multiline && { marginTop: 3 }]}
          />
        ) : null}
        <TextInput
          placeholderTextColor="#7D968E"
          secureTextEntry={secureTextEntry ? hidden : false}
          style={[
            styles.inputInner,
            props.multiline && styles.inputMultiline,
          ]}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={8}
            style={styles.eyeBtn}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={19}
              color="#5C746D"
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function ClayBadge({ status, label, bg, color }) {
  const mapped = status ? STATUS_COLORS[status.toLowerCase()] : null;
  const finalBg = bg || mapped?.bg || '#E5E7EB';
  const finalColor = color || mapped?.text || '#374151';
  const finalLabel = label || mapped?.label || status || '';

  return (
    <View style={[styles.badge, { backgroundColor: finalBg }]}>
      <Text style={[styles.badgeText, { color: finalColor }]}>{finalLabel}</Text>
    </View>
  );
}

export function ClayPill({ label, selected, onPress, icon, vectorIcon }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        icon && styles.pillWithIcon,
        selected ? styles.pillSelected : styles.pillUnselected,
        pressed && { opacity: 0.85 },
      ]}
    >
      {icon ? (
        <Image source={icon} style={styles.pillIcon} resizeMode="cover" />
      ) : vectorIcon ? (
        <Ionicons
          name={vectorIcon}
          size={15}
          color={selected ? '#FFFFFF' : CLAY.primaryLip}
          style={{ marginRight: 6 }}
        />
      ) : null}
      <Text
        style={[
          styles.pillText,
          selected ? styles.pillTextSelected : styles.pillTextUnselected,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ClayAvatar({ name, size = 46 }) {
  const letter = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <View
      style={[
        styles.avatar,
        clayShadow(4),
        {
          width: size,
          height: size,
          borderRadius: size / 2.4,
        },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.42 }]}>
        {letter}
      </Text>
    </View>
  );
}

export function ClayBackButton({ onPress, label }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.backBtn,
        clayShadow(pressed ? 2 : 5),
        {
          borderBottomWidth: pressed ? 2 : 4,
          transform: [{ translateY: pressed ? 1 : 0 }],
        },
      ]}
    >
      <View style={styles.chevronWrap}>
        <View style={[styles.chevronArm, styles.chevronTop]} />
        <View style={[styles.chevronArm, styles.chevronBottom]} />
      </View>
      {label ? <Text style={styles.backBtnLabel}>{label}</Text> : null}
    </Pressable>
  );
}

export function MintBackdropDecor({ scale = 1 }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.decorWrap,
        scale !== 1 ? { transform: [{ scale }] } : null,
      ]}
    >
      <View style={styles.blobMain} />
      <View style={styles.blobLeft} />
      <View style={styles.blobRight} />
      <View style={styles.blobTop} />

      <Ionicons
        name="heart"
        size={14}
        color="#A6DAC6"
        style={{ position: 'absolute', top: 18, left: 26, opacity: 0.9 }}
      />
      <Ionicons
        name="leaf"
        size={28}
        color="#B8E3D2"
        style={{
          position: 'absolute',
          bottom: 14,
          left: 6,
          transform: [{ rotate: '-34deg' }],
          opacity: 0.85,
        }}
      />
      <Ionicons
        name="leaf-outline"
        size={22}
        color="#9CD4BE"
        style={{
          position: 'absolute',
          top: 14,
          right: 14,
          transform: [{ rotate: '28deg' }],
          opacity: 0.9,
        }}
      />
      <Ionicons
        name="leaf"
        size={24}
        color="#B4E0CF"
        style={{
          position: 'absolute',
          bottom: 12,
          right: 10,
          transform: [{ rotate: '42deg' }],
          opacity: 0.85,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: CLAY.surface,
    borderRadius: 26,
    padding: 18,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 3,
    borderBottomWidth: 5,
    borderTopColor: CLAY.borderLight,
    borderLeftColor: CLAY.borderLight,
    borderRightColor: CLAY.bevelRight,
    borderBottomColor: CLAY.bevelBottom,
  },
  button: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: CLAY.text,
    marginBottom: 6,
    marginLeft: 4,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.recessed,
    borderRadius: 18,
    paddingHorizontal: 14,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#C2D6CE',
    borderLeftColor: '#C7DBD3',
    borderRightColor: '#FFFFFF',
    borderBottomColor: '#FFFFFF',
  },
  inputWrapMultiline: {
    alignItems: 'flex-start',
    paddingTop: 10,
  },
  inputIcon: {
    marginRight: 9,
  },
  inputInner: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: CLAY.text,
  },
  eyeBtn: {
    paddingLeft: 8,
    paddingVertical: 6,
  },
  inputMultiline: {
    minHeight: 78,
    paddingTop: 0,
    textAlignVertical: 'top',
  },
  badge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3,
    borderRightWidth: 2,
  },
  pillWithIcon: {
    paddingLeft: 8,
    paddingVertical: 6,
  },
  pillIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 7,
  },
  pillSelected: {
    backgroundColor: CLAY.primary,
    borderTopColor: CLAY.primaryLight,
    borderLeftColor: CLAY.primaryLight,
    borderBottomColor: CLAY.primaryLip,
    borderRightColor: CLAY.primaryLip,
  },
  pillUnselected: {
    backgroundColor: CLAY.surface,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  pillTextSelected: {
    color: '#FFFFFF',
  },
  pillTextUnselected: {
    color: CLAY.text,
  },
  avatar: {
    backgroundColor: '#D6EFE6',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 3,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: '#B5D3C8',
    borderRightColor: '#C1DDD2',
  },
  avatarText: {
    fontWeight: '800',
    color: CLAY.primaryLip,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: CLAY.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderBottomColor: CLAY.bevelBottom,
    borderRightColor: CLAY.bevelRight,
  },
  chevronWrap: {
    width: 12,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevronArm: {
    position: 'absolute',
    width: 9,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: CLAY.primaryLip,
  },
  chevronTop: {
    transform: [{ translateY: -3 }, { rotate: '-45deg' }],
  },
  chevronBottom: {
    transform: [{ translateY: 3 }, { rotate: '45deg' }],
  },
  backBtnLabel: {
    marginLeft: 6,
    fontSize: 13.5,
    fontWeight: '800',
    color: CLAY.text,
  },
  decorWrap: {
    position: 'absolute',
    width: 310,
    height: 224,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blobMain: {
    position: 'absolute',
    width: 248,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#D6EFE5',
    opacity: 0.72,
    transform: [{ rotate: '-6deg' }],
  },
  blobLeft: {
    position: 'absolute',
    left: 22,
    top: 38,
    width: 118,
    height: 118,
    borderRadius: 60,
    backgroundColor: '#CCEAD9',
    opacity: 0.55,
  },
  blobRight: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 126,
    height: 114,
    borderRadius: 60,
    backgroundColor: '#DDF2F8',
    opacity: 0.68,
  },
  blobTop: {
    position: 'absolute',
    top: 6,
    right: 54,
    width: 112,
    height: 82,
    borderRadius: 48,
    backgroundColor: '#D3EDE3',
    opacity: 0.65,
  },
});
