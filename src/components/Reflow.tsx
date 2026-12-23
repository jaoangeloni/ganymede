import { Component, createRef, type ComponentProps } from "react";
import { animate } from "../lib/motion";

const onScreen = ({ top, bottom }: DOMRect) => bottom > 0 && top < window.innerHeight;

export class Reflow extends Component<ComponentProps<"ul">> {
  list = createRef<HTMLUListElement>();
  slides: (Animation | undefined)[] = [];

  rows() {
    return [...this.list.current!.querySelectorAll<HTMLElement>("[data-row]")];
  }

  getSnapshotBeforeUpdate() {
    return new Map(this.rows().map((row) => [row.dataset.row, row.getBoundingClientRect()]));
  }

  componentDidUpdate(_props: unknown, _state: unknown, before: Map<string | undefined, DOMRect>) {
    for (const slide of this.slides) slide?.cancel();
    this.slides = [];
    const rows = this.rows().map((row) => ({
      row,
      from: before.get(row.dataset.row),
      to: row.getBoundingClientRect(),
    }));
    for (const { row, from, to } of rows) {
      if (!onScreen(to) && !(from && onScreen(from))) continue;
      if (!from) {
        for (const entrance of row.getAnimations()) entrance.cancel();
        animate(row, [{ opacity: 0, scale: 0.8 }, {}], 460, "soft");
      } else if (from.x !== to.x || from.y !== to.y) {
        const start = `translate(${from.x - to.x}px, ${from.y - to.y}px)`;
        this.slides.push(animate(row, [{ transform: start }, { transform: "none" }], 480, "soft"));
      }
    }
  }

  render() {
    return <ul {...this.props} ref={this.list} />;
  }
}
