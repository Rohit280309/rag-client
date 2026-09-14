import React, { useState } from 'react';
import { CopyIcon, CheckCircleIcon } from './Icons';

interface MarkdownViewProps {
  content: string;
}

/**
 * Parses inline markdown: **bold**, *italic*, `code`
 */
function renderInlineText(text: string): React.ReactNode[] {
  // Regex pattern for bold, italic, and inline code
  const regex = /(\*\*[^*]+?\*\*|\*[^*]+?\*|`[^`]+`)/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="md-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={index} className="md-italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="md-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

/**
 * Code Block Component with Copy to Clipboard button
 */
const CodeBlock: React.FC<{ language?: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="md-code-block-wrapper">
      <div className="md-code-header">
        <span className="md-code-lang">{language || 'code'}</span>
        <button type="button" className="md-code-copy-btn" onClick={handleCopy} title="Copy code">
          {copied ? <CheckCircleIcon size={14} className="text-emerald-400" /> : <CopyIcon size={14} />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <pre className="md-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  if (!content) return null;

  // 1. Process fenced code blocks first
  const elements: React.ReactNode[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');

  let inCodeBlock = false;
  let codeLang = '';
  let codeBuffer: string[] = [];

  let listBuffer: { type: 'ul' | 'ol'; items: string[] } | null = null;
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length > 0) {
      const pText = paragraphBuffer.join(' ').trim();
      if (pText) {
        elements.push(
          <p key={`p-${elements.length}`} className="md-paragraph">
            {renderInlineText(pText)}
          </p>
        );
      }
      paragraphBuffer = [];
    }
  };

  const flushList = () => {
    if (listBuffer && listBuffer.items.length > 0) {
      const isUl = listBuffer.type === 'ul';
      const items = listBuffer.items.map((itemText, idx) => (
        <li key={idx} className="md-list-item">
          {renderInlineText(itemText)}
        </li>
      ));

      if (isUl) {
        elements.push(
          <ul key={`ul-${elements.length}`} className="md-unordered-list">
            {items}
          </ul>
        );
      } else {
        elements.push(
          <ol key={`ol-${elements.length}`} className="md-ordered-list">
            {items}
          </ol>
        );
      }
      listBuffer = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';

    // Handle code blocks ```
    if (line.trim().startsWith('```')) {
      if (!inCodeBlock) {
        flushParagraph();
        flushList();
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
        codeBuffer = [];
      } else {
        inCodeBlock = false;
        elements.push(
          <CodeBlock
            key={`code-${elements.length}`}
            language={codeLang}
            code={codeBuffer.join('\n')}
          />
        );
        codeBuffer = [];
        codeLang = '';
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Check for horizontal divider
    if (/^(\*\*\*|---|___)$/.test(line.trim())) {
      flushParagraph();
      flushList();
      elements.push(<hr key={`hr-${elements.length}`} className="md-hr" />);
      continue;
    }

    // Check for Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch && headingMatch[1] && headingMatch[2]) {
      flushParagraph();
      flushList();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      if (level === 1) {
        elements.push(<h2 key={`h1-${elements.length}`} className="md-h1">{renderInlineText(headingText)}</h2>);
      } else if (level === 2) {
        elements.push(<h3 key={`h2-${elements.length}`} className="md-h2">{renderInlineText(headingText)}</h3>);
      } else {
        elements.push(<h4 key={`h3-${elements.length}`} className="md-h3">{renderInlineText(headingText)}</h4>);
      }
      continue;
    }

    // Check for bullet list item (* or -)
    const bulletMatch = line.match(/^(\s*)([*+-])\s+(.+)$/);
    if (bulletMatch && bulletMatch[3]) {
      flushParagraph();
      if (!listBuffer || listBuffer.type !== 'ul') {
        flushList();
        listBuffer = { type: 'ul', items: [] };
      }
      listBuffer.items.push(bulletMatch[3].trim());
      continue;
    }

    // Check for numbered list item (1. 2.)
    const orderedMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (orderedMatch && orderedMatch[3]) {
      flushParagraph();
      if (!listBuffer || listBuffer.type !== 'ol') {
        flushList();
        listBuffer = { type: 'ol', items: [] };
      }
      listBuffer.items.push(orderedMatch[3].trim());
      continue;
    }

    // Blank line
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    // Regular paragraph line
    flushList();
    paragraphBuffer.push(line);
  }

  // Final flush
  flushParagraph();
  flushList();
  if (inCodeBlock && codeBuffer.length > 0) {
    elements.push(
      <CodeBlock
        key={`code-${elements.length}`}
        language={codeLang}
        code={codeBuffer.join('\n')}
      />
    );
  }

  return <div className="markdown-content">{elements}</div>;
};
