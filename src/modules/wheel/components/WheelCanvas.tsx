import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
    Circle,
    G,
    Path,
    Text as SvgText,
    Line,
} from 'react-native-svg';
import type { WheelOption } from '@/modules/wheel/types';
import { useWheelThemeStore } from '@/modules/wheel/store/wheelThemeStore';
import {
    WHEEL_THEMES,
    getSliceColor,
    getWheelTheme,
    type WheelTheme,
} from '@/modules/wheel/themes/wheelThemes';

type WheelCanvasProps = {
    options: WheelOption[];
    size?: number;
    /** Verilmezse kullanıcının seçili teması kullanılır. Mağaza önizlemesi için tema verilir. */
    wheelTheme?: WheelTheme;
    /** Küçük önizlemelerde yazıları gizlemek için false. */
    showLabels?: boolean;
};

// Geriye dönük uyumluluk: klasik tema paleti.
export const SEGMENT_COLORS = WHEEL_THEMES[0].segmentColors;

// Hub vb. ölçüler 296 px'lik ana çark boyuna göre tasarlandı; diğer boyutlarda orantılanır.
const BASE_SIZE = 296;

function polarToCartesian(
    cx: number,
    cy: number,
    r: number,
    angleDeg: number
) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

function slicePath(
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number
) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const large = endAngle - startAngle > 180 ? 1 : 0;

    return [
        `M ${cx} ${cy}`,
        `L ${start.x} ${start.y}`,
        `A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`,
        'Z',
    ].join(' ');
}

function isEmojiChar(ch: string) {
    const cp = ch.codePointAt(0) ?? 0;
    return cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf);
}

// Rough text width in dp. Emoji are wider than letters and count as ONE character
// (they are 2 UTF-16 units, which made length-based truncation cut labels too early).
function estimateCharWidth(ch: string, fontSize: number) {
    if (isEmojiChar(ch)) return fontSize * 1.2;
    if (ch === ' ') return fontSize * 0.35;
    return fontSize * 0.62;
}

function fitLabel(label: string, fontSize: number, maxWidth: number) {
    const chars = Array.from(label);
    const total = chars.reduce((sum, ch) => sum + estimateCharWidth(ch, fontSize), 0);
    if (total <= maxWidth) return label;

    const ellipsisWidth = fontSize * 0.7;
    let out = '';
    let width = 0;
    for (const ch of chars) {
        const w = estimateCharWidth(ch, fontSize);
        if (width + w + ellipsisWidth > maxWidth) break;
        out += ch;
        width += w;
    }
    return `${out.trimEnd()}…`;
}

export default function WheelCanvas({
    options,
    size = 300,
    wheelTheme,
    showLabels = true,
}: WheelCanvasProps) {
    const selectedTheme = useWheelThemeStore((s) => getWheelTheme(s.selectedThemeId));
    const activeTheme = wheelTheme ?? selectedTheme;

    const safeOptions = useMemo(
        () => options.filter((item) => item.label.trim().length > 0),
        [options]
    );

    const scale = size / BASE_SIZE;
    const r = size / 2;
    const cx = size / 2;
    const cy = size / 2;

    const outerR = r - 2;
    const sliceR = r - 10;
    const innerHubR = 28 * scale;

    const slices = useMemo(() => {
        if (safeOptions.length === 0) {
            return [];
        }

        const anglePerSlice = 360 / safeOptions.length;

        return safeOptions.map((option, i) => {
            const startAngle = i * anglePerSlice;
            const endAngle = startAngle + anglePerSlice;
            const midAngle = startAngle + anglePerSlice / 2;

            const maxChars =
                safeOptions.length <= 4
                    ? 14
                    : safeOptions.length <= 6
                        ? 11
                        : safeOptions.length <= 8
                            ? 8
                            : 6;

            const fontSize =
                safeOptions.length <= 4
                    ? 13
                    : safeOptions.length <= 6
                        ? 11
                        : safeOptions.length <= 8
                            ? 10
                            : 10;

            const labelR =
                safeOptions.length <= 4 ? sliceR * 0.64 : sliceR * 0.6;

            // Room along the slice between the hub and the outer edge.
            // The old per-count limit stays as a minimum so existing wheels never get shorter labels.
            const available = 2 * Math.min(labelR - (innerHubR + 10), sliceR - 6 - labelR);
            const maxWidth = Math.max(available, maxChars * fontSize * 0.62);

            const labelPos = polarToCartesian(cx, cy, labelR, midAngle);

            let textRotation = midAngle;
            if (midAngle > 90 && midAngle < 270) {
                textRotation += 180;
            }

            const dividerStart = polarToCartesian(cx, cy, 0, startAngle);
            const dividerEnd = polarToCartesian(cx, cy, sliceR, startAngle);

            return {
                id: option.id,
                path: slicePath(cx, cy, sliceR, startAngle, endAngle),
                fill: getSliceColor(activeTheme.segmentColors, i, safeOptions.length),
                label: fitLabel(option.label, fontSize, maxWidth),
                fontSize,
                labelX: labelPos.x,
                labelY: labelPos.y,
                textRotation,
                dividerStart,
                dividerEnd,
            };
        });
    }, [safeOptions, cx, cy, sliceR, innerHubR, activeTheme]);

    return (
        <View style={{ width: size, height: size }}>
            <Svg width={size} height={size}>
                <Circle
                    cx={cx}
                    cy={cy}
                    r={outerR}
                    fill={activeTheme.rimFill}
                    stroke={activeTheme.rimStroke}
                    strokeWidth={3}
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={sliceR + 3}
                    fill="transparent"
                    stroke={activeTheme.ringStroke}
                    strokeWidth={2}
                />

                {slices.map((slice) => (
                    <G key={slice.id}>
                        <Path
                            d={slice.path}
                            fill={slice.fill}
                            stroke={activeTheme.sliceStroke}
                            strokeWidth={1.5}
                        />

                        <Line
                            x1={slice.dividerStart.x}
                            y1={slice.dividerStart.y}
                            x2={slice.dividerEnd.x}
                            y2={slice.dividerEnd.y}
                            stroke={activeTheme.dividerStroke}
                            strokeWidth={1}
                        />

                        {showLabels && (
                            <SvgText
                                x={slice.labelX}
                                y={slice.labelY}
                                fontSize={slice.fontSize}
                                fontWeight="800"
                                fill={activeTheme.labelColor}
                                textAnchor="middle"
                                alignmentBaseline="middle"
                                rotation={slice.textRotation}
                                originX={slice.labelX}
                                originY={slice.labelY}
                            >
                                {slice.label}
                            </SvgText>
                        )}
                    </G>
                ))}

                <Circle
                    cx={cx}
                    cy={cy}
                    r={innerHubR + 6 * scale}
                    fill={activeTheme.hubHalo}
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={innerHubR}
                    fill={activeTheme.hubFill}
                    stroke={activeTheme.hubStroke}
                    strokeWidth={3}
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={8 * scale}
                    fill={activeTheme.hubDot}
                />
            </Svg>
        </View>
    );
}