'use client';

import Image from '@tiptap/extension-image';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Underline, Undo2, Unlink } from 'lucide-react';
import { useState } from 'react';
import { MediaDialog } from '@/components/admin/media-picker';
import { Button, inputClass } from '@/components/admin/ui';
import { cn } from '@/lib/utils';

export function RichText({ value, onChange, id, label }: { value: string; onChange: (html: string) => void; id: string; label: string }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, defaultProtocol: 'https' } }), Image],
    content: value,
    editorProps: { attributes: { id, role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, class: 'prose-tej min-h-64 max-h-[65vh] overflow-y-auto px-4 py-4 text-sm leading-7 outline-none' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });
  return (
    <div className="rounded-md border border-slate-300 bg-white focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15">
      {editor ? <><Toolbar editor={editor} /><EditorContent editor={editor} /></> : <div className="h-75 animate-pulse bg-slate-50" />}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [link, setLink] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }),
      ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link'), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const applyLink = () => {
    const href = (link ?? '').trim();
    if (href) chain().extendMarkRange('link').setLink({ href: /^(\/|#|https?:|mailto:|tel:)/.test(href) ? href : `https://${href}` }).run();
    else chain().extendMarkRange('link').unsetLink().run();
    setLink(null);
  };
  const tools: ([label: string, icon: typeof Bold, run: () => void, active?: boolean, disabled?: boolean] | null)[] = [
    ['Heading', Heading2, () => chain().toggleHeading({ level: 2 }).run(), on.h2], ['Subheading', Heading3, () => chain().toggleHeading({ level: 3 }).run(), on.h3], null,
    ['Bold', Bold, () => chain().toggleBold().run(), on.bold], ['Italic', Italic, () => chain().toggleItalic().run(), on.italic], ['Underline', Underline, () => chain().toggleUnderline().run(), on.underline], null,
    ['Bulleted list', List, () => chain().toggleBulletList().run(), on.ul], ['Numbered list', ListOrdered, () => chain().toggleOrderedList().run(), on.ol], ['Quote', Quote, () => chain().toggleBlockquote().run(), on.quote], ['Divider', Minus, () => chain().setHorizontalRule().run()], null,
    ['Add link', Link2, () => setLink(String(editor.getAttributes('link').href ?? '')), on.link], ['Remove link', Unlink, () => chain().extendMarkRange('link').unsetLink().run(), false, !on.link], ['Insert image', ImagePlus, () => setPicking(true)], null,
    ['Undo', Undo2, () => chain().undo().run(), false, !on.undo], ['Redo', Redo2, () => chain().redo().run(), false, !on.redo],
  ];
  return (
    <div className="border-b border-slate-200">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 p-1.5">
        {tools.map((tool, i) => {
          if (!tool) return <span key={i} className="mx-1 h-5 w-px bg-slate-200" />;
          const [label, Icon, run, active, disabled] = tool;
          return <button key={label} type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={run} className={cn('rounded p-2 transition-colors disabled:opacity-35', active ? 'bg-accent/12 text-accent' : 'text-slate-700 hover:bg-slate-100')}><Icon className="size-4" /></button>;
        })}
      </div>
      {link !== null && (
        <div className="flex gap-2 border-t border-slate-200 p-2">
          <input autoFocus aria-label="Link address" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } if (e.key === 'Escape') setLink(null); }} placeholder="https://" className={inputClass} />
          <Button tone="primary" onClick={applyLink}>Apply</Button><Button onClick={() => setLink(null)}>Cancel</Button>
        </div>
      )}
      {picking && <MediaDialog onClose={() => setPicking(false)} onPick={([m]) => { chain().setImage({ src: m.url, alt: m.alt_text }).run(); setPicking(false); }} />}
    </div>
  );
}
