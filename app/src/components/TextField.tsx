import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { colors, sizes, space } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  secure?: boolean;
  left?: ReactNode;
};

export function TextField({
  label,
  error,
  secure,
  left,
  ...rest
}: Props) {
  const [hidden, setHidden] = useState(Boolean(secure));

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.box,
          Boolean(error) && { borderColor: colors.error },
        ]}
      >
        {left}
        <TextInput
          {...rest}
          accessibilityLabel={label}
          secureTextEntry={secure ? hidden : false}
          placeholderTextColor={colors.placeholder}
          style={[
            styles.input,
            Platform.OS === 'web'
              ? ({ outlineWidth: 0 } as object)
              : null,
          ]}
        />
        {secure && (
          <Pressable
            onPress={() => setHidden((current) => !current)}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Text style={styles.toggle}>
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.md },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: space.sm,
  },
  box: {
    height: sizes.control,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: sizes.radiusInput,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    height: '100%',
  },
  toggle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.muted,
    marginLeft: space.sm,
  },
  error: {
    fontSize: 13,
    color: colors.error,
    marginTop: space.xs,
  },
});
