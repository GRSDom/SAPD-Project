import { useState, useEffect } from "react";
import { AVATAR_LIST, AnimatedAvatar } from "./avatars";
import { apiAuthConfig, apiResendVerification, apiUpdateProfile, apiChangePassword, apiDeleteAccount, type Player } from "../auth/authClient";
import { CityKeyIcon } from "./CityKeyAward";
import { LoadingScreen } from "./LoadingScreen";
import { CONTACT, PrivacyNotice } from "./PrivacyNotice";

/**
 * "Segnala un problema": an email to the team, ready to fill in, with what helps reproduce a bug. The
 * technical line is visible in the email and can be deleted before sending; nothing is sent by itself.
 */
function reportProblemLink(): string {
  const body = [
    "Cosa è successo:",
    "",
    "",
    "Cosa ti aspettavi:",
    "",
    "",
    "Dove eri (luogo del gioco), se c'entra:",
    "",
    "",
    "--",
    `Dati tecnici (puoi cancellarli): ${navigator.userAgent} · ${window.matchMedia("(display-mode: standalone)").matches ? "app installata" : "browser"} · ${new Date().toISOString()}`,
  ].join("\n");
  return `mailto:${CONTACT}?subject=${encodeURIComponent("ArtDex beta: segnalazione")}&body=${encodeURIComponent(body)}`;
}

const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));

interface Props {
  readonly player: Player;
  readonly playerPoints: number;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly onUpdatePlayer: (updated: Player) => void;
  readonly onLogout: () => void;
  /** The account was deleted on the server: the device forgets the player and goes back to the login. */
  readonly onAccountDeleted: () => void;
  /**
   * Why logging out now is risky (offline, or actions not sent yet): logging in again needs the
   * network. When set, "Esci" asks for a confirmation first.
   */
  readonly logoutWarning?: string | undefined;
  /** The loop is complete: the profile shows the keys of the city. */
  readonly cityKey: boolean;
  /** Opens the keys award again. */
  readonly onCityKey: () => void;
  /** Starts the mayor's tutorial again. */
  readonly onReplayTutorial: () => void;
}

export function ProfileView({
  player,
  playerPoints,
  stampedCount,
  quizCount,
  onUpdatePlayer,
  onLogout,
  onAccountDeleted,
  logoutWarning,
  cityKey,
  onCityKey,
  onReplayTutorial,
}: Props) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  // "Dicci la tua": the beta questionnaire, shown only once the team has published its link.
  const [feedbackUrl, setFeedbackUrl] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    apiAuthConfig()
      .then((config) => current && setFeedbackUrl(config.feedbackUrl ?? null))
      .catch(() => undefined); // offline: no button, nothing to fill in without the network anyway
    return () => {
      current = false;
    };
  }, []);
  // The email is not confirmed yet (ADR 0011): the notice offers to send the link again.
  const [resent, setResent] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const resendVerification = () => {
    setResent(null);
    apiResendVerification()
      .then(() => setResent({ type: "success", text: "Link inviato: controlla la posta (anche lo spam)." }))
      .catch((err: unknown) => setResent({ type: "error", text: errorMessage(err) }));
  };
  // Personal data form
  const [nickname, setNickname] = useState(player.nickname || "");
  const [email, setEmail] = useState(player.email || "");
  // Changing the email of an account with a password needs the current password (ADR 0011).
  const [emailPassword, setEmailPassword] = useState("");
  const emailChanged = email.trim().toLowerCase() !== (player.email ?? "").toLowerCase();
  const googleOnly = player.hasPassword === false;

  // Avatar
  const [selectedAvatar, setSelectedAvatar] = useState(player.avatarId ?? "esploratore");

  // A request to the server is running: the forms are disabled and the loader is shown.
  const [isSaving, setIsSaving] = useState(false);

  // Feedback of the personal data form
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Feedback of the avatar picker
  const [avatarSaved, setAvatarSaved] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    setNickname(player.nickname || "");
    setEmail(player.email || "");
    if (player.avatarId) setSelectedAvatar(player.avatarId);
  }, [player.nickname, player.email, player.avatarId]);

  // Change password form
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Account deletion, in two steps (credentials, then a last confirmation)
  const [showDelModal, setShowDelModal] = useState(false);
  const [delEmail, setDelEmail] = useState("");
  const [delPass, setDelPass] = useState("");
  const [delConfirmMode, setDelConfirmMode] = useState(false);
  const [delMsg, setDelMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Saves nickname and email only.
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setIsSaving(true);

    try {
      const tokens = await apiUpdateProfile({
        nickname: nickname.trim(),
        email: email.trim(),
        ...(emailChanged ? { currentPassword: emailPassword } : {}),
      });

      onUpdatePlayer(tokens.player);
      setEmailPassword("");
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      // The server's message says what is wrong (nickname taken, invalid email, wrong password):
      // guessing from words in it turned "Email non valida" into "Email già presente".
      setProfileError(errorMessage(err) || "Errore durante il salvataggio.");
    } finally {
      setIsSaving(false);
    }
  };

  // Saves the avatar only.
  const handleSaveAvatar = async () => {
    setAvatarError(null);
    setIsSaving(true);

    try {
      const tokens = await apiUpdateProfile({ avatarId: selectedAvatar });

      onUpdatePlayer(tokens.player);
      setAvatarSaved(true);
      setTimeout(() => setAvatarSaved(false), 3000);
    } catch (err) {
      setAvatarError(errorMessage(err));
    } finally {
      setIsSaving(false);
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

    setIsSaving(true);
    try {
      await apiChangePassword(oldPassword, newPassword);
      setPasswordMsg({ type: "success", text: "Password aggiornata. Sugli altri dispositivi dovrai accedere di nuovo." });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordMsg(null), 4000);
    } catch (err) {
      setPasswordMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDelMsg(null);
    setIsSaving(true);

    try {
      if (delEmail.trim().toLowerCase() !== player.email.toLowerCase()) {
        throw new Error("L'email non corrisponde a quella del tuo account.");
      }
      // A Google-only account has no password: typing the account's email is the confirmation (ADR 0011).
      await apiDeleteAccount(player.hasPassword === false ? { confirmEmail: delEmail } : { password: delPass });
      // Straight to the login, which says the account is gone: waiting here let a sync of this
      // device meet the deleted account first and show "session expired" instead.
      onAccountDeleted();
    } catch (err) {
      setDelMsg({ type: "error", text: errorMessage(err) });
      setIsSaving(false);
    }
  };

  const currentAvatarDef = AVATAR_LIST.find((a) => a.id === selectedAvatar) ?? AVATAR_LIST[0]!;

  return (
    <div className="view profile-view relative">
      <LoadingScreen isLoading={isSaving} message="Aggiornamento in corso..." />

      <header className="view__header">
        <h1>Il tuo profilo</h1>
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

      {cityKey && (
        <button type="button" className="city-key-badge" onClick={onCityKey}>
          <CityKeyIcon size={40} />
          <span>
            <b>Custode delle chiavi della città</b>
            Hai completato il giro di Lucera: tocca per rivedere la consegna.
          </span>
        </button>
      )}

      <section className="profile-section">
        <h2 className="view__section">Foto profilo</h2>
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
          Salva l'avatar
        </button>
      </section>

      <section className="profile-section">
        <h2 className="view__section">Dati personali</h2>
        {player.emailVerified === false && player.hasPassword !== false && (
          <div className="verify-email" role="status">
            <p>
              La tua email <strong>{player.email}</strong> non è ancora confermata. Confermala con il link che ti mandiamo: serve a recuperare l'account se
              dimentichi la password.
            </p>
            <button type="button" className="btn btn--ghost" onClick={resendVerification}>
              Mandami il link di conferma
            </button>
            {resent && <p className={`feedback ${resent.type === "success" ? "feedback--success" : "feedback--error"}`}>{resent.text}</p>}
          </div>
        )}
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
              maxLength={20}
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
              maxLength={254}
              readOnly={googleOnly}
              aria-describedby={googleOnly ? "profile-email-help" : undefined}
              disabled={isSaving}
            />
            {googleOnly && (
              <p className="help" id="profile-email-help">
                Entri con Google: l'email è quella del tuo account Google.
              </p>
            )}
          </div>
          {emailChanged && !googleOnly && (
            <div className="form-group">
              <label htmlFor="profile-email-password">Password per confermare la nuova email</label>
              <input
                id="profile-email-password"
                type="password"
                autoComplete="current-password"
                aria-describedby="profile-email-password-help"
                className="input-text"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                required
                disabled={isSaving}
              />
              <p className="help" id="profile-email-password-help">
                La password con cui entri: l'email serve a recuperare l'account, quindi si cambia solo con la password.
              </p>
            </div>
          )}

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
            Salva i dati personali
          </button>
        </form>
      </section>

      {player.hasPassword === false ? (
        <section className="profile-section">
          <h2 className="view__section">Sicurezza</h2>
          <p className="help">Entri con Google: la password e il recupero sono quelli del tuo account Google.</p>
        </section>
      ) : (
        <section className="profile-section">
          <h2 className="view__section">Cambia la password</h2>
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
              Aggiorna la password
            </button>
          </form>
        </section>
      )}

      <section className="profile-section">
        <h2 className="view__section">Guida, privacy e segnalazioni</h2>
        <button type="button" className="btn btn--ghost" onClick={onReplayTutorial}>
          Rivedi il tutorial del sindaco
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setShowPrivacy(true)}>
          Informativa sulla privacy
        </button>
        {feedbackUrl && (
          <a className="btn btn--link" href={feedbackUrl} target="_blank" rel="noopener noreferrer">
            Dicci la tua sulla beta
          </a>
        )}
        <a className="btn btn--ghost btn--link" href={reportProblemLink()}>
          Segnala un problema
        </a>
        {showPrivacy && <PrivacyNotice onClose={() => setShowPrivacy(false)} />}
      </section>

      <section className="profile-section profile-section--danger">
        <h2 className="view__section">Account</h2>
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
            Esci dall'account
          </button>
        )}

        {!showDelModal ? (
          <button type="button" className="btn btn--danger" onClick={() => setShowDelModal(true)} disabled={isSaving}>
            Elimina l'account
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
              Verifica le credenziali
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
              Sì, elimina per sempre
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
