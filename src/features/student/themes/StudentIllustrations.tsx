import {
  Atom,
  BookOpen,
  Calculator,
  Compass,
  FlaskConical,
  Globe,
  Languages,
  Laptop,
  Music,
  Palette,
  Sparkles,
} from 'lucide-react';
import type { StudentThemeId } from '@/features/student/themes/studentThemeResolver';

export function StudentHeroIllustration({
  themeId,
  className = 'h-28 w-40 shrink-0',
}: {
  themeId: StudentThemeId;
  className?: string;
}) {
  switch (themeId) {
    case 'little-explorers':
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <circle cx="170" cy="38" r="22" fill="#FFD66B" />
          <circle
            cx="170"
            cy="38"
            r="30"
            stroke="#FF9F43"
            strokeWidth="2.5"
            strokeDasharray="5 6"
          />
          <path
            d="M32 108C52 84 90 84 110 108C130 84 168 84 188 108V122H32V108Z"
            fill="#FFFFFF"
            stroke="#E85D75"
            strokeWidth="3"
          />
          <path d="M110 92V122" stroke="#E85D75" strokeWidth="3" />
          <circle cx="58" cy="48" r="14" fill="#E85D75" opacity="0.9" />
          <path
            d="M58 28L62 40L74 40L64 48L68 60L58 52L48 60L52 48L42 40L54 40L58 28Z"
            fill="#FFD66B"
          />
          <rect x="92" y="34" width="38" height="44" rx="12" fill="#9B7EDE" />
          <circle cx="111" cy="52" r="9" fill="#FFD66B" />
          <circle cx="38" cy="86" r="6" fill="#FF9F43" />
          <circle cx="192" cy="82" r="7" fill="#9B7EDE" />
        </svg>
      );

    case 'curiosity-club':
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <circle
            cx="164"
            cy="64"
            r="36"
            fill="#80CBC4"
            fillOpacity="0.35"
            stroke="#087F8C"
            strokeWidth="3"
          />
          <path
            d="M142 54C152 46 176 48 186 58"
            stroke="#087F8C"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M138 72C154 80 176 76 190 66"
            stroke="#087F8C"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M66 30H88V58L108 102C111 108 106 114 99 114H55C48 114 43 108 46 102L66 58V30Z"
            fill="#FFFFFF"
            stroke="#087F8C"
            strokeWidth="3"
          />
          <path
            d="M54 90H100L106 104C108 108 104 112 99 112H55C50 112 46 108 48 104L54 90Z"
            fill="#FF7867"
          />
          <circle cx="72" cy="76" r="5" fill="#087F8C" />
          <circle cx="84" cy="66" r="4" fill="#FFB86B" />
          <circle cx="122" cy="34" r="6" fill="#FF7867" opacity="0.85" />
        </svg>
      );

    case 'discovery-hub':
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <circle cx="166" cy="40" r="20" fill="#F5C451" />
          <path d="M24 114L72 58L114 114H24Z" fill="#36B37E" />
          <path d="M84 114L134 46L186 114H84Z" fill="#146C43" />
          <path d="M124 60L134 46L144 60L134 56L124 60Z" fill="#F5C451" />
          <rect
            x="42"
            y="76"
            width="52"
            height="38"
            rx="8"
            fill="#FFFFFF"
            stroke="#5B9FE8"
            strokeWidth="3"
          />
          <path d="M52 90H84M52 100H74" stroke="#5B9FE8" strokeWidth="3" strokeLinecap="round" />
          <path d="M180 86C192 78 202 84 198 96C190 98 182 94 180 86Z" fill="#36B37E" />
        </svg>
      );

    case 'knowledge-studio':
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <rect
            x="34"
            y="30"
            width="152"
            height="84"
            rx="12"
            fill="#FFFFFF"
            stroke="#243B80"
            strokeWidth="2.5"
          />
          <ellipse
            cx="110"
            cy="72"
            rx="44"
            ry="16"
            transform="rotate(-24 110 72)"
            stroke="#535ACF"
            strokeWidth="2.5"
          />
          <ellipse
            cx="110"
            cy="72"
            rx="44"
            ry="16"
            transform="rotate(24 110 72)"
            stroke="#729CF5"
            strokeWidth="2.5"
          />
          <circle cx="110" cy="72" r="9" fill="#FFAB70" />
          <circle cx="150" cy="54" r="5" fill="#243B80" />
          <circle cx="70" cy="90" r="5" fill="#535ACF" />
        </svg>
      );

    case 'academic-pro':
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <path
            d="M24 108C60 70 110 120 156 54C172 32 192 30 204 38"
            stroke="#8B7CF6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M24 120C74 96 122 104 198 62"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <polygon
            points="110,24 146,44 146,86 110,106 74,86 74,44"
            stroke="#8B7CF6"
            strokeWidth="2.5"
            fill="#1E293B"
            fillOpacity="0.75"
          />
          <circle cx="110" cy="65" r="10" fill="#8B7CF6" />
          <circle cx="156" cy="54" r="4" fill="#60A5FA" />
          <circle cx="64" cy="86" r="4" fill="#E2E8F0" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 220 140" fill="none" aria-hidden="true" className={className}>
          <rect
            x="44"
            y="34"
            width="132"
            height="76"
            rx="12"
            fill="#FFFFFF"
            stroke="#4F46E5"
            strokeWidth="2.5"
          />
          <path d="M110 38V106" stroke="#4F46E5" strokeWidth="2" />
          <path
            d="M62 56H94M62 72H90M126 56H158M126 72H150"
            stroke="#6366F1"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export function SubjectIconGlyph({
  subjectName,
  className = 'h-5 w-5',
}: {
  subjectName: string;
  className?: string;
}) {
  const name = subjectName.toLowerCase();
  if (name.includes('math') || name.includes('algebra') || name.includes('geom')) {
    return <Calculator className={className} aria-hidden="true" />;
  }
  if (name.includes('phys') || name.includes('atom')) {
    return <Atom className={className} aria-hidden="true" />;
  }
  if (name.includes('chem') || name.includes('science') || name.includes('bio')) {
    return <FlaskConical className={className} aria-hidden="true" />;
  }
  if (name.includes('eng') || name.includes('hindi') || name.includes('lang')) {
    return <Languages className={className} aria-hidden="true" />;
  }
  if (
    name.includes('comp') ||
    name.includes('cod') ||
    name.includes('tech') ||
    name.includes('it')
  ) {
    return <Laptop className={className} aria-hidden="true" />;
  }
  if (name.includes('geo') || name.includes('hist') || name.includes('social')) {
    return <Globe className={className} aria-hidden="true" />;
  }
  if (name.includes('art') || name.includes('draw')) {
    return <Palette className={className} aria-hidden="true" />;
  }
  if (name.includes('music')) {
    return <Music className={className} aria-hidden="true" />;
  }
  if (name.includes('club') || name.includes('explor')) {
    return <Compass className={className} aria-hidden="true" />;
  }
  if (name.includes('quiz') || name.includes('extra')) {
    return <Sparkles className={className} aria-hidden="true" />;
  }
  return <BookOpen className={className} aria-hidden="true" />;
}
