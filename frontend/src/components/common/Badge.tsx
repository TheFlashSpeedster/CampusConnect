import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'xs' | 'sm';
  customColor?: string;
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'xs',
  customColor,
  className = '',
}: BadgeProps) {
  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  let variantClasses = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

  if (customColor) {
    return (
      <span
        className={`inline-flex items-center font-medium rounded-full ${sizeClasses} ${className}`}
        style={{
          backgroundColor: `${customColor}18`,
          color: customColor,
          borderColor: `${customColor}40`,
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full mr-1.5 flex-shrink-0"
          style={{ backgroundColor: customColor }}
        />
        {children}
      </span>
    );
  }

  switch (variant) {
    case 'primary':
      variantClasses = 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800';
      break;
    case 'success':
      variantClasses = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
      break;
    case 'warning':
      variantClasses = 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      break;
    case 'danger':
      variantClasses = 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
      break;
    case 'secondary':
      variantClasses = 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800';
      break;
  }

  return (
    <span className={`inline-flex items-center font-medium rounded-full ${sizeClasses} ${variantClasses} ${className}`}>
      {children}
    </span>
  );
}
