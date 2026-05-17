import { useEffect, useRef, useState } from 'react';

export const CameraDebugPage = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [diagnostics, setDiagnostics] = useState<any>({});

  const addLog = (msg: string, data?: any) => {
    const fullMsg = `${new Date().toLocaleTimeString()}: ${msg} ${data ? JSON.stringify(data) : ''}`;
    console.log(fullMsg);
    setLogs(prev => [fullMsg, ...prev].slice(0, 30));
  };

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        addLog("Requesting getUserMedia (Ideal: Environment)...");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false
        });

        if (videoRef.current) {
          addLog("Attaching stream to video element");
          videoRef.current.srcObject = stream;
          
          addLog("Calling video.play()...");
          await videoRef.current.play();
          addLog("video.play() SUCCESS");

          const updateDiag = () => {
            if (videoRef.current) {
              const diag = {
                paused: videoRef.current.paused,
                readyState: videoRef.current.readyState,
                width: videoRef.current.videoWidth,
                height: videoRef.current.videoHeight,
                currentTime: videoRef.current.currentTime.toFixed(2),
                hasStream: !!videoRef.current.srcObject
              };
              setDiagnostics(diag);
              // Log to console for user to see in remote debugger
              if (Math.random() < 0.1) console.log("[CAMERA DEBUG]", diag);
            }
          };

          const interval = setInterval(updateDiag, 1000);
          return () => clearInterval(interval);
        }
      } catch (err: any) {
        addLog("CRITICAL ERROR", { name: err.name, message: err.message });
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div style={{ 
      background: 'black', 
      color: 'white', 
      height: '100vh', 
      width: '100vw',
      position: 'fixed',
      top: 0,
      left: 0,
      overflow: 'hidden',
      zIndex: 999999
    }}>
      {/* RAW VIDEO ELEMENT - NO STYLING INTERFERENCE */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          background: 'transparent'
        }}
      />
      
      {/* LOG OVERLAY */}
      <div style={{ 
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '40vh', 
        overflowY: 'auto', 
        padding: '15px', 
        fontSize: '11px', 
        fontFamily: 'monospace',
        background: 'rgba(0,0,0,0.85)',
        borderTop: '1px solid rgba(255,255,255,0.2)',
        pointerEvents: 'auto',
        zIndex: 1000000
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, color: '#f43f5e' }}>MOBILE CAMERA DEBUG</h3>
          <button 
            onClick={() => window.location.reload()}
            style={{ background: '#f43f5e', color: 'white', border: 'none', padding: '4px 12px', borderRadius: '4px', fontSize: '10px' }}
          >
            RELOAD
          </button>
        </div>

        <div style={{ background: '#111', padding: '8px', borderRadius: '4px', marginBottom: '10px', border: '1px solid #333' }}>
          <strong>LIVE DIAGNOSTICS:</strong>
          <pre style={{ margin: '5px 0 0 0', color: '#10b981' }}>
            {JSON.stringify(diagnostics, null, 2)}
          </pre>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {logs.map((log, i) => (
            <div key={i} style={{ opacity: i === 0 ? 1 : 0.6 }}>
              {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
