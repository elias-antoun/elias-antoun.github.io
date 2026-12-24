import { useRef, useState } from 'react';
import { DownloadButton, type DownloadStatus } from '@/lab/download-button';

/** Fetches the CV itself, so the fill shows the real download. */
export default function CvDownload({ href }: { href: string }) {
  const [status, setStatus] = useState<DownloadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const request = useRef<AbortController>(null);

  const start = async () => {
    const controller = new AbortController();
    request.current = controller;
    setProgress(0);
    setStatus('downloading');
    try {
      const response = await fetch(href, { signal: controller.signal });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      const total = Number(response.headers.get('content-length'));
      const reader = response.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) setProgress(received / total);
      }
      const url = URL.createObjectURL(new Blob(chunks, { type: 'application/pdf' }));
      save(url, href);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setStatus('done');
    } catch {
      if (controller.signal.aborted) return;
      // The browser can still have a go at it directly.
      setStatus('idle');
      save(href, href);
    }
  };

  return (
    <DownloadButton
      status={status}
      progress={progress}
      onStart={start}
      onCancel={() => {
        request.current?.abort();
        setStatus('idle');
      }}
      onReset={() => setStatus('idle')}
      label="Download CV"
      doneLabel="Saved"
      className="h-12 [&>button]:h-12"
    />
  );
}

function save(url: string, name: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = name.split('/').pop() ?? '';
  link.click();
}
