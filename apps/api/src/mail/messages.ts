import type { MailMessage } from "./mailer.js";

/** The minimal escaping the two links and the address need in HTML. */
const html = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const page = (paragraphs: readonly string[]) =>
  `<!doctype html><html lang="it"><body style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.5;color:#111827">${paragraphs
    .map((p) => `<p>${p}</p>`)
    .join("")}<p style="color:#4b5563;font-size:13px">ArtDex · Lucera</p></body></html>`;

/** The email with the link that sets a new password (ADR 0012). */
export function resetEmail(to: string, link: string): MailMessage {
  return {
    to,
    subject: "Reimposta la password di ArtDex",
    text: [
      "Ciao,",
      "abbiamo ricevuto una richiesta di reimpostazione della password del tuo account ArtDex. Apri questo link entro 30 minuti per scegliere una nuova password:",
      link,
      "Se non hai richiesto la reimpostazione, ignora questa email: la password resta invariata.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "abbiamo ricevuto una richiesta di reimpostazione della password del tuo account ArtDex. Apri questo link entro 30 minuti per scegliere una nuova password:",
      `<a href="${html(link)}" style="display:inline-block;padding:12px 20px;border-radius:24px;background:#2b3a8c;color:#fff;text-decoration:none;font-weight:700">Reimposta la password</a>`,
      `Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${html(link)}</span>`,
      "Se non hai richiesto la reimpostazione, ignora questa email: la password resta invariata.",
    ]),
  };
}

/** An account that signs in with Google has no password: the email says so instead of sending a link. */
export function googleAccountEmail(to: string, appUrl: string): MailMessage {
  return {
    to,
    subject: "Accesso ad ArtDex con Google",
    text: [
      "Ciao,",
      "abbiamo ricevuto una richiesta di reimpostazione della password di ArtDex, ma il tuo account usa l'accesso con Google e non ha una password.",
      `Apri ${appUrl} e tocca «Continua con Google».`,
      "Se non hai fatto tu la richiesta, ignora questa email.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "abbiamo ricevuto una richiesta di reimpostazione della password di ArtDex, ma il tuo account usa l'accesso con Google e non ha una password.",
      `Apri <a href="${html(appUrl)}">${html(appUrl)}</a> e tocca «Continua con Google».`,
      "Se non hai fatto tu la richiesta, ignora questa email.",
    ]),
  };
}

/** The email that confirms the address of a new account, or of a changed email (ADR 0011). */
export function verifyEmail(to: string, link: string): MailMessage {
  return {
    to,
    subject: "Conferma il tuo indirizzo email su ArtDex",
    text: [
      "Ciao,",
      "per completare la registrazione su ArtDex, conferma il tuo indirizzo email aprendo questo link entro 7 giorni:",
      link,
      "Se non hai creato tu un account ArtDex, ignora questa email.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "per completare la registrazione su ArtDex, conferma il tuo indirizzo email aprendo questo link entro 7 giorni:",
      `<a href="${html(link)}" style="display:inline-block;padding:12px 20px;border-radius:24px;background:#2b3a8c;color:#fff;text-decoration:none;font-weight:700">Conferma email</a>`,
      `Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${html(link)}</span>`,
      "Se non hai creato tu un account ArtDex, ignora questa email.",
    ]),
  };
}
