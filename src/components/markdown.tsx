import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";

type Plugin = NonNullable<Options["rehypePlugins"]>[number];
type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] };

/** Code blocks and tables scroll sideways, so they are named regions. Numbers keep the names unique. */
const labelScrollAreas: Plugin = () => (tree) => {
  const found: Record<string, HastNode[]> = { pre: [], table: [] };
  const visit = (node: HastNode) => {
    if (node.tagName && Object.hasOwn(found, node.tagName)) found[node.tagName].push(node);
    node.children?.forEach(visit);
  };
  visit(tree as HastNode);
  for (const [tag, label] of [["pre", "Code example"], ["table", "Table"]]) {
    found[tag].forEach((node, index) => {
      node.properties = { ...node.properties, ariaLabel: found[tag].length > 1 ? `${label} ${index + 1}` : label };
    });
  }
};

// The page title is the only H1, so every Markdown heading moves down one level.
// Raw HTML is not rendered: react-markdown ignores it unless a plugin is added.
const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h3>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  h4: ({ children }) => <h5>{children}</h5>,
  h5: ({ children }) => <h6>{children}</h6>,
  a: ({ href, children }) => <a href={href} rel="noopener noreferrer nofollow">{children}</a>,
  pre: ({ children, "aria-label": label }) => <pre tabIndex={0} role="region" aria-label={label}>{children}</pre>,
  table: ({ children, "aria-label": label }) => (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table>{children}</table>
    </div>
  ),
};

// Text written by an AI: no links or images, which could send what it knows to another site.
const chatComponents: Components = {
  ...components,
  a: ({ children }) => <>{children}</>,
  img: () => null,
  pre: ({ children }) => <pre tabIndex={0} role="group" aria-label="Code in the answer">{children}</pre>,
  table: ({ children }) => <div className="table-scroll" tabIndex={0} role="group" aria-label="Table in the answer"><table>{children}</table></div>,
};

export function ChatMarkdown({ children }: { children: string }) {
  return (
    <div className="lesson-content chat-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={chatComponents}>{children}</ReactMarkdown>
    </div>
  );
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="lesson-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[labelScrollAreas]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
