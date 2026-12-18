import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgChevronsIn = (props: SVGProps<SVGSVGElement>) => (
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
      d="m5 3 3 3 3-3M5 13l3-3 3 3"
    />
  </svg>
);
