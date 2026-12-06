import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing } from '../../config/theme';
import { usePlaceSearch } from '../../hooks/usePlaceSearch';
import type { Place } from '../../types/place';

type Props = {
  onSelect: (place: Place) => void;
  onClear: () => void;
};

export function SearchBar({ onSelect, onClear }: Props) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const { results, loading, error } = usePlaceSearch(query, focused);

  const showPanel = focused && query.trim().length >= 3;

  const handlePick = (place: Place) => {
    setQuery(place.name);
    // Cierra el teclado y quita el foco del campo (dispara onBlur)
    Keyboard.dismiss();
    setFocused(false);
    onSelect(place);
  };

  const handleClear = () => {
    setQuery('');
    onClear();
  };

  return (
    <View>
      <View style={styles.inputRow}>
        <Text style={styles.icon}>🔍</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Buscar en Hermosillo"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <Pressable onPress={handleClear} hitSlop={12} accessibilityLabel="Borrar búsqueda">
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        )}
      </View>

      {showPanel && (
        <View style={styles.panel}>
          {loading && <Text style={styles.info}>Buscando…</Text>}
          {!loading && error && <Text style={styles.error}>{error}</Text>}
          {!loading && !error && results.length === 0 && (
            <Text style={styles.info}>Sin resultados</Text>
          )}
          {!loading &&
            !error &&
            results.map((place) => (
              <Pressable
                key={place.id}
                style={styles.item}
                onPress={() => handlePick(place)}
              >
                <Text style={styles.itemName} numberOfLines={1}>
                  {place.name}
                </Text>
                {place.label !== place.name && (
                  <Text style={styles.itemLabel} numberOfLines={1}>
                    {place.label}
                  </Text>
                )}
              </Pressable>
            ))}
          <Text style={styles.attribution}>Datos © colaboradores de OpenStreetMap</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 48,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
    borderRadius: radius.md,
  },
  icon: { fontSize: 15 },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: { color: colors.textMuted, fontSize: 16 },
  panel: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.xs,
  },
  info: { color: colors.textMuted, fontSize: 13, padding: spacing.md },
  attribution: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'right',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  error: { color: colors.danger, fontSize: 13, padding: spacing.md },
  item: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  itemName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  itemLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});