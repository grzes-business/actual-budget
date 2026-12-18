import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgPin = (props: SVGProps<SVGSVGElement>) => (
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
      d="M4.5 11.5 2 14m2.5-6 3.2-.4 2.7-3.4-1-1L10.6 2 14 5.4l-1.2 1.2-1-1-3.4 2.7-.4 3.2z"
    />
  </svg>
);
