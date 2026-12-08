import { describe, it, expect } from "vitest";
import { getAllWidgets, widgetRegistry } from "../registry";
import "../registry/bootstrap";

describe("Widget Registry", () => {
  it("registers all expected widget types", () => {
    const widgets = getAllWidgets();
    const types = widgets.map((w) => w.type);

    // Layout
    expect(types).toContain("section");
    expect(types).toContain("column");

    // Basic
    expect(types).toContain("heading");
    expect(types).toContain("text");
    expect(types).toContain("button");
    expect(types).toContain("image");
    expect(types).toContain("spacer");
    expect(types).toContain("divider");

    // Content
    expect(types).toContain("tabs");
    expect(types).toContain("accordion");
    expect(types).toContain("icon_box");
    expect(types).toContain("testimonials");
    expect(types).toContain("counters");
    expect(types).toContain("progress");
    expect(types).toContain("alert");

    // Media
    expect(types).toContain("video");
    expect(types).toContain("map");
    expect(types).toContain("gallery");
    expect(types).toContain("slider");

    // Business
    expect(types).toContain("pricing");
    expect(types).toContain("form");
    expect(types).toContain("newsletter");

    // Dynamic
    expect(types).toContain("shortcode");
    expect(types).toContain("html");
  });

  it("ensures each widget has valid defaults and controls", () => {
    const widgets = getAllWidgets();
    for (const widget of widgets) {
      expect(widget.label).toBeTruthy();
      expect(widget.category).toBeTruthy();
      expect(widget.Render).toBeDefined();

      const defaults = widget.defaults();
      expect(typeof defaults).toBe("object");

      // Verify that defaults pass the propsSchema
      const parseResult = widget.propsSchema.safeParse(defaults);
      expect(parseResult.success, `Widget "${widget.type}" defaults failed schema: ${parseResult.error}`).toBe(true);

      // Verify controls
      for (const ctrl of widget.controls) {
        expect(ctrl.key).toBeTruthy();
        expect(ctrl.label).toBeTruthy();
        expect(ctrl.type).toBeTruthy();
      }
    }
  });
});
