# Keep Score

A scorekeeper for card games. The first one is Oh Shit (also called Oh Hell). It installs to a phone Home Screen and works with no signal. Games are saved on the device.

- The app itself is the files in this folder, served by GitHub Pages.
- To change it, edit `source/index.html`, run `python3 source/build_app.py`, then copy `source/app/` over this folder.

`source/openings.js` holds the neon sign, the opening animations and their sounds.

The Caveat, Bowlby One and Tilt Neon fonts are under the SIL Open Font License (`OFL.txt`).

## Who can host

The owner approves each device that hosts games, once, or sends an invite that works on one device. Players on their phones are let in by their host. `source/database/hosts.sql` sets up the list and its rules, and `source/database/owner.sql` makes the owner's login and closes sign-ups. Both must be run before this version goes live. The page's own lock can be got round by somebody running their own copy, so the database rules are what protect the list and the backup.
