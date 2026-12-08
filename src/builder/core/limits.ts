// Page Builder V4 Core Limits
// Real Figma exports nest section > column > group > row > card > row > text
// easily past 8 levels; conversion of such sections must still be possible.
export const MAX_TREE_DEPTH = 16;
export const MAX_NODE_COUNT = 1500;
export const MAX_JSON_SIZE_BYTES = 1024 * 1024; // 1 MB
export const MAX_STRING_LENGTH = 10000;
export const MAX_STYLE_VALUE_LENGTH = 500;
export const MAX_CUSTOM_CSS_LENGTH = 4000;
