// The colours of code are not written into the pages: every token names a CSS
// variable, and the styles of a site give the variables their values. One theme
// serves the whole family, and each site tints its code with its own accent.
const v = name => `var(--code-${name})`

export const codeTheme = {
  name: 'typical-go',
  type: 'dark',
  colors: {
    'editor.foreground': v('ink'),
    'editor.background': 'transparent',
  },
  tokenColors: [
    { scope: ['keyword.operator.accessor', 'meta.group.braces.round.function.arguments', 'meta.template.expression', 'markup.fenced_code meta.embedded.block'], settings: { foreground: v('ink') } },
    { scope: 'emphasis', settings: { fontStyle: 'italic' } },
    { scope: ['strong', 'markup.heading.markdown', 'markup.bold.markdown'], settings: { fontStyle: 'bold' } },
    { scope: ['markup.italic.markdown'], settings: { fontStyle: 'italic' } },
    { scope: 'meta.link.inline.markdown', settings: { fontStyle: 'underline', foreground: v('link') } },
    { scope: ['string', 'markup.fenced_code', 'markup.inline'], settings: { foreground: v('string') } },
    { scope: ['comment', 'string.quoted.docstring.multi', 'punctuation.definition.comment'], settings: { foreground: v('comment') } },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.other.placeholder', 'constant.character.format.placeholder', 'variable.language.this', 'variable.other.object', 'variable.other.class', 'variable.other.constant', 'meta.property-name', 'meta.property-value', 'support'],
      settings: { foreground: v('constant') },
    },
    {
      scope: ['keyword', 'storage.modifier', 'storage.type', 'entity.name.tag.yaml', 'support.function.node', 'support.type.property-name.json', 'punctuation.separator.key-value', 'punctuation.definition.template-expression'],
      settings: { foreground: v('keyword') },
    },
    { scope: 'variable.parameter.function', settings: { foreground: v('parameter') } },
    {
      scope: ['support.function', 'entity.name.type', 'entity.other.inherited-class', 'meta.function-call', 'meta.instance.constructor', 'entity.other.attribute-name', 'entity.name.function', 'entity.name.command'],
      settings: { foreground: v('function') },
    },
    { scope: ['entity.name.tag', 'string.quoted', 'string.regexp', 'string.interpolated', 'string.template', 'string.unquoted.plain.out.yaml', 'keyword.other.template'], settings: { foreground: v('string') } },
    { scope: ['punctuation.definition.arguments', 'punctuation.definition.dict', 'punctuation.separator', 'meta.function-call.arguments', 'punctuation'], settings: { foreground: v('punctuation') } },
    { scope: ['markup.underline.link', 'punctuation.definition.metadata.markdown'], settings: { foreground: v('link') } },
    { scope: ['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], settings: { foreground: v('inserted') } },
    { scope: ['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], settings: { foreground: v('deleted') } },
    { scope: ['markup.changed', 'punctuation.definition.changed', 'meta.diff.range'], settings: { foreground: v('constant') } },
  ],
}
