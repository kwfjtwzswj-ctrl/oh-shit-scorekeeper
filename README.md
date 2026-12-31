# Keep Score

A scorekeeper for card games. The first one is Oh Shit (also called Oh Hell). The second is Texas Holdem, played with real cards: the app stands in for the chips. For now it is not on the menu: open the app with `#holdem` on the end of its address. It installs to a phone Home Screen and works with no signal. Games are saved only on the phone.

- The app itself is the files in this folder, served by GitHub Pages.
- To change it, edit `source/index.html`, run `python3 source/build_app.py`, then copy `source/app/` over this folder.

`source/holdem.js` is the rules of betting in Texas Holdem, and `source/holdem-ui.js` its screens, for the host and for players' phones.

`source/openings.js` holds the neon sign, the opening animations and their sounds.

`source/score-sounds.js` is the sounds for a right and a wrong call on the Score page.

The Caveat, Bowlby One and Tilt Neon fonts are under the SIL Open Font License (`OFL.txt`).
