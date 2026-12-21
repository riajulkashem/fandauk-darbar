'use client';

/**
 * Rich-text editor for CMS body fields (TipTap). Emits the safe HTML
 * subset the API bleach-cleans on save (p/strong/em/u/lists/headings/
 * blockquote/links). Plain-text legacy values are converted to
 * paragraphs on load. Controlled: `value` in, `onChange(html)` out.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { mergeAttributes, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Eraser,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { API_ENABLED } from '@/lib/api';
import { cn } from '@/lib/utils';
import { MediaPickerModal } from './media-picker';

/**
 * Minimal block image node (no @tiptap/extension-image dependency):
 * src/alt/title only — the API bleach whitelist allows exactly these
 * attributes, so editor HTML and the sanitizer contract stay in sync.
 */
const ImageNode = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      title: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'img[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, { loading: 'lazy' })];
  },
});

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** Plain text -> HTML paragraphs (idempotent for existing HTML). */
export function plainToHtml(value: string | null | undefined): string {
  if (!value?.trim()) return '';
  if (/<[a-z][\s\S]*>/i.test(value)) return value;
  return value
    .split(/\n\n+/)
    .map((para) => `<p>${para.split('\n').map(escapeHtml).join('<br>')}</p>`)
    .join('');
}

function ToolBtn({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-md text-[#51645a] transition-colors hover:bg-[#eef2f1] hover:text-[var(--adm-emerald)] disabled:opacity-35',
        active && 'bg-[var(--adm-emerald)] text-white hover:text-white',
      )}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = 170,
  disabled = false,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  disabled?: boolean;
}) {
  const t = useTranslations('admin');
  const lastEmitted = useRef<string>('');
  const [showMedia, setShowMedia] = useState(false);
  const [isEmpty, setIsEmpty] = useState(() => plainToHtml(value).trim() === '' || plainToHtml(value) === '<p></p>');

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [StarterKit, ImageNode],
    content: plainToHtml(value),
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastEmitted.current = html;
      setIsEmpty(ed.isEmpty);
      onChange(html === '<p></p>' ? '' : html);
    },
    editorProps: {
      attributes: {
        class: 'rte-content',
        style: `min-height:${minHeight}px`,
      },
    },
  });

  // External value changes (drawer reopen, language-initial values)
  // sync in, but never echo our own edits back.
  useEffect(() => {
    if (!editor) return;
    const html = plainToHtml(value);
    if (html !== editor.getHTML() && html !== lastEmitted.current) {
      editor.commands.setContent(html, { emitUpdate: false });
      setIsEmpty(editor.isEmpty);
    }
  }, [editor, value]);

  if (!editor) return null;

  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt(t('editor.linkPrompt'), previous ?? 'https://');
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const insertImage = (src: string, alt: string) => {
    editor
      .chain()
      .focus()
      .insertContent({ type: 'image', attrs: { src, alt } })
      .run();
  };

  const onInsertImageClick = () => {
    if (API_ENABLED) {
      setShowMedia(true);
      return;
    }
    const url = window.prompt(t('editor.imagePrompt'), 'https://');
    if (!url?.trim()) return;
    insertImage(url.trim(), '');
  };

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-[#cfd9d4] bg-white focus-within:border-[var(--adm-emerald)] focus-within:shadow-[0_0_0_3px_rgba(14,77,58,0.15)]',
        disabled && 'opacity-60',
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-[var(--adm-line)] bg-[#f7f9f8] px-2 py-1.5">
        <ToolBtn label={t('editor.bold')} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.italic')} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.underline')} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.strike')} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough size={16} />
        </ToolBtn>
        <span className="mx-1.5 h-5 w-px bg-[var(--adm-line)]" aria-hidden="true" />
        <ToolBtn label={t('editor.heading2')} active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.heading3')} active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.paragraph')} active={editor.isActive('paragraph')} onClick={() => editor.chain().focus().setParagraph().run()}>
          <span className="text-[11px] font-bold">¶</span>
        </ToolBtn>
        <span className="mx-1.5 h-5 w-px bg-[var(--adm-line)]" aria-hidden="true" />
        <ToolBtn label={t('editor.bulletList')} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.orderedList')} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.blockquote')} active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.link')} active={editor.isActive('link')} onClick={setLink}>
          <Link2 size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.image')} onClick={onInsertImageClick}>
          <ImagePlus size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.clear')} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <Eraser size={16} />
        </ToolBtn>
        <span className="mx-1.5 h-5 w-px bg-[var(--adm-line)]" aria-hidden="true" />
        <ToolBtn label={t('editor.undo')} disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 size={16} />
        </ToolBtn>
        <ToolBtn label={t('editor.redo')} disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 size={16} />
        </ToolBtn>
      </div>
      <div className="relative">
        {isEmpty && placeholder ? (
          <p className="pointer-events-none absolute top-3 left-3.5 text-[14px] text-[#85988f]">{placeholder}</p>
        ) : null}
        <EditorContent editor={editor} />
      </div>
      {showMedia ? (
        <MediaPickerModal
          onClose={() => setShowMedia(false)}
          onSelect={({ url, alt }) => {
            insertImage(url, alt);
            setShowMedia(false);
          }}
        />
      ) : null}
    </div>
  );
}
