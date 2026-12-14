# Characters

Rigged, animated people for films, built by code from free CC0 parts. Nothing here needs an account or a manual step.

- **Bodies, skins, hair, clothes:** MakeHuman system assets, put together by MPFB (MakeHuman for Blender). The assets are CC0, and MPFB's licence says its output is yours to use as you like.
- **Moves:** Quaternius Universal Animation Library, Standard (CC0, 45 moves), retargeted onto MakeHuman's game_engine rig by `build_character.py`.

Each character is a folder with a `spec.json` (body sliders, skin, hair, clothes, texture swaps, moves).
The `build-characters` workflow builds every folder into a `.glb` on GitHub's servers, attaches it to the `characters` release,
and renders the lineup film (templates/character-lineup) so you can see them move.

Load one in a film with `loadCharacter('/kai.glb')` from `lib/characters.js` and pick a move with `guy.pose(t, 'Walk_Loop')`.

The parts are kept in the `character-assets` release (made by the `fetch-assets` workflow).
