import { useState, useEffect } from "react";

interface Props {
    readonly text: string;
    readonly characterName?: string;
    readonly characterImage?: string;
    readonly onClose: () => void;
}

export function StoryDialog({ text, characterName = "SINDACO PITTA", characterImage, onClose }: Props) {
    const [displayedText, setDisplayedText] = useState("");
    const [isTyping, setIsTyping] = useState(true);

    useEffect(() => {
        let currentIndex = 0;
        setDisplayedText("");
        setIsTyping(true);

        const interval = setInterval(() => {
            if (currentIndex <= text.length) {
                setDisplayedText(text.slice(0, currentIndex));
                currentIndex++;
            } else {
                setIsTyping(false);
                clearInterval(interval);
            }
        }, 45); // Velocità fluida e precisa

        return () => clearInterval(interval);
    }, [text]);

    const handleClick = () => {
        if (isTyping) {
            setDisplayedText(text);
            setIsTyping(false);
        } else {
            onClose();
        }
    };

    return (
        <div className="story-overlay" onClick={handleClick} aria-modal="true" role="dialog">
            <div className="story-container">

                {/* Personaggio in primo piano a destra */}
                {characterImage && (
                    <div className="story-character-wrapper-right">
                        <img src={characterImage} alt={characterName} className="story-character__img-large" />
                    </div>
                )}

                {/* Vignetta dei dialoghi */}
                <div className="story-dialog-box">
                    <div className="story-dialog-header" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                        <span className="story-dialog-name">{characterName}</span>
                    </div>
                    <p className="story-dialog-text">
                        {displayedText}
                        {!isTyping && <span className="story-dialog-cursor">▼</span>}
                    </p>
                </div>

            </div>
        </div>
    );
}