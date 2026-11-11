import { useState, useEffect } from "react";
import { AVATAR_LIST, AnimatedAvatar } from "./avatars";
import { apiUpdateProfile, apiChangePassword, apiDeleteAccount, type Player } from "../auth/authClient";
import { LoadingScreen } from "./LoadingScreen";
import { PrivacyNotice } from "./PrivacyNotice";

const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));

interface Props {
  readonly player: Player;
  readonly playerPoints: number;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly onUpdatePlayer: (updated: Player) => void;
  readonly onLogout: () => void;
  /**
   * Why logging out now is risky (offline, or actions not sent yet): logging in again needs the
   * network. When set, "Esci" asks for a confirmation first.
   */
  readonly logoutWarning?: string | undefined;
}

export function ProfileView({ player, playerPoints, stampedCount, quizCount, onUpdatePlayer, onLogout, logoutWarning }: Props) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  // Stato form dati personali
  const [nickname, setNickname] = useState(player.nickname || "");
  const [email, setEmail] = useState(player.email || "");

  // Stato avatar
  const [selectedAvatar, setSelectedAvatar] = useState(player.avatarId ?? "esploratore");

  // STATO PER IL CARICAMENTO (Nuovo!)
  const [isSaving, setIsSaving] = useState(false);

  // Messaggi di feedback DATI PERSONALI
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Messaggi di feedback AVATAR
  const [avatarSaved, setAvatarSaved] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Controlla se ha la chiave nel localStorage
  const hasCityKey = localStorage.getItem(`sapd_citykey_claimed_${player.id}`) === "true";

  useEffect(() => {
    setNickname(player.nickname || "");
    setEmail(player.email || "");
    if (player.avatarId) setSelectedAvatar(player.avatarId);
  }, [player.nickname, player.email, player.avatarId]);

  // Stato e feedback password
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Stato e feedback eliminazione account
  const [showDelModal, setShowDelModal] = useState(false);
  const [delEmail, setDelEmail] = useState("");
  const [delPass, setDelPass] = useState("");
  const [delConfirmMode, setDelConfirmMode] = useState(false);
  const [delMsg, setDelMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // SALVATAGGIO SOLO DATI PERSONALI
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setIsSaving(true); // <-- Inizia il caricamento

    try {
      const currentAvatar = player.avatarId || "esploratore";
      const tokens = await apiUpdateProfile(nickname.trim(), email.trim(), currentAvatar);

      onUpdatePlayer(tokens.player);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      const message = errorMessage(err);
      const errorText = message.toLowerCase();
      let friendlyMsg = message || "Errore durante il salvataggio.";

      if (errorText.includes("nickname") || errorText.includes("username")) {
        friendlyMsg = "Nickname già presente, utilizzane un altro.";
      } else if (errorText.includes("email") || errorText.includes("mail")) {
        friendlyMsg = "Email già presente, utilizzane un'altra.";
      }

      setProfileError(friendlyMsg);
    } finally {
      setIsSaving(false); // <-- Ferma il caricamento
    }
  };

  // SALVATAGGIO SOLO AVATAR
  const handleSaveAvatar = async () => {
    setAvatarError(null);
    setIsSaving(true); // <-- Inizia il caricamento

    try {
      const tokens = await apiUpdateProfile(player.nickname, player.email, selectedAvatar);

      onUpdatePlayer(tokens.player);
      setAvatarSaved(true);
      setTimeout(() => setAvatarSaved(false), 3000);
    } catch (err) {
      setAvatarError(errorMessage(err));
    } finally {
      setIsSaving(false); // <-- Ferma il caricamento
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPasswordMsg({ type: "error", text: "La password deve essere di almeno 8 caratteri e contenere almeno una lettera e un numero." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "Le due nuove password non coincidono." });
      return;
    }

    setIsSaving(true); // <-- Inizia il caricamento per la password
    try {
      await apiChangePassword(oldPassword, newPassword);
      setPasswordMsg({ type: "success", text: "Password aggiornata con successo!" });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordMsg(null), 4000);
    } catch (err) {
      setPasswordMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setIsSaving(false); // <-- Ferma il caricamento
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDelMsg(null);
    setIsSaving(true); // <-- Inizia il caricamento per l'eliminazione

    try {
      if (delEmail.trim().toLowerCase() !== player.email.toLowerCase()) {
        throw new Error("L'email non corrisponde a quella del tuo account.");
      }
      // A Google-only account has no password: typing the account's email is the confirmation (ADR 0011).
      await apiDeleteAccount(player.hasPassword === false ? { confirmEmail: delEmail } : { password: delPass });
      setDelMsg({ type: "success", text: "Account eliminato per sempre. Arrivederci!" });
      // Non togliamo isSaving qui, perché il redirect al logout interromperà tutto tra 2 secondi
      setTimeout(() => onLogout(), 2000);
    } catch (err) {
      setDelMsg({ type: "error", text: errorMessage(err) });
      setIsSaving(false);
    }
  };

  const currentAvatarDef = AVATAR_LIST.find((a) => a.id === selectedAvatar) ?? AVATAR_LIST[0]!;

  return (
    <div className="view profile-view relative">
      {/* SCHERMATA DI CARICAMENTO (Nuovo!) */}
      <LoadingScreen isLoading={isSaving} message="Aggiornamento in corso..." />

      <header className="view__header">
        <h1>Il tuo Profilo</h1>
        <p>Personalizza il tuo esploratore e gestisci le tue credenziali.</p>
      </header>

      <section className="profile-hero" aria-label="Riepilogo profilo">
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

          {/* Badge della Chiave della Città se sbloccata */}
          {hasCityKey && (
            <>
              <div className="profile-stat-divider" aria-hidden="true" />
              <div className="profile-stat-box profile-stat-box--key" title="Custode delle Chiavi della Città">
                <span>🗝️ Chiave della città</span>
              </div>
            </>
          )}
        </div>

        <div className="profile-hero__user">
          <div className="profile-hero__avatar">
            <AnimatedAvatar avatarId={selectedAvatar} size={76} />
            <span className="profile-hero__badge">{currentAvatarDef.name}</span>
          </div>
          <div className="profile-hero__identity">
            <h2 className="profile-hero__nickname">
              <strong>{player.nickname || "Esploratore"}</strong>
            </h2>
            <span className="profile-hero__email">{player.email}</span>
          </div>
        </div>
      </section>

      {/* SEZIONE 1: AVATAR */}
      <section className="profile-section">
        <h2 className="view__section">Foto Profilo</h2>
        <div className="avatar-grid" role="radiogroup" aria-label="Foto profilo">
          {AVATAR_LIST.map((av) => (
            <button
              key={av.id}
              type="button"
              role="radio"
              aria-checked={av.id === selectedAvatar}
              className={`avatar-tile ${av.id === selectedAvatar ? "avatar-tile--selected" : ""}`}
              onClick={() => setSelectedAvatar(av.id)}
            >
              <div className="avatar-tile__preview">
                <AnimatedAvatar avatarId={av.id} size={50} />
                {av.id === selectedAvatar && (
                  <span className="avatar-tile__check" aria-hidden="true">
                    ✓
                  </span>
                )}
              </div>
              <span className="avatar-tile__name">{av.name}</span>
            </button>
          ))}
        </div>

        {avatarSaved && (
          <div className="feedback feedback--success" role="status" style={{ marginTop: 15 }}>
            ✓ Avatar aggiornato con successo!
          </div>
        )}
        {avatarError && (
          <div className="feedback feedback--error" role="alert" style={{ marginTop: 15 }}>
            ⚠ {avatarError}
          </div>
        )}

        <button type="button" className="btn btn--primary" style={{ marginTop: 15 }} onClick={handleSaveAvatar} disabled={isSaving}>
          Salva Avatar
        </button>
      </section>

      {/* SEZIONE 2: DATI PERSONALI */}
      <section className="profile-section">
        <h2 className="view__section">Dati Personali</h2>
        <form className="profile-form" onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label htmlFor="profile-nickname">Nickname</label>
            <input
              id="profile-nickname"
              type="text"
              autoComplete="nickname"
              className="input-text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              minLength={2}
              disabled={isSaving}
            />
          </div>
          <div className="form-group">
            <label htmlFor="profile-email">Email</label>
            <input
              id="profile-email"
              type="email"
              autoComplete="email"
              className="input-text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isSaving}
            />
          </div>

          {profileSaved && (
            <div className="feedback feedback--success" role="status">
              ✓ Dati personali salvati con successo!
            </div>
          )}
          {profileError && (
            <div className="feedback feedback--error" role="alert">
              ⚠ {profileError}
            </div>
          )}

          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            Salva Dati Personali
          </button>
        </form>
      </section>

      {/* SEZIONE 3: SICUREZZA E PASSWORD */}
      {player.hasPassword === false ? (
        <section className="profile-section">
          <h2 className="view__section">Sicurezza</h2>
          <p className="help">Entri con Google: la password e il recupero sono quelli del tuo account Google.</p>
        </section>
      ) : (
        <section className="profile-section">
          <h2 className="view__section">Sicurezza · Cambia Password</h2>
          <form className="profile-form" onSubmit={handleChangePassword}>
            <div className="form-group">
              <label htmlFor="profile-old-password">Password attuale</label>
              <input
                id="profile-old-password"
                type="password"
                autoComplete="current-password"
                className="input-text"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-new-password">Nuova password</label>
              <input
                id="profile-new-password"
                type="password"
                autoComplete="new-password"
                aria-describedby="profile-new-password-help"
                className="input-text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={isSaving}
              />
              <p className="help" id="profile-new-password-help">
                Almeno 8 caratteri, con almeno una lettera e un numero.
              </p>
            </div>
            <div className="form-group">
              <label htmlFor="profile-confirm-password">Conferma la nuova password</label>
              <input
                id="profile-confirm-password"
                type="password"
                autoComplete="new-password"
                className="input-text"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            {passwordMsg && (
              <div
                role={passwordMsg.type === "success" ? "status" : "alert"}
                className={`feedback ${passwordMsg.type === "success" ? "feedback--success" : "feedback--error"}`}
              >
                {passwordMsg.text}
              </div>
            )}

            <button type="submit" className="btn btn--ghost" disabled={isSaving}>
              Aggiorna Password
            </button>
          </form>
        </section>
      )}

      <section className="profile-section">
        <button type="button" className="btn btn--ghost" onClick={() => setShowPrivacy(true)}>
          Informativa sulla privacy
        </button>
        {showPrivacy && <PrivacyNotice onClose={() => setShowPrivacy(false)} />}
      </section>

      {/* SEZIONE 4: ELIMINAZIONE E LOGOUT */}
      <section className="profile-section profile-section--danger">
        <h2 className="view__section">Gestione Account</h2>
        {confirmLogout && logoutWarning ? (
          <div className="logout-confirm" role="alert">
            <p className="help help--alert">{logoutWarning}</p>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmLogout(false)}>
              Resta connesso
            </button>
            <button type="button" className="btn btn--danger" onClick={onLogout} style={{ marginBottom: 10 }}>
              Esci comunque
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => (logoutWarning ? setConfirmLogout(true) : onLogout())}
            style={{ marginBottom: 10 }}
            disabled={isSaving}
          >
            Esci dall'Account
          </button>
        )}

        {!showDelModal ? (
          <button type="button" className="btn btn--danger" onClick={() => setShowDelModal(true)} disabled={isSaving}>
            Elimina Account
          </button>
        ) : !delConfirmMode ? (
          <form
            className="profile-form"
            style={{ marginTop: 10, padding: 15, border: "1px solid #fee2e2", borderRadius: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              setDelConfirmMode(true);
            }}
          >
            <p style={{ color: "#b91c1c", fontSize: 14, marginBottom: 10 }}>Inserisci le credenziali per confermare l'eliminazione:</p>
            <div className="form-group">
              <label htmlFor="profile-del-email">Email dell'account da eliminare</label>
              <input
                id="profile-del-email"
                type="email"
                autoComplete="email"
                className="input-text"
                value={delEmail}
                onChange={(e) => setDelEmail(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>
            {player.hasPassword !== false && (
              <div className="form-group">
                <label htmlFor="profile-del-password">Password</label>
                <input
                  id="profile-del-password"
                  type="password"
                  autoComplete="current-password"
                  className="input-text"
                  value={delPass}
                  onChange={(e) => setDelPass(e.target.value)}
                  required
                  disabled={isSaving}
                />
              </div>
            )}
            <button type="submit" className="btn btn--ghost" disabled={isSaving}>
              Verifica Credenziali
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              style={{ marginTop: 5 }}
              onClick={() => {
                setShowDelModal(false);
                setDelEmail("");
                setDelPass("");
              }}
              disabled={isSaving}
            >
              Annulla
            </button>
          </form>
        ) : (
          <div style={{ marginTop: 10, padding: 15, background: "#fef2f2", borderRadius: 8, textAlign: "center" }}>
            <p style={{ color: "#991b1b", fontWeight: "bold", marginBottom: 10, fontSize: 18 }}>Sei davvero sicuro di voler eliminare il tuo account?</p>
            <p style={{ color: "#b91c1c", fontSize: 13, marginBottom: 15 }}>Questa operazione è irreversibile. Tutti i tuoi timbri e punti andranno persi.</p>

            {delMsg && (
              <div className={`feedback ${delMsg.type === "success" ? "feedback--success" : "feedback--error"}`} style={{ marginBottom: 15 }}>
                {delMsg.type === "success" ? "✓ " : "⚠ "} {delMsg.text}
              </div>
            )}

            <button type="button" className="btn btn--danger" onClick={handleDeleteAccount} disabled={isSaving}>
              Sì, Elimina per sempre
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              style={{ marginTop: 10 }}
              onClick={() => {
                setDelConfirmMode(false);
                setShowDelModal(false);
                setDelMsg(null);
              }}
              disabled={isSaving}
            >
              No, annulla
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
