# 07 — Pollution Propagation & Eco-Scrubber Containment Behavior

## Question Confirmed
**Yes — polluting buildings propagate pollution concentrically outward from their center cell.**

## Verified Game Mechanics (`Router.8fc9524d.js`)
- **Emission (`5x7Vi.updatePollutionFromBuildings`)**:
  - Runs every simulation tick.
  - Only raises the **single cell** at `(building.footprint.centerX, building.footprint.centerY)` to `MINIMUM_POLLUTION_BY_OUTPUT[output]` (`low: 0.55`, `medium: 0.65`, `high: 0.75`) via `Math.max`.
- **Diffusion (`gs8fX.updatePollutionDiffusion`)**:
  - Runs every 30 simulation ticks (unpaused).
  - For every cell `a`, propagates to neighbors within `dx, dy ∈ [-2..2]` (excluding corners `|dx|===2 && |dy|===2`), i.e., **at most 2 cells (`160u`) per diffusion step**:
    ```js
    u = c - cellDistance * dropOffRate
    o[h] = Math.max(o[h], u - r[h])
    ```
  - Decays each cell by `Math.min(c, 0.01)` per step.

## Why Eco-Scrubber Stops Outward Propagation Completely
In [`examples/eco-scrubber-mod/mod.js`](../../examples/eco-scrubber-mod/mod.js):
1. `scrubPollutionAroundBuildings` runs immediately after `updatePollutionDiffusion`.
2. It protects only the polluter's single center cell `(px, py)` and scrubs all surrounding cells within `450u` (`~5.6` cells) in-place.
3. Because `gs8fX` only diffuses `<= 2` cells (`160u`) per step, any pollution diffusing out of `(px, py)` into adjacent cells is absorbed/clamped before the next diffusion step can carry it past the `450u` radius.
4. This happens even with **`high` polluters (`0.75`)**: because emissions originate from a single center cell and step outward cell-by-cell, in-place scrubbing acts as a **hard sink ("sumidero")** that swallows the cloud before it can escape.
5. When the scrubber is removed, pollution resumes diffusing concentrically outward from `(px, py)` step by step.

## Intended Design Goal (Mitigation, Not a Sink)
The goal of `eco-scrubber` is to **mitigate** pollution, **not** act as a hard sink that traps all emissions at the source.

### Target Propagation Model
> For every point where pollution propagates, if it falls inside an Eco-Scrubber's area, reduce its pollution level by the scrubber's configured strength (`effective = Math.max(0, rawPollution - totalScrubStrength)`).

Expected behavior with a default `medium` scrubber (`strength = 0.65` or tuned relative to `derivedStartCutoff = 0.2` / `derivedFullCutoff = 0.4`):
- **`low` (`0.55`) & `medium` (`0.65`) polluters**: `raw - strength <= 0`, so 1 scrubber fully neutralizes their pollution (same as before).
- **`high` (`0.75`) polluters**: 1 scrubber should **not** completely block propagation — the excess (`high - ecoscrub`) should pass through and propagate outward as a **reduced / low-pollution cloud** instead of being swallowed at the center. Overlapping 2+ scrubbers reduces the remaining cloud further to `0`.

### Implementation Direction
- Keep a **raw (unscrubbed) diffusion buffer** (or run `gs8fX` diffusion on the raw buffer so pollution propagates naturally from each polluter center without being repeatedly double-subtracted each tick), and write the mitigated result `Math.max(0, raw[idx] - totalMitigation[idx])` into `pollutionGrid.pollutionValues` (which feeds both `pollutionOverlayBitmap` and `happiness-worker`).
- Note: tune the per-level `strength` values against Trafficity's overlay cutoffs (`derivedStartCutoff: 0.2`, `derivedFullCutoff: 0.4`) so that `high - mediumScrub` lands in a visible low-pollution band (e.g., `~0.25–0.35`, light red) rather than falling below `0.20` (invisible).
