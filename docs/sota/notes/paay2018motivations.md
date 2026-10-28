# paay2018motivations

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Jeni Paay, Jesper Kjeldskov, Daniele Internicola, Mikkel Thomasen. "Motivations and Practices for Cheating in Pokémon Go". Proceedings of the 20th International Conference on Human-Computer Interaction with Mobile Devices and Services (MobileHCI '18), Barcelona, 3-6 September 2018, article 35, pp. 35:1-35:13. (Zotero metadata, item `YMGLI56M`.) The last author's name is spelled "Thomasen" (one s) in the PDF header, the reference list and the Zotero record.
- **DOI / URL:** 10.1145/3229434.3229466 / https://dl.acm.org/doi/10.1145/3229434.3229466
- **Stream:** S3
- **Peer-reviewed:** unknown (ACM conference proceedings per the PDF and the Zotero metadata; the paper does not state its review process)
- **Read by:** Claude (AI draft), full text, 2026-10-28
- **Verified by:**

Page convention: "p. N" is the page of the PDF file (1 to 13), which equals the printed page 35:N. The text layer was readable except for the two-column block on p. 10 (design implications, limitations), which was read from the page image; quotes from p. 10 were checked against that image.

## Claim

A qualitative study of cheating in one location-based game, Pokémon GO, in a Danish regional city (online forums, field observation, interviews, a focus group). The authors catalogue **ten ways** in which players circumvent the rules (their Table 3) and group the motivations into three themes: cheating to enhance the game experience, to compensate for limitations of the game design (for example few Pokéstops outside big cities), and to keep up with other cheaters. Players disagree on what counts as cheating; the main criterion they use is whether it harms other players. The paper offers three design implications, all about game design and none a technical countermeasure.

## Key passages

- p. 1: "we identified 10 ways that players circumvent the rules of Pokémon GO" – the headline result; the list is Table 3 on p. 6 (below).
- p. 1: "players “cheat” to enhance game experience, to compensate for limitations in the game’s design, or to keep up with other cheaters" – the three motivation themes.
- p. 6, Table 3 "Catalogue of Cheating Activities in Pokémon GO". The ten activities, with the authors' description. The last column is **inferred** by me (whether the activity concerns the player's location); the paper does not classify them that way.

  | Activity (authors' name) | Authors' description (p. 6) | Concerns location? (inferred) |
  |---|---|---|
  | Bots, Botting | "using automated programs to carry out game tasks" | Yes, indirectly: the authors say players used "GPS spoofing, maps and botting to manipulate location-based elements of the game" (p. 6), and a bot is written "to automatically “go out” and collect Pokémon" (p. 7) |
  | Buying and selling accounts | "buying/selling accounts that others have reached higher levels in (usually by botting)" | No |
  | Exploiting | "taking advantage of weaknesses in the game and related technologies, e.g. inaccurate GPS" | Yes: relies on GPS inaccuracy |
  | Hatching Hacks | "manipulating the distance travelled required to hatch Pokémon eggs by attaching the phone to a moving object, e.g. dog, ceiling fan" | Yes, indirectly: fakes travelled distance, the phone is not moved by the player |
  | Measuring IV | "using apps or websites to get information on individual values (IV) of Pokémon, not normally visible in the game" | No |
  | Using maps and scanners | "using maps that display Pokémon’ positions or using functions that alert the user when a specific Pokémon appears nearby" | Location information, but it does not fake the player's position |
  | GPS spoofing | "manipulating the phone’s GPS position through an external app or the phone’s Developer Mode" | Yes: the core case |
  | Multiple Accounts | "using several accounts in parallel, often to gain an advantage in Pokégyms" | No |
  | Sharing Accounts | "sharing login information to gain an advantage by playing for others / others playing for you" | No |
  | Transport | "using transportation to move faster or to more places than walking allows, e.g. bike, car" | Yes, but the position is genuine: the player really moves, only faster than intended |

  Count (inferred): about five of the ten (GPS spoofing, exploiting inaccurate GPS, hatching hacks, transport, botting) touch the position or the distance moved; three are about accounts; two are about information.
- p. 3: "A common form of cheating in location-based games is to “fake” the current location of the player, and gain player advantage from doing so." and p. 5: "Faking GPS location so that a player appears to move in the real world when they are not, was a common form of cheating in Pokémon GO" – the authors treat location faking as the typical cheat of the genre (an observation from their sample, not a measured rate).
- p. 3: "Research on cheating in location-based games is limited. There are a few studies, but they mostly approach the topic from a technical point of view, aiming to counteract it." – followed by "Projects like TrustPos [41] aim to find solutions to prevent cheating in location-based games." The paper only cites those technical works (TrustPos, He et al. on Foursquare); we have not read them, so they are candidates, not sources.
- p. 3: "we treat what constitutes unfair advantage as a player defined concept" – the authors' definition of cheating (building on Consalvo, "create an unfair advantage for the cheater"), so the study measures perceptions, not rule violations as defined by the developer.
- Method and sample (pp. 4-6): study period September 2016 to May 2017 in a Danish regional city of about 210 thousand people (p. 4). (1) Online content analysis, 1 to 17 March 2017, about 40 hours: "In total, we collected 3256 comments" which were filtered to 415 unique comments (p. 4; Google, Bing, Facebook, Reddit). (2) Field observation: "six field observations of one-hour duration, over 6 days" at two crowded places, "around 270 people" (p. 4). (3) Field interviews: "Over three days we collected a total of 16 interviews with 19 players" (p. 4), no demographics recorded, notes only. (4) Semi-structured interviews, in homes, at the university or by Skype, audio recorded (p. 5); Table 1 lists nine participants aged 11 to 35, while the text names three at the university, one at a home and four by Skype, that is eight interviews, and p. 5 says "audio recordings from eight interviews"; the difference of one is not explained (inferred: possibly two children interviewed together with a parent, the paper does not say). (5) One focus group of 6 players (FP1 to FP6, ages 7 to 60, Table 2), 90 minutes, in Danish, with a card-sorting exercise on the ten activities (p. 5). Analysis: two researchers coded a subset independently, merged the code lists, then NVivo, open coding and affinity diagramming, giving 9 categories and 3 themes (pp. 5-6).
- p. 4: "people were reluctant to share their cheating behaviours" – why they started from anonymous online posts; also explains the small interview sample.
- p. 6: "Pokémon GO players used GPS spoofing, maps and botting to manipulate location-based elements of the game" – which of the ten tools they tie to location.
- p. 7 (continues on p. 8): "Reasons given for doing this included physical impairments (e.g. one player used a wheel chair, another had a leg injury and played from his hospital bed), bad weather conditions or" simply not having enough time (p. 8) – spoofing is also used by people who cannot move as the game expects; the authors call this "playing the game without moving".
- p. 8: "In the online dataset, 82 comments (out of 415) were concerned with this issue of unfair distribution of Pokéstop locations." and "Regional players justify cheating using GPS spoofing as a way to equalise access to these game resources." – the only count in the paper tied to a specific motivation; players in sparsely served areas see spoofing as fairness.
- p. 8: "This motivates players to manipulate their phone’s GPS signal so that they can reclaim gyms from home each day, without taking the time to go there." – spoofing in the competitive, team-based part of the game (teams with fewer members).
- p. 9: "using maps and IV measurers were well-accepted amongst the gaming community, whether they considered it cheating or not, whereas the use of bots and GPS spoofing was generally frowned upon." – players rank spoofing and bots as the worst; in the focus group botting was the worst offence.
- p. 9: "An unfortunate side effect of players cheating in multiplayer games, is that it encourages others to cheat, just to keep up." – the third theme; "contentious" above all for GPS spoofing.
- p. 9: "Cheating motivations specifically related to the location-based nature of the game include: 1) inequality of game elements in different geographic locations; 2) a desire to participate without moving; 3) efficient collection of location-based game elements; 4) making the game advance faster than walking pace; and 5) exploring the limits of emerging location-based technologies." – the authors' own list of what is specific to location-based games.
- p. 10, "Implications for design" (read from the page image): "1) Distribute important game elements “fairly” within a playing area" (developers "should allow players to contribute by adding game elements in new locations"); "2) Make it clear when actions will affect other players in the game" (players "claimed they would change their behavior if they knew they were negatively affecting experiences of others"); "3) View cheating behaviors as informative and indicative of players needs within a game" (player-made maps "should be supported by Niantic, and become a part of normal game play"). These are the three implications; none concerns detection or prevention.
- p. 10: "The main limitation in this study is that it was conducted with a limited number of participants in a relatively small part of Denmark." – see Limitations.

Quotes were confirmed with `zotero-cli read YMGLI56M --find` on the stated page (the p. 10 quotes and the Table 3 rows also against the page image). Interview counts and ages are copied from the text and from Tables 1 and 2.

## Relevance to us

Everything in this section is **inferred** unless it quotes the paper. The paper says nothing about heritage or educational games, geofences, offline play or our ADRs.

- **Supports keeping anti-cheating out of the demo scope, with a condition.** The authors' main finding about acceptability is that "how much the cheating affects others" decides it (p. 8, theme 3), and that players who see the game as single-player "generally did not feel obliged to follow game rules" (p. 9). In [ADR 0005](../../decisions/0005-offline-sync-and-conflict-handling.md) the parts where one player's cheating hurts another are the leaderboard and the exclusive team challenge, both server-side and the latter "needs connectivity by decision". The personal passport and stamps (single-player progress) are the low-stakes part. So the paper backs the scope decision for a demo whose ranking is not the point, and warns that the decision weakens as soon as a ranking or an exclusive team challenge is shown to other players: the "keeping up with other cheaters" effect (p. 9) is described for exactly this competitive case, in a different game.
- **The travel-feasibility check covers a narrow part of what the paper lists.** The hardening step in ADR 0005 (travel feasibility between consecutive visits from POI coordinates and timestamps) targets spoofing that moves the player "faster than walking pace" (motivation 4 on p. 9) and, partly, **Transport**. It does not touch the paper's other location cheats: spoofing that follows a plausible walking pace (see [xu2026understanding](xu2026understanding.md), where a player says apps "can fake a normal walking speed"), or exploiting inaccurate GPS. The paper gives no detection method, so it cannot tell us how much a feasibility check would catch.
- **GPS accuracy as an exploit ties to ADR 0003.** "Exploiting ... e.g. inaccurate GPS" is a named cheat. The 2026-10-27 amendment of [ADR 0003](../../decisions/0003-geofence-event-processing.md) already says a higher accuracy limit "makes unlocks easier in narrow streets and also easier to obtain from a bad fix"; this paper is a (weak, one-phrase) reason to treat that threshold as a fairness parameter and not only a technical one. It does not suggest a value.
- **Account cheats are open in our design.** The identity is an anonymous player id (ADR 0005, amendment 2026-10-27), so "Multiple Accounts" and "Sharing Accounts" cost nothing. That is consistent with the scope decision, but the report should say it is accepted and not leave it implicit.
- **Motivations that apply to a heritage game.** "Playing the game without moving" because of impairments or time (pp. 7-8) and "inequality of game elements in different locations" (p. 8) suggest that a game tied to physical presence at monuments will produce the same wish to bypass, for people who cannot visit a site. This is a design and accessibility point (inferred): the demo may want a documented alternative path (for example a simulated-position mode, which already exists for demos) rather than treating every bypass as an attack.
- **A source for an "out of scope" table.** The ten-activity catalogue is a ready checklist to state in the report which cheats the demo ignores, which one it partly mitigates (spoofed teleportation, by the feasibility check) and why.

## Limitations

Stated by the authors:

- "a limited number of participants in a relatively small part of Denmark" (p. 10); recruitment was hard because "cheating is a sensitive topic" (p. 10), so they relied on anonymous online posts.
- The game versions "being used were those available during this study time, we did not control which version people used" (p. 4); the research team used version 0.61.0 for Android to learn the game (p. 3).
- Players' attitudes to what counts as cheating "vary" (p. 1), and players were "reluctant to share their cheating behaviours" (p. 4).

Inferred (ours):

- One game (Pokémon GO), one commercial entertainment product, data from 2016-2017; nothing on an educational or heritage game, where the reward for cheating (a stamp, points in a class) is different.
- No prevalence: only one count tied to a motivation (82 of 415 comments, p. 8); we cannot say how common spoofing is, nor how many players do each of the ten things.
- Perception data only (what players say they do and think); no technical measurement of spoofing and no test of any countermeasure. The three design implications are not evaluated.
- Small and unevenly described samples (nine participants in Table 1 versus eight interviews in the text, field interviews without demographics, children interviewed with parents present). Two researchers coded independently and resolved disagreements by discussion, but no agreement statistic is reported (pp. 5-6).
- The 415 online comments come from six search keywords on four platforms in a 17-day window (p. 4); the paper does not discuss whether they represent the wider player population.

Input for [gaps.md](../gaps.md): empirical evidence on cheating and location spoofing exists for entertainment games only (this paper); none of the papers read covers cheating in educational or heritage location-based games, nor the practical effect of a plausibility check such as travel feasibility. The technical works the paper cites (TrustPos, He et al. 2011 on Foursquare) are unread candidates.
