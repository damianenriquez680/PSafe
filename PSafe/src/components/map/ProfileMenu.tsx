import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../../config/theme';

export type Role = 'driver' | 'admin';

const ROLES: { value: Role; label: string; icon: string }[] = [
  { value: 'driver', label: 'Conductor', icon: '🚗' },
  { value: 'admin', label: 'Administrador', icon: '🛠️' },
];

type Props = {
  role: Role;
  onChange: (role: Role) => void;
};

// Botón de perfil (esquina superior izquierda) que despliega las cuentas disponibles
export function ProfileMenu({ role, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const current = ROLES.find((r) => r.value === role) ?? ROLES[0];

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        style={[styles.avatar, role === 'admin' && styles.avatarAdmin]}
        accessibilityLabel="Cambiar de cuenta"
      >
        <Text style={styles.avatarIcon}>{current.icon}</Text>
      </Pressable>

      {open && (
        <View style={styles.menu}>
          <Text style={styles.menuTitle}>Cambiar de cuenta</Text>
          {ROLES.map((item) => {
            const selected = item.value === role;
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  setOpen(false);
                  onChange(item.value);
                }}
                style={[styles.item, selected && styles.itemSelected]}
              >
                <Text style={styles.itemIcon}>{item.icon}</Text>
                <Text style={styles.itemLabel}>{item.label}</Text>
                {selected && <Text style={styles.check}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarAdmin: { borderColor: colors.warning },
  avatarIcon: { fontSize: 22 },
  menu: {
    width: 210,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  menuTitle: {
    color: colors.textMuted,
    fontSize: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  itemSelected: { backgroundColor: colors.surfaceAlt },
  itemIcon: { fontSize: 18 },
  itemLabel: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  check: { color: colors.primary, fontSize: 16, fontWeight: '800' },
});
