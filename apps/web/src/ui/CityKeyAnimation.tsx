import { useEffect, useState } from "react";

interface Props {
    readonly onFinish: () => void;
}

export function CityKeyAnimation({ onFinish }: Props) {
    const [show, setShow] = useState(false);

    useEffect(() => {
        // Attiva l'animazione d'ingresso
        setTimeout(() => setShow(true), 50);
    }, []);

    return (
        <div className="city-key-overlay" onClick={onFinish}>
            <div className={`city-key-box ${show ? "city-key-box--visible" : ""}`}>
                <div className="city-key-glow" />
                <div className="city-key-icon">🗝️</div>
                <h2>Chiave della Città Sbloccata!</h2>
                <p>Hai esplorato ogni angolo di Lucera. Questo stemma attesta il tuo valore.</p>
                <button type="button" className="btn btn--primary" onClick={onFinish}>
                    Ottieni Trofeo
                </button>
            </div>
        </div>
    );
}