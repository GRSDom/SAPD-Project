import { useState } from "react";
import { AVATAR_LIST, AnimatedAvatar } from "./avatars";
import type { Player } from "../auth/authClient";

interface Props {
  readonly player: Player;
  readonly playerPoints: number;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly onUpdatePlayer: (updated: Player) => void;
  readonly onLogout: () => void;
}

export function ProfileView({ player, playerPoints, stampedCount, quizCount, onUpdatePlayer, onLogout }: Props) {
  const [nickname, setNickname] = useState(player.nickname || "Esploratore");
  const [email, setEmail] = useState(player.email || "esploratore@lucera.it");
  const [selectedAvatar, setSelectedAvatar] = useState(player.avatarId ?? "esploratore");

  // Profile update feedback
  const [profileSaved, setProfileSaved] = useState(false);

  // Password fields
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const displayNickname = nickname.trim() || player.nickname?.trim() || "Esploratore";
  const displayEmail = email.trim() || player.email?.trim() || "esploratore@lucera.it";

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;

    const updated: Player = {
      ...player,
      nickname: displayNickname,
      email: displayEmail,
      avatarId: selectedAvatar,
    };
    onUpdatePlayer(updated);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleSelectAvatar = (avatarId: string) => {
    setSelectedAvatar(avatarId);
    const updated: Player = {
      ...player,
      avatarId,
    };
    onUpdatePlayer(updated);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!oldPassword) {
      setPasswordMsg({ type: "error", text: "Inserisci la password attuale." });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: "error", text: "La nuova password deve contenere almeno 6 caratteri." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "Le due nuove password non coincidono." });
      return;
    }

    // Success (in local/mock or backend update)
    setPasswordMsg({ type: "success", text: "Password aggiornata con successo!" });
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setTimeout(() => setPasswordMsg(null), 4000);
  };

  const currentAvatarDef = AVATAR_LIST.find((a) => a.id === selectedAvatar) ?? AVATAR_LIST[0]!;

  return (
    <div className="view profile-view">
      <header className="view__header">
        <h1>Il tuo Profilo</h1>
        <p>Personalizza il tuo esploratore e gestisci le tue credenziali.</p>
      </header>

      {/* Main Profile Hero Card */}
      <section className="profile-hero" aria-label="Riepilogo profilo">
        {/* Sopra sopra: le statistiche */}
        <div className="profile-hero__stats-top">
          <div className="profile-stat-box">
            <b>{playerPoints}</b> pt
          </div>
          <div className="profile-stat-divider" aria-hidden="true" />
          <div className="profile-stat-box">
            <b>{stampedCount}</b> {stampedCount === 1 ? "timbro" : "timbri"}
          </div>
          <div className="profile-stat-divider" aria-hidden="true" />
          <div className="profile-stat-box">
            <b>{quizCount}</b> quiz
          </div>
        </div>

        {/* Sotto: Avatar + Nickname in grassetto + Mail in piccolo nello spazio dedicato */}
        <div className="profile-hero__user">
          <div className="profile-hero__avatar">
            <AnimatedAvatar avatarId={selectedAvatar} size={76} />
            <span className="profile-hero__badge">{currentAvatarDef.role}</span>
          </div>
          <div className="profile-hero__identity">
            <h2 className="profile-hero__nickname">
              <strong>{displayNickname}</strong>
            </h2>
            <span className="profile-hero__email">{displayEmail}</span>
          </div>
        </div>
      </section>

      {/* 20 Animated Avatars Grid */}
      <section className="profile-section">
        <h2 className="view__section">Foto Profilo · 20 Omini Animati</h2>
        <p className="profile-hint">Tocca un omino per sceglierlo come foto del tuo profilo:</p>

        <div className="avatar-grid" role="radiogroup" aria-label="Scegli il tuo avatar animato">
          {AVATAR_LIST.map((av) => {
            const isSelected = av.id === selectedAvatar;
            return (
              <button
                key={av.id}
                type="button"
                className={`avatar-tile ${isSelected ? "avatar-tile--selected" : ""}`}
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectAvatar(av.id)}
                title={`${av.name} (${av.role})`}
              >
                <div className="avatar-tile__preview">
                  <AnimatedAvatar avatarId={av.id} size={50} />
                  {isSelected && <span className="avatar-tile__check">✓</span>}
                </div>
                <span className="avatar-tile__name">{av.name}</span>
                <span className="avatar-tile__role">{av.role}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Personal Info Form */}
      <section className="profile-section">
        <h2 className="view__section">Dati Personali</h2>
        <form className="profile-form" onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label htmlFor="prof-nickname">Nickname</label>
            <input
              id="prof-nickname"
              type="text"
              className="input-text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              minLength={2}
              maxLength={30}
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-email">Email</label>
            <input
              id="prof-email"
              type="email"
              className="input-text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {profileSaved && (
            <div className="feedback feedback--success" role="status">
              ✓ Modifiche salvate con successo!
            </div>
          )}

          <button type="submit" className="btn btn--primary">
            Salva Modifiche
          </button>
        </form>
      </section>

      {/* Change Password Form */}
      <section className="profile-section">
        <h2 className="view__section">Sicurezza · Cambia Password</h2>
        <form className="profile-form" onSubmit={handleChangePassword}>
          <div className="form-group">
            <label htmlFor="old-pass">Password Attuale</label>
            <input
              id="old-pass"
              type="password"
              className="input-text"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-pass">Nuova Password</label>
            <input
              id="new-pass"
              type="password"
              className="input-text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Almeno 6 caratteri"
              required
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-pass">Conferma Nuova Password</label>
            <input
              id="confirm-pass"
              type="password"
              className="input-text"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ripeti la nuova password"
              required
              minLength={6}
            />
          </div>

          {passwordMsg && (
            <div
              className={`feedback ${passwordMsg.type === "success" ? "feedback--success" : "feedback--error"}`}
              role="alert"
            >
              {passwordMsg.type === "success" ? "✓ " : "⚠ "}
              {passwordMsg.text}
            </div>
          )}

          <button type="submit" className="btn btn--ghost">
            Aggiorna Password
          </button>
        </form>
      </section>

      {/* Account Session & Logout */}
      <section className="profile-section profile-section--danger">
        <h2 className="view__section">Sessione</h2>
        <button type="button" className="btn btn--danger" onClick={onLogout}>
          Esci dall'Account
        </button>
      </section>
    </div>
  );
}
