import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgSync = (props: SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    style={{
      color: 'inherit',
      ...props.style,
    }}
  >
    <path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      d="M2 6a6 6 0 0 1 11.5-1m.5-3v3.5h-3.5M14 10a6 6 0 0 1-11.5 1M2 14v-3.5h3.5"
    />
  </svg>
);
