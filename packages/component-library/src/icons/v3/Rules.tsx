import * as React from 'react';
import type { SVGProps } from 'react';
export const SvgRules = (props: SVGProps<SVGSVGElement>) => (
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
      d="M2 3h12M2 7h7m-7 4h4m5-2 3 2.5-3 2.5"
    />
  </svg>
);
