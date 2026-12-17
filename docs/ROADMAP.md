# Tablelight roadmap

This document lists what has shipped and the ideas that are still open. An entry here does not
assign a release version or authorize implementation. Agree the behavior and its completion
checks first, then record the finished change in [the changelog](../CHANGELOG.md).

Per-release notes are in [releases/](releases/). The design as built is in
[ARCHITECTURE.md](ARCHITECTURE.md). The identifiers below are references within this project,
not GitHub issue numbers; F11 was never used.

## Shipped

| ID  | Feature                                       | Released                                                         |
| --- | --------------------------------------------- | ---------------------------------------------------------------- |
| F01 | Passive abilities section                     | 2.0.0                                                            |
| F02 | Messages sent to individual player overlays   | 1.12.0                                                           |
| F03 | Visible application version on the DM screen  | 1.10.0                                                           |
| F04 | Launch update prompt and Windows installer    | 1.10.0, update-folder fix 1.10.1, uninstaller data choice 1.10.2 |
| F05 | Source reference on abilities                 | 1.11.0                                                           |
| F06 | Concentration reminder when applying damage   | 1.10.0                                                           |
| F07 | Manual ability fields                         | 1.11.0                                                           |
| F08 | Upcast and level-based upgrade text           | 1.11.0                                                           |
| F09 | Uploaded icons for abilities                  | 1.12.0                                                           |
| F10 | DM approval queue, History, and targeted undo | 1.11.0                                                           |
| F12 | Class overlay color themes                    | 1.12.0                                                           |
| F13 | Bundled illustrated PDF user guide            | 2.0.0                                                            |

## Open before the next release

- **Hands-on checks.** The installer, PDF reader and physical TV checks waived for 2.0.0 have
  not been performed. Their steps are in [MANUAL_CHECKS.md](MANUAL_CHECKS.md).
- **Guide refresh.** Changes made after 2.0.0 need fresh guide screenshots and a rebuilt PDF
  before a release build; see [user-guide/README.md](user-guide/README.md).

## Ideas not yet agreed

These came up while the shipped features were designed. Each was left out on purpose and needs
its own decision before any work starts.

- **Hide all message text.** One DM control that closes every open player message at once while
  keeping the unread envelopes.
- **Longer DM activity history.** History keeps the five most recent resolved requests for the
  session. A longer or saved record of player uses would be a new feature.
- **Private player devices.** An opened message is visible to everyone near the shared TV.
  Private viewing would need a per-player device.
- **Automatic calculations.** Ability fields, passive effects and upgrade text are written by
  the user and never change character statistics. Calculating attack bonuses, save DCs or
  passive modifiers would replace that manual scope.
- **Per-level upgrade rows.** Upcast and upgrade text is one free-text field. Structured rows
  per slot or character level, with highlights, were left out.
- **Links in ability references.** Reference is plain text.
- **Theme and image editors.** Class themes are fixed palettes, and ability images are fitted
  without cropping. A custom theme editor, class artwork and a crop tool were left out.
- **Code signing and rollback.** The installer is unsigned and an interrupted update is
  recovered by rerunning the installer. Signing is a separate distribution decision.
