export const TRANSLATE_ENDPOINT =
  "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t";

/** Chars per request — a safety margin under the unofficial endpoint's practical limit. */
export const TRANSLATE_CHUNK_SIZE = 1000;
