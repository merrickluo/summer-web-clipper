import { Fragment, type ReactNode } from "react";
import { marked, type Token, type Tokens } from "marked";

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

const sanitizeUrl = (href?: string): string | null => {
  if (!href) {
    return null;
  }

  try {
    const parsed = new URL(href);
    return SAFE_URL_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
};

const HEADING_CLASSES: Record<number, string> = {
  1: "swc:text-lg swc:font-bold swc:leading-snug",
  2: "swc:text-base swc:font-semibold swc:leading-snug",
  3: "swc:text-sm swc:font-semibold swc:leading-snug",
  4: "swc:text-sm swc:font-medium",
  5: "swc:text-xs swc:font-semibold",
  6: "swc:text-xs swc:font-medium swc:text-gray-600",
};

const renderHeading = (
  depth: number,
  children: ReactNode,
  key: string,
): ReactNode => {
  const className = HEADING_CLASSES[depth] ?? HEADING_CLASSES[3];
  switch (depth) {
    case 1:
      return (
        <h1 key={key} className={className}>
          {children}
        </h1>
      );
    case 2:
      return (
        <h2 key={key} className={className}>
          {children}
        </h2>
      );
    case 3:
      return (
        <h3 key={key} className={className}>
          {children}
        </h3>
      );
    case 4:
      return (
        <h4 key={key} className={className}>
          {children}
        </h4>
      );
    case 5:
      return (
        <h5 key={key} className={className}>
          {children}
        </h5>
      );
    default:
      return (
        <h6 key={key} className={className}>
          {children}
        </h6>
      );
  }
};

const renderInline = (tokens: Token[] | undefined, prefix: string): ReactNode =>
  tokens?.map((token, index) => renderInlineToken(token, `${prefix}-${index}`));

const renderInlineToken = (token: Token, key: string): ReactNode => {
  switch (token.type) {
    case "text": {
      const t = token as Tokens.Text;
      return t.tokens ? (
        <Fragment key={key}>{renderInline(t.tokens, key)}</Fragment>
      ) : (
        <Fragment key={key}>{t.text}</Fragment>
      );
    }
    case "strong": {
      const t = token as Tokens.Strong;
      return (
        <strong key={key} className="swc:font-semibold">
          {renderInline(t.tokens, key)}
        </strong>
      );
    }
    case "em": {
      const t = token as Tokens.Em;
      return <em key={key}>{renderInline(t.tokens, key)}</em>;
    }
    case "del": {
      const t = token as Tokens.Del;
      return <del key={key}>{renderInline(t.tokens, key)}</del>;
    }
    case "codespan": {
      const t = token as Tokens.Codespan;
      return (
        <code
          key={key}
          className="swc:rounded swc:bg-gray-100 swc:px-1 swc:py-0.5 swc:font-mono swc:text-xs"
        >
          {t.text}
        </code>
      );
    }
    case "br":
      return <br key={key} />;
    case "escape": {
      const t = token as Tokens.Escape;
      return <Fragment key={key}>{t.text}</Fragment>;
    }
    case "link": {
      const t = token as Tokens.Link;
      const href = sanitizeUrl(t.href);
      const label = renderInline(t.tokens, key) ?? t.text;
      if (!href) {
        return <Fragment key={key}>{label}</Fragment>;
      }
      return (
        <a
          key={key}
          href={href}
          title={t.title ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="swc:text-blue-600 swc:underline swc:hover:text-blue-800"
        >
          {label}
        </a>
      );
    }
    case "image": {
      const t = token as Tokens.Image;
      return <Fragment key={key}>{t.text}</Fragment>;
    }
    case "html":
    default:
      return <Fragment key={key}>{token.raw}</Fragment>;
  }
};

const renderBlocks = (tokens: Token[] | undefined, prefix: string): ReactNode =>
  tokens?.map((token, index) => renderBlockToken(token, `${prefix}-${index}`));

const renderBlockToken = (token: Token, key: string): ReactNode => {
  switch (token.type) {
    case "space":
      return null;
    case "heading": {
      const t = token as Tokens.Heading;
      return renderHeading(t.depth, renderInline(t.tokens, key), key);
    }
    case "paragraph": {
      const t = token as Tokens.Paragraph;
      return (
        <p key={key} className="swc:leading-relaxed">
          {renderInline(t.tokens, key)}
        </p>
      );
    }
    case "text": {
      const t = token as Tokens.Text;
      return (
        <Fragment key={key}>
          {t.tokens ? renderInline(t.tokens, key) : t.text}
        </Fragment>
      );
    }
    case "blockquote": {
      const t = token as Tokens.Blockquote;
      return (
        <blockquote
          key={key}
          className="swc:border-l-2 swc:border-gray-300 swc:pl-3 swc:text-gray-600 swc:space-y-1.5"
        >
          {renderBlocks(t.tokens, key)}
        </blockquote>
      );
    }
    case "list": {
      const t = token as Tokens.List;
      const items = t.items.map((item, i) => {
        const itemKey = `${key}-i${i}`;
        return (
          <li key={itemKey} className="swc:leading-relaxed">
            {item.task && (
              <input
                type="checkbox"
                checked={Boolean(item.checked)}
                disabled
                readOnly
                className="swc:mr-1.5 swc:align-middle"
              />
            )}
            {renderBlocks(item.tokens, itemKey)}
          </li>
        );
      });

      if (t.ordered) {
        return (
          <ol
            key={key}
            start={typeof t.start === "number" && t.start !== 1 ? t.start : undefined}
            className="swc:list-decimal swc:pl-5 swc:space-y-1"
          >
            {items}
          </ol>
        );
      }

      return (
        <ul key={key} className="swc:list-disc swc:pl-5 swc:space-y-1">
          {items}
        </ul>
      );
    }
    case "code": {
      const t = token as Tokens.Code;
      return (
        <pre
          key={key}
          className="swc:overflow-x-auto swc:rounded swc:bg-gray-100 swc:p-2 swc:font-mono swc:text-xs swc:leading-normal"
        >
          <code>{t.text}</code>
        </pre>
      );
    }
    case "hr":
      return <hr key={key} className="swc:border-t swc:border-gray-200" />;
    case "table": {
      const t = token as Tokens.Table;
      return (
        <div key={key} className="swc:overflow-x-auto">
          <table className="swc:w-full swc:border-collapse swc:text-xs">
            <thead>
              <tr className="swc:border-b swc:border-gray-300">
                {t.header.map((cell, i) => (
                  <th
                    key={`${key}-h${i}`}
                    className="swc:px-2 swc:py-1 swc:text-left swc:font-semibold"
                  >
                    {renderInline(cell.tokens, `${key}-h${i}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((row, r) => (
                <tr
                  key={`${key}-r${r}`}
                  className="swc:border-b swc:border-gray-200"
                >
                  {row.map((cell, c) => (
                    <td key={`${key}-r${r}-c${c}`} className="swc:px-2 swc:py-1">
                      {renderInline(cell.tokens, `${key}-r${r}-c${c}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "html":
    default:
      return (
        <p key={key} className="swc:leading-relaxed">
          {token.raw}
        </p>
      );
  }
};

const Markdown = ({ text }: { text: string }) => {
  const tokens = marked.lexer(text, { gfm: true, breaks: true });
  return <div className="swc:space-y-2 swc:break-words">{renderBlocks(tokens, "md")}</div>;
};

export default Markdown;
