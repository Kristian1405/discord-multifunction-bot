function ts() {
  return new Date().toISOString();
}

function safeMeta(meta) {
  if (!meta) return '';
  try {
    const s = JSON.stringify(meta);
    return s.length > 500 ? ` ${s.slice(0, 500)}...` : ` ${s}`;
  } catch {
    return '';
  }
}

module.exports = {
  info(msg, meta) {
    console.log(`[${ts()}] INFO ${msg}${safeMeta(meta)}`);
  },
  warn(msg, meta) {
    console.warn(`[${ts()}] WARN ${msg}${safeMeta(meta)}`);
  },
  error(msg, meta) {
    // never log secrets; callers must pass safe metadata
    console.error(`[${ts()}] ERROR ${msg}${safeMeta(meta)}`);
  },
};
