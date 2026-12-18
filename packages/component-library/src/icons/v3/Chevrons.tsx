import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgChevrons = (props: SVGProps<SVGSVGElement>) => (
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
      d="m5 6 3-3 3 3m-6 4 3 3 3-3"
    />
  </svg>
);
