import React, { useState, useEffect } from 'react';
import './AuthScreen.css';
import logoSvg from '../public/logo.svg';

interface AuthScreenProps {
    onLoginSuccess?: (email: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
    const [showLoginState, setShowLoginState] = useState<boolean>(false);
    const [isLogin, setIsLogin] = useState<boolean>(true);

    // Stati dei campi input
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [nickname, setNickname] = useState<string>('');

    // 1. Trigger dell'animazione iniziale dopo 1.2 secondi
    useEffect(() => {
        const timer = setTimeout(() => {
            setShowLoginState(true);
        }, 1200);
        return () => clearTimeout(timer);
    }, []);

    const toggleMode = (): void => {
        setIsLogin(!isLogin);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (onLoginSuccess) {
            onLoginSuccess(email);
        }
    };

    return (
        <div className={`auth-body-container ${showLoginState ? 'show-login' : ''}`}>
            {/* Sfondo che scende */}
            <div className="bg-color"></div>

            {/* Area Centrale (Logo Grande) */}
            <div className="splash-area">
                <div className="logo-container">
                    <img src={logoSvg} alt="ArtDex Logo" className="logo-svg" />
                </div>
            </div>

            {/* Form dal basso */}
            <div className="bottom-sheet">
                <h2 className="sheet-title">{isLogin ? 'Bentornato' : 'Crea un Profilo'}</h2>

                <form onSubmit={handleSubmit}>
                    {/* Nickname (Solo Register) */}
                    <div className={`input-group ${!isLogin ? 'active' : ''}`}>
                        <input
                            type="text"
                            placeholder="Scegli un Nickname"
                            value={nickname}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNickname(e.target.value)}
                            required={!isLogin}
                        />
                    </div>

                    {/* Email & Password */}
                    <div className="input-group active">
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="input-group active">
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn-submit">
                        {isLogin ? 'Accedi' : 'Inizia a Giocare'}
                    </button>
                </form>

                <div className="toggle-view">
                    {isLogin ? (
                        <>Nuovo esploratore? <span onClick={toggleMode} style={{ cursor: 'pointer' }}>Registrati</span></>
                    ) : (
                        <>Hai già un account? <span onClick={toggleMode} style={{ cursor: 'pointer' }}>Accedi</span></>
                    )}
                </div>
            </div>
        </div>
    );
};
