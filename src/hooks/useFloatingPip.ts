import { useCallback, useEffect, useRef, useState } from 'react';

export type PipKind = 'none' | 'document' | 'stream';

interface DocumentPipWindow {
  document: Document;
  addEventListener: (type: 'pagehide', listener: () => void) => void;
  close: () => void;
}

interface DocumentPipApi {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<DocumentPipWindow>;
}

interface UseFloatingPipOptions {
  canvas: HTMLCanvasElement | null;
  clockText: string;
  intention: string;
  isRunning: boolean;
  onToggleRun: () => void;
}

export function useFloatingPip({
  canvas,
  clockText,
  intention,
  isRunning,
  onToggleRun
}: UseFloatingPipOptions) {
  const [activeKind, setActiveKind] = useState<PipKind>('none');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const docPipWinRef = useRef<DocumentPipWindow | null>(null);
  const clockNodeRef = useRef<HTMLElement | null>(null);
  const intentionNodeRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cleanupStreamPip = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
      videoRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const closePip = useCallback(() => {
    if (docPipWinRef.current) {
      try {
        docPipWinRef.current.close();
      } catch {
        // Ignore already-closed window
      }
      docPipWinRef.current = null;
    }
    clockNodeRef.current = null;
    intentionNodeRef.current = null;
    toggleBtnRef.current = null;
    cleanupStreamPip();
    setActiveKind('none');
  }, [cleanupStreamPip]);

  useEffect(() => {
    if (clockNodeRef.current) {
      clockNodeRef.current.textContent = clockText;
    }
    if (intentionNodeRef.current) {
      intentionNodeRef.current.textContent = intention || 'quiet block';
    }
    if (toggleBtnRef.current) {
      toggleBtnRef.current.textContent = isRunning ? 'cloche pause' : 'start';
    }
  }, [clockText, intention, isRunning]);

  useEffect(() => {
    return () => {
      closePip();
    };
  }, [closePip]);

  const openDocumentPip = useCallback(async (): Promise<boolean> => {
    const docPip = (window as unknown as { documentPictureInPicture?: DocumentPipApi })
      .documentPictureInPicture;
    if (!docPip?.requestWindow) return false;

    const pipWin = await docPip.requestWindow({ width: 320, height: 150 });
    docPipWinRef.current = pipWin;

    const doc = pipWin.document;
    doc.body.style.margin = '0';
    doc.body.style.background = '#2A1D17';
    doc.body.style.color = '#F3EAD8';
    doc.body.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    doc.body.style.display = 'flex';
    doc.body.style.flexDirection = 'column';
    doc.body.style.justifyContent = 'center';
    doc.body.style.gap = '8px';
    doc.body.style.padding = '12px';

    const clockEl = doc.createElement('div');
    clockEl.style.fontSize = '28px';
    clockEl.style.fontWeight = '700';
    clockEl.style.fontVariantNumeric = 'tabular-nums';
    clockEl.textContent = clockText;

    const intentionEl = doc.createElement('div');
    intentionEl.style.fontSize = '12px';
    intentionEl.style.color = '#E6D7BC';
    intentionEl.style.whiteSpace = 'nowrap';
    intentionEl.style.overflow = 'hidden';
    intentionEl.style.textOverflow = 'ellipsis';
    intentionEl.textContent = intention || 'quiet block';

    const actionBtn = doc.createElement('button');
    actionBtn.type = 'button';
    actionBtn.textContent = isRunning ? 'cloche pause' : 'start';
    actionBtn.style.alignSelf = 'flex-start';
    actionBtn.style.padding = '4px 10px';
    actionBtn.style.fontSize = '12px';
    actionBtn.style.background = isRunning ? '#9F4629' : '#2F6E49';
    actionBtn.style.color = '#F3EAD8';
    actionBtn.style.border = '1px solid #F3EAD8';
    actionBtn.style.cursor = 'pointer';
    actionBtn.addEventListener('click', () => {
      onToggleRun();
    });

    doc.body.replaceChildren(clockEl, intentionEl, actionBtn);
    clockNodeRef.current = clockEl;
    intentionNodeRef.current = intentionEl;
    toggleBtnRef.current = actionBtn;

    pipWin.addEventListener('pagehide', () => {
      docPipWinRef.current = null;
      clockNodeRef.current = null;
      intentionNodeRef.current = null;
      toggleBtnRef.current = null;
      setActiveKind('none');
      setStatusMessage('');
    });

    setActiveKind('document');
    setStatusMessage('floating window open');
    return true;
  }, [clockText, intention, isRunning, onToggleRun]);

  const openStreamPip = useCallback(async (): Promise<boolean> => {
    if (!canvas || typeof canvas.captureStream !== 'function') return false;
    if (!document.pictureInPictureEnabled) return false;

    cleanupStreamPip();
    const stream = canvas.captureStream(8);
    streamRef.current = stream;

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    videoRef.current = video;

    await video.play();
    await video.requestPictureInPicture();

    video.addEventListener(
      'leavepictureinpicture',
      () => {
        cleanupStreamPip();
        setActiveKind('none');
        setStatusMessage('');
      },
      { once: true }
    );

    setActiveKind('stream');
    setStatusMessage('canvas pip open');
    return true;
  }, [canvas, cleanupStreamPip]);

  const togglePip = useCallback(async () => {
    if (activeKind !== 'none') {
      closePip();
      setStatusMessage('');
      return;
    }

    try {
      const openedDoc = await openDocumentPip();
      if (openedDoc) return;

      const openedStream = await openStreamPip();
      if (openedStream) return;

      setStatusMessage('pip unavailable in this browser');
    } catch {
      cleanupStreamPip();
      setActiveKind('none');
      setStatusMessage('pip blocked or dismissed');
    }
  }, [activeKind, closePip, cleanupStreamPip, openDocumentPip, openStreamPip]);

  return {
    activeKind,
    statusMessage,
    togglePip,
    closePip
  };
}
