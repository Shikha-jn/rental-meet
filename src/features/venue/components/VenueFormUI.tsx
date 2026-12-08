import React from 'react';
import {
    KeyboardTypeOptions,
    Pressable,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

export type Errors = Record<string, string>;
export type F = { form: any; update: (path: string, value: any) => void; errors: Errors };

export const getIn = (o: any, p: string) => p.split('.').reduce((a, k) => a?.[k], o);

export const setIn = (o: any, p: string, v: any): any => {
    const [k, ...rest] = p.split('.');
    const copy: any = Array.isArray(o) ? [...o] : { ...o };
    copy[k] = rest.length ? setIn(o?.[k] ?? (isNaN(+rest[0]) ? {} : []), rest.join('.'), v) : v;
    return copy;
};

export const Section = ({ title, children }: { title?: string; children: React.ReactNode }) => (
    <View style={s.section}>
        {!!title && <Text style={s.sectionTitle}>{title}</Text>}
        <View style={s.card}>{children}</View>
    </View>
);

export const Hint = ({ text }: { text: string }) => <Text style={s.hint}>{text}</Text>;
export const Err = ({ text }: { text?: string }) =>
    text ? <Text style={s.error}>{text}</Text> : null;

export const Row = ({ children }: { children: React.ReactNode }) => (
    <View style={s.row}>
        {React.Children.map(children, c => (
            <View style={{ flex: 1 }}>{c}</View>
        ))}
    </View>
);

type InputProps = {
    f: F;
    path: string;
    label: string;
    kind?: 'text' | 'number' | 'digits';
    multiline?: boolean;
    placeholder?: string;
    maxLength?: number;
    lower?: boolean;
    upper?: boolean;
    keyboard?: KeyboardTypeOptions;
};

export const Input = ({
    f,
    path,
    label,
    kind = 'text',
    multiline,
    placeholder,
    maxLength,
    lower,
    upper,
    keyboard,
}: InputProps) => {
    const v = getIn(f.form, path);
    const err = f.errors[path];
    const shown = kind === 'number' ? (v ? String(v) : '') : String(v ?? '');
    const onChange = (t: string) => {
        const d = t.replace(/\D/g, '');
        f.update(
            path,
            kind === 'number'
                ? Number(d || 0)
                : kind === 'digits'
                ? d
                : upper
                ? t.toUpperCase()
                : t,
        );
    };
    return (
        <View style={s.field}>
            <Text style={s.label}>{label}</Text>
            <TextInput
                value={shown}
                onChangeText={onChange}
                multiline={multiline}
                maxLength={maxLength}
                placeholder={placeholder}
                placeholderTextColor={colors.textMuted}
                keyboardType={kind === 'text' ? keyboard : 'number-pad'}
                autoCapitalize={lower ? 'none' : upper ? 'characters' : 'sentences'}
                style={[s.input, multiline && s.multi, !!err && s.inputErr]}
            />
            <Err text={err} />
        </View>
    );
};

type PickProps = {
    f: F;
    path: string;
    label?: string;
    options: readonly string[];
    multi?: boolean;
    onPick?: (v: string) => void;
};

export const Pick = ({ f, path, label, options, multi, onPick }: PickProps) => {
    const v = getIn(f.form, path);
    const has = (o: string) => (multi ? (v ?? []).includes(o) : v === o);
    const tap = (o: string) => {
        if (onPick) return onPick(o);
        f.update(path, multi ? (has(o) ? v.filter((x: string) => x !== o) : [...(v ?? []), o]) : o);
    };
    return (
        <View style={s.field}>
            {!!label && <Text style={s.label}>{label}</Text>}
            <View style={s.chips}>
                {options.map(o => (
                    <Pressable key={o} onPress={() => tap(o)} style={[s.chip, has(o) && s.chipOn]}>
                        <Text style={[s.chipText, has(o) && s.chipTextOn]}>{o}</Text>
                    </Pressable>
                ))}
            </View>
            <Err text={f.errors[path]} />
        </View>
    );
};

export const Toggle = ({
    f,
    path,
    label,
    sub,
}: {
    f: F;
    path: string;
    label: string;
    sub?: string;
}) => (
    <View style={s.toggle}>
        <View style={{ flex: 1 }}>
            <Text style={s.toggleLabel}>{label}</Text>
            {!!sub && <Text style={s.hint}>{sub}</Text>}
        </View>
        <Switch
            value={!!getIn(f.form, path)}
            onValueChange={v => f.update(path, v)}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF"
        />
    </View>
);

export type FieldDef = {
    key: string;
    label: string;
    kind?: 'text' | 'number';
    multiline?: boolean;
    options?: string[];
    toggle?: boolean;
};

export const List = ({
    f,
    path,
    title,
    fields,
    blank,
}: {
    f: F;
    path: string;
    title: string;
    fields: FieldDef[];
    blank: any;
}) => {
    const items: any[] = getIn(f.form, path) ?? [];
    return (
        <View style={{ gap: spacing.md }}>
            {items.map((_, i) => (
                <View key={i} style={s.item}>
                    <View style={s.itemHead}>
                        <Text style={s.itemTitle}>
                            {title} {i + 1}
                        </Text>
                        <Pressable
                            hitSlop={8}
                            onPress={() =>
                                f.update(
                                    path,
                                    items.filter((__, k) => k !== i),
                                )
                            }
                        >
                            <Trash2 size={18} color={colors.danger} />
                        </Pressable>
                    </View>
                    {fields.map(fd => {
                        const p = `${path}.${i}.${fd.key}`;
                        if (fd.toggle)
                            return <Toggle key={fd.key} f={f} path={p} label={fd.label} />;
                        if (fd.options)
                            return (
                                <Pick
                                    key={fd.key}
                                    f={f}
                                    path={p}
                                    label={fd.label}
                                    options={fd.options}
                                />
                            );
                        return (
                            <Input
                                key={fd.key}
                                f={f}
                                path={p}
                                label={fd.label}
                                kind={fd.kind}
                                multiline={fd.multiline}
                            />
                        );
                    })}
                </View>
            ))}
            <Pressable style={s.add} onPress={() => f.update(path, [...items, { ...blank }])}>
                <Plus size={16} color={colors.primary} strokeWidth={2.4} />
                <Text style={s.addText}>Add {title}</Text>
            </Pressable>
        </View>
    );
};

const s = StyleSheet.create({
    section: { marginTop: spacing.lg },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },
    card: {
        padding: spacing.md,
        gap: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    hint: { ...typography.caption, color: colors.textMuted },
    error: { fontSize: 11.5, color: colors.danger },
    row: { flexDirection: 'row', gap: spacing.md },
    field: { gap: 6 },
    label: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
    input: {
        minHeight: 44,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.primarySoft,
        fontSize: 15,
        color: colors.textPrimary,
    },
    multi: { minHeight: 80, paddingTop: spacing.md, textAlignVertical: 'top' },
    inputErr: { borderColor: colors.danger },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipOn: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
    chipTextOn: { color: colors.primary },
    toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    toggleLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    item: {
        padding: spacing.md,
        gap: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    itemHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    itemTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    add: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        height: 40,
        borderRadius: radius.pill,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    addText: { fontSize: 14, fontWeight: '600', color: colors.primary },
});
