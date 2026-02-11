import { Mark, mergeAttributes } from '@tiptap/core';
import { Plugin, PluginKey } from 'prosemirror-state';

export interface WikiLinkOptions {
  HTMLAttributes: Record<string, any>;
  onClick?: (link: string) => void;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    wikiLink: {
      setWikiLink: (options: { link: string }) => ReturnType;
      toggleWikiLink: (options: { link: string }) => ReturnType;
      unsetWikiLink: () => ReturnType;
    };
  }
}

export const WikiLink = Mark.create<WikiLinkOptions>({
  name: 'wikiLink',

  addOptions() {
    return {
      HTMLAttributes: {},
      onClick: undefined,
    };
  },

  addAttributes() {
    return {
      link: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-link'),
        renderHTML: (attributes) => {
          if (!attributes.link) {
            return {};
          }
          return {
            'data-link': attributes.link,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-wiki-link]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(
      { 'data-wiki-link': '' },
      this.options.HTMLAttributes,
      HTMLAttributes
    ), 0];
  },

  addCommands() {
    return {
      setWikiLink:
        (options) =>
        ({ commands }) => {
          return commands.setMark(this.name, options);
        },
      toggleWikiLink:
        (options) =>
        ({ commands }) => {
          return commands.toggleMark(this.name, options);
        },
      unsetWikiLink:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },

  addProseMirrorPlugins() {
    const plugins: Plugin[] = [];

    // Plugin para detectar padrão [[texto]]
    plugins.push(
      new Plugin({
        key: new PluginKey('wikiLinkAutoDetect'),
        appendTransaction: (transactions, _oldState, newState) => {
          const docChanges = transactions.some((transaction) => transaction.docChanged);
          if (!docChanges) {
            return null;
          }

          const { tr } = newState;
          const regex = /\[\[([^\]]+)\]\]/g;
          let changed = false;

          newState.doc.descendants((node, pos) => {
            if (node.isText) {
              const text = node.text || '';
              let match;

              while ((match = regex.exec(text)) !== null) {
                const start = pos + match.index;
                const end = start + match[0].length;
                const linkText = match[1];

                // Verifica se já não está marcado
                const hasMark = node.marks.some((mark) => mark.type.name === this.name);
                
                if (!hasMark) {
                  tr.addMark(start, end, this.type.create({ link: linkText }));
                  changed = true;
                }
              }
            }
          });

          return changed ? tr : null;
        },
      })
    );

    // Plugin para capturar cliques
    if (this.options.onClick) {
      plugins.push(
        new Plugin({
          key: new PluginKey('wikiLinkClickHandler'),
          props: {
            handleClick: (view, pos, event) => {
              const { state } = view;
              const node = state.doc.nodeAt(pos);

              if (node) {
                const mark = node.marks.find((m) => m.type.name === this.name);
                if (mark) {
                  event.preventDefault();
                  this.options.onClick?.(mark.attrs.link);
                  return true;
                }
              }
              return false;
            },
          },
        })
      );
    }

    return plugins;
  },
});
