import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgTag = (props: SVGProps<SVGSVGElement>) => (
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
      d="M2 2h5.5l6.1 6.1a1 1 0 0 1 0 1.4l-4.1 4.1a1 1 0 0 1-1.4 0L2 7.5zm3.5 3.5h.01"
    />
  </svg>
);
