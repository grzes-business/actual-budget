import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgHistory = (props: SVGProps<SVGSVGElement>) => (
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
      d="M2.1 6.2a6 6 0 1 1 .4 3.8M2 3v3.5h3.5M8 5v3l2.2 1.4"
    />
  </svg>
);
