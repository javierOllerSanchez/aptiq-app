import { tokens } from '@aptiq/tokens';
import { StyleSheet, View } from 'react-native';

import { Glass } from './glass';
import { Icon, type IconName } from './icon';
import { PressScale } from './press-scale';
import { Text } from './text';

const { color, radius, border, size, spacing, opacity } = tokens;

/** onInk: secundario sobre una tarjeta de tinta (simulacro de Inicio). */
/** `ink`: fondo de tinta, para cuando el amarillo ya lo lleva otro elemento (la llama de la racha). */
export type ButtonVariant = 'primary' | 'secondary' | 'onInk' | 'ink' | 'glass' | 'text';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityHint,
  icon,
  accessibilityLabel,
}: {
  label: string;
  /** Icono delante del texto (p. ej. los propios de Inicio). */
  icon?: IconName;
  /** Lo que dice el lector si el texto visible es corto («Anuncio»). */
  accessibilityLabel?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const tinta = variant === 'onInk' ? 'paper' : variant === 'ink' ? 'paperCard' : 'ink';
  const texto = (
    <Text
      variant="button"
      weight={variant === 'primary' ? 700 : 600}
      color={tinta}
      style={styles.label}
    >
      {label}
    </Text>
  );
  const content = icon ? (
    <View style={styles.conIcono}>
      <Icon name={icon} color={tinta} />
      {texto}
    </View>
  ) : (
    texto
  );
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      {...(accessibilityLabel !== undefined && { accessibilityLabel })}
      {...(accessibilityHint !== undefined && { accessibilityHint })}
      style={[styles.base, disabled && { opacity: opacity.disabled }]}
    >
      {variant === 'glass' ? (
        <Glass radius={radius.button} style={styles.inner}>
          {content}
        </Glass>
      ) : (
        <View
          style={[
            styles.inner,
            variant !== 'text' && styles.bordered,
            variant === 'primary' && styles.primary,
            variant === 'onInk' && styles.onInk,
            variant === 'ink' && styles.ink,
          ]}
        >
          {content}
        </View>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: size.buttonHeight, minWidth: size.touchMin },
  inner: {
    flexGrow: 1,
    minHeight: size.buttonHeight,
    borderRadius: radius.button,
    paddingHorizontal: spacing.l,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bordered: { borderWidth: border.default, borderColor: color.ink },
  primary: { backgroundColor: color.highlighter },
  onInk: { borderColor: color.paper },
  ink: { backgroundColor: color.ink },
  // Con texto grande o una etiqueta larga, las dos líneas van centradas.
  label: { textAlign: 'center' },
  conIcono: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
});
