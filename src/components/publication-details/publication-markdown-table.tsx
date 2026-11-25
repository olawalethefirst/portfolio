import { tableVariants } from "@heroui/styles";
import type { Components, ExtraProps } from "react-markdown";

const slots = tableVariants();

/** react-markdown passes its hast `node`, which must not reach the DOM. */
function domProps<P extends ExtraProps>(props: P): Omit<P, "node"> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

const cellBorders = "border-b border-e border-separator last:border-e-0";

/**
 * Native table elements: article tables stay static (no grid keyboard model) while
 * reusing HeroUI's scroll container and theme tokens. Every cell is left-aligned, so
 * GFM `:---:` column alignment is intentionally ignored.
 */
export const publicationTableComponents: Components = {
  table: (props) => (
    <div className="overflow-clip rounded-xl border border-separator">
      <div className={slots.scrollContainer()} role="region" aria-label="Table" tabIndex={0}>
        <table {...domProps(props)} className={slots.content()} />
      </div>
    </div>
  ),
  thead: (props) => <thead {...domProps(props)} />,
  tbody: (props) => <tbody {...domProps(props)} className="[&_tr:last-child_td]:border-b-0" />,
  tr: (props) => <tr {...domProps(props)} />,
  th: (props) => <th {...domProps(props)} scope="col" className={`${cellBorders} bg-surface-secondary px-4 py-2.5 text-start text-sm font-semibold text-foreground`} />,
  td: (props) => <td {...domProps(props)} className={`${cellBorders} px-4 py-3 text-start align-top text-foreground`} />,
};
