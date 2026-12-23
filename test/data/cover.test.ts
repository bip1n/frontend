import { describe, expect, it } from "vitest";
import type { CoverEntity } from "../../src/data/cover";
import {
  canClose,
  canOpen,
  CoverEntityFeature,
  coverCurrentValue,
} from "../../src/data/cover";

const TILT_FEATURES =
  CoverEntityFeature.OPEN_TILT +
  CoverEntityFeature.CLOSE_TILT +
  CoverEntityFeature.STOP_TILT;

const cover = (
  state: string,
  supportedFeatures: number,
  attributes: Partial<CoverEntity["attributes"]> = {}
): CoverEntity =>
  ({
    entity_id: "cover.blind",
    state,
    attributes: { supported_features: supportedFeatures, ...attributes },
  }) as CoverEntity;

describe("coverCurrentValue", () => {
  it("uses the state for the tilt of a tilt-only cover without a tilt position", () => {
    expect(coverCurrentValue(cover("closed", TILT_FEATURES), "tilt")).toBe(0);
    expect(coverCurrentValue(cover("opening", TILT_FEATURES), "tilt")).toBe(0);
    expect(coverCurrentValue(cover("open", TILT_FEATURES), "tilt")).toBe(100);
    expect(coverCurrentValue(cover("closing", TILT_FEATURES), "tilt")).toBe(
      100
    );
  });

  it("has no tilt when the state of a tilt-only cover is unknown", () => {
    expect(
      coverCurrentValue(cover("unknown", TILT_FEATURES), "tilt")
    ).toBeUndefined();
    expect(
      coverCurrentValue(cover("unavailable", TILT_FEATURES), "tilt")
    ).toBeUndefined();
  });

  it("prefers the reported tilt position", () => {
    expect(
      coverCurrentValue(
        cover("closed", TILT_FEATURES, { current_tilt_position: 30 }),
        "tilt"
      )
    ).toBe(30);
  });

  it("does not use the state for the tilt when the cover also moves up and down", () => {
    expect(
      coverCurrentValue(
        cover("closed", TILT_FEATURES + CoverEntityFeature.OPEN),
        "tilt"
      )
    ).toBeUndefined();
  });

  it("does not use the state for the tilt when the cover can set its tilt position", () => {
    expect(
      coverCurrentValue(
        cover("closed", TILT_FEATURES + CoverEntityFeature.SET_TILT_POSITION),
        "tilt"
      )
    ).toBeUndefined();
  });
});

describe("canOpen and canClose", () => {
  const OPEN_CLOSE = CoverEntityFeature.OPEN + CoverEntityFeature.CLOSE;

  it("uses the state when the cover has no position and cannot be stopped", () => {
    const open = cover("open", OPEN_CLOSE);
    expect(canOpen(open)).toBe(false);
    expect(canClose(open)).toBe(true);

    const closed = cover("closed", OPEN_CLOSE);
    expect(canOpen(closed)).toBe(true);
    expect(canClose(closed)).toBe(false);
  });

  it("keeps open available when a cover without a position can be stopped partway", () => {
    const open = cover("open", OPEN_CLOSE + CoverEntityFeature.STOP);
    expect(canOpen(open)).toBe(true);
    expect(canClose(open)).toBe(true);
  });

  it("prefers the reported position over the state", () => {
    const partlyOpen = cover("open", OPEN_CLOSE, { current_position: 50 });
    expect(canOpen(partlyOpen)).toBe(true);
    expect(canClose(partlyOpen)).toBe(true);

    const fullyOpen = cover("open", OPEN_CLOSE, { current_position: 100 });
    expect(canOpen(fullyOpen)).toBe(false);
    expect(canClose(fullyOpen)).toBe(true);
  });

  it("allows both actions when the state is assumed", () => {
    const open = cover("open", OPEN_CLOSE, { assumed_state: true });
    expect(canOpen(open)).toBe(true);
    expect(canClose(open)).toBe(true);
  });
});
