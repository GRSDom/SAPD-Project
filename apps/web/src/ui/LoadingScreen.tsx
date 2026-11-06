import { useEffect, useState } from 'react';

interface LoadingScreenProps {
    isLoading?: boolean;
    message?: string;
    fullScreen?: boolean;
}

export function LoadingScreen({ isLoading = false, message = "Caricamento in corso...", fullScreen = true }: LoadingScreenProps) {
    const [show, setShow] = useState(false);

    useEffect(() => {
        let timeout: NodeJS.Timeout;
        if (isLoading) {
            timeout = setTimeout(() => setShow(true), 300);
        } else {
            setShow(false);
        }
        return () => clearTimeout(timeout);
    }, [isLoading]);

    if (!show) return null;

    return (
        <>
            <style>
                {`
          @keyframes spin-right { 100% { transform: rotate(360deg); } }
          @keyframes spin-left { 100% { transform: rotate(-360deg); } }
          @keyframes bounce-icon { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
          .loader-overlay {
            position: ${fullScreen ? 'fixed' : 'absolute'};
            top: 0; left: 0; right: 0; bottom: 0;
            z-index: 99999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background-color: ${fullScreen ? 'rgba(255, 255, 255, 0.95)' : 'transparent'};
            backdrop-filter: ${fullScreen ? 'blur(4px)' : 'none'};
            font-family: system-ui, -apple-system, sans-serif;
          }
          .spinner-outer {
            position: absolute;
            width: 80px; height: 80px;
            border: 4px solid transparent;
            border-top-color: #f59e0b;
            border-right-color: #f59e0b;
            border-radius: 50%;
            animation: spin-right 1s linear infinite;
          }
          .spinner-inner {
            position: absolute;
            width: 50px; height: 50px;
            border: 4px solid transparent;
            border-bottom-color: #4f46e5;
            border-left-color: #4f46e5;
            border-radius: 50%;
            animation: spin-left 1.5s linear infinite;
          }
        `}
            </style>

            <div className="loader-overlay" role="status" aria-live="polite">
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100px', height: '100px' }}>
                    <div className="spinner-outer" aria-hidden="true"></div>
                    <div className="spinner-inner" aria-hidden="true"></div>

                                        <img
                        src="/favicon.ico"
                        alt=""
                        style={{
                            width: '32px',
                            height: '32px',
                            objectFit: 'contain',
                            animation: 'bounce-icon 2s ease-in-out infinite',
                            zIndex: 2
                        }}
                    />
                </div>

                <div style={{ marginTop: '30px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b', margin: '0 0 10px 0' }}>
                        {message}
                    </h3>
                </div>

                {fullScreen && (
                    <p style={{ position: 'absolute', bottom: '30px', fontSize: '12px', color: '#475569', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>
                        Preparazione di Lucera...
                    </p>
                )}
            </div>
        </>
    );
}