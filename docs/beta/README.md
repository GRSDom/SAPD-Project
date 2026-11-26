# Beta kit

What the team needs to run the open beta of ArtDex (Italian files are for the people taking part):

- [field-test.it.md](field-test.it.md) / [field-test.md](field-test.md): the walk through Lucera before inviting people, place by place, offline, two phones, password reset.
- [questionario.it.md](questionario.it.md): draft of the anonymous final questionnaire (game, SUS usability scale, problems), with what each question measures for the report.
- [metriche.sql](metriche.sql): the beta's numbers from the database, aggregate only, run with the read-only account (participants, returns, stamps per place, offline play, quiz answers).
- [locandina/](locandina/): the printable A4 poster with the QR code to game.artdexapp.tech and the three steps to start (install on the Home screen first, then register). `locandina.pdf` is ready to print; edit `locandina.html` and print it again to change it.

## Reports from players

Players report through the "Segnala un problema" button (an email with what happened, what they expected, the place and the technical data), the questionnaire, and messages to the team. Each report becomes a GitHub issue:

- **[Beta bug](../../.github/ISSUE_TEMPLATE/bug.yml)**: something that does not work. Choose the severity:
  - **Blocking**: cannot sign in, progress lost, or cannot stamp or answer on site. Add the `bloccante` label; it is fixed the same day.
  - **Bug**: wrong behaviour, but the game goes on. Fixed within a few days, together with others.
  - **Cosmetic**: text, layout or graphics.
- **[Beta feedback](../../.github/ISSUE_TEMPLATE/feedback.yml)**: an opinion or a request, with the `opinione` label. There is one issue per topic; when more players say the same thing, add a comment. The team goes through them once a week, and a change to the game rules also updates its ADR.

Before opening an issue, remove the player's email address, full name and any coordinates: the forms ask you to confirm it. A nickname is enough to find the account.

A fix merged into `main` is online within about ten minutes (ADR 0009). Players get it the next time they open the app.
