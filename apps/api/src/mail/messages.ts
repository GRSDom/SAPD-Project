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
    subject: "ArtDex · reimposta la password",
    text: [
      "Ciao,",
      "hai chiesto di reimpostare la password del tuo account ArtDex. Apri questo link entro 30 minuti e scegli la nuova password:",
      link,
      "Se non sei stato tu, ignora questa email: la tua password non cambia.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "hai chiesto di reimpostare la password del tuo account ArtDex. Apri questo link entro 30 minuti e scegli la nuova password:",
      `<a href="${html(link)}" style="display:inline-block;padding:12px 20px;border-radius:24px;background:#2b3a8c;color:#fff;text-decoration:none;font-weight:700">Scegli la nuova password</a>`,
      `Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${html(link)}</span>`,
      "Se non sei stato tu, ignora questa email: la tua password non cambia.",
    ]),
  };
}

/** An account that signs in with Google has no password: the email says so instead of sending a link. */
export function googleAccountEmail(to: string, appUrl: string): MailMessage {
  return {
    to,
    subject: "ArtDex · come entrare",
    text: [
      "Ciao,",
      "hai chiesto di reimpostare la password di ArtDex, ma il tuo account non ha una password: entri con Google.",
      `Apri ${appUrl} e tocca «Continua con Google».`,
      "Se non sei stato tu, ignora questa email.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "hai chiesto di reimpostare la password di ArtDex, ma il tuo account non ha una password: entri con Google.",
      `Apri <a href="${html(appUrl)}">${html(appUrl)}</a> e tocca «Continua con Google».`,
      "Se non sei stato tu, ignora questa email.",
    ]),
  };
}

/** The email that confirms the address of a new account, or of a changed email (ADR 0011). */
export function verifyEmail(to: string, link: string): MailMessage {
  return {
    to,
    subject: "ArtDex · conferma la tua email",
    text: [
      "Ciao,",
      "per finire la registrazione su ArtDex conferma che questo indirizzo è tuo. Apri questo link entro 7 giorni:",
      link,
      "Se non ti sei registrato tu, ignora questa email.",
      "ArtDex · Lucera",
    ].join("\n\n"),
    html: page([
      "Ciao,",
      "per finire la registrazione su ArtDex conferma che questo indirizzo è tuo. Apri questo link entro 7 giorni:",
      `<a href="${html(link)}" style="display:inline-block;padding:12px 20px;border-radius:24px;background:#2b3a8c;color:#fff;text-decoration:none;font-weight:700">Conferma la mia email</a>`,
      `Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${html(link)}</span>`,
      "Se non ti sei registrato tu, ignora questa email.",
    ]),
  };
}
