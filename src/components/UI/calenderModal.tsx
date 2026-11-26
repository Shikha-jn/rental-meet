import { useEffect, useMemo, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const MONTH_SHORT = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const YEARS_PER_PAGE = 12;

/** Local YYYY-MM-DD — never use toISOString() here, it shifts by timezone */
function toDateStr(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function buildMonthGrid(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid: (Date | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) grid.push(new Date(year, month, d));
    while (grid.length % 7 !== 0) grid.push(null);
    return grid;
}

type PickerMode = 'date' | 'month' | 'year';

// ─── CalendarModal ────────────────────────────────────────────────────────────

interface CalendarModalProps {
    visible: boolean;
    selectedDate: string;
    onSelect: (date: string) => void;
    onClose: () => void;
    /** Earliest selectable date. Defaults to tomorrow (original booking behavior). */
    minDate?: Date;
    /** Latest selectable date. Defaults to unbounded (original booking behavior). */
    maxDate?: Date;
    /** Label shown for out-of-range days in the legend. Defaults to "Unavailable". */
    outOfRangeLabel?: string;
}

export default function CalendarModal({
    visible,
    selectedDate,
    onSelect,
    onClose,
    minDate,
    maxDate,
    outOfRangeLabel = 'Unavailable',
}: CalendarModalProps) {
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);

    const defaultMinDate = new Date(todayDate);
    defaultMinDate.setDate(defaultMinDate.getDate() + 1);

    const effectiveMin = useMemo(() => {
        const d = minDate ? new Date(minDate) : defaultMinDate;
        d.setHours(0, 0, 0, 0);
        return d;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [minDate]);

    const effectiveMax = useMemo(() => {
        if (!maxDate) return null;
        const d = new Date(maxDate);
        d.setHours(0, 0, 0, 0);
        return d;
    }, [maxDate]);

    const parsedSelected = selectedDate ? new Date(selectedDate + 'T00:00:00') : null;
    const withinRange = (d: Date) => d >= effectiveMin && (!effectiveMax || d <= effectiveMax);

    const fallbackViewDate = effectiveMax ?? effectiveMin;
    const initialViewDate =
        parsedSelected && withinRange(parsedSelected) ? parsedSelected : fallbackViewDate;

    const [viewYear, setViewYear] = useState(initialViewDate.getFullYear());
    const [viewMonth, setViewMonth] = useState(initialViewDate.getMonth());
    // ── Quick jump (year/month picker) ─────────────────────────────────────
    const [pickerMode, setPickerMode] = useState<PickerMode>('date');
    const [yearPageStart, setYearPageStart] = useState(initialViewDate.getFullYear());

    // ── Bounds ──────────────────────────────────────────────────────────────
    const minYear = effectiveMin.getFullYear();
    const maxYear = effectiveMax ? effectiveMax.getFullYear() : todayDate.getFullYear() + 50;

    const alignedYearPageStart = (year: number) => {
        const clamped = Math.max(minYear, Math.min(year, maxYear));
        return minYear + Math.floor((clamped - minYear) / YEARS_PER_PAGE) * YEARS_PER_PAGE;
    };

    useEffect(() => {
        if (visible) {
            const d =
                parsedSelected && withinRange(parsedSelected) ? parsedSelected : fallbackViewDate;
            setViewYear(d.getFullYear());
            setViewMonth(d.getMonth());
            setPickerMode('date');
            setYearPageStart(alignedYearPageStart(d.getFullYear()));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const grid = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

    const prevMonth = () => {
        if (viewMonth === 0) {
            setViewYear(y => y - 1);
            setViewMonth(11);
        } else setViewMonth(m => m - 1);
    };
    const nextMonth = () => {
        if (viewMonth === 11) {
            setViewYear(y => y + 1);
            setViewMonth(0);
        } else setViewMonth(m => m + 1);
    };

    const canGoPrev =
        viewYear > effectiveMin.getFullYear() ||
        (viewYear === effectiveMin.getFullYear() && viewMonth > effectiveMin.getMonth());

    const canGoNext =
        !effectiveMax ||
        viewYear < effectiveMax.getFullYear() ||
        (viewYear === effectiveMax.getFullYear() && viewMonth < effectiveMax.getMonth());

    const canGoPrevYear = viewYear > minYear;
    const canGoNextYear = viewYear < maxYear;

    const isMonthDisabled = (monthIdx: number) => {
        if (viewYear === minYear && monthIdx < effectiveMin.getMonth()) return true;
        if (effectiveMax && viewYear === maxYear && monthIdx > effectiveMax.getMonth()) return true;
        return false;
    };

    const clampMonthForYear = (year: number, month: number) => {
        if (year === minYear && month < effectiveMin.getMonth()) return effectiveMin.getMonth();
        if (effectiveMax && year === maxYear && month > effectiveMax.getMonth())
            return effectiveMax.getMonth();
        return month;
    };

    const selectMonth = (monthIdx: number) => {
        setViewMonth(monthIdx);
        setPickerMode('date');
    };

    // ── Year page navigation ──────────────────────────────────────────────
    const canGoPrevYearPage = yearPageStart > minYear;
    const canGoNextYearPage = yearPageStart + YEARS_PER_PAGE <= maxYear;

    const yearPageLabel = `${yearPageStart} – ${Math.min(
        yearPageStart + YEARS_PER_PAGE - 1,
        maxYear,
    )}`;

    const selectYear = (year: number) => {
        const clampedMonth = clampMonthForYear(year, viewMonth);
        setViewYear(year);
        setViewMonth(clampedMonth);
        setPickerMode('month');
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableOpacity style={cal.backdrop} activeOpacity={1} onPress={onClose} />
            <View style={cal.sheet}>
                <View style={cal.handle} />

                {pickerMode === 'date' && (
                    <>
                        <View style={cal.monthNav}>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoPrev && cal.navBtnDisabled]}
                                onPress={canGoPrev ? prevMonth : undefined}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={18}
                                    color={canGoPrev ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={cal.monthLabelBtn}
                                onPress={() => setPickerMode('month')}
                                activeOpacity={0.7}
                            >
                                <Text style={cal.monthLabel}>
                                    {MONTH_NAMES[viewMonth]} {viewYear}
                                </Text>
                                <Ionicons
                                    name="chevron-down"
                                    size={14}
                                    color={Colors.charcoalLight}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoNext && cal.navBtnDisabled]}
                                onPress={canGoNext ? nextMonth : undefined}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color={canGoNext ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                        </View>
                        <View style={cal.dayHeader}>
                            {DAY_NAMES.map(d => (
                                <Text
                                    key={d}
                                    style={[
                                        cal.dayName,
                                        (d === 'Sun' || d === 'Sat') && cal.dayNameWeekend,
                                    ]}
                                >
                                    {d}
                                </Text>
                            ))}
                        </View>
                        <View style={cal.grid}>
                            {grid.map((date, idx) => {
                                if (!date) return <View key={`empty-${idx}`} style={cal.cell} />;
                                const dateStr = toDateStr(date);
                                const isOutOfRange =
                                    date < effectiveMin || (!!effectiveMax && date > effectiveMax);
                                const isSelected = dateStr === selectedDate;
                                const isToday = toDateStr(date) === toDateStr(todayDate);
                                const isWknd = date.getDay() === 0 || date.getDay() === 6;
                                return (
                                    <TouchableOpacity
                                        key={dateStr}
                                        style={[
                                            cal.cell,
                                            isSelected && cal.cellSelected,
                                            !isOutOfRange &&
                                                !isSelected &&
                                                isWknd &&
                                                cal.cellWeekend,
                                            isOutOfRange && cal.cellDisabled,
                                        ]}
                                        onPress={() => {
                                            if (!isOutOfRange) {
                                                onSelect(dateStr);
                                                onClose();
                                            }
                                        }}
                                        activeOpacity={isOutOfRange ? 1 : 0.75}
                                        disabled={isOutOfRange}
                                    >
                                        <Text
                                            style={[
                                                cal.cellText,
                                                isSelected && cal.cellTextSelected,
                                                isOutOfRange && cal.cellTextDisabled,
                                                !isOutOfRange &&
                                                    !isSelected &&
                                                    isWknd &&
                                                    cal.cellTextWeekend,
                                            ]}
                                        >
                                            {date.getDate()}
                                        </Text>
                                        {isToday && !isSelected && <View style={cal.todayDot} />}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        <View style={cal.legend}>
                            {[
                                { color: Colors.primary, label: 'Selected' },
                                { color: Colors.primaryLight, label: 'Weekend', bordered: true },
                                { color: Colors.background, label: outOfRangeLabel },
                            ].map(item => (
                                <View key={item.label} style={cal.legendItem}>
                                    <View
                                        style={[
                                            cal.legendDot,
                                            { backgroundColor: item.color },
                                            item.bordered
                                                ? {
                                                      borderWidth: 1,
                                                      borderColor: Colors.primaryBorder,
                                                  }
                                                : null,
                                        ]}
                                    />
                                    <Text style={cal.legendText}>{item.label}</Text>
                                </View>
                            ))}
                        </View>
                    </>
                )}

                {pickerMode === 'month' && (
                    <>
                        <View style={cal.monthNav}>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoPrevYear && cal.navBtnDisabled]}
                                onPress={canGoPrevYear ? () => setViewYear(y => y - 1) : undefined}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={18}
                                    color={canGoPrevYear ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={cal.monthLabelBtn}
                                onPress={() => {
                                    setYearPageStart(alignedYearPageStart(viewYear));
                                    setPickerMode('year');
                                }}
                                activeOpacity={0.7}
                            >
                                <Text style={cal.monthLabel}>{viewYear}</Text>
                                <Ionicons
                                    name="chevron-down"
                                    size={14}
                                    color={Colors.charcoalLight}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoNextYear && cal.navBtnDisabled]}
                                onPress={canGoNextYear ? () => setViewYear(y => y + 1) : undefined}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color={canGoNextYear ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                        </View>
                        <View style={cal.pickerGrid}>
                            {MONTH_SHORT.map((label, idx) => {
                                const disabled = isMonthDisabled(idx);
                                const isCurrent = idx === viewMonth;
                                return (
                                    <TouchableOpacity
                                        key={label}
                                        style={[
                                            cal.pickerCell,
                                            isCurrent && cal.pickerCellSelected,
                                            disabled && cal.pickerCellDisabled,
                                        ]}
                                        onPress={disabled ? undefined : () => selectMonth(idx)}
                                        disabled={disabled}
                                        activeOpacity={0.75}
                                    >
                                        <Text
                                            style={[
                                                cal.pickerCellText,
                                                isCurrent && cal.pickerCellTextSelected,
                                                disabled && cal.pickerCellTextDisabled,
                                            ]}
                                        >
                                            {label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                )}

                {pickerMode === 'year' && (
                    <>
                        <View style={cal.monthNav}>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoPrevYearPage && cal.navBtnDisabled]}
                                onPress={
                                    canGoPrevYearPage
                                        ? () => setYearPageStart(y => y - YEARS_PER_PAGE)
                                        : undefined
                                }
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={18}
                                    color={canGoPrevYearPage ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                            <View style={cal.monthLabelBtn}>
                                <Text style={cal.monthLabel}>{yearPageLabel}</Text>
                            </View>
                            <TouchableOpacity
                                style={[cal.navBtn, !canGoNextYearPage && cal.navBtnDisabled]}
                                onPress={
                                    canGoNextYearPage
                                        ? () => setYearPageStart(y => y + YEARS_PER_PAGE)
                                        : undefined
                                }
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color={canGoNextYearPage ? Colors.charcoal : Colors.border}
                                />
                            </TouchableOpacity>
                        </View>
                        <View style={cal.pickerGrid}>
                            {Array.from(
                                { length: YEARS_PER_PAGE },
                                (_, i) => yearPageStart + i,
                            ).map(year => {
                                const disabled = year < minYear || year > maxYear;
                                const isCurrent = year === viewYear;
                                return (
                                    <TouchableOpacity
                                        key={year}
                                        style={[
                                            cal.pickerCell,
                                            isCurrent && cal.pickerCellSelected,
                                            disabled && cal.pickerCellDisabled,
                                        ]}
                                        onPress={disabled ? undefined : () => selectYear(year)}
                                        disabled={disabled}
                                        activeOpacity={0.75}
                                    >
                                        <Text
                                            style={[
                                                cal.pickerCellText,
                                                isCurrent && cal.pickerCellTextSelected,
                                                disabled && cal.pickerCellTextDisabled,
                                            ]}
                                        >
                                            {year}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                )}
            </View>
        </Modal>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const CELL_SIZE = 40;

const cal = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
        backgroundColor: Colors.surface,
        borderTopLeftRadius: Radii.xxl,
        borderTopRightRadius: Radii.xxl,
        paddingHorizontal: Spacing.xl,
        paddingTop: 12,
        paddingBottom: Spacing.xl,
        ...Shadows.floating,
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: Colors.border,
        alignSelf: 'center',
        marginBottom: Spacing.lg,
    },
    monthNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: Spacing.md,
    },
    navBtn: {
        width: 34,
        height: 34,
        borderRadius: Radii.sm,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    navBtnDisabled: { opacity: 0.4 },
    monthLabelBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
    },
    monthLabel: {
        fontSize: 16,
        fontWeight: Typography.extraBold,
        color: Colors.charcoal,
        letterSpacing: -0.2,
    },
    dayHeader: {
        flexDirection: 'row',
        marginBottom: Spacing.xs,
    },
    dayName: {
        flex: 1,
        textAlign: 'center',
        fontSize: 11,
        fontWeight: Typography.bold,
        color: Colors.charcoalLight,
        textTransform: 'uppercase',
    },
    dayNameWeekend: { color: Colors.primary },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    cell: {
        width: `${100 / 7}%`,
        height: CELL_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 2,
    },
    cellSelected: {
        backgroundColor: Colors.primary,
        borderRadius: Radii.md,
    },
    cellWeekend: {
        backgroundColor: Colors.primaryLight,
        borderRadius: Radii.md,
    },
    cellDisabled: { opacity: 0.3 },
    cellText: {
        fontSize: 14,
        fontWeight: Typography.semiBold,
        color: Colors.charcoal,
    },
    cellTextSelected: { color: Colors.white },
    cellTextDisabled: { color: Colors.charcoalLight },
    cellTextWeekend: { color: Colors.primary },
    todayDot: {
        position: 'absolute',
        bottom: 4,
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: Colors.primary,
    },
    legend: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.lg,
        justifyContent: 'center',
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 11, color: Colors.charcoalLight, fontWeight: Typography.medium },
    // ── Quick jump picker (shared by month & year grids) ───────────────────
    pickerGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: Spacing.sm,
    },
    pickerCell: {
        width: '33.33%',
        paddingVertical: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pickerCellSelected: {
        backgroundColor: Colors.primary,
        borderRadius: Radii.md,
    },
    pickerCellDisabled: { opacity: 0.3 },
    pickerCellText: {
        fontSize: 15,
        fontWeight: Typography.semiBold,
        color: Colors.charcoal,
    },
    pickerCellTextSelected: { color: Colors.white },
    pickerCellTextDisabled: { color: Colors.charcoalLight },
});
