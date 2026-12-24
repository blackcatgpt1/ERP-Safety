import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { API_BASE } from "../../../config/api";

export default function ImagePreview({ file, onClose, fileUrl }) {
  const dialog = useRef(null);
  const close = useRef(null);
  const onCloseRef = useRef(onClose);
  const [failed, setFailed] = useState(false);
  onCloseRef.current = onClose;
  const url =
    fileUrl || API_BASE + "/communication/files/" + encodeURIComponent(file.id);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    close.current?.focus();
    return () => {
      if (node.open) node.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="dm-image-dialog"
      aria-labelledby="dm-image-title"
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <div className="dm-image-viewer">
        <header className="dm-image-viewer-header">
          <strong id="dm-image-title">{file.name}</strong>
          <a
            href={url + "?download=1"}
            download={file.name}
            title="Download image"
          >
            <Download size={19} />
            <span>Download</span>
          </a>
          <button
            type="button"
            ref={close}
            onClick={onClose}
            aria-label="Close image preview"
          >
            <X size={24} />
          </button>
        </header>
        <div className="dm-image-viewer-body">
          {failed ? (
            <p>Unable to display image. Try downloading the file.</p>
          ) : (
            <img src={url} alt={file.name} onError={() => setFailed(true)} />
          )}
        </div>
      </div>
    </dialog>
  );
}
