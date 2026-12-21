// Adapted from Seedit's modern-icons.
import type { SVGProps } from 'react';

// Small stroke icons for the modern interface. They are decorative: every control that uses one also has a text label
// or an aria-label, so each icon is hidden from assistive technology.
type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

const createIcon = (paths: React.ReactNode, filled = false) => {
  const Icon = ({ size = 20, ...props }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.8}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
      {...props}
    >
      {paths}
    </svg>
  );
  return Icon;
};

export const MenuIcon = createIcon(<path d='M4 6h16M4 12h16M4 18h16' />);
export const SearchIcon = createIcon(
  <>
    <circle cx='11' cy='11' r='7' />
    <path d='m20 20-3.5-3.5' />
  </>,
);
export const HomeIcon = createIcon(<path d='M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' />);
export const CompassIcon = createIcon(
  <>
    <circle cx='12' cy='12' r='9' />
    <path d='m15.5 8.5-2 5-5 2 2-5z' />
  </>,
);
export const InfoIcon = createIcon(
  <>
    <circle cx='12' cy='12' r='9' />
    <path d='M12 11v5M12 8h.01' />
  </>,
);
export const UpvoteIcon = createIcon(<path d='M12 4 4.5 12H9v7.5h6V12h4.5z' />);
export const CommentIcon = createIcon(<path d='M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.4a8 8 0 1 1 15.1-4.1z' />);
export const SettingsIcon = createIcon(
  <>
    <path d='M4 7h9M17 7h3M4 17h3M11 17h9' />
    <circle cx='15' cy='7' r='2' />
    <circle cx='9' cy='17' r='2' />
  </>,
);
export const ExternalLinkIcon = createIcon(<path d='M14 3h7v7M10 14 21 3M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5' />);
export const CheckIcon = createIcon(<path d='m5 12.5 4.5 4.5L19 7.5' />);
