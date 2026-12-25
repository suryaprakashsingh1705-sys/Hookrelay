import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface JSONViewerProps {
  title?: string;
  data: unknown;
}

export const JSONViewer: React.FC<JSONViewerProps> = ({ title = 'JSON Payload', data }) => {
  const [copied, setCopied] = useState(false);
  const formatted = JSON.stringify(data ?? {}, null, 2);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="json-viewer">
      <div className="json-viewer-header">
        <span>{title}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleCopy}
          style={{ padding: '0.2rem 0.5rem' }}
        >
          {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>{formatted}</pre>
    </div>
  );
};
