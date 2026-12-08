import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { Handshake } from 'lucide-react-native';

/**
 * Illustrations for the role-selection cards.
 * All drawn on a 120x120 canvas inside a tinted circle, so they scale cleanly
 * via the `size` prop and need no image assets.
 */
type IllustrationProps = { size?: number };

const INK = '#201E1E';

/* 1. Book a venue — phone with map pin + calendar (orange) */
export const BookVenueIllustration = ({ size = 104 }: IllustrationProps) => (
    <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
            <ClipPath id="rm-clip-book">
                <Circle cx="60" cy="60" r="60" />
            </ClipPath>
        </Defs>
        <Circle cx="60" cy="60" r="60" fill="#FDE8D3" />
        <G clipPath="url(#rm-clip-book)">
            {/* faint skyline */}
            <Path
                d="M10 100V78h10V66h8v12h8V58l6-8 6 8v42zM78 100V70h8V54l6-8 6 8v16h10v30z"
                fill="#F89D09"
                opacity={0.14}
            />
            {/* phone */}
            <Rect
                x="24"
                y="22"
                width="40"
                height="76"
                rx="8"
                fill="#FFFFFF"
                stroke={INK}
                strokeWidth="3"
            />
            <Rect x="38" y="26" width="12" height="3" rx="1.5" fill={INK} />
            {/* pin */}
            <Path
                d="M44 42c-6.6 0-11.5 4.9-11.5 11 0 8 11.5 19 11.5 19s11.5-11 11.5-19c0-6.1-4.9-11-11.5-11z"
                fill="#F89D09"
            />
            <Circle cx="44" cy="53" r="4" fill="#FFFFFF" />
            {/* calendar */}
            <Rect
                x="60"
                y="56"
                width="42"
                height="42"
                rx="6"
                fill="#FFFFFF"
                stroke="#F89D09"
                strokeWidth="2"
            />
            <Path d="M60 62a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v8H60z" fill="#F89D09" />
            <Rect x="70" y="52" width="3" height="9" rx="1.5" fill={INK} />
            <Rect x="89" y="52" width="3" height="9" rx="1.5" fill={INK} />
            {[0, 1, 2].map(r =>
                [0, 1, 2].map(c => (
                    <Rect
                        key={`${r}-${c}`}
                        x={67 + c * 11}
                        y={75 + r * 8}
                        width="7"
                        height="5"
                        rx="1"
                        fill={r === 1 && c === 1 ? '#F89D09' : '#FBD3A2'}
                    />
                )),
            )}
        </G>
    </Svg>
);

/* 2. Venue owner / manager — building with plus badge (blue) */
export const VenueOwnerIllustration = ({ size = 104 }: IllustrationProps) => (
    <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
            <ClipPath id="rm-clip-owner">
                <Circle cx="60" cy="60" r="60" />
            </ClipPath>
        </Defs>
        <Circle cx="60" cy="60" r="60" fill="#DCE9FA" />
        <G clipPath="url(#rm-clip-owner)">
            {/* faint towers */}
            <Path d="M70 100V56l8-10 8 10v44zM88 100V70h12v30z" fill="#7FA8DD" opacity={0.35} />
            {/* main building */}
            <Rect x="26" y="40" width="46" height="60" fill="#2F6DB5" />
            <Rect x="22" y="36" width="54" height="6" fill="#255A98" />
            {[0, 1].map(r =>
                [0, 1].map(c => (
                    <Rect
                        key={`${r}-${c}`}
                        x={34 + c * 20}
                        y={50 + r * 16}
                        width="11"
                        height="11"
                        rx="1.5"
                        fill="#E8F1FC"
                    />
                )),
            )}
            {/* side wing + door */}
            <Rect x="72" y="66" width="20" height="34" fill="#4A86CC" />
            <Path d="M40 100V84a9 9 0 0 1 18 0v16z" fill="#1F4F8A" />
            {/* tree */}
            <Rect x="17" y="84" width="3" height="14" fill="#6B4A2B" />
            <Circle cx="18.5" cy="80" r="9" fill="#4C9A3F" />
            <Circle cx="14" cy="86" r="6" fill="#5BAE4C" />
            {/* plus badge */}
            <Circle cx="86" cy="90" r="15" fill="#1E6FD0" stroke="#FFFFFF" strokeWidth="3" />
            <Path d="M86 82v16M78 90h16" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </G>
    </Svg>
);

/* 3. Service vendor — cloche + camera + brush (green) */
export const ServiceVendorIllustration = ({ size = 104 }: IllustrationProps) => (
    <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
            <ClipPath id="rm-clip-vendor">
                <Circle cx="60" cy="60" r="60" />
            </ClipPath>
        </Defs>
        <Circle cx="60" cy="60" r="60" fill="#DFF1D8" />
        <G clipPath="url(#rm-clip-vendor)">
            {/* faint skyline */}
            <Path
                d="M12 100V70h10V56l7-9 7 9v14h10v30zM84 100V62h8V48l6-8 6 8v14h6v38z"
                fill="#7DBB6B"
                opacity={0.25}
            />
            {/* cloche */}
            <Circle cx="50" cy="34" r="5" fill="#8A8A8A" />
            <Path d="M22 68a28 28 0 0 1 56 0z" fill="#3B3B3B" />
            <Path
                d="M30 58a20 20 0 0 1 14-12"
                stroke="#6C6C6C"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
            />
            <Rect x="16" y="67" width="68" height="6" rx="3" fill="#8F8F8F" />
            {/* serving hand */}
            <Path d="M24 74l24 4-10 16-18-4z" fill="#5DAA4A" />
            {/* camera */}
            <Rect x="44" y="72" width="48" height="30" rx="6" fill="#3E8E2F" />
            <Rect x="52" y="67" width="14" height="7" rx="2" fill="#2F7324" />
            <Circle cx="68" cy="87" r="11" fill="#FFFFFF" />
            <Circle cx="68" cy="87" r="7.5" fill="#1F1F1F" />
            <Circle cx="65.5" cy="84.5" r="2" fill="#FFFFFF" opacity={0.85} />
            {/* makeup brush */}
            <Path d="M98 60l-3 30" stroke="#E8A33D" strokeWidth="4" strokeLinecap="round" />
            <Path d="M92 56c0-4 3-8 6-8s7 4 7 8-3 6-6.5 6-6.5-2-6.5-6z" fill="#BDBDBD" />
        </G>
    </Svg>
);

/* 4. Venue ambassador — person with badge + handshake (purple) */
export const AmbassadorIllustration = ({ size = 104 }: IllustrationProps) => (
    <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
            <Defs>
                <ClipPath id="rm-clip-amb">
                    <Circle cx="60" cy="60" r="60" />
                </ClipPath>
            </Defs>
            <Circle cx="60" cy="60" r="60" fill="#E7DEF8" />
            <G clipPath="url(#rm-clip-amb)">
                {/* faint towers */}
                <Path d="M70 100V58l8-10 8 10v42zM88 100V72h14v28z" fill="#A98BDC" opacity={0.3} />
                {/* shirt */}
                <Path d="M20 112c0-22 14-36 34-36s34 14 34 36z" fill="#7B3FC4" />
                {/* neck + head */}
                <Rect x="47" y="62" width="14" height="14" rx="5" fill="#E9A878" />
                <Circle cx="54" cy="46" r="15" fill="#F2B98F" />
                {/* hair */}
                <Path
                    d="M38 46c-2-16 8-24 17-24s19 7 16 24c-3-8-8-11-16-11s-13 3-17 11z"
                    fill="#2B2B2B"
                />
                {/* face */}
                <Circle cx="48.5" cy="47" r="1.6" fill={INK} />
                <Circle cx="59.5" cy="47" r="1.6" fill={INK} />
                <Path
                    d="M49 53c2.5 3 7 3 10 0"
                    stroke={INK}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                />
                {/* collar + lanyard + id */}
                <Path
                    d="M46 76l8 10 8-10"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinejoin="round"
                />
                <Path d="M47 77l7 22M61 77l-7 22" stroke="#1F1F1F" strokeWidth="1.8" />
                <Rect x="48" y="96" width="12" height="9" rx="1.5" fill="#FFFFFF" />
                <Rect x="50" y="98" width="8" height="2" fill="#E04A4A" />
            </G>
        </Svg>
        {/* handshake badge */}
        <View
            style={{
                position: 'absolute',
                right: size * 0.02,
                bottom: size * 0.06,
                width: size * 0.3,
                height: size * 0.3,
                borderRadius: size * 0.15,
                backgroundColor: '#7B3FC4',
                borderWidth: 3,
                borderColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Handshake size={size * 0.17} color="#FFFFFF" strokeWidth={2.2} />
        </View>
    </View>
);
