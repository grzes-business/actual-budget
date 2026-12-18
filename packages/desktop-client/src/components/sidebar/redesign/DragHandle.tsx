import { Button } from 'react-aria-components';

import { SvgDrag } from '@actual-app/components/icons/v3';
import { styles } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';
import { css } from '@emotion/css';

export function DragHandle() {
  return (
    <Button
      slot="drag"
      className={css({
        ...styles.visuallyHidden,
        '&[data-focus-visible]': {
          position: 'static',
          width: 'auto',
          height: 'auto',
          margin: 0,
          overflow: 'visible',
          clip: 'auto',
          display: 'flex',
          alignItems: 'center',
          border: 'none',
          background: 'none',
          color: 'inherit',
          borderRadius: layout.radiusSm,
          outline: `2px solid ${theme.formInputBorderSelected}`,
          outlineOffset: 1,
        },
      })}
    >
      <SvgDrag width={16} height={16} aria-hidden />
    </Button>
  );
}
