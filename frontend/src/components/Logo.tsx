import { cx } from './ui';

export function LogoMark({ className }: { className?: string }) {
  return <img src="/logoBerserk.jpeg" alt="" className={cx('size-10 rounded-xl object-cover', className)} />;
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <LogoMark />
      {!compact && <span className="display text-[26px] tracking-wide">BerserkGym</span>}
    </div>
  );
}
