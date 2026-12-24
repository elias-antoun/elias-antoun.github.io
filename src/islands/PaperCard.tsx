import { TiltCard } from '@/lab/tilt-card';

interface Props {
  acronym: string;
  place: string;
  status: string;
  date: string;
}

export default function PaperCard({ acronym, place, status, date }: Props) {
  return (
    <TiltCard className="aspect-[1.586] w-full rounded-[20px] bg-[linear-gradient(145deg,#1c2a44,#0a0f1a)] text-white shadow-[inset_0_0_0_1px_oklch(1_0_0/0.08)]">
      <div className="relative flex h-full translate-z-8 flex-col justify-between p-5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">Conference paper</span>
          <span className="font-mono text-xs text-white/70">{status}</span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-medium tracking-tight">{acronym}</span>
          <span className="font-mono text-xs whitespace-nowrap text-white/70">
            {place}, {date}
          </span>
        </div>
      </div>
    </TiltCard>
  );
}
