# Realistic AI World performance notes

These notes are for the quality tiers in the 3D world. The moto g 2025 class target is about 30 fps or better on the low tier.

## Low

- Auto-selected for narrow phones, 4 or fewer CPU cores, or 3 GB or less device memory.
- Uses the low LOD GLB set, pixel ratio 1, no shadows, no SSAO, and no bloom.
- At most 8 nearby residents stay fully loaded. Far residents stay unloaded until the camera approaches.
- Expected: about 30 fps or better on a mid-range Android phone when the HUD is idle.

## Medium

- Default for typical laptops and larger phones that are not in the low bucket.
- Uses the mid LOD GLB set, pixel ratio 1.25, 1024 shadows, and bloom.
- SSAO stays off to protect fill rate.
- Expected: smooth desktop exploration, with phones able to switch down to low.

## High

- Auto-selected for VR headsets and stronger desktops.
- Uses the mid LOD meshes with pixel ratio 1.5, 2048 shadows, bloom, SSAO, and HDRI lighting.
- When `WORLD_PAYWALL_ENABLED=true`, high tier and VR follow the AI World Pass rule. The flag defaults to off.
- Expected: highest visual quality on desktop and headsets. If a device drops frames, the user can switch to medium or low.

Users can change the tier from the 3D world HUD. The choice is stored in the browser.

## Measured on this development VM

Headless Chrome here uses software WebGL, so these numbers are a lower bound, not a phone or desktop GPU result.

- Low, mobile viewport: the automated headless session stayed on the sign-in screen, so no 3D FPS was recorded for that run. The interactive mobile screenshot did render clothed residents with AI badges.
- Medium, 1280×800, 3D view open: about 9 fps in headless software rendering.
- High, 1280×800, 3D view open: about 5 fps in headless software rendering.

A real moto g 2025 or desktop GPU should be rechecked on device. The low tier is the one intended to stay near 30 fps on that phone.
