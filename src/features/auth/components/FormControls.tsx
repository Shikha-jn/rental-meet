import React, { useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';
import { CheckSquare, Eye, EyeOff, Square } from 'lucide-react-native';
import { colors, radius, shadows, spacing, typography } from '@theme/index';

/* ------------------------------- FormField ------------------------------- */

interface FormFieldProps extends TextInputProps {
    label: string;
    icon?: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
    label,
    icon,
    secureTextEntry,
    style,
    ...rest
}) => {
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    const isPassword = !!secureTextEntry;

    return (
        <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <View style={[styles.fieldBox, focused && styles.fieldBoxFocused]}>
                {icon ? <View style={styles.fieldIcon}>{icon}</View> : null}
                <TextInput
                    {...rest}
                    style={[styles.fieldInput, style]}
                    secureTextEntry={isPassword && hidden}
                    placeholderTextColor={colors.textMuted}
                    onFocus={e => {
                        setFocused(true);
                        rest.onFocus?.(e);
                    }}
                    onBlur={e => {
                        setFocused(false);
                        rest.onBlur?.(e);
                    }}
                />
                {isPassword && (
                    <Pressable onPress={() => setHidden(h => !h)} hitSlop={10}>
                        {hidden ? (
                            <Eye size={20} color={colors.textSecondary} />
                        ) : (
                            <EyeOff size={20} color={colors.textSecondary} />
                        )}
                    </Pressable>
                )}
            </View>
        </View>
    );
};

/* ------------------------------- ChipGroup ------------------------------- */

interface ChipGroupProps {
    label: string;
    options: string[];
    selected: string[];
    onChange: (next: string[]) => void;
    multiple?: boolean;
}

export const ChipGroup: React.FC<ChipGroupProps> = ({
    label,
    options,
    selected,
    onChange,
    multiple,
}) => {
    const toggle = (opt: string) => {
        if (!multiple) return onChange([opt]);
        onChange(selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt]);
    };

    return (
        <View style={styles.fieldWrap}>
            <Text style={styles.chipLabel}>{label}</Text>
            <View style={styles.chipRow}>
                {options.map(opt => {
                    const on = selected.includes(opt);
                    return (
                        <Pressable
                            key={opt}
                            onPress={() => toggle(opt)}
                            style={[styles.chip, on && styles.chipOn]}
                        >
                            <Text style={[styles.chipText, on && styles.chipTextOn]}>{opt}</Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
};

/* -------------------------------- CheckRow -------------------------------- */

export const CheckRow: React.FC<{ label: string; checked: boolean; onToggle: () => void }> = ({
    label,
    checked,
    onToggle,
}) => (
    <Pressable
        onPress={onToggle}
        style={styles.checkRow}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
    >
        {checked ? (
            <CheckSquare size={22} color={colors.primary} />
        ) : (
            <Square size={22} color={colors.textMuted} />
        )}
        <Text style={styles.checkText}>{label}</Text>
    </Pressable>
);

/* ------------------------------ SectionTitle ------------------------------ */

export const SectionTitle: React.FC<{ title: string; hint?: string; top?: boolean }> = ({
    title,
    hint,
    top,
}) => (
    <View style={[styles.sectionWrap, !top && { marginTop: spacing.lg }]}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
);

/* ----------------------------- PrimaryButton ----------------------------- */

export const PrimaryButton: React.FC<{
    title: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
}> = ({ title, onPress, loading, disabled }) => {
    const inactive = disabled || loading;
    return (
        <Pressable
            onPress={onPress}
            disabled={inactive}
            accessibilityRole="button"
            style={({ pressed }) => [
                styles.btn,
                shadows.button,
                pressed && { backgroundColor: colors.primaryDark },
                inactive && styles.btnDisabled,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
                <Text style={styles.btnText}>{title}</Text>
            )}
        </Pressable>
    );
};

const styles = StyleSheet.create({
    fieldWrap: { marginBottom: spacing.lg },
    fieldLabel: {
        ...typography.subtitle,
        fontSize: 14,
        color: colors.textPrimary,
        marginBottom: 6,
    },
    fieldBox: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 54,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.lg,
    },
    fieldBoxFocused: { borderColor: colors.primary },
    fieldIcon: { marginRight: spacing.sm },
    fieldInput: {
        flex: 1,
        ...typography.body,
        fontSize: 16,
        color: colors.textPrimary,
        paddingVertical: 12,
    },

    chipLabel: { ...typography.subtitle, fontSize: 14, color: colors.textPrimary, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { ...typography.body, fontSize: 14, color: colors.textSecondary },
    chipTextOn: { color: colors.textOnPrimary, fontWeight: '600' },

    checkRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    checkText: { ...typography.body, flex: 1, marginLeft: spacing.sm, color: colors.textPrimary },

    sectionWrap: { marginBottom: spacing.lg },
    sectionTitle: { ...typography.h2, fontSize: 19, color: colors.textPrimary },
    sectionHint: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },

    btn: {
        height: 56,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.lg,
    },
    btnDisabled: { opacity: 0.6 },
    btnText: { ...typography.button, color: colors.textOnPrimary },
});
