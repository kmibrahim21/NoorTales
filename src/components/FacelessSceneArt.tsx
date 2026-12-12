import React, { useState } from 'react';
import type { AdventureThemeId, SceneTheme } from '../types/story';
import { getThemeMeta } from '../data/themes';

interface FacelessSceneArtProps {
  sceneTheme: SceneTheme;
  accentColor?: string;
  favoriteColor?: string;
  themeId?: AdventureThemeId;
  customImageUrl?: string;
  title?: string;
  className?: string;
}

/**
 * 100% Faceless Watercolor & Silhouette Storybook Scene Renderer.
 * Strictly zero human/animal faces or eyes—depicts celestial skies, rockets,
 * lanterns, archways, cedar paths, mountains, and deep-sea submarines.
 */
export const FacelessSceneArt: React.FC<FacelessSceneArtProps> = ({
  sceneTheme,
  accentColor = '#D97706',
  favoriteColor = '#D97706',
  themeId,
  customImageUrl,
  title = 'Storybook watercolor illustration',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (customImageUrl && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl bg-[#F4EFE4] ${className}`}
      >
        <img
          src={customImageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#1E1B4B]/10 rounded-xl"
          aria-hidden="true"
        />
      </div>
    );
  }

  const fallbackPalette = themeId ? getThemeMeta(themeId).palette : null;
  const accent = accentColor || fallbackPalette?.secondary || '#D97706';
  const heroTone = favoriteColor || '#059669';

  const isNightScene = [
    'rocket-launch',
    'crescent-sky',
    'ringed-planet',
    'lantern-courtyard',
    'eid-rooftop',
    'starry-desert',
  ].includes(sceneTheme);

  const isOceanScene = ['coral-arch', 'submarine-glide', 'sunlit-kelp'].includes(sceneTheme);

  const skyGradient = isNightScene
    ? 'from-[#17153B] via-[#1E1B4B] to-[#312E81]'
    : isOceanScene
      ? 'from-[#0F3D4C] via-[#134E5E] to-[#1E1B4B]'
      : 'from-[#FEF3C7] via-[#FDE68A]/50 to-[#D1FAE5]/60';

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-gradient-to-b ${skyGradient} ${className}`}
      role="img"
      aria-label={title}
    >
      {/* Soft watercolor wash overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 25%, ${accent}44, transparent 55%), radial-gradient(circle at 80% 75%, ${heroTone}33, transparent 50%)`,
        }}
        aria-hidden="true"
      />

      <svg
        viewBox="0 0 400 300"
        className="relative h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`glow-${sceneTheme}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`ground-${sceneTheme}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNightScene ? '#252256' : '#065F46'} stopOpacity="0.9" />
            <stop offset="100%" stopColor={isNightScene ? '#131130' : '#064E3B'} stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Stars for night scenes */}
        {isNightScene && (
          <g fill="#FEF3C7" opacity="0.85">
            <circle cx="48" cy="44" r="1.5" />
            <circle cx="92" cy="70" r="1.2" />
            <circle cx="145" cy="34" r="1.8" />
            <circle cx="215" cy="52" r="1.3" />
            <circle cx="268" cy="30" r="1.6" />
            <circle cx="332" cy="64" r="1.4" />
            <circle cx="362" cy="40" r="1.8" />
            <circle cx="72" cy="115" r="1.1" />
            <circle cx="315" cy="108" r="1.3" />
            {/* 4-point star sparkles */}
            <path d="M180 24 L182 30 L188 32 L182 34 L180 40 L178 34 L172 32 L178 30 Z" />
            <path d="M342 86 L343.5 91 L348.5 92.5 L343.5 94 L342 99 L340.5 94 L335.5 92.5 L340.5 91 Z" />
          </g>
        )}

        {/* Crescent Moon motif (space & Ramadan scenes) */}
        {(sceneTheme === 'rocket-launch' ||
          sceneTheme === 'crescent-sky' ||
          sceneTheme === 'eid-rooftop' ||
          sceneTheme === 'lantern-courtyard' ||
          sceneTheme === 'starry-desert') && (
          <g>
            <circle cx="298" cy="66" r="42" fill={`url(#glow-${sceneTheme})`} opacity="0.5" />
            <path
              d="M308 38 A26 26 0 1 0 326 84 A20 20 0 1 1 308 38 Z"
              fill="#FBBF24"
            />
          </g>
        )}

        {/* SPACE SCENES */}
        {sceneTheme === 'rocket-launch' && (
          <g>
            {/* Distant ringed planet */}
            <circle cx="92" cy="96" r="24" fill="#818CF8" opacity="0.65" />
            <ellipse
              cx="92"
              cy="96"
              rx="42"
              ry="10"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="2.5"
              transform="rotate(-18 92 96)"
              opacity="0.7"
            />
            {/* Cream-and-gold faceless explorer rocket */}
            <g transform="translate(198, 148) rotate(-32)">
              <path d="M0 -54 C18 -28 22 10 18 36 L-18 36 C-22 10 -18 -28 0 -54 Z" fill="#FFFBF2" />
              <path d="M0 -54 C9 -36 13 -16 14 -6 L-14 -6 C-13 -16 -9 -36 0 -54 Z" fill={heroTone} />
              <rect x="-17" y="14" width="34" height="8" fill={accent} rx="2" />
              <circle cx="0" cy="-1" r="8" fill="#1E1B4B" stroke="#FBBF24" strokeWidth="2.5" />
              <path d="M-18 20 L-32 42 L-14 36 Z" fill={accent} />
              <path d="M18 20 L32 42 L14 36 Z" fill={accent} />
              <path d="M-8 36 Q0 68 8 36 Z" fill="#FBBF24" opacity="0.85" />
            </g>
            {/* Soft rolling clouds below */}
            <path
              d="M0 250 Q55 225 110 245 Q170 218 235 245 Q300 220 355 242 Q382 232 400 246 L400 300 L0 300 Z"
              fill="#FFFBF2"
              opacity="0.16"
            />
          </g>
        )}

        {(sceneTheme === 'crescent-sky' || sceneTheme === 'ringed-planet') && (
          <g>
            <circle cx="155" cy="145" r="48" fill="#6366F1" opacity="0.55" />
            <circle cx="155" cy="145" r="48" fill={`url(#glow-${sceneTheme})`} opacity="0.22" />
            <ellipse
              cx="155"
              cy="145"
              rx="88"
              ry="20"
              fill="none"
              stroke={accent}
              strokeWidth="4"
              transform="rotate(-14 155 145)"
            />
            <circle cx="315" cy="205" r="22" fill={heroTone} opacity="0.5" />
            <path d="M220 225 Q265 185 315 160" stroke="#FDE68A" strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
          </g>
        )}

        {/* RAMADAN & EID SCENES */}
        {(sceneTheme === 'lantern-courtyard' || sceneTheme === 'eid-rooftop') && (
          <g>
            {/* Cream archways */}
            <path
              d="M0 300 L0 90 L95 90 L95 300 Z M18 300 L18 155 A30 30 0 0 1 78 155 L78 300 Z"
              fill="#F5EAD7"
              opacity="0.9"
            />
            <path
              d="M305 300 L305 110 L400 110 L400 300 Z M324 300 L324 170 A28 28 0 0 1 380 170 L380 300 Z"
              fill="#EDE0CA"
              opacity="0.9"
            />
            {/* Hanging brass lanterns */}
            <g transform="translate(148, 0)">
              <line x1="0" y1="0" x2="0" y2="76" stroke="#FBBF24" strokeWidth="1.5" />
              <circle cx="0" cy="96" r="26" fill={`url(#glow-${sceneTheme})`} />
              <polygon points="-11,82 11,82 14,104 -14,104" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
              <polygon points="-8,82 0,74 8,82" fill="#B45309" />
              <polygon points="-10,104 0,114 10,104" fill="#B45309" />
            </g>
            <g transform="translate(224, 0)">
              <line x1="0" y1="0" x2="0" y2="108" stroke="#FBBF24" strokeWidth="1.5" />
              <circle cx="0" cy="126" r="22" fill={`url(#glow-${sceneTheme})`} />
              <polygon points="-9,114 9,114 11,132 -11,132" fill={heroTone} stroke="#FDE68A" strokeWidth="1.2" />
              <polygon points="-7,114 0,107 7,114" fill="#B45309" />
            </g>
            {/* Courtyard terrace wall */}
            <rect x="0" y="242" width="400" height="58" fill="#D6C4A8" />
            <rect x="0" y="236" width="400" height="8" fill="#E9DCC5" />
            {/* Potted olive silhouette */}
            <path d="M270 236 L286 236 L282 214 L274 214 Z" fill="#92400E" />
            <circle cx="278" cy="198" r="18" fill="#065F46" opacity="0.85" />
          </g>
        )}

        {sceneTheme === 'starry-desert' && (
          <g>
            <path d="M0 220 Q110 170 215 210 Q320 245 400 198 L400 300 L0 300 Z" fill="#C28840" opacity="0.65" />
            <path d="M0 250 Q140 215 270 252 Q345 270 400 240 L400 300 L0 300 Z" fill="#9A6627" opacity="0.85" />
            {/* Glowing traveler's lantern on dune crest */}
            <circle cx="195" cy="194" r="26" fill={`url(#glow-${sceneTheme})`} />
            <rect x="189" y="185" width="12" height="16" rx="2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.2" />
            {/* Faceless distant palm silhouettes */}
            <path d="M68 228 Q72 175 76 142" stroke="#1E1B4B" strokeWidth="4" fill="none" />
            <path d="M76 142 Q50 132 36 150 M76 142 Q58 118 46 125 M76 142 Q98 122 112 140 M76 142 Q104 140 116 156" stroke="#1E1B4B" strokeWidth="2.5" fill="none" />
          </g>
        )}

        {/* MORAL / FOREST / MOUNTAIN SCENES */}
        {(sceneTheme === 'forest-path' || sceneTheme === 'stone-archway' || sceneTheme === 'mountain-dawn') && (
          <g>
            {/* Warm dawn sun */}
            <circle cx="200" cy="122" r="54" fill={`url(#glow-${sceneTheme})`} opacity="0.7" />
            <circle cx="200" cy="122" r="24" fill="#FDE68A" opacity="0.85" />
            {/* Distant hills */}
            <path d="M0 210 Q95 150 195 190 Q295 145 400 195 L400 300 L0 300 Z" fill="#059669" opacity="0.28" />
            <path d="M0 232 Q125 182 230 220 Q330 180 400 218 L400 300 L0 300 Z" fill={`url(#ground-${sceneTheme})`} />
            {/* Cedar / pine silhouettes */}
            <g fill="#064E3B" opacity="0.88">
              <polygon points="48,110 22,222 74,222" />
              <polygon points="48,78 28,162 68,162" />
              <polygon points="348,100 318,225 378,225" />
              <polygon points="348,68 326,158 370,158" />
              <polygon points="104,138 86,214 122,214" opacity="0.7" />
            </g>
            {/* Winding stone path */}
            <path
              d="M168 300 Q178 248 198 220 Q212 198 200 184"
              stroke="#FDE68A"
              strokeWidth="22"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
            {/* Wooden archway & glowing lantern of truth */}
            <g transform="translate(200, 146)">
              <rect x="-26" y="0" width="6" height="44" fill="#78350F" />
              <rect x="20" y="0" width="6" height="44" fill="#78350F" />
              <path d="M-34 4 L0 -14 L34 4 Z" fill="#92400E" />
              <circle cx="0" cy="20" r="18" fill={`url(#glow-${sceneTheme})`} />
              <rect x="-5" y="13" width="10" height="14" rx="2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.2" />
            </g>
            {/* Minimalist faceless back-view traveler cloak silhouette */}
            {sceneTheme === 'forest-path' && (
              <g transform="translate(182, 234)">
                <path d="M-10 34 C-9 14 -6 4 0 4 C6 4 9 14 10 34 Z" fill={heroTone} />
                <circle cx="0" cy="-2" r="5.5" fill="#1E1B4B" />
              </g>
            )}
          </g>
        )}

        {/* OCEAN SCENES */}
        {(sceneTheme === 'submarine-glide' || sceneTheme === 'coral-arch' || sceneTheme === 'sunlit-kelp') && (
          <g>
            {/* Diagonal sunbeams */}
            <polygon points="40,0 130,0 220,300 110,300" fill="#FDE68A" opacity="0.09" />
            <polygon points="160,0 245,0 320,300 240,300" fill="#FDE68A" opacity="0.07" />
            {/* Coral seabed */}
            <path d="M0 262 Q100 240 200 258 Q305 275 400 250 L400 300 L0 300 Z" fill="#0D3B46" />
            {/* Swaying kelp silhouettes */}
            <path d="M52 270 Q38 210 56 150 Q68 100 50 58" stroke="#10B981" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.55" />
            <path d="M74 274 Q88 220 72 170 Q60 125 78 88" stroke="#059669" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
            <path d="M342 268 Q356 208 338 148 Q326 95 344 55" stroke="#10B981" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.55" />
            {/* Coral arch */}
            <path d="M235 268 C235 190 325 190 325 268" fill="none" stroke="#F59E0B" strokeWidth="14" strokeLinecap="round" opacity="0.4" />
            {/* Faceless exploration submarine */}
            <g transform="translate(178, 152)">
              <rect x="-12" y="-34" width="16" height="16" rx="4" fill={accent} />
              <path d="M-4 -34 L-4 -46 L6 -46" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <ellipse cx="0" cy="0" rx="58" ry="28" fill={heroTone} stroke="#FDE68A" strokeWidth="2.5" />
              <rect x="-48" y="-4" width="96" height="8" fill={accent} opacity="0.85" />
              <circle cx="24" cy="0" r="13" fill="#FFFBF2" stroke="#FBBF24" strokeWidth="3" opacity="0.9" />
              <circle cx="-12" cy="0" r="8" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="2" opacity="0.85" />
              {/* Propeller */}
              <path d="M-64 -12 L-58 0 L-64 12" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>
            {/* Bubbles */}
            <g fill="none" stroke="#FEF3C7" strokeWidth="1.2" opacity="0.65">
              <circle cx="110" cy="118" r="4" />
              <circle cx="98" cy="96" r="2.5" />
              <circle cx="255" cy="115" r="5" />
              <circle cx="268" cy="88" r="3" />
            </g>
          </g>
        )}

        {/* COZY HOME & LIBRARY NOOK SCENES */}
        {(sceneTheme === 'cozy-home' || sceneTheme === 'library-nook') && (
          <g>
            <rect x="0" y="0" width="400" height="300" fill="#FDF6E7" />
            {/* Arched window looking out onto crescent night */}
            <path d="M140 190 L140 90 A60 60 0 0 1 260 90 L260 190 Z" fill="#1E1B4B" />
            <path d="M214 64 A16 16 0 1 0 226 92 A12 12 0 1 1 214 64 Z" fill="#FBBF24" />
            <circle cx="174" cy="78" r="1.8" fill="#FEF3C7" />
            <circle cx="188" cy="108" r="1.5" fill="#FEF3C7" />
            {/* Window frame */}
            <path d="M140 190 L140 90 A60 60 0 0 1 260 90 L260 190 Z" fill="none" stroke="#92400E" strokeWidth="6" />
            <line x1="200" y1="30" x2="200" y2="190" stroke="#92400E" strokeWidth="4" />
            <line x1="140" y1="125" x2="260" y2="125" stroke="#92400E" strokeWidth="4" />
            {/* Cozy reading bench & open storybook */}
            <rect x="52" y="210" width="296" height="18" rx="4" fill="#B45309" />
            <rect x="76" y="228" width="16" height="52" fill="#78350F" />
            <rect x="308" y="228" width="16" height="52" fill="#78350F" />
            <path d="M168 208 L200 202 L232 208 L228 194 L200 189 L172 194 Z" fill="#FFFBF2" stroke={heroTone} strokeWidth="2" />
            {/* Warm bedside lamp */}
            <circle cx="96" cy="168" r="24" fill={`url(#glow-${sceneTheme})`} />
            <polygon points="84,182 108,182 103,160 89,160" fill={accent} />
            <rect x="93" y="182" width="6" height="28" fill="#78350F" />
          </g>
        )}
      </svg>
    </div>
  );
};
