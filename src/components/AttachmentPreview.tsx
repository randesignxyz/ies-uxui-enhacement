import { useEffect, useState } from 'react';
import { Alert, Button, Modal, Spin } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { CustomerAttachment } from './CustomerAttachments';

/** Preview uploaded files locally, without sending documents to a viewer service. */
export default function AttachmentPreview({ file, onClose }: { file?: CustomerAttachment; onClose: () => void }) {
 const [preview, setPreview] = useState<{ id: string; url?: string; text?: string; error?: boolean }>();
 const extension = file?.name.split('.').pop()?.toLowerCase();
 const supported = extension === 'pdf' || extension === 'txt' || extension === 'csv';
 useEffect(() => {
  setPreview(undefined);
  if (!file || !supported) return;
  let cancelled = false;
  let objectUrl: string | undefined;
  const load = async () => {
   try {
    const response = await fetch(file.url);
    if (!response.ok) throw new Error('Unable to load file');
    const blob = await response.blob();
    if (extension === 'pdf') {
     objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
     if (!cancelled) setPreview({ id: file.id, url: objectUrl });
     else URL.revokeObjectURL(objectUrl);
    } else {
     const text = await blob.text();
     if (!cancelled) setPreview({ id: file.id, text });
    }
   } catch {
    if (!cancelled) setPreview({ id: file.id, error: true });
   }
  };
  void load();
  return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
 }, [file, supported, extension]);
 const current = preview?.id === file?.id ? preview : undefined;
 return <Modal open={!!file} onCancel={onClose} title={file?.name} width={1000} style={{ top: 24 }} footer={<>
  <Button onClick={onClose}>Close</Button>
  <Button type="primary" icon={<DownloadOutlined/>} href={file?.url} download={file?.name}>Download</Button>
 </>}>
  {file && (!supported ? <Alert type="info" showIcon message="Preview unavailable for this file type" description="Download this document to open it in Word or Excel."/>
   : current?.error ? <Alert type="error" showIcon message="Unable to preview this file" description="Try downloading the file instead."/>
   : !current ? <div className="customer-attachment-preview-loading"><Spin tip="Loading preview"><div/></Spin></div>
   : current.url ? <iframe className="customer-attachment-preview-pdf" src={current.url} title={`Preview of ${file.name}`}/>
   : <pre className="customer-attachment-preview-text">{current.text || 'This file is empty.'}</pre>)}
 </Modal>;
}
