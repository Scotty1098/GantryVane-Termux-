# AI World asset licenses

Every shipped 3D asset is listed here. Residents are synthetic library characters. None is a scan or likeness of a real person. Child avatars from the source library are not included, because minors are never depicted as AI World residents.

## Microsoft Rocketbox adult avatars and animations

- Source: Microsoft Rocketbox Avatar Library, converted to glTF by ch-bas/rocketbox-threejs release v0.3.0
- Source URLs:
  - https://github.com/microsoft/Microsoft-Rocketbox
  - https://github.com/ch-bas/rocketbox-threejs/releases/tag/v0.3.0
- License: MIT License, Copyright (c) 2020 Microsoft
- Commercial redistribution: allowed, with the MIT copyright notice
- What we ship: adult avatars only, with ARKit 52 blendshapes and 15 visemes
- Runtime files keep the release meshopt geometry and WebP textures so they load under this app's Content Security Policy, which does not allow `unsafe-eval`. Draco's decoder needs that eval path, so Draco is not used at runtime.
- LOD: `low` for phones, `mid` for medium and high tiers. Assets stream on demand from `/world/assets/residents/`.
- Files:
  - `world/public/assets/residents/low/*.low.glb`
  - `world/public/assets/residents/mid/*.mid.glb`
  - `world/public/assets/residents/anims/rocketbox-anims-female.glb`
  - `world/public/assets/residents/anims/rocketbox-anims-male.glb`
- Adult files used: Female_Adult_01, Female_Adult_02, Female_Adult_04, Female_Adult_06, Female_Adult_08, Female_Adult_09, Female_Adult_11, Female_Adult_12, Female_Adult_15, Female_Adult_17, Male_Adult_02, Male_Adult_04, Male_Adult_07, Male_Adult_13, Male_Adult_16, Male_Adult_18, Male_Adult_20, Sports_Female_01, Medical_Male_02, Business_Female_02
- Not used: Female_Child_01, Female_Child_02, Male_Child_01, Male_Child_02

The idle, walk, talk, listen, and wave clips come from the Rocketbox animation set and play on the matching adult skeleton.

## Kloppenheim 01 HDRI

- Source: Poly Haven, https://polyhaven.com/a/kloppenheim_01
- File: `world/public/assets/hdri/kloppenheim_01_1k.hdr`
- Author: Greg Zaal
- License: CC0 1.0 Universal
- Commercial redistribution: allowed

## Runtime decoders

- Draco decoder and Basis/KTX2 transcoder are copied from three.js (`three/examples/jsm/libs`), MIT License, Copyright three.js authors.
- Files: `world/public/assets/decoders/draco/*`, `world/public/assets/decoders/basis/*`

## Notices

Residents always show a visible AI badge. They are simulated software, not real humans.
