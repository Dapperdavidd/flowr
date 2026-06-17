import { Icon } from "./Icon";

export function StatCard({
  label,
  dotClass,
  amount,
  sublabel,
  icon,
}: {
  label: string;
  dotClass: string;
  amount: string;
  sublabel: string;
  icon?: string;
}) {
  return (
    <div className="bg-[#10141B] border border-outline-variant p-lg rounded-lg ease-flow hover:border-outline transition-colors">
      <div className="flex items-center justify-between mb-md">
        <div className="flex items-center gap-sm">
          <div className={`w-2 h-2 rounded-full ${dotClass}`} />
          <span className="font-label text-on-surface-variant uppercase tracking-widest">{label}</span>
        </div>
        {icon && <Icon name={icon} className="text-on-surface-variant text-[18px]" />}
      </div>
      <div className="font-mono-data text-display text-on-surface mb-xs">{amount}</div>
      <div className="font-body text-label text-on-surface-variant">{sublabel}</div>
    </div>
  );
}
