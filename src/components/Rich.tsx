import { Fragment } from "react";

/** Çok hafif biçimlendirme: **kalın**, `kod`, "- " ile madde listesi, boş satırla paragraf. */
function inline(text: string, keyBase: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={`${keyBase}-${i}`}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={`${keyBase}-${i}`} className="code-inline">{p.slice(1, -1)}</code>;
    return <Fragment key={`${keyBase}-${i}`}>{p}</Fragment>;
  });
}

export function Rich({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className={`prose-tr ${className}`}>
      {blocks.map((b, bi) => {
        const lines = b.split("\n");
        const bullets = lines.filter((l) => l.startsWith("- "));
        if (bullets.length === lines.length) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.slice(2), `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        // karışık: önce paragraf satırları, sonra maddeler
        return (
          <Fragment key={bi}>
            {lines.some((l) => !l.startsWith("- ")) && (
              <p>
                {lines
                  .filter((l) => !l.startsWith("- "))
                  .map((l, li) => (
                    <Fragment key={li}>
                      {li > 0 && <br />}
                      {inline(l, `${bi}-p${li}`)}
                    </Fragment>
                  ))}
              </p>
            )}
            {bullets.length > 0 && (
              <ul>
                {bullets.map((l, li) => (
                  <li key={li}>{inline(l.slice(2), `${bi}-b${li}`)}</li>
                ))}
              </ul>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
