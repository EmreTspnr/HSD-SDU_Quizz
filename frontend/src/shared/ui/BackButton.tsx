import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export interface BackButtonProps {
  to?: string;
  state?: unknown;
  onClick?: () => void;
  label?: string;
  className?: string;
}

const BASE_CLASSES =
  'inline-flex h-11 sm:h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hsd-bright';

export function BackButton({
  to,
  state,
  onClick,
  label = 'Geri',
  className = '',
}: BackButtonProps) {
  const combinedClassName = className ? `${BASE_CLASSES} ${className}` : BASE_CLASSES;
  const content = (
    <>
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </>
  );

  if (to !== undefined) {
    return (
      <Link to={to} state={state} onClick={onClick} className={combinedClassName}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={combinedClassName}>
      {content}
    </button>
  );
}
