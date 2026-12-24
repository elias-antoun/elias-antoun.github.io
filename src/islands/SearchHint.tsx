import { KeycapHint } from '@/lab/keycap-hint';
import { OPEN_PALETTE } from '@/lib/site-events';

export default function SearchHint() {
  return (
    <KeycapHint
      action="to search this site"
      onTrigger={() => window.dispatchEvent(new Event(OPEN_PALETTE))}
    />
  );
}
