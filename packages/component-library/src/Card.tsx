import { forwardRef } from 'react';
import type { ComponentProps } from 'react';

import { layout, theme } from './theme';
import { View } from './View';

type CardProps = ComponentProps<typeof View>;

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ children, ...props }, ref) => {
    return (
      <View
        {...props}
        ref={ref}
        style={{
          marginTop: 15,
          marginLeft: 5,
          marginRight: 5,
          borderRadius: layout.radius,
          backgroundColor: theme.cardBackground,
          borderColor: theme.cardBorder,
          boxShadow: layout.shadowCard,
          outline: layout.borderCard,
          outlineOffset: -1,
          ...props.style,
        }}
      >
        <View
          style={{
            borderRadius: layout.radius,
            overflow: 'hidden',
          }}
        >
          {children}
        </View>
      </View>
    );
  },
);

Card.displayName = 'Card';
