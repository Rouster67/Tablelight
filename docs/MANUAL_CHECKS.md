# Manual checks still open

Three groups of hands-on checks were waived by the owner for the 2.0.0 release and have not been
performed. The waiver covered that release only and is recorded in `user-guide/review.json`.
Automated tests, PDF file inspection and a copied unpacked build do not replace these checks.

When you complete a check, record the date, app version, Windows build, displays and what you
actually observed. Use disposable characters or a separately exported test party. Never run
restore, deletion, update or uninstall checks against real saved data. Do not change Windows
security settings or use another launch method to get around a blocked installer.

## 1. Installer, upgrade and uninstall

**Why it is open:** On September 16, 2026, Windows Application Control blocked the unsigned test
installer on the development PC (Code Integrity event 3077, signature status `NotSigned`). No
signing certificate or second Windows test PC was available.

**What it needs:** A Windows test environment whose policy permits the installer, or an
appropriately signed build. Run the checks on the exact release candidate and keep the logs.

1. Run `npm run test:installed-update`. Its unique app identity, test shortcuts and synthetic
   save and cache folders keep it separate from the real installation. Require every updater and
   uninstall check, including the passive-ability and PDF assertions. The 0.0.1 and 0.0.2 fixture
   versions test updating; they do not certify a release guide.
2. Install the release candidate into the ordinary per-user location in a clean test account.
   With internet unavailable, start Tablelight and choose Setup & help → Open illustrated user
   guide. Confirm the guide's cover version and hash match that installation. Do not rely on a
   PDF tab that was already open. Confirm the license, backup and update controls are present.
3. Repeat a fresh installation into a folder on another drive whose name contains spaces and `é`.
   Launch both its shortcut and its executable from an unrelated working directory. Each must
   open the PDF inside that installation, without a source checkout or default-folder copy.
4. Update an older custom installation that contains a deliberately different old PDF. Confirm
   the new guide replaces it, the shortcut still starts the custom copy, and the party, previous
   save, library, individual settings and update preference survive. Include the missing and
   stale path-record cases the harness supports. Never edit the real app's registry records.
5. Keep two isolated test copies and open their guides in turn. Compare the displayed file
   locations and hashes. Each app must use its own guide regardless of the current directory.
6. Exercise missing or unreadable PDF and unavailable-viewer recovery only in a synthetic test
   copy. Do not change personal PDF associations.
7. Uninstall the test copy with saved-data removal unchecked. The executable and bundled guide
   must disappear; synthetic saves and exported backups must remain. Then run the optional
   deletion-confirmation checks in [RELEASING.md](RELEASING.md) using only disposable test data.

## 2. Illustrated guide in two PDF readers, offline

**Why it is open:** For the earlier 1.12.1 edition the owner confirmed opening the guide from
the app and following a contents link in Firefox. The 2.0.0 PDF was inspected page by page and
its links and bookmarks were validated as files, but nobody has used it interactively in two
readers or with the internet disconnected.

Use the Windows default PDF reader and a second, different reader already on the test machine.
Record their names and versions. With internet unavailable, open the installed guide afresh and:

- follow several contents links, including the first and last chapters;
- expand the bookmarks and follow a nested section;
- use page navigation and search for an ability-field label;
- select and copy text;
- inspect screenshots and tables at a readable zoom.

Every page and image must be available. A successful open request alone is not enough.

## 3. Physical TV walkthrough

**Why it is open:** The table's TV setup was not available during the 1.12.0 or 2.0.0 reviews.
Seat-distance readability, real display scaling and rotated interaction cannot be inferred from
automated screenshots. Opened message text is visible to everyone near the TV, so use synthetic
notes.

Record the laptop and TV resolutions, Windows scaling for each screen, Extend or Duplicate mode,
approximate TV size, viewing distance and pointing device.

1. [ ] Open the installed program through its normal desktop shortcut. With the player map on
       the TV and the DM console on the laptop, check the selected screen, the initially hidden
       overlay and the Show/Hide controls. Confirm DM notes stay on the laptop.
2. [ ] Compare Default and all 13 class palettes over light, dark and busy map areas from the
       players' seats. Check names, HP, resource labels, disabled abilities, warning and focus
       treatments and envelope indicators at a comfortable scale.
3. [ ] On two players sharing an ability, upload, replace and remove a synthetic image. Both
       screens update, a local copy keeps its own art, and names stay useful without artwork.
4. [ ] Send different notes to two players, including one collapsed and one hidden recipient.
       Check that only the intended envelope appears with no text preview, the card follows the
       recipient's rotation, and player Open/Close and DM Force open, Page, Scroll, Close and
       Dismiss all work. Showing a hidden player must not expose text automatically.
5. [ ] With HUD controls on and off, click, drag and scroll the real map in gaps and in the
       empty corners of rotated cards. Read a message while another player has a pending use.
       Move a HUD, close its card and confirm the map stays reachable.
6. [ ] Check one, two and eight players with mixed expansion and visibility. Try screen edges
       and an arbitrary rotation, briefly test 40% and 250%, then return to comfortable sizes.
       Check long details and message pages, overlapping cards and the DM layout preview.
7. [ ] Read long passive descriptions and the Active, Inactive and Always applies labels from
       the usual seats. Switch a mixed ability between its passive and active views. Check the
       usual rotations, page controls, several HUDs at once and both interaction modes. Each
       character's chosen scale and rotation must be preserved.
8. [ ] Export a disposable test party, restart and restore it. Images, themes, local abilities
       and saved player settings return; session messages do not. Reopening the app leaves the
       TV hidden and starts the normal working installation.

## After a fix

Rerun the checks a fix could affect. Interface changes also need fresh guide screenshots and a
rebuilt PDF before a release build; see [user-guide/README.md](user-guide/README.md).
