import type { Reference } from "../../types";
import { searchBing } from "./bing";
import { unseenIn } from "./twins";
import type { LoadPage } from "./useReferenceSearch";

const HANDFUL = 10;
const PATIENCE_MS = 1200;

export function createDeck(query: string, isPlaced: (id: string) => boolean) {
  const { signal } = new AbortController();
  let found: Reference[] = [];
  let left: Reference[] = [];
  let next: LoadPage | null = null;
  let turn: Promise<unknown> = Promise.resolve();

  const fill = async () => {
    while (next && left.length < HANDFUL) {
      const page = await unseenIn(await next(signal), found);
      found.push(...page.refs);
      left.push(...page.refs.filter(({ id }) => !isPlaced(id)));
      next = page.next;
    }
  };

  const deal = async () => {
    left = left.filter(({ id }) => !isPlaced(id));
    if (!next && !left.length) {
      found = [];
      next = searchBing(query);
    }
    await fill().catch((error) => {
      if (!left.length) throw error;
    });
    const hand = left.splice(0, HANDFUL);
    await preload(hand);
    return hand;
  };

  return () => {
    const hand = turn.then(deal);
    turn = hand.then(fill).then(
      () => void preload(left),
      () => {},
    );
    return hand;
  };
}

function preload(refs: Reference[]) {
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS));
  const images = refs.map(({ thumbUrl }) => {
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = thumbUrl;
    return image.decode().catch(() => {});
  });
  return Promise.race([Promise.all(images), late]);
}
