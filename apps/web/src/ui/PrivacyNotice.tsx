import { useRef } from "react";
import { createPortal } from "react-dom";
import { useDialog } from "./useDialog";

/**
 * Version of the notice below. The registration sends it and the server stores it with the time of
 * acceptance (GDPR art. 7(1)); change it whenever the text changes in substance.
 */
export const PRIVACY_VERSION = "2026-11-25b";

/** The address testers write to about their data, and with their bug reports. */
export const CONTACT = "d.grasso4@studenti.poliba.it";
/** The latest date the beta data are deleted. */
const KEEP_UNTIL = "28/02/2027";

/**
 * The privacy notice of the beta, in a dialog: from the registration form and from the profile. It is
 * rendered on the page itself (a portal), not inside the screen that opens it: inside the profile's
 * scrolling column or the login sheet, the dialog scrolled away with them, left the rest of the
 * profile clickable, and on a wide screen stayed in the side column.
 */
export function PrivacyNotice({ onClose }: { readonly onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onClose);

  return createPortal(
    <div className="backdrop backdrop--page" onClick={onClose}>
      <div
        ref={panel}
        className="detail privacy"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="detail__close" type="button" aria-label="Chiudi l'informativa" onClick={onClose}>
          ✕
        </button>
        <div className="detail__body">
          <h2 id="privacy-title">Informativa sulla privacy</h2>
          <p className="help">ArtDex, versione di prova (beta) · aggiornata al {PRIVACY_VERSION}</p>

          <h3>Chi tratta i tuoi dati</h3>
          <p>
            Domenico Grasso e Samuel Piras, studenti del Politecnico di Bari, per il progetto del corso <em>Software Architecture and Pattern Design</em> (A.A.
            2026/2027). Per qualsiasi richiesta sui tuoi dati: {CONTACT}.
          </p>

          <h3>Chi può giocare</h3>
          <p>
            Chi ha almeno 14 anni. Sotto i 14 anni il consenso al trattamento dei dati deve darlo un genitore, e in questa beta non lo raccogliamo: chi ha meno
            di 14 anni non può registrarsi. Se scopriamo un account di una persona più giovane, lo cancelliamo.
          </p>

          <h3>Quali dati e perché</h3>
          <ul>
            <li>
              <strong>Account</strong>: nickname, email, avatar e password. La password è salvata solo in forma cifrata (non leggibile). Servono per accedere.
              L'email serve anche a confermare che l'indirizzo è tuo (ti mandiamo un link alla registrazione) e a recuperare la password: se lo chiedi, ti
              mandiamo un link valido 30 minuti. Se entri con Google, Google ci comunica la tua email, il tuo nome e un codice che identifica il tuo account
              Google: non riceviamo la tua password Google, e il nickname lo scegli tu.
            </li>
            <li>
              <strong>Progressi</strong>: per ogni timbro, il luogo e la data e ora; per ogni risposta a un quiz, la domanda, la risposta scelta e la data e
              ora. Servono per i punti, il passaporto e la classifica, e per ritrovarli su un altro dispositivo. Un timbro dice che eri presso quel monumento in
              quel momento.
            </li>
            <li>
              <strong>Posizione</strong>: il GPS è usato solo sul dispositivo, per capire se sei nell'area di un luogo. Le tue coordinate non vengono inviate né
              salvate.
            </li>
            <li>
              <strong>Classifica</strong>: nickname, avatar e punti (classifica settimanale e globale) sono visibili agli altri giocatori. Un nickname offensivo
              può essere cambiato da noi.
            </li>
            <li>
              <strong>Sul dispositivo</strong> restano i progressi e alcune preferenze (la scheda aperta, il tutorial già visto), nella memoria del browser.
            </li>
          </ul>

          <h3>Dove e con chi</h3>
          <p>
            I dati sono su un server Microsoft Azure nell'Unione europea (Spagna). Le email per il recupero della password partono da Azure Communication
            Services, sempre di Microsoft, con i dati in Europa. Non vengono venduti né ceduti, non c'è pubblicità e l'app non usa servizi di tracciamento:
            mappe e foto sono servite dal nostro server. Solo la pagina di accesso carica il pulsante «Continua con Google» dai server di Google; se lo usi,
            vale anche l'informativa privacy di Google.
          </p>

          <h3>Base giuridica e durata</h3>
          <p>
            Trattiamo i dati con il tuo consenso (art. 6.1.a del GDPR), che puoi ritirare in qualsiasi momento eliminando l'account. I dati restano finché non
            elimini l'account e comunque non oltre {KEEP_UNTIL}. Le copie di sicurezza notturne del server si cancellano da sole dopo 14 giorni.
          </p>

          <h3>I tuoi diritti</h3>
          <p>
            Puoi vedere e correggere i tuoi dati dal Profilo, e cancellarli tutti con «Elimina account» (account e progressi, sul server e su questo
            dispositivo). Puoi chiederci una copia dei tuoi dati o la loro limitazione, e hai diritto di presentare reclamo al Garante per la protezione dei
            dati personali (garanteprivacy.it).
          </p>

          <button className="btn" type="button" onClick={onClose}>
            Ho capito
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
