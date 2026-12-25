import type * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme='light'
    position='bottom-center'
    icons={{ success: null, info: null, warning: null, error: null }}
    style={
      {
        '--normal-bg': 'var(--ink)',
        '--normal-text': 'var(--chalk)',
        '--normal-border': 'var(--ink)',
        '--border-radius': 'var(--radius)',
        '--width': '22rem',
        fontFamily: 'var(--font-body)'
      } as React.CSSProperties
    }
    {...props}
  />
);

export { Toaster };
