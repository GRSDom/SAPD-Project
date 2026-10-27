# Design brief: the core player loop

- **Status:** draft, shaped with the project owner on 2026-10-21; the teammate confirms it by approving the PR that adds it.
- **Scope:** `apps/web`, the whole player loop on a phone. No code yet.
- **Inputs:** [PRODUCT.md](../../PRODUCT.md) (users, principles, accessibility), [project brief](../project-brief.md), [ADR 0003](../decisions/0003-geofence-event-processing.md) (geofence events), [ADR 0005](../decisions/0005-offline-sync-and-conflict-handling.md) (sync states).
- **Concept sketches:** [docs/design/concepts/](concepts/) (static HTML, open in a browser; photos, monuments and text are demonstration only).

## 1. Job and audience

Students on an educational outing and residents, walking outdoors with one hand free, in daylight, with a connection that may be missing. The interface is in Italian. Mode: operate (a working app screen), not a poster.

## 2. Outcome and proof

The player walks, reaches a place, stamps it, reads a short story and answers a quiz, and sees the stamp enter the passport. Success is that a first-time player knows within seconds where the next place is, whether they are in range, and what is saved, pending or corrected, with or without a network. The proof is the demo route: a simulated walk through the full loop, including a correction from the server.

## 3. Selected direction

**Passport of stamps** (chosen on the decision page, 2026-10-21): every place reached becomes a stamp on a passport page; a stamp the server revises is stamped again in orange.

- **Map as a position-and-movement view.** The reference to Pokémon GO is limited to the position, movement and GPS system: the player shown as a **location puck in the style of the system maps** (blue dot, a heading beam and a pulsing accuracy halo, not a character) at the centre of the screen that moves with the player, a camera that follows and rotates with the direction of travel, tilted in perspective, a **compass button** at the right edge (the needle points to north; tapping it keeps north at the top, tapping again follows the direction of travel), and places as objects on the ground that become usable when you enter their range. Not borrowed: creatures, collection of monsters, its art, characters or economy.
- **Places are landmarks, not numbers.** Each place is a drawn monument (castle, basilica, cathedral, theatre). Its identifier is internal and never shown. The passport shows the same drawing for each stamp. Progress reads "2 su 5" and as dots; if some missions need an order, show a path, not numbers.
- **Game-like HUD without becoming a dashboard.** Floating chips (team avatar, stamp counter, top-down toggle), the compass, a pulsing range ring on the ground, the heading beam of the location puck, a bottom sheet with one primary action. Pulsing and tilt animation stop under reduced motion.
- **Stamp states by form, not only colour:** confirmed (check seal), pending (dashed seal with three dots), revised by the server (orange seal with an exclamation mark and the reason), refused (struck stamp with the reason).
- **Top-down view toggle** ("2D"): the flat map, for weak GPS, low battery, and as an accessibility option. It is secondary, not the default.

## 4. Scope and boundaries

Fidelity: this brief plus static concept sketches; the next step is an ADR on the map technology before touching `apps/web`. Out of scope: creature capture, an economy or shop, avatar customisation, social feeds. Anti-goals: rankings above the map, cockpit-style panels, rewards that push players to hurry or to cross streets carelessly.

**Optional augmented reality, one moment only: arrival.** Inside the range ring and only when the player is standing still, a secondary action "Guarda com'era" opens the camera with a reconstruction of the monument drawn over it, anchored by compass direction (approximate, not glued to the facade), plus one line of history, then "Continua e timbra". Rules:

- never required: the stamp is the same event with or without it, and "Vedi senza fotocamera" shows the same illustration;
- closes by itself when movement is detected, and starts with a reminder to look around before use;
- the camera permission is asked only when the action is pressed; no photo is saved or sent;
- needs sensor-based overlay, not WebXR, because Safari on iPhone does not support WebXR augmented reality as far as we found (to verify); the technique is a later ADR, backed by a new state-of-the-art stream S5.

## 5. Screens and states

| Screen | Job | States to design |
|---|---|---|
| Map (perspective) | See where you are and where the places are | GPS good, GPS weak ("posizione incerta", wider ring), no permission, offline, demo route |
| Approach and unlock | Know the distance and when you are in range | outside range (distance only), inside range (action active) |
| Place sheet | Short story, then quiz or mission step | loading content offline-cached, quiz right/wrong, step done |
| Arrival AR (optional) | Look at the monument with a reconstruction | permission denied, no sensors, user moving, no camera (fallback) |
| Reward | The stamp lands on the passport | provisional (saved on the phone) |
| Passport | All stamps by page | empty (first run), confirmed, pending, revised, refused |
| Sync detail | Understand what is pending or changed | nothing pending, pending, back online syncing, revised with reason, refused with reason |
| Team and ranking | See the team and the ranking | offline (last update with time), team challenge unavailable offline |

First run: an explanation of why the position is needed, before the system permission prompt.

**Position quality (implemented 2026-10-27).** A fix less accurate than 35 m is drawn with its error circle but never used to enter or stamp a place; the interface says "Posizione incerta ±N m" and why the stamp is disabled. A place is left only 15 m beyond its radius. If the permission is denied, or the browser is not on HTTPS, a gate explains it and offers the simulated demo. See [ADR 0003](../decisions/0003-geofence-event-processing.md).

## 6. Interaction and layout

- The map fills the screen; one bottom sheet carries the single primary action ("Timbra il luogo", enabled only inside the ring). The tab bar has four items: Passaporto, Missioni, Squadra, Profilo.
- A text list of nearby places with distance and compass direction is always reachable, because a graphic map is not accessible by itself.
- The sync strip is always visible while something is pending and never blocks play. A correction stays highlighted until the player opens it (ADR 0005: the provisional state can change).
- Touch targets are large enough for one hand; text and key shapes stay legible in direct sunlight.
- The player's raw coordinates are never displayed; the interface shows distance and direction.

## 7. Constraints and open decisions

Binding: Italian; WCAG 2.2 AA as the target (contrast, target size, non-colour cues, reduced motion, keyboard and screen reader for everything that is not the map canvas); the position stays on the device (PRODUCT.md); offline-first (ADR 0005).

To decide, by someone with the facts:

- **Offline map** (ADR needed): vector tiles for the chosen city stored on the phone, camera tilt and rotation, 3D buildings, budget for size and frame rate on a mid-range phone. MapLibre (ADR 0001) supports tilt and rotation; offline tiles are the unverified part.
- **AR technique** (ADR, after SOTA S5), device coverage, asset size budget for reconstructions in the cache.
- **The city and its places** (next conversation), and who draws the monument illustrations: placeholders are geometric shapes today.
- Product name; whether some missions need an order; how teams form and what team challenges are; how the phone obtains the direction of travel (iPhone asks for a motion-sensor permission).
