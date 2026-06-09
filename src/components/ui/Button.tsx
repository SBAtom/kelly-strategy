import React from 'react';

type Variant = 'primary' | 'ghost' | 'green' | 'red' | 'danger';
type Size = 'sm' | 'md';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variantStyles: Record<Variant, React.CSSProperties> = {
  primary: { background: 'var(--accent2)', color: '#fff', boxShadow: '0 1px 3px rgba(29,78,216,0.25)' },
  ghost: { background: 'var(--panel)', color: 'var(--txt)', border: '1.5px solid var(--line)' },
  green: { background: 'var(--green)', color: '#fff', boxShadow: '0 1px 3px rgba(22,163,74,0.25)' },
  red: { background: 'var(--red)', color: '#fff' },
  danger: { background: 'transparent', color: 'var(--red)', border: '1.5px solid var(--line)' },
};

const sizeStyles: Record<Size, React.CSSProperties> = {
  sm: { padding: '5px 10px', fontSize: '12px' },
  md: { padding: '8px 14px', fontSize: '14px' },
};

export function Button({ variant = 'ghost', size = 'md', style, ...props }: Props) {
  return (
    <button
      style={{ ...variantStyles[variant], ...sizeStyles[size], ...style }}
      {...props}
    />
  );
}
